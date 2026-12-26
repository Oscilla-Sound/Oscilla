/**
 * Score → ABC notation (read-only sheet music).
 *
 * Notes are quantized to a quarter-beat grid, grouped into chords and up to two
 * voices per staff, split at barlines with ties, and spelled for an inferred key.
 * Keyboard and harp parts get a grand staff, drum_kit a percussion staff, the
 * contrabass is written an octave up as usual. Dynamics become marks + hairpins,
 * tempo changes become [Q:] fields with accel./rit. text.
 * The output renders with any ABC renderer (the site uses abcjs).
 */
import type { Score } from "../schema.js";
import { parsePitch } from "./pitch.js";
import { isKit, JP_STROKES } from "./voices/jp_strokes.js";

const GRID = 4; // units per beat
const LETTERS = "CDEFGAB";
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
const MAJOR = ["Gb", "Db", "Ab", "Eb", "Bb", "F", "C", "G", "D", "A", "E", "B", "F#"];
const MINOR = ["Ebm", "Bbm", "Fm", "Cm", "Gm", "Dm", "Am", "Em", "Bm", "F#m", "C#m", "G#m", "D#m"];
const SHARP_ORDER = "FCGDAEB";
const FLAT_ORDER = "BEADGCF";
const DYN: Record<string, number> = { ppp: 0.15, pp: 0.25, p: 0.38, mp: 0.5, mf: 0.65, f: 0.8, ff: 0.92, fff: 1 };
const GRAND = new Set(["piano", "harp", "organ", "fm_ep"]);
/** plucked / struck: a note's written value runs to the next onset when the gap is short (let ring) */
const DECAYING = new Set(["piano", "harp", "fm_ep", "pizzicato", "xylophone", "bell", "timpani", "acoustic_guitar", "electric_guitar", "bass_guitar", "gayageum", "geomungo", "koto", "shamisen"]);

/** Display names for parts. */
export const PART_NAMES: Record<string, string> = {
  piano: "Piano",
  fm_ep: "Electric Piano",
  harp: "Harp",
  organ: "Organ",
  violin: "Violin",
  cello: "Cello",
  contrabass: "Contrabass",
  string_section: "Strings",
  pizzicato: "Strings pizz.",
  pad_strings: "String Pad",
  choir: "Choir",
  trumpet: "Trumpet",
  trombone: "Trombone",
  french_horn: "Horn",
  synth_brass: "Synth Brass",
  oboe: "Oboe",
  clarinet: "Clarinet",
  flute: "Flute",
  timpani: "Timpani",
  xylophone: "Xylophone",
  bell: "Bells",
  drum_kit: "Drums",
  lead_8bit: "8-bit Lead",
  bass_synth: "Synth Bass",
  supersaw: "Supersaw",
  synth_pluck: "Synth Pluck",
  bass_808: "808 Bass",
  wobble_bass: "Wobble Bass",
  drum_machine: "Drum Machine",
  transition_fx: "Transition FX",
  acoustic_guitar: "Acoustic Guitar",
  electric_guitar: "Electric Guitar",
  bass_guitar: "Bass Guitar",
  gayageum: "Gayageum",
  geomungo: "Geomungo",
  taepyeongso: "Taepyeongso",
  janggu: "Janggu",
  koto: "Koto",
  shamisen: "Shamisen",
  taiko: "Taiko",
  tsuzumi: "Tsuzumi",
  japanese_perc: "Japanese Percussion",
  shakuhachi: "Shakuhachi",
  voice: "Voice",
};

/** drum MIDI note → [staff note, x notehead] on a percussion staff */
const DRUM_STAFF: Record<number, [string, boolean]> = {
  35: ["F", false],
  36: ["F", false],
  37: ["c", true],
  38: ["c", false],
  39: ["c", true],
  40: ["c", false],
  41: ["A", false],
  43: ["B", false],
  44: ["D", true],
  45: ["d", false],
  46: ["g", true],
  47: ["d", false],
  48: ["e", false],
  49: ["a", true],
  50: ["e", false],
  51: ["f", true],
  42: ["g", true],
};

// ---------------------------------------------------------------------------
// key + spelling
// ---------------------------------------------------------------------------

interface Key {
  fifths: number;
  minor: boolean;
  name: string;
  tonicPc: number; // major tonic
  tonicLetter: number;
  sig: Map<string, number>;
}

function makeKey(fifths: number, minor: boolean): Key {
  const major = MAJOR[fifths + 6];
  const sig = new Map<string, number>();
  for (let i = 0; i < Math.abs(fifths); i++) sig.set(fifths > 0 ? SHARP_ORDER[i] : FLAT_ORDER[i], fifths > 0 ? 1 : -1);
  return {
    fifths,
    minor,
    name: minor ? MINOR[fifths + 6] : major,
    tonicPc: (((7 * fifths) % 12) + 12) % 12,
    tonicLetter: LETTERS.indexOf(major[0]),
    sig,
  };
}

/** Key with the most notes in its scale (duration-weighted); minor if its tonic/leading tone dominate. */
export function inferKey(score: Score): Key {
  const w = new Array(12).fill(0);
  for (const tr of score.tracks) {
    if (isKit(tr.instrument) || tr.instrument === "janggu" || JP_STROKES.has(tr.instrument)) continue;
    for (const n of tr.notes) for (const p of Array.isArray(n.pitch) ? n.pitch : [n.pitch]) {
      const m = parsePitch(p);
      if (m !== null) w[(((m + tr.transpose) % 12) + 12) % 12] += n.duration_beats;
    }
  }
  let best = 0;
  let bestW = -1;
  for (let k = -6; k <= 6; k++) {
    const t = (((7 * k) % 12) + 12) % 12;
    const sw = [0, 2, 4, 5, 7, 9, 11].reduce((s, o) => s + w[(t + o) % 12], 0) - (k === 0 ? 0 : 1e-6 * Math.abs(k));
    if (sw > bestW) {
      bestW = sw;
      best = k;
    }
  }
  const t = (((7 * best) % 12) + 12) % 12;
  const minorScore = w[(t + 9) % 12] + 0.5 * w[(t + 8) % 12] + 0.5 * w[(t + 4) % 12];
  const majorScore = w[t] + 0.5 * w[(t + 11) % 12] + 0.5 * w[(t + 7) % 12];
  return makeKey(best, minorScore > majorScore);
}

// offset from the major tonic → [scale degree, raise(+1)/lower(-1)/0]
const DEGREE: Record<number, number> = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6, 1: 0, 6: 3, 8: 4, 10: 6 };

interface Spelled {
  letter: number; // 0..6
  alter: number; // -2..2
  octave: number;
}

function spell(midi: number, key: Key): Spelled {
  const pc = ((midi % 12) + 12) % 12;
  const off = (pc - key.tonicPc + 12) % 12;
  // ♭3 of the major key, or ♯4 of its relative minor (G# in D minor)
  const deg = off === 3 ? (key.minor ? 1 : 2) : DEGREE[off];
  const letter = (key.tonicLetter + deg) % 7;
  let alter = pc - LETTER_PC[letter];
  if (alter > 6) alter -= 12;
  if (alter < -6) alter += 12;
  const octave = Math.floor((midi - alter) / 12) - 1;
  return { letter, alter, octave };
}

function abcPitch(sp: Spelled, accidental: string): string {
  let s = LETTERS[sp.letter];
  if (sp.octave >= 5) s = s.toLowerCase() + "'".repeat(sp.octave - 5);
  else s += ",".repeat(Math.max(0, 4 - sp.octave));
  return accidental + s;
}

const ACC: Record<number, string> = { [-2]: "__", [-1]: "_", 0: "=", 1: "^", 2: "^^" };

// ---------------------------------------------------------------------------
// part model
// ---------------------------------------------------------------------------

interface Item {
  s: number; // grid units
  e: number;
  midis: number[];
  art?: string;
}

interface Staff {
  clef: string;
  voices: Item[][];
}

interface Part {
  ti: number;
  name: string;
  instrument: string;
  drum: boolean;
  staves: Staff[];
  /** decorations for the first voice of the first staff, keyed by grid unit */
  decos: Map<number, string[]>;
  note?: string;
}

function addDeco(m: Map<number, string[]>, u: number, d: string) {
  m.set(u, [...(m.get(u) ?? []), d]);
}

function nearestMark(level: number | string): string {
  if (typeof level === "string") return level;
  let best = "mf";
  for (const [k, v] of Object.entries(DYN)) if (Math.abs(v - level) < Math.abs(DYN[best] - level)) best = k;
  return best;
}

/** plucked/struck parts: one voice of onsets; each value runs to the next onset (capped at a beat past its own end) */
function ringVoice(items: Item[]): Item[][] {
  const byStart = new Map<number, Item>();
  for (const it of items) {
    const g = byStart.get(it.s);
    if (g) {
      for (const m of it.midis) if (!g.midis.includes(m)) g.midis.push(m);
      g.e = Math.max(g.e, it.e);
      g.art ??= it.art;
    } else byStart.set(it.s, { ...it, midis: [...it.midis] });
  }
  const v = [...byStart.values()].sort((a, b) => a.s - b.s);
  for (let i = 0; i < v.length; i++) {
    v[i].midis.sort((a, b) => a - b);
    const next = i + 1 < v.length ? v[i + 1].s : Infinity;
    v[i].e = Math.min(next, next - v[i].e < GRID ? next : v[i].e);
  }
  return [v];
}

function buildVoices(items: Item[], maxVoices: number): Item[][] {
  // group equal (start, end) into chords
  const groups = new Map<string, Item>();
  for (const it of items) {
    const k = `${it.s}:${it.e}`;
    const g = groups.get(k);
    if (g) {
      for (const m of it.midis) if (!g.midis.includes(m)) g.midis.push(m);
      g.art ??= it.art;
    } else groups.set(k, { ...it, midis: [...it.midis] });
  }
  const sorted = [...groups.values()].sort((a, b) => a.s - b.s || b.e - a.e);
  const voices: Item[][] = [];
  const end = (v: Item[]) => (v.length ? v[v.length - 1].e : 0);
  for (const g of sorted) {
    g.midis.sort((a, b) => a - b);
    let v = voices.find((x) => end(x) <= g.s);
    if (!v && voices.length < maxVoices) voices.push((v = []));
    if (!v) {
      // same onset in some voice: merge into that chord (shorter value wins)
      const same = voices.find((x) => x[x.length - 1].s === g.s);
      if (same) {
        const last = same[same.length - 1];
        for (const m of g.midis) if (!last.midis.includes(m)) last.midis.push(m);
        last.midis.sort((a, b) => a - b);
        last.e = Math.min(last.e, g.e);
        continue;
      }
      // otherwise cut the voice that frees up first
      v = voices.reduce((a, b) => (end(a) <= end(b) ? a : b));
      v[v.length - 1].e = g.s;
    }
    v.push(g);
  }
  // voice 0 = the higher one
  const mean = (v: Item[]) => v.reduce((s, it) => s + it.midis[it.midis.length - 1], 0) / Math.max(1, v.length);
  return voices.sort((a, b) => mean(b) - mean(a));
}

function buildPart(score: Score, ti: number, beatsPerBar: number): Part {
  const tr = score.tracks[ti];
  const drum = isKit(tr.instrument) || tr.instrument === "janggu" || JP_STROKES.has(tr.instrument);
  const times = tr.repeat?.times ?? 1;
  const every = tr.repeat?.every_beats ?? 0;
  const shift = tr.instrument === "contrabass" ? 12 : 0; // written an octave above sounding
  const items: Item[] = [];
  for (let r = 0; r < times; r++)
    for (const n of tr.notes) {
      const ms: number[] = [];
      for (const p of Array.isArray(n.pitch) ? n.pitch : [n.pitch]) {
        const m = parsePitch(p);
        if (m !== null) ms.push(drum ? m : m + tr.transpose + shift);
      }
      if (!ms.length) continue;
      const st = n.start_beat + r * every;
      const s = Math.round(st * GRID);
      let e = Math.max(s + 1, Math.round((st + n.duration_beats) * GRID));
      if (drum) e = Math.min(e, s + GRID);
      items.push({ s, e, midis: ms, art: n.articulation });
    }
  const name = tr.name ?? PART_NAMES[tr.instrument] ?? tr.instrument;
  const staves: Staff[] = [];
  if (drum) staves.push({ clef: "perc", voices: buildVoices(items, 1) });
  else if (GRAND.has(tr.instrument)) {
    const hi: Item[] = [];
    const lo: Item[] = [];
    for (const it of items) {
      const a = it.midis.filter((m) => m >= 60);
      const b = it.midis.filter((m) => m < 60);
      if (a.length) hi.push({ ...it, midis: a });
      if (b.length) lo.push({ ...it, midis: b });
    }
    const vb = (x: Item[]) => (DECAYING.has(tr.instrument) ? ringVoice(x) : buildVoices(x, 2));
    staves.push({ clef: "treble", voices: vb(hi) });
    staves.push({ clef: "bass", voices: vb(lo) });
  } else {
    const all = items.flatMap((it) => it.midis).sort((a, b) => a - b);
    const med = all.length ? all[all.length >> 1] : 64;
    staves.push({ clef: med < 57 ? "bass" : "treble", voices: DECAYING.has(tr.instrument) ? ringVoice(items) : buildVoices(items, 2) });
  }
  for (const st of staves) if (!st.voices.length) st.voices.push([]);

  // dynamics → marks + hairpins, only where the part is playing
  const decos = new Map<number, string[]>();
  const pts = [...(tr.dynamics ?? [])].sort((a, b) => a.beat - b.beat);
  const playsIn = (a: number, b: number) => items.some((it) => it.s < b && it.e > a);
  let shown = "";
  for (let k = 0; k < pts.length; k++) {
    const u = Math.round(pts[k].beat * GRID);
    const mark = nearestMark(pts[k].level);
    const next = pts[k + 1];
    const nu = next ? Math.round(next.beat * GRID) : Infinity;
    if (nu === u) continue; // subito: the later point of the pair wins
    if (mark !== shown && playsIn(u, Math.min(nu, u + beatsPerBar * GRID * 2))) {
      addDeco(decos, u, `!${mark}!`);
      shown = mark;
    }
    if (next && nu > u + GRID) {
      const nm = nearestMark(next.level);
      const lv = (l: number | string) => (typeof l === "number" ? l : DYN[l] ?? 0.8);
      if (nm !== mark && playsIn(u, nu)) {
        const kind = lv(next.level) > lv(pts[k].level) ? "crescendo" : "diminuendo";
        addDeco(decos, u, `!${kind}(!`);
        addDeco(decos, nu, `!${kind})!`);
      }
    }
  }
  return { ti, name, instrument: tr.instrument, drum, staves, decos, note: shift ? "sounds an octave lower" : undefined };
}

// ---------------------------------------------------------------------------
// emit
// ---------------------------------------------------------------------------

const LENGTHS = [48, 32, 24, 16, 12, 8, 6, 4, 3, 2, 1];

/** split a span inside one bar into notatable values; an off-beat start first fills up to the next beat */
function pieces(len: number, pos: number): number[] {
  const out: number[] = [];
  while (len > 0) {
    const toBeat = GRID - (pos % GRID);
    const room = toBeat < GRID ? Math.min(len, toBeat) : len;
    const l = LENGTHS.find((x) => x <= room) ?? 1;
    out.push(l);
    len -= l;
    pos += l;
  }
  return out;
}

interface Ctx {
  key: Key;
  barUnits: number;
  bars: number;
  tempoDecos: Map<number, string[]>;
}

/** Emit one voice as an array of bar strings (without barlines). */
function emitVoice(items: Item[], ctx: Ctx, primary: boolean, drum: boolean, decos: Map<number, string[]>): string[] {
  const { barUnits, bars, key } = ctx;
  const total = bars * barUnits;
  const restCh = primary ? "z" : "x";
  const cutPts = new Set<number>([...decos.keys()]);
  // timeline segments: notes and rests, cut at barlines and decoration points (rests only)
  interface Seg {
    s: number;
    e: number;
    it?: Item;
  }
  const segs: Seg[] = [];
  let pos = 0;
  for (const it of items) {
    if (it.s >= total) break;
    if (it.s > pos) segs.push({ s: pos, e: it.s });
    segs.push({ s: it.s, e: Math.min(it.e, total), it });
    pos = Math.min(it.e, total);
  }
  if (pos < total) segs.push({ s: pos, e: total });
  const out: string[] = new Array(bars).fill("");
  const pending = [...decos.entries()].sort((a, b) => a[0] - b[0]);
  let pi = 0;
  const takeDecos = (p: number): string => {
    let s = "";
    while (pi < pending.length && pending[pi][0] <= p) s += pending[pi++][1].join("");
    return s;
  };
  let accState = new Map<string, number>();
  let curBar = -1;
  for (const sg of segs) {
    let p = sg.s;
    while (p < sg.e) {
      const bar = Math.floor(p / barUnits);
      const barEnd = (bar + 1) * barUnits;
      let stop = Math.min(sg.e, barEnd);
      if (!sg.it) for (const c of cutPts) if (c > p && c < stop) stop = c;
      if (bar !== curBar) {
        curBar = bar;
        accState = new Map();
      }
      const lens = pieces(stop - p, p - bar * barUnits);
      for (let k = 0; k < lens.length; k++) {
        const len = lens[k];
        const startOfBeat = (p - bar * barUnits) % GRID === 0;
        let tok = startOfBeat && out[bar] ? " " : "";
        // inline fields ([Q:...]) must precede decorations
        const d = takeDecos(p);
        const fields = d.match(/\[Q:[^\]]*\]/g) ?? [];
        if (fields.length) tok += fields.join(" ") + " ";
        tok += d.replace(/\[Q:[^\]]*\]/g, "");
        const lenStr = len === 1 ? "" : String(len);
        if (!sg.it) {
          // a whole empty bar in the primary voice → measure rest
          tok += restCh + lenStr;
        } else {
          const first = p === sg.s;
          const it = sg.it;
          let pre = "";
          if (first && it.art === "staccato") pre += ".";
          if (first && it.art === "accent") pre += "!>!";
          if (first && it.art === "marcato") pre += "!marcato!";
          if (it.art === "tremolo") pre += "!///!";
          // "model"-style techniques: standard marks or a text annotation above the note
          if (first && it.art === "trill") pre += "!trill!";
          if (first && it.art === "harmonics") pre += "!open!";
          const TXT: Partial<Record<string, string>> = { pizzicato: "pizz.", col_legno: "col legno", sul_ponticello: "sul pont.", flutter: "flz.", choke: "choke" };
          if (first && it.art && TXT[it.art]) pre = `"^${TXT[it.art]}"` + pre;
          const notes = it.midis.map((m) => {
            if (drum) {
              const [n, x] = DRUM_STAFF[m] ?? ["c", false];
              return (x ? "!style=x!" : "") + n;
            }
            const sp = spell(m, key);
            const id = `${sp.letter}:${sp.octave}`;
            const cur = accState.get(id) ?? key.sig.get(LETTERS[sp.letter]) ?? 0;
            let acc = "";
            if (cur !== sp.alter) {
              acc = ACC[sp.alter] ?? "";
              accState.set(id, sp.alter);
            }
            return abcPitch(sp, acc);
          });
          // style=x must sit outside a chord in abcjs; drums: hoist it
          let body: string;
          if (drum) {
            const anyX = notes.some((n) => n.startsWith("!style=x!"));
            const plain = notes.map((n) => n.replace("!style=x!", ""));
            body = (anyX ? "!style=x!" : "") + (plain.length > 1 ? `[${plain.join("")}]` : plain[0]);
          } else body = notes.length > 1 ? `[${notes.join("")}]` : notes[0];
          const tie = p + len < sg.e && !drum ? "-" : "";
          tok += pre + body + lenStr + tie;
        }
        out[bar] += tok;
        p += len;
      }
    }
  }
  return out.map((b) => b.trim());
}

export interface AbcOptions {
  /** track indices to include (default: all) */
  tracks?: number[];
  /** bars per system (line) */
  barsPerLine?: number;
  /** compress runs of empty bars into multi-measure rests (use for single parts) */
  multiRest?: boolean;
  /** subtitle line */
  subtitle?: string;
}

export interface PartInfo {
  index: number;
  name: string;
  instrument: string;
  notes: number;
}

export function partList(score: Score): PartInfo[] {
  return score.tracks.map((t, i) => ({ index: i, name: t.name ?? PART_NAMES[t.instrument] ?? t.instrument, instrument: t.instrument, notes: t.notes.length * (t.repeat?.times ?? 1) }));
}

/** Convert a validated score into an ABC tune. */
export function scoreToAbc(score: Score, opts: AbcOptions = {}): string {
  const [num, den] = score.time_signature.split("/").map(Number);
  const barUnits = num * GRID;
  const key = inferKey(score);
  const idx = opts.tracks ?? score.tracks.map((_, i) => i);
  let endBeat = score.length_beats ?? 0;
  for (const tr of score.tracks) {
    const times = tr.repeat?.times ?? 1;
    const every = tr.repeat?.every_beats ?? 0;
    for (const n of tr.notes) endBeat = Math.max(endBeat, n.start_beat + (times - 1) * every + n.duration_beats);
  }
  const bars = Math.max(1, Math.ceil(endBeat / num - 1e-9));
  const qUnit = `1/${den}`;

  // tempo → [Q:] and accel./rit. text, carried by the first voice
  const tempoDecos = new Map<number, string[]>();
  const tc = [...(score.tempo_changes ?? [])].sort((a, b) => a.beat - b.beat);
  let prev = { beat: 0, bpm: score.bpm };
  for (const c of tc) {
    const u = Math.round(c.beat * GRID);
    if (c.ramp && c.beat > prev.beat && c.bpm !== prev.bpm) {
      addDeco(tempoDecos, Math.round(prev.beat * GRID), `"^${c.bpm > prev.bpm ? "accel." : "rit."}"`);
      addDeco(tempoDecos, u, `[Q:${qUnit}=${Math.round(c.bpm)}]`);
    } else if (c.bpm !== prev.bpm) addDeco(tempoDecos, u, `[Q:${qUnit}=${Math.round(c.bpm)}]`);
    prev = { beat: c.beat, bpm: c.bpm };
  }
  const ctx: Ctx = { key, barUnits, bars, tempoDecos };

  const parts = idx.map((ti) => buildPart(score, ti, num));
  interface VoiceOut {
    id: string;
    bars: string[];
    primary: boolean;
    header: string;
  }
  const voices: VoiceOut[] = [];
  const scoreGroups: string[] = [];
  parts.forEach((pt, pIdx) => {
    const staffIds: string[] = [];
    pt.staves.forEach((st, si) => {
      const ids: string[] = [];
      st.voices.forEach((v, vi) => {
        const id = `P${pt.ti}S${si}V${vi}`;
        ids.push(id);
        let decos = new Map<number, string[]>();
        if (si === 0 && vi === 0) {
          decos = new Map(pt.decos);
          if (pIdx === 0) for (const [u, d] of tempoDecos) for (const x of d) addDeco(decos, u, x);
        }
        const name = si === 0 && vi === 0 && !opts.multiRest ? ` name="${pt.name.replace(/"/g, "'")}" snm="${pt.name.slice(0, 6).replace(/"/g, "'")}"` : "";
        const clef = st.clef === "perc" ? "perc stafflines=5" : st.clef;
        voices.push({ id, bars: emitVoice(v, ctx, vi === 0, pt.drum, decos), primary: vi === 0, header: `V:${id} clef=${clef}${name}` });
      });
      staffIds.push(ids.length > 1 ? `(${ids.join(" ")})` : ids[0]);
    });
    scoreGroups.push(staffIds.length > 1 ? `{${staffIds.join(" | ")}}` : staffIds[0]);
  });

  // layout: segments of single bars, or (part mode) runs of empty bars as multi-measure rests
  const emptyBar = (b: number) => voices.every((v) => /^(x\d*|z\d*|\s)*$/.test(v.bars[b]) && !v.bars[b].includes("!") && !v.bars[b].includes("["));
  const segs: [number, number][] = [];
  for (let b = 0; b < bars; ) {
    let e = b + 1;
    if (opts.multiRest && emptyBar(b)) while (e < bars && emptyBar(e)) e++;
    segs.push([b, e]);
    b = e;
  }
  const perLine = opts.barsPerLine ?? 4;
  const out: string[] = [];
  out.push("X:1");
  out.push(`T:${(score.title ?? "Untitled").replace(/\n/g, " ")}`);
  if (opts.subtitle) out.push(`T:${opts.subtitle}`);
  out.push(`M:${score.time_signature}`);
  out.push(`L:1/${den * GRID}`);
  out.push(`Q:${qUnit}=${Math.round(score.bpm)}`);
  out.push(`%%score ${scoreGroups.join(" ")}`);
  if (!opts.multiRest) out.push("%%barnumbers 1");
  for (const v of voices) out.push(v.header);
  out.push(`K:${key.name}`);
  let lineBars = 0;
  let line: [number, number][] = [];
  const flush = () => {
    if (!line.length) return;
    for (const v of voices) {
      out.push(`[V:${v.id}]`);
      const body = line
        .map(([a, b]) => {
          if (b - a > 1) return v.primary ? `Z${b - a}` : `x${(b - a) * barUnits}`;
          return v.bars[a] || `${v.primary ? "z" : "x"}${barUnits}`;
        })
        .join(" | ");
      const last = line[line.length - 1][1] >= bars;
      out.push(body + (last ? " |]" : " |"));
    }
    line = [];
    lineBars = 0;
  };
  for (const s of segs) {
    line.push(s);
    lineBars += 1;
    if (lineBars >= perLine) flush();
  }
  flush();
  return out.join("\n") + "\n";
}
