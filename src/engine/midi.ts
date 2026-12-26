/**
 * Score → Standard MIDI File (SMF type 1, 480 PPQ).
 *
 * One MIDI track per score track (plus a conductor track holding tempo and meter).
 * General MIDI programs are chosen per instrument; drum_kit goes to channel 10.
 * Track volume/pan become CC7/CC10, dynamics become CC11 expression, tempo ramps
 * are written as small tempo steps. Repeats and chords are expanded.
 * Pure TypeScript, browser-safe (returns a Uint8Array).
 */
import { controllers, pedalEvents } from "./pedals.js";
import type { Score } from "../schema.js";
import { parsePitch } from "./pitch.js";
import { isKit, JP_STROKES } from "./voices/jp_strokes.js";
import { swingWarp } from "./swing.js";

export const MIDI_PPQ = 480;

/** General MIDI program (0-based) per instrument. */
export const GM_PROGRAM: Record<string, number> = {
  piano: 0,
  fm_ep: 4,
  harp: 46,
  xylophone: 13,
  bell: 14,
  organ: 19,
  violin: 40,
  cello: 42,
  contrabass: 43,
  string_section: 48,
  pizzicato: 45,
  pad_strings: 49,
  choir: 52,
  trumpet: 56,
  trombone: 57,
  french_horn: 60,
  synth_brass: 62,
  oboe: 68,
  clarinet: 71,
  flute: 73,
  timpani: 47,
  lead_8bit: 80,
  bass_synth: 38,
  supersaw: 81, // GM lead 2 (sawtooth)
  synth_pluck: 80, // GM lead 1 (square): the nearest short synth
  bass_808: 39, // GM synth bass 2
  wobble_bass: 87, // GM lead 8 (bass + lead)
  drum_machine: 0, // plays on the drum channel
  transition_fx: 119, // GM reverse cymbal
  acoustic_guitar: 25,
  electric_guitar: 27,
  bass_guitar: 33,
  gayageum: 107, // GM koto (program 108, 1-based): the nearest
  geomungo: 107,
  shakuhachi: 77, // GM shakuhachi (program 78, 1-based)
  koto: 107, // GM koto (program 108, 1-based)
  shamisen: 106, // GM shamisen (program 107, 1-based)
  taepyeongso: 111, // GM shanai (program 112, 1-based): the nearest double-reed shawm
  taiko: 116, // GM taiko drum
  tsuzumi: 116,
  japanese_perc: 115, // GM woodblock (program 116, 1-based): the nearest
  janggu: 116, // GM taiko drum (program 117, 1-based): the nearest two-headed folk drum
  voice: 53, // GM voice oohs (program 54, 1-based): the solo sung voice
};

const DYN: Record<string, number> = { ppp: 0.15, pp: 0.25, p: 0.38, mp: 0.5, mf: 0.65, f: 0.8, ff: 0.92, fff: 1 };
const dynLevel = (l: number | string): number => (typeof l === "number" ? l : DYN[l] ?? 0.8);

interface MEvent {
  tick: number;
  order: number; // tie-break: note-offs before controllers before note-ons
  bytes: number[];
}

function vlq(n: number): number[] {
  n = Math.max(0, Math.round(n));
  const out = [n & 0x7f];
  n >>= 7;
  while (n > 0) {
    out.unshift((n & 0x7f) | 0x80);
    n >>= 7;
  }
  return out;
}

const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const u16 = (n: number) => [(n >>> 8) & 255, n & 255];
const text = (s: string) => Array.from(new TextEncoder().encode(s));

function chunk(events: MEvent[]): number[] {
  events.sort((a, b) => a.tick - b.tick || a.order - b.order);
  const body: number[] = [];
  let last = 0;
  for (const e of events) {
    body.push(...vlq(e.tick - last), ...e.bytes);
    last = e.tick;
  }
  body.push(...vlq(0), 0xff, 0x2f, 0x00);
  return [...text("MTrk"), ...u32(body.length), ...body];
}

const meta = (tick: number, type: number, data: number[], order = 0): MEvent => ({ tick, order, bytes: [0xff, type, ...vlq(data.length), ...data] });
const tempoMeta = (tick: number, bpm: number): MEvent => {
  const us = Math.round(60_000_000 / bpm);
  return meta(tick, 0x51, [(us >> 16) & 255, (us >> 8) & 255, us & 255]);
};

interface Span {
  a: number;
  b: number;
}

/** Beat span [first onset, last release] of a track, repeats included. */
function trackSpan(tr: Score["tracks"][number], W: (b: number) => number = (b) => b): Span | null {
  let a = Infinity;
  let b = -Infinity;
  const times = tr.repeat?.times ?? 1;
  const every = tr.repeat?.every_beats ?? 0;
  for (const n of tr.notes) {
    const ps = Array.isArray(n.pitch) ? n.pitch : [n.pitch];
    if (ps.every((p) => parsePitch(p) === null)) continue;
    a = Math.min(a, W(n.start_beat));
    b = Math.max(b, W(n.start_beat + (times - 1) * every + n.duration_beats));
  }
  return a < b ? { a, b } : null;
}

interface ChannelPlan {
  ch: number;
  /** true when the channel is shared with another program: set program/controllers at the track's first note, not at 0 */
  late: boolean;
  span: Span | null;
}

/**
 * Assign channels (drums → 10). Tracks with the same GM program share a channel;
 * when the 15 melodic channels run out, a track borrows a channel whose tracks are
 * silent over its whole span (program + controllers are re-sent at its first note).
 */
function assignChannels(score: Score, warnings: string[]): ChannelPlan[] {
  const FREE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15];
  const W = swingWarp(score.swing, score.swing_beats);
  const spans = score.tracks.map((t) => trackSpan(t, W));
  const byProgram = new Map<number, number>();
  const busy = new Map<number, Span[]>(); // channel -> spans played on it
  const plan: ChannelPlan[] = new Array(score.tracks.length);
  const overlaps = (x: Span | null, ys: Span[]) => !x || ys.some((y) => x.a < y.b - 1e-6 && y.a < x.b - 1e-6);
  const take = (ti: number, ch: number, late: boolean) => {
    plan[ti] = { ch, late, span: spans[ti] };
    const sp = spans[ti];
    if (sp) busy.set(ch, [...(busy.get(ch) ?? []), sp]);
  };
  const melodic: number[] = [];
  score.tracks.forEach((tr, ti) => (isKit(tr.instrument) ? take(ti, 9, false) : melodic.push(ti)));
  const pending: number[] = [];
  for (const ti of melodic) {
    const prog = GM_PROGRAM[score.tracks[ti].instrument] ?? 0;
    const same = byProgram.get(prog);
    if (same !== undefined) take(ti, same, false);
    else if (FREE.length) {
      const ch = FREE.shift()!;
      byProgram.set(prog, ch);
      take(ti, ch, false);
    } else pending.push(ti);
  }
  for (const ti of pending) {
    const ch = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15].find((c) => !overlaps(spans[ti], busy.get(c) ?? []));
    if (ch !== undefined) {
      // the channel's earlier owners must also switch back if they play after this track
      take(ti, ch, true);
    } else {
      // least total overlap in beats
      const sp = spans[ti]!;
      const cost = (c: number) => (busy.get(c) ?? []).reduce((t, y) => t + Math.max(0, Math.min(sp.b, y.b) - Math.max(sp.a, y.a)), 0);
      const fb = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15].reduce((best, c) => (cost(c) < cost(best) ? c : best), 0);
      take(ti, fb, true);
      warnings.push(`track ${ti} (${score.tracks[ti].name ?? score.tracks[ti].instrument}) shares MIDI channel ${fb + 1} with another instrument that plays at the same time.`);
    }
  }
  // any track on a channel that hosts more than one program re-sends its setup at its first note
  const progsOn = new Map<number, Set<number>>();
  plan.forEach((p, ti) => progsOn.set(p.ch, (progsOn.get(p.ch) ?? new Set()).add(GM_PROGRAM[score.tracks[ti].instrument] ?? 0)));
  plan.forEach((p) => {
    if (p.ch !== 9 && (progsOn.get(p.ch)?.size ?? 1) > 1) p.late = true;
  });
  return plan;
}

export interface MidiResult {
  bytes: Uint8Array;
  tracks: number;
  notes: number;
  warnings: string[];
}

/** Convert a validated score into a type-1 MIDI file. */
export function scoreToMidi(score: Score): MidiResult {
  const warnings: string[] = [];
  const q = (beat: number) => Math.round(beat * MIDI_PPQ);
  const W = swingWarp(score.swing, score.swing_beats); // swing moves the off-beat notes
  const [num, den] = score.time_signature.split("/").map(Number);

  // ---- conductor track: title, meter, tempo map (ramps → 1/8-beat steps) ----
  const cond: MEvent[] = [];
  if (score.title) cond.push(meta(0, 0x03, text(score.title)));
  cond.push(meta(0, 0x58, [num, Math.round(Math.log2(den)), 24, 8]));
  const changes = [...(score.tempo_changes ?? [])].sort((a, b) => a.beat - b.beat);
  cond.push(tempoMeta(0, score.bpm));
  let prev = { beat: 0, bpm: score.bpm };
  for (const c of changes) {
    if (c.ramp && c.beat > prev.beat) {
      const step = 0.125;
      for (let b = prev.beat; b < c.beat - 1e-9; b += step) {
        const mid = b + step / 2;
        const bpm = prev.bpm + ((c.bpm - prev.bpm) * (Math.min(mid, c.beat) - prev.beat)) / (c.beat - prev.beat);
        cond.push(tempoMeta(q(b), bpm));
      }
    }
    cond.push(tempoMeta(q(c.beat), c.bpm));
    prev = { beat: c.beat, bpm: c.bpm };
  }

  // ---- one MIDI track per score track ----
  const plan = assignChannels(score, warnings);

  const chunks: number[][] = [chunk(cond)];
  const pedalChannels = new Set<number>();
  const pedals = pedalEvents(score);
  const pedalEnd = score.length_beats ?? Math.max(pedals.at(-1)?.beat ?? 0, ...plan.map(p => p.span?.b ?? 0));
  let noteCount = 0;
  score.tracks.forEach((tr, ti) => {
    const { ch, late, span } = plan[ti];
    const isDrum = isKit(tr.instrument) || tr.instrument === "janggu" || JP_STROKES.has(tr.instrument); // strokes, not pitches: no transpose
    const ev: MEvent[] = [];
    ev.push(meta(0, 0x03, text(tr.name ?? tr.instrument)));
    ev.push(meta(0, 0x04, text(tr.instrument)));
    // on a shared channel, set up just before this track's first note and only send
    // expression inside its own span, so it never disturbs the other instrument
    const setup = late && span ? Math.max(0, q(span.a) - 2) : 0;
    const inSpan = (tick: number) => !late || !span || (tick >= q(span.a) - 2 && tick <= q(span.b));
    if (!isDrum || JP_STROKES.has(tr.instrument)) ev.push({ tick: setup, order: 1, bytes: [0xc0 | ch, GM_PROGRAM[tr.instrument] ?? 0] });
    ev.push({ tick: setup, order: 1, bytes: [0xb0 | ch, 7, Math.round(Math.min(1, tr.volume / 0.8) * 100)] });
    ev.push({ tick: setup, order: 1, bytes: [0xb0 | ch, 10, Math.max(0, Math.min(127, Math.round(64 + (tr.pan ?? 0) * 63)))] });
    const dynStart = ev.length;

    // dynamics → CC11, sampled every 1/4 beat along ramps
    const pts = [...(tr.dynamics ?? [])].sort((a, b) => a.beat - b.beat);
    const cc11 = (lvl: number) => Math.max(1, Math.min(127, Math.round((Math.min(1, lvl) / 1) * 127)));
    if (pts.length) {
      ev.push({ tick: 0, order: 1, bytes: [0xb0 | ch, 11, cc11(dynLevel(pts[0].level))] });
      for (let k = 1; k < pts.length; k++) {
        const a = pts[k - 1];
        const b = pts[k];
        const la = dynLevel(a.level);
        const lb = dynLevel(b.level);
        if (b.beat > a.beat && la !== lb) {
          let lastV = cc11(la);
          for (let x = a.beat + 0.25; x < b.beat - 1e-9; x += 0.25) {
            const v = cc11(la + ((lb - la) * (x - a.beat)) / (b.beat - a.beat));
            if (v !== lastV) ev.push({ tick: q(x), order: 1, bytes: [0xb0 | ch, 11, v] });
            lastV = v;
          }
        }
        ev.push({ tick: q(b.beat), order: 1, bytes: [0xb0 | ch, 11, cc11(lb)] });
      }
    } else ev.push({ tick: 0, order: 1, bytes: [0xb0 | ch, 11, 100] });
    // shared channel: keep expression inside this track's span, and state its level at the setup point
    if (late) {
      const dyn = ev.splice(dynStart);
      const atSetup = dyn.filter((e) => e.tick <= setup).pop();
      if (atSetup) ev.push({ ...atSetup, tick: setup });
      ev.push(...dyn.filter((e) => e.tick > setup && inSpan(e.tick)));
    }

    const times = tr.repeat?.times ?? 1;
    const every = tr.repeat?.every_beats ?? 0;
    for (let r = 0; r < times; r++) {
      for (const n of tr.notes) {
        const pitches = Array.isArray(n.pitch) ? n.pitch : [n.pitch];
        let dur = n.duration_beats;
        let vel = n.velocity;
        switch (n.articulation) {
          case "staccato":
            dur *= 0.45;
            break;
          case "legato":
            dur *= 1.02;
            break;
          case "accent":
            vel *= 1.2;
            break;
          case "marcato":
            vel *= 1.25;
            dur *= 0.75;
            break;
        }
        const v = Math.max(1, Math.min(127, Math.round(Math.min(1, vel) * 127)));
        const start = n.start_beat + r * every;
        for (const p of pitches) {
          const m0 = parsePitch(p);
          if (m0 === null) continue;
          const m = isDrum ? m0 : m0 + tr.transpose;
          if (m < 0 || m > 127) continue;
          const t0 = q(W(start));
          const t1 = Math.max(t0 + 1, q(W(start + dur)));
          ev.push({ tick: t0, order: 2, bytes: [0x90 | ch, m, v] });
          ev.push({ tick: t1, order: 0, bytes: [0x80 | ch, m, 0] });
          noteCount++;
        }
      }
    }
    if (tr.instrument === "piano" && pedals.length && (late || !pedalChannels.has(ch))) {
      pedalChannels.add(ch);
      const end = late && span ? Math.min(q(pedalEnd), q(span.b)) : q(pedalEnd);
      const active = new Set<number>();
      for (const p of pedals) {
        const tick = Math.max(setup, q(p.beat));
        if (tick >= end) continue;
        const cc = controllers[p.kind];
        ev.push({ tick, order: 1, bytes: [0xb0 | ch, cc, Math.round(127 * p.value)] });
        if (p.value > 0) active.add(cc);
        else active.delete(cc);
      }
      for (const cc of active) ev.push({ tick: end, order: 1, bytes: [0xb0 | ch, cc, 0] });
    }
    chunks.push(chunk(ev));
  });

  const header = [...text("MThd"), ...u32(6), ...u16(1), ...u16(chunks.length), ...u16(MIDI_PPQ)];
  const all = [header, ...chunks];
  const len = all.reduce((s, c) => s + c.length, 0);
  const bytes = new Uint8Array(len);
  let o = 0;
  for (const c of all) {
    bytes.set(c, o);
    o += c.length;
  }
  return { bytes, tracks: chunks.length, notes: noteCount, warnings };
}
