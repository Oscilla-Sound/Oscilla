/**
 * Render-free score check: how dense the arrangement is, bar by bar, plus notes worth a second look.
 * Everything here is information, not pass/fail: a "suspect" can be exactly what the music wants.
 *
 * Density comes from the exact written lengths. The figures quoted in guides/moods/*.md were measured with this
 * code: re-measure them if the counting rules change.
 * What the ear judges by time (fast notes, held layers, clashes) is counted in seconds, so the numbers mean the
 * same at 60 and 200 bpm and in 3/4 and 12/8. `max_busy` is per bar, the unit the guides' targets use.
 */
import { statfsSync } from "node:fs";
import { INSTRUMENTS, parseScore } from "./engine/index.js";
import { midiToName, parsePitch } from "./engine/pitch.js";
import { singerRange, TempoMap, TONGUE_REACH, TONGUED } from "./engine/renderer.js";
import type { RenderAuditReport } from "./engine/audit.js";
import { styleRenderer } from "./engine/styles.js";
import type { InstrumentDef } from "./engine/types.js";
import { cacheSetting, storeBudget } from "./engine/voiceCache.js";

/** instruments that keep sounding after the written end of a note */
const RINGING = new Set(["harp", "piano", "bell", "acoustic_guitar", "electric_guitar", "bass_guitar", "gayageum", "geomungo", "koto", "shamisen", "timpani", "xylophone"]);
const BUSY_ONSETS = 4; // onsets in one bar that make a track "busy"
const FAST_PER_SEC = 3; // onsets per second (over a bar) that make a pitched track "fast"
const SUSTAINED_MIN_SEC = 0.35; // a held layer lasts a beat or more, and at least this long
const CLASH_MIN_SEC = 0.3; // shorter overlaps are passing notes
/**
 * Winds and brass: seconds of playing without a rest after which a line is listed as having no breath (general guidance,
 * not measured: the oboe uses the least air, low brass and the shakuhachi the most). A rest counts as a breath from
 * TONGUE_REACH s, as in the renderer.
 */
const BREATH_MAX_SEC: Record<string, number> = { flute: 12, clarinet: 16, oboe: 20, trumpet: 12, french_horn: 12, trombone: 10, taepyeongso: 12, shakuhachi: 10 };
const MAX_LISTED = 20;
/**
 * Size of the notes a render keeps for the next one (model style only, see voiceCache.ts): 32-bit samples. A plucked or
 * struck note is stored until it has rung out, however short it is written: RINGS_SEC in all. The others are stored for
 * their written length and a tail. Measured on this engine, the mean over each range; good enough for a warning.
 */
const RINGS_SEC: Record<string, number> = { harp: 7.8, bass_guitar: 6, electric_guitar: 5.4, timpani: 4.3, acoustic_guitar: 3.9, koto: 2.3, geomungo: 2, gayageum: 1.8, taiko: 1.5, shamisen: 1.2, pizzicato: 1.1, drum_kit: 1.1, janggu: 0.8, tsuzumi: 0.8, japanese_perc: 0.5 };
const TAIL_SEC: Record<string, number> = { bell: 2.9, piano: 0.7, xylophone: 0.6, choir: 0.6, contrabass: 0.6, cello: 0.5, string_section: 0.4, violin: 0.35 };
const TAIL_OTHER_SEC = 0.25;
/**
 * How long an undamped `model` note stays loud whatever its written length: seconds from the attack to 15 dB under the
 * peak, at C2, C3 … C6 (measured on this engine, a 0.25 s note at velocity 0.7). Only the instruments that ring long
 * enough to sound into the next chord.
 */
const LOUD_SEC: Record<string, number[]> = { harp: [1.4, 1.4, 1, 0.7, 0.5], bell: [2.6, 1.9, 1.4, 1, 0.8], electric_guitar: [1.7, 1.3, 0.9, 0.7, 0.4], acoustic_guitar: [1, 0.6, 0.5, 0.3, 0.2] };
const loudSec = (name: string, midi: number) => {
  const t = LOUD_SEC[name];
  const x = Math.max(0, Math.min(t.length - 1, (midi - 36) / 12));
  const i = Math.min(t.length - 2, Math.floor(x));
  return t[i] + (t[i + 1] - t[i]) * (x - i);
};
const DAMPED = new Set(["choke", "staccato"]);
const RING_CLASH_SEC = 0.5; // shorter is normal harp playing (tried on 109 scores)
/**
 * Bowed groups in short `staccato`: how much quieter than the same notes written plain (`model`, measured: the mean over
 * C3–G5 at 0.1–0.15 s). From STACCATO_SEC on the difference is small.
 */
const STACCATO_DB: Record<string, number> = { string_section: 6, cello: 4 };
const STACCATO_SEC = 0.2;
const STACCATO_NOTES = 8; // fewer in a track are an effect, not a part that goes missing
const SILENCE_MAX_SEC = 2.5; // the whole ensemble silent for longer sounds like the end, or like a mistake (design value)
const STEREO = new Set(["string_section", "pizzicato", "choir"]);
const BYTES_PER_SEC = 44100 * 4;
const GB = 2 ** 30;
const EPS = 1e-6;

interface Hit {
  track: number;
  /** index in track.notes, and which repetition */
  note: number;
  rep: number;
  midis: number[];
  start: number;
  end: number;
  tag?: unknown;
  art?: string;
}

export interface SuspectList<T> {
  total: number;
  /** at most 20 , in score order (clashes: likely seventh chords last) */
  items: T[];
}

const r1 = (x: number) => Math.round(x * 10) / 10;
const r3 = (x: number) => Math.round(x * 1000) / 1000;

/** Overlapping [start, end] spans merged into separate ones, in order. */
function union(spans: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  for (const [a, b] of [...spans].sort((x, y) => x[0] - y[0])) {
    const last = out[out.length - 1];
    if (last && a <= last[1] + EPS) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}
const within = (spans: [number, number][], a: number, b: number) => spans.reduce((sum, [x, y]) => sum + Math.max(0, Math.min(y, b) - Math.max(x, a)), 0);

/** [1,2,3,7] → "1-3, 7" */
function ranges(bars: Iterable<number>): string {
  const s = [...new Set(bars)].sort((a, b) => a - b);
  const out: string[] = [];
  for (let i = 0; i < s.length; i++) {
    let j = i;
    while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
    out.push(i === j ? `${s[i]}` : `${s[i]}-${s[j]}`);
    i = j;
  }
  return out.join(", ");
}

export function checkScore(input: unknown, opts: { section_bars?: number; max_listed?: number } = {}) {
  const list = <T>(items: T[]): SuspectList<T> => ({ total: items.length, items: items.slice(0, opts.max_listed ?? MAX_LISTED) });
  const score = parseScore(input);
  const sectionBars = opts.section_bars ?? 8;
  if (!Number.isInteger(sectionBars) || sectionBars < 1) throw new Error("section_bars must be a whole number, 1 or more.");
  const beatsPerBar = Math.max(1, Number(score.time_signature.split("/")[0]));
  const barOf = (beat: number) => Math.floor(beat / beatsPerBar + EPS) + 1;
  const defs = score.tracks.map((t) => INSTRUMENTS[t.instrument] as InstrumentDef);
  const label = (ti: number) => `${ti} (${score.tracks[ti].name ?? score.tracks[ti].instrument})`;

  // ---- sounding notes: repeats expanded, transpose applied, rests dropped ----
  let musicalEnd = 0;
  const hits: Hit[][] = score.tracks.map((tr, track) => {
    const out: Hit[] = [];
    const shift = defs[track].unpitched ? 0 : tr.transpose;
    for (let rep = 0; rep < (tr.repeat?.times ?? 1); rep++) {
      tr.notes.forEach((n, note) => {
        const start = n.start_beat + rep * (tr.repeat?.every_beats ?? 0);
        const end = start + n.duration_beats;
        musicalEnd = Math.max(musicalEnd, end);
        const midis = (Array.isArray(n.pitch) ? n.pitch : [n.pitch]).map(parsePitch).filter((m): m is number => m !== null).map((m) => m + shift);
        if (midis.length) out.push({ track, note, rep, midis, start, end, tag: n.bar, art: n.articulation });
      });
    }
    return out;
  });
  let length = score.length_beats ?? musicalEnd;
  if (score.loop && score.length_beats === undefined) length = Math.ceil(musicalEnd / beatsPerBar - 1e-9) * beatsPerBar;
  if (length <= 0) length = beatsPerBar;
  const bars = Math.max(1, Math.ceil(length / beatsPerBar - 1e-9));
  const tempo = new TempoMap(score.bpm, score.tempo_changes ?? []);
  const secs = (a: number, b: number) => tempo.sec(b) - tempo.sec(a);
  const barSec = Array.from({ length: bars }, (_, b) => secs(b * beatsPerBar, (b + 1) * beatsPerBar));

  // ---- density ----
  const spans: [number, number][][] = []; // per track: when it sounds
  const busy = new Uint16Array(bars); // busy tracks in each bar
  const fast = new Uint16Array(bars); // pitched tracks playing fast notes in each bar
  const bands = { low: new Uint16Array(bars), mid: new Uint16Array(bars), high: new Uint16Array(bars) };
  const tracks = score.tracks.map((tr, ti) => {
    const own: [number, number][] = [];
    const onsets = new Uint16Array(bars);
    const sustained = { low: new Uint8Array(bars), mid: new Uint8Array(bars), high: new Uint8Array(bars) };
    const sounding = new Uint8Array(bars);
    let lo = Infinity;
    let hi = -Infinity;
    let count = 0;
    for (const h of hits[ti]) {
      for (const m of h.midis) {
        lo = Math.min(lo, m);
        hi = Math.max(hi, m);
      }
      if (h.start >= length - EPS) continue; // reported below; not part of the piece
      count++;
      own.push([h.start, Math.min(length, h.end)]);
      const b = barOf(h.start) - 1;
      onsets[b]++;
      for (let k = b; k < bars && k * beatsPerBar < h.end - EPS; k++) sounding[k] = 1;
      if (h.end - h.start >= 1 - EPS && secs(h.start, h.end) >= SUSTAINED_MIN_SEC && !defs[ti].unpitched) for (const m of h.midis) sustained[m < 48 ? "low" : m < 72 ? "mid" : "high"][b] = 1;
    }
    spans.push(union(own));
    const rests: number[] = [];
    for (let b = 0; b < bars; b++) {
      if (onsets[b] >= BUSY_ONSETS) busy[b]++;
      if (!defs[ti].unpitched && onsets[b] / barSec[b] >= FAST_PER_SEC) fast[b]++;
      for (const k of ["low", "mid", "high"] as const) bands[k][b] += sustained[k][b];
      if (!sounding[b]) rests.push(b + 1);
    }
    return {
      track: ti,
      name: tr.name ?? tr.instrument,
      instrument: tr.instrument,
      notes_per_bar: r1(count / bars),
      sounding_pct: Math.round((within(spans[ti], 0, length) / length) * 100),
      rest_bars: ranges(rests) || "none",
      range: defs[ti].unpitched || lo > hi ? null : `${midiToName(lo)}–${midiToName(hi)}`,
      ...(RINGING.has(tr.instrument) ? { rings_longer: true } : {}),
    };
  });
  const sections = [];
  for (let b0 = 0; b0 < bars; b0 += sectionBars) {
    const b1 = Math.min(bars, b0 + sectionBars);
    const [from, to] = [b0 * beatsPerBar, Math.min(length, b1 * beatsPerBar)];
    const top = (a: Uint16Array) => Math.max(...a.subarray(b0, b1));
    sections.push({
      bars: `${b0 + 1}-${b1}`,
      avg_active: r1(spans.reduce((a, x) => a + within(x, from, to), 0) / (to - from)),
      max_busy: top(busy),
      max_fast: top(fast),
      max_sustained: { "low(<C3)": top(bands.low), "mid(C3-C5)": top(bands.mid), "high(>=C5)": top(bands.high) },
    });
  }

  // ---- suspects ----
  // clashes: a minor 2nd or minor 9th held together; notes written as one chord are taken as meant.
  // One entry per pair of note names and bar, however many tracks double it.
  const flat = hits.flatMap((hs) => hs.filter((h) => !defs[h.track].unpitched && h.start < length - EPS)).sort((a, b) => a.start - b.start);
  const clashes = new Map<string, { low: number; bar: number; tracks: Set<number>; longest: number; maj7: boolean }>();
  let open: Hit[] = [];
  for (let i = 0; i < flat.length; i++) {
    const h = flat[i];
    open = open.filter((o) => o.end > h.start + EPS);
    for (const o of open) {
      const end = Math.min(o.end, h.end, length);
      const overlap = secs(h.start, end);
      if (overlap < CLASH_MIN_SEC - EPS) continue;
      for (const x of o.midis) {
        for (const y of h.midis) {
          const d = Math.abs(x - y);
          if (d !== 1 && d !== 13) continue;
          const low = Math.min(x, y) % 12;
          const root = (low + 1) % 12; // B under C: the seventh of a chord on C, if its third and fifth sound too
          const chord = new Set<number>();
          for (const k of open) if (k.end > h.start + EPS) for (const m of k.midis) chord.add(m % 12);
          for (let j = i; j < flat.length && flat[j].start < end - EPS; j++) for (const m of flat[j].midis) chord.add(m % 12);
          const maj7 = (chord.has((root + 4) % 12) || chord.has((root + 3) % 12)) && chord.has((root + 7) % 12);
          const key = `${barOf(h.start)}|${low}|${maj7}`;
          const c = clashes.get(key) ?? { low, bar: barOf(h.start), tracks: new Set<number>(), longest: 0, maj7 };
          c.tracks.add(o.track).add(h.track);
          c.longest = Math.max(c.longest, overlap);
          clashes.set(key, c);
        }
      }
    }
    open.push(h);
  }
  const pc = (m: number) => midiToName(60 + (m % 12)).replace(/\d/, "");

  const modelled = (ti: number) => ["model", "real"].includes(score.tracks[ti].style ?? score.style);

  // a harp, bell or guitar note that is over on paper but still loud when another track holds a note a semitone away (the
  // overlaps as written are clashes, above; steps within the instrument's own line are its natural sound). One entry per
  // pair of note names.
  const ringing = new Map<string, { notes: [string, string]; bars: Set<number>; tracks: Set<number>; longest: number }>();
  let rung: { h: Hit; midi: number; until: number }[] = [];
  for (const h of flat) {
    const at = secs(0, h.start);
    rung = rung.filter((r) => r.until > at && !(r.h.track === h.track && h.midis.includes(r.midi))); // the same string again
    const held = secs(h.start, Math.min(h.end, length));
    if (held >= RING_CLASH_SEC - EPS) {
      for (const r of rung) {
        const overlap = Math.min(r.until - at, held);
        if (r.h.track === h.track || r.h.end > h.start + EPS || overlap < RING_CLASH_SEC - EPS) continue;
        for (const m of h.midis) {
          const d = Math.abs(m - r.midi);
          if (d !== 1 && d !== 13) continue;
          const key = `${r.midi % 12}|${m % 12}|${r.h.track}`;
          const c = ringing.get(key) ?? { notes: [pc(r.midi), pc(m)] as [string, string], bars: new Set<number>(), tracks: new Set([r.h.track]), longest: 0 };
          c.bars.add(barOf(h.start));
          c.tracks.add(h.track);
          c.longest = Math.max(c.longest, overlap);
          ringing.set(key, c);
        }
      }
    }
    if (modelled(h.track) && score.tracks[h.track].instrument in LOUD_SEC && !DAMPED.has(h.art ?? "")) for (const m of h.midis) rung.push({ h, midi: m, until: at + loudSec(score.tracks[h.track].instrument, m) });
  }

  // the whole ensemble silent inside the piece, counted from where the last ringing note has faded
  const silences: { bar: number; from_beat: number; seconds: number }[] = [];
  {
    const sound = hits.flat().filter((h) => h.start < length - EPS).map((h): [number, number] => {
      const name = score.tracks[h.track].instrument;
      const a = secs(0, h.start);
      return [a, Math.max(secs(0, h.end), modelled(h.track) && name in LOUD_SEC && !DAMPED.has(h.art ?? "") ? a + loudSec(name, h.midis[0]) : 0)];
    });
    const own = union(sound);
    for (let i = 1; i < own.length; i++) {
      const gap = own[i][0] - own[i - 1][1];
      if (gap <= SILENCE_MAX_SEC + EPS) continue;
      const last = Math.max(...hits.flat().filter((h) => secs(0, h.start) < own[i][0] - EPS).map((h) => h.end));
      silences.push({ bar: barOf(last), from_beat: r3(last), seconds: r1(gap) });
    }
  }

  // short staccato that the string section or the cellos play much more softly than plain notes
  const quietStaccato: { track: string; bars: string; notes: number; db_quieter: number }[] = [];
  for (const [ti, hs] of hits.entries()) {
    const db = STACCATO_DB[score.tracks[ti].instrument];
    if (!db || !modelled(ti)) continue;
    const short = hs.filter((h) => h.art === "staccato" && h.start < length - EPS && secs(h.start, h.end) < STACCATO_SEC - EPS);
    if (short.length >= STACCATO_NOTES) quietStaccato.push({ track: label(ti), bars: ranges(short.map((h) => barOf(h.start))), notes: short.length, db_quieter: db });
  }

  const outOfRange = [];
  const pastEnd = [];
  const barTags = [];
  for (const [ti, hs] of hits.entries()) {
    const range = singerRange(score.tracks[ti]) ?? defs[ti].range;
    const [lo, hi] = range.map((p) => parsePitch(p)!);
    const off = new Map<number, Set<number>>();
    for (const h of hs) {
      if (!defs[ti].unpitched) for (const m of h.midis) if (m < lo || m > hi) (off.get(m) ?? off.set(m, new Set()).get(m)!).add(barOf(h.start));
      if (h.end > length + EPS) pastEnd.push({ track: label(ti), bar: barOf(h.start), start_beat: r3(h.start), end_beat: r3(h.end), ...(h.start >= length - EPS ? { starts_after_end: true } : {}) });
      // the tag describes the note as written, so only the first repetition is compared
      if (h.rep === 0 && h.tag !== undefined && h.tag !== null && Number(h.tag) !== barOf(h.start)) {
        barTags.push({ track: label(ti), note_index: h.note, bar_tag: h.tag, start_beat: r3(h.start), actual_bar: barOf(h.start) });
      }
    }
    for (const [m, at] of [...off].sort((a, b) => a[0] - b[0])) {
      outOfRange.push({ track: label(ti), pitch: midiToName(m), semitones_outside: m < lo ? m - lo : m - hi, recommended: `${range[0]}–${range[1]}`, bars: ranges(at) });
    }
  }

  // winds and brass without a place to breathe (model style: only there the player's breath is played)
  const noBreath: { track: string; bars: string; seconds: number; breathe_within_sec: number }[] = [];
  for (const [ti, own] of spans.entries()) {
    const tr = score.tracks[ti];
    const max = TONGUED[tr.instrument] === undefined || !["model", "real"].includes(tr.style ?? score.style) ? undefined : BREATH_MAX_SEC[tr.instrument] ?? 12;
    if (max === undefined) continue;
    for (let i = 0; i < own.length; i++) {
      const from = own[i][0];
      while (i + 1 < own.length && secs(own[i][1], own[i + 1][0]) < TONGUE_REACH - EPS) i++;
      const sec = secs(from, own[i][1]);
      if (sec > max + EPS) noBreath.push({ track: label(ti), bars: `${barOf(from)}-${Math.max(barOf(from), Math.ceil(own[i][1] / beatsPerBar - EPS))}`, seconds: r1(sec), breathe_within_sec: max });
    }
  }

  // ---- does everything a render keeps for the next one fit? (if not, a small edit renders much of the piece again) ----
  const noteCache = () => {
    const { off, dir } = cacheSetting();
    if (off) return undefined;
    const size = score.tracks.map((tr, ti) => {
      const asked = tr.style ?? score.style;
      if ((asked !== "model" && asked !== "real") || !styleRenderer(defs[ti], "model")) return 0;
      const name = tr.instrument;
      const sec = hits[ti].reduce((sum, h) => sum + h.midis.length * Math.max(RINGS_SEC[name] ?? 0, secs(h.start, h.end) + (name in RINGS_SEC ? 0 : TAIL_SEC[name] ?? TAIL_OTHER_SEC)), 0);
      return sec * BYTES_PER_SEC * (STEREO.has(name) ? 2 : 1);
    });
    const total = size.reduce((a, b) => a + b, 0);
    const keeps = storeBudget(dir);
    if (total <= keeps) return undefined;
    let room = 0; // a render never stores more than a quarter of the free disk
    try {
      const d = statfsSync(dir);
      room = (d.bavail * d.bsize) / 4;
    } catch {
      // unknown: don't suggest it
    }
    const needMb = (Math.ceil(total / 0.8 / GB) + 1) * 1024;
    const gb = (x: number) => Math.round((x / GB) * 10) / 10;
    return {
      estimated_gb: gb(total),
      kept_gb: gb(keeps),
      largest: size.map((b, ti) => ({ track: label(ti), pct: Math.round((100 * b) / total) })).sort((a, b) => b.pct - a.pct).slice(0, 3).filter((x) => x.pct >= 10),
      advice:
        "The sound is not affected. The rendered notes of this piece are larger than the note cache keeps, so after a small edit much of it renders again. " +
        (room > total
          ? `A larger cache would hold them (OSCILLA_CACHE_MB=${needMb}), but it may then use up to ${needMb / 1024} GB of the disk: leave it as it is unless the user agrees.`
          : "The disk has too little free space for a larger cache: leave it as it is."),
    };
  };
  const cache = noteCache();

  return {
    note: "Information, not pass/fail. Lengths are as written (instruments with rings_longer sound on after that). Compare the sections with the density targets of your mood guide. A suspect may be intended: look at it, don't fix it automatically.",
    bars,
    beats_per_bar: beatsPerBar,
    length_beats: r3(length),
    ensemble_silent_pct: r1((1 - within(union(spans.flat()), 0, length) / length) * 100),
    tracks,
    sections,
    suspects: {
      semitone_clashes: list(
        [...clashes.values()]
          .sort((a, b) => Number(a.maj7) - Number(b.maj7) || a.bar - b.bar)
          .map((c) => ({ notes: [pc(c.low), pc(c.low + 1)], bar: c.bar, longest_sec: r1(c.longest), tracks: [...c.tracks].sort((a, b) => a - b).map(label), ...(c.maj7 ? { likely_seventh_chord: true } : {}) })),
      ),
      out_of_range: list(outOfRange),
      no_breath: list(noBreath),
      ringing_into_chord: list([...ringing.values()].map((c) => ({ notes: c.notes, bars: ranges(c.bars), longest_sec: r1(c.longest), tracks: [...c.tracks].map(label) }))),
      long_silences: list(silences),
      quiet_staccato: list(quietStaccato),
      past_length: list(pastEnd),
      bar_tag_mismatches: list(barTags),
    },
    ...(cache ? { note_cache: cache } : {}),
  };
}

export type ScoreCheck = ReturnType<typeof checkScore>;

const BRIEF_LISTED = 3; // suspects named per kind after a render

/**
 * What a render says about its score: the suspects only, a few of each kind, so that they are seen even if check_score
 * was never called. It comes after the sound and never stops it. `style` as given to the render (it can change the ranges).
 */
export function briefCheck(input: unknown, style?: "chip" | "retro" | "real" | "model") {
  const score = parseScore(input);
  const c = checkScore(style ? { ...score, style, tracks: score.tracks.map((t) => ({ ...t, style: undefined })) } : score, { max_listed: BRIEF_LISTED });
  const found = Object.fromEntries(Object.entries(c.suspects).filter(([, l]) => l.total > 0)) as Partial<ScoreCheck["suspects"]>;
  const total = Object.values(found).reduce((sum, l) => sum + l.total, 0);
  return {
    note: total
      ? `Notes worth a look, at most ${BRIEF_LISTED} of each kind (check_score lists more). They may be intended: look at them, don't fix them automatically.`
      : "No suspects found in the score.",
    ...found,
    ...(c.note_cache ? { note_cache: c.note_cache } : {}),
  };
}

/** The suspects as titled lines. The whole report (`full`) also names the kinds with none, and the length of the piece. */
function suspectLines(s: Partial<ScoreCheck["suspects"]>, full?: { length_beats: number }): string[] {
  const out: string[] = [];
  const group = <T>(title: string, l: SuspectList<T> | undefined, line: (x: T) => string) => {
    if (!l?.total) return void (full && out.push(`${title}: none`));
    out.push(`${title}: ${l.total}`, ...l.items.map((x) => `  ${line(x)}`));
    if (l.total > l.items.length) out.push(`  … ${l.total - l.items.length} more`);
  };
  group("semitone clashes", s.semitone_clashes, (x) => `${x.notes.join(" / ")} · bar ${x.bar} · track ${x.tracks.join(", ")} · up to ${x.longest_sec} s${x.likely_seventh_chord ? " · probably a seventh chord" : ""}`);
  group("outside the recommended range", s.out_of_range, (x) => `bar ${x.bars}: ${x.pitch} · track ${x.track} · ${Math.abs(x.semitones_outside)} semitone(s) ${x.semitones_outside < 0 ? "below" : "above"} ${x.recommended}`);
  group("winds without a breath", s.no_breath, (x) => `bars ${x.bars}: ${x.seconds} s without a rest · track ${x.track} · leave a rest (${TONGUE_REACH} s or more) at the phrase ends, at least every ${x.breathe_within_sec} s`);
  group("ringing on into the next chord", s.ringing_into_chord, (x) => `${x.notes[0]} rings into ${x.notes[1]} · bar ${x.bars} · track ${x.tracks.join(", ")} · up to ${x.longest_sec} s · "articulation": "choke" stops it at the written end`);
  group("long silences", s.long_silences, (x) => `bar ${x.bar}: nothing plays for ${x.seconds} s from beat ${x.from_beat}`);
  group("short staccato that comes out quiet", s.quiet_staccato, (x) => `bars ${x.bars}: ${x.notes} notes, about ${x.db_quieter} dB quieter than plain notes · track ${x.track} · short plain notes or accents are louder`);
  group("past the end of the piece", s.past_length, (x) => `bar ${x.bar}: beats ${x.start_beat}–${x.end_beat}${full ? ` (length ${full.length_beats})` : ""} · track ${x.track}${x.starts_after_end ? " · starts after the end" : ""}`);
  group("bar tag ≠ start_beat", s.bar_tag_mismatches, (x) => `tag ${x.bar_tag}, but start_beat ${x.start_beat} is in bar ${x.actual_bar} · track ${x.track}, note ${x.note_index}`);
  return out;
}

const cacheLines = (m: ScoreCheck["note_cache"]) =>
  m ? [`Slow edits: about ${m.estimated_gb} GB of rendered notes, the cache keeps ${m.kept_gb} GB (${m.largest.map((x) => `${x.track} ${x.pct}%`).join(", ")})`, `  ${m.advice}`] : [];

/** briefCheck for the CLI; `file` for the command that shows everything. */
export function formatBrief(b: ReturnType<typeof briefCheck>, file: string): string {
  const { note: _, note_cache, ...found } = b;
  const lines = suspectLines(found);
  return [
    ...(lines.length ? ["Score check: worth a look (may be intended)", ...lines.map((l) => `  ${l}`), `  the whole check: oscilla check ${/^[\w./~-]+$/.test(file) ? file : JSON.stringify(file)}`] : ["Score check: no suspects"]),
    ...cacheLines(note_cache),
  ].map((l) => `  ${l}`).join("\n");
}

/** Plain-text report for the CLI. */
export function formatCheck(c: ScoreCheck): string {
  const out = [`${c.bars} bars · ${c.beats_per_bar} beats/bar · ${c.tracks.length} tracks · whole ensemble silent ${c.ensemble_silent_pct.toFixed(1)}%`, ""];
  const table = (rows: string[][]) => {
    const w = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)));
    for (const r of rows) out.push(r.map((x, i) => x.padEnd(w[i])).join("  ").trimEnd());
    out.push("");
  };
  table([
    ["track", "instrument", "notes/bar", "sounding", "range", "rest bars"],
    ...c.tracks.map((t) => [t.name, t.instrument, t.notes_per_bar.toFixed(1), `${t.sounding_pct}%${t.rings_longer ? " (rings longer)" : ""}`, t.range ?? "-", t.rest_bars]),
  ]);
  table([
    ["bars", "avg active", "max busy", "max fast", "max sustained per band"],
    ...c.sections.map((s) => [s.bars, s.avg_active.toFixed(1), `${s.max_busy}`, `${s.max_fast}`, Object.entries(s.max_sustained).map(([k, v]) => `${k} ${v}`).join(", ")]),
  ]);
  out.push("Worth a look (may be intended):", ...suspectLines(c.suspects, c));
  if (c.note_cache) out.push("", ...cacheLines(c.note_cache));
  return out.join("\n");
}

/** Plain-text version of a render's audio_check for the CLI. */
export function formatAudit(a: RenderAuditReport): string {
  const out = ["", "How it sounds (measured; information, not pass/fail)"];
  out.push(`  loudness ${a.loudness_lufs} LUFS · per section: ${a.sections.map((s) => `${s.bars}: ${s.loudness_lufs}`).join(", ")}`);
  out.push(`  tonal balance: ${Object.entries(a.tonal_balance_pct).map(([k, v]) => `${k} ${v}%`).join(", ")} · lost in mono ${a.mono_loss_db} dB`);
  if (a.loop_seam) out.push(`  loop seam: ${a.loop_seam.click ? "possible click" : "no click"}, level step ${a.loop_seam.level_step_db} dB ${a.loop_seam.level_step_unusual ? "(unusual" : "(normal"} for this piece; other barlines ${a.loop_seam.other_barlines_db ?? "-"})`);
  for (const g of a.silent_gaps) out.push(`  silent for ${g.seconds} s in bar ${g.bar} (${g.from_sec} s)`);
  out.push("  tracks (heard = share of its playing time it stands out; low is normal for all but the melody):");
  for (const t of a.tracks) {
    out.push(`    ${t.name}: heard ${t.heard_pct}%, ${t.share_db ?? "-"} dB of the whole`);
    for (const c of t.covered_in ?? []) out.push(`      bars ${c.bars}: ${c.heard_pct}%, covered by ${c.covered_by.join(", ")}`);
  }
  out.push(`  pitch: ${a.notes.pitch_checked} notes checked, ${a.notes.off_pitch.total || "none"} off`);
  for (const o of a.notes.off_pitch.items) out.push(`    track ${o.track} ${o.pitch}: ${o.cents} cents, bar ${o.bars.join(", ")}`);
  out.push(`  sounding an octave up: ${a.notes.octave_up.total || "none"}`);
  for (const o of a.notes.octave_up.items) out.push(`    track ${o.track} ${o.pitch}: its octave drowns the note, bar ${o.bars.join(", ")}`);
  out.push(`  barely sounding: ${a.notes.barely_sounding.total || "none"}`);
  for (const w of a.notes.barely_sounding.items) out.push(`    track ${w.track} ${w.pitch}, bar ${w.bar}: ${w.db_below_usual === null ? "silent" : `${w.db_below_usual} dB under its usual level`}`);
  return out.join("\n");
}
