/**
 * Multi-track offline sequencer.
 *
 *   notes ─► instrument voice (envelope inside) ─► gain/pan ─┬─► dry bus ──────────────┐
 *                                                            ├─► reverb send (Schroeder/Freeverb)
 *                                                            └─► delay send (ping-pong) ┤
 *                                       (loop fold) ─► glue compressor ─► tanh soft limiter ─► out
 */
import { type PianoControl, pianoTimeline, pedalEvents } from "./pedals.js";
import type { Score } from "../schema.js";
import { INSTRUMENTS, type InstrumentName } from "./instruments/index.js";
import { type Style, styleRenderer } from "./styles.js";
import type { StyleInput } from "./types.js";
import { parseSyllable } from "../model/physical/syllable.js";
import { VOICE_PRESETS } from "../model/instruments/voice_phys.js";
import type { Articulation, BreathIn, InstrumentDef, NoteContext, Rendered, SungNote, Vibrato } from "./types.js";
import type { RenderAudit, RenderAuditReport } from "./audit.js";
import { BLOCK, Convolver, makeImpulseResponse } from "./convolver.js";
import { Biquad, OnePoleLP, gainToDb, hashSeed, midiToFreq, mulberry32 } from "./oscillators.js";
import { midiToName, parsePitch } from "./pitch.js";
import { depthShape, resolveSeats } from "./seating.js";
import { swingWarp } from "./swing.js";
import { SAMPLE_RATE } from "./wav.js";

export interface RenderStats {
  duration_sec: number;
  channels: number;
  sample_rate: number;
  notes_rendered: number;
  peak: number;
  peak_dbfs: number;
  rms_dbfs: number;
  clipped_samples: number;
  limiter_max_reduction_db: number;
  bars: number;
}

export interface RenderResult {
  channels: Float32Array[];
  stats: RenderStats;
  warnings: string[];
  /** how much `normalize` raised the mix (1 = not at all) */
  gain: number;
  /** only when an audit was passed in */
  audit?: RenderAuditReport;
}

// ---------------------------------------------------------------------------
// Effects
// ---------------------------------------------------------------------------

class Comb {
  private buf: Float32Array;
  private idx = 0;
  private store = 0;
  constructor(size: number) {
    this.buf = new Float32Array(size);
  }
  process(x: number, feedback: number, damp: number): number {
    const out = this.buf[this.idx];
    this.store = out * (1 - damp) + this.store * damp;
    this.buf[this.idx] = x + this.store * feedback;
    if (++this.idx >= this.buf.length) this.idx = 0;
    return out;
  }
}

class Allpass {
  private buf: Float32Array;
  private idx = 0;
  constructor(size: number) {
    this.buf = new Float32Array(size);
  }
  process(x: number): number {
    const b = this.buf[this.idx];
    this.buf[this.idx] = x + b * 0.5;
    if (++this.idx >= this.buf.length) this.idx = 0;
    return b - x;
  }
}

/** An effect on a mono send, fed piece by piece: the pieces give the same samples as the whole at once. */
interface SendEffect {
  /** wet signal for the next `x.length` samples */
  next(x: Float32Array): Float32Array[];
}

/** Schroeder-style reverb (Freeverb tuning): 8 parallel damped combs + 4 series allpasses per side. */
class SchroederReverb implements SendEffect {
  private L;
  private R;
  private feedback: number;
  private hp: Biquad;
  private lp: Biquad;
  private pre: Float32Array;
  private at = 0;
  constructor(amount: number, sr: number) {
    const scale = sr / 44100;
    const combT = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
    const apT = [556, 441, 341, 225];
    const spread = 23;
    const mk = (off: number) => ({
      combs: combT.map((t) => new Comb(Math.round((t + off) * scale))),
      aps: apT.map((t) => new Allpass(Math.round((t + off) * scale))),
    });
    this.L = mk(0);
    this.R = mk(spread);
    const room = 0.5 + 0.42 * amount;
    this.feedback = room * 0.28 + 0.7;
    this.pre = new Float32Array(Math.max(1, Math.round(0.014 * sr)));
    this.hp = new Biquad("highpass", sr, 200, 0.7);
    this.lp = new Biquad("lowpass", sr, 7000, 0.7);
  }
  next(input: Float32Array): Float32Array[] {
    const { L, R, feedback, hp, lp, pre } = this;
    const damp = 0.35;
    const outL = new Float32Array(input.length);
    const outR = new Float32Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const late = pre[this.at];
      pre[this.at] = input[i];
      if (++this.at >= pre.length) this.at = 0;
      const x = lp.process(hp.process(late)) * 0.015;
      let l = 0;
      let r = 0;
      for (let c = 0; c < 8; c++) {
        l += L.combs[c].process(x, feedback, damp);
        r += R.combs[c].process(x, feedback, damp);
      }
      for (let a = 0; a < 4; a++) {
        l = L.aps[a].process(l);
        r = R.aps[a].process(r);
      }
      outL[i] = l * 3;
      outR[i] = r * 3;
    }
    return [outL, outR];
  }
}

/** Tempo-synced ping-pong delay with a darkening feedback loop. The wet signal only. */
class PingPong implements SendEffect {
  private bl: Float32Array;
  private br: Float32Array;
  private at = 0;
  private lpL: OnePoleLP;
  private lpR: OnePoleLP;
  constructor(delaySec: number, private feedback: number, sr: number) {
    const d = Math.max(1, Math.round(delaySec * sr));
    this.bl = new Float32Array(d);
    this.br = new Float32Array(d);
    this.lpL = new OnePoleLP(sr, 4500);
    this.lpR = new OnePoleLP(sr, 4500);
  }
  next(input: Float32Array): Float32Array[] {
    const { bl, br, lpL, lpR, feedback } = this;
    const outL = new Float32Array(input.length);
    const outR = new Float32Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const rl = bl[this.at];
      const rr = br[this.at];
      bl[this.at] = input[i] + feedback * lpR.process(rr);
      br[this.at] = feedback * lpL.process(rl);
      if (++this.at >= bl.length) this.at = 0;
      outL[i] = rl;
      outR[i] = rr;
    }
    return [outL, outR];
  }
}

/** DC/rumble filter → glue compressor → soft limiter, in place. */
class Master {
  private hpL: Biquad;
  private hpR: Biquad;
  private atk: number;
  private rel: number;
  private env = 0;
  /** strongest reduction so far, as a factor */
  maxRed = 0;
  constructor(private volume: number, private sr: number) {
    this.hpL = new Biquad("highpass", sr, 24, 0.7);
    this.hpR = new Biquad("highpass", sr, 24, 0.7);
    this.atk = Math.exp(-1 / (0.005 * sr));
    this.rel = Math.exp(-1 / (0.18 * sr));
  }
  /** For loops: start the compressor as the loop's end leaves it, so the gain is continuous at the seam. */
  preroll(L: Float32Array, R: Float32Array) {
    const { atk, rel, volume } = this;
    const pre = Math.min(L.length, Math.round(0.5 * this.sr));
    for (let i = L.length - pre; i < L.length; i++) {
      const a = Math.max(Math.abs(L[i]), Math.abs(R[i])) * volume;
      this.env = a > this.env ? atk * this.env + (1 - atk) * a : rel * this.env + (1 - rel) * a;
    }
  }
  process(L: Float32Array, R: Float32Array, from: number, to: number) {
    const { hpL, hpR, atk, rel, volume: mv } = this;
    const threshold = 0.5;
    const ratio = 3;
    let { env, maxRed } = this;
    for (let i = from; i < to; i++) {
      let l = hpL.process(L[i]) * mv;
      let r = hpR.process(R[i]) * mv;
      const a = Math.max(Math.abs(l), Math.abs(r));
      env = a > env ? atk * env + (1 - atk) * a : rel * env + (1 - rel) * a;
      const comp = env > threshold ? (threshold + (env - threshold) / ratio) / env : 1;
      l *= comp;
      r *= comp;
      const ll = softLimit(l);
      const rr = softLimit(r);
      const red = Math.max(Math.abs(l) > 1e-9 ? Math.abs(l) / Math.max(1e-9, Math.abs(ll)) : 1, Math.abs(r) > 1e-9 ? Math.abs(r) / Math.max(1e-9, Math.abs(rr)) : 1) / comp;
      if (red > maxRed) maxRed = red;
      L[i] = ll;
      R[i] = rr;
    }
    this.env = env;
    this.maxRed = maxRed;
  }
}

/** Soft-knee limiter: linear below `knee`, tanh-shaped above, never exceeds `ceiling`. */
export function softLimit(x: number, knee = 0.8, ceiling = 0.98): number {
  const a = Math.abs(x);
  if (a <= knee) return x;
  const room = ceiling - knee;
  const y = knee + room * Math.tanh((a - knee) / room);
  return x < 0 ? -y : y;
}

// ---------------------------------------------------------------------------
// Tempo map: beats → seconds, with jumps and linear bpm ramps
// ---------------------------------------------------------------------------

interface TempoSeg {
  b0: number;
  b1: number; // Infinity for the last segment
  bpm0: number;
  bpm1: number;
  s0: number; // seconds at b0
}

export class TempoMap {
  private segs: TempoSeg[] = [];
  constructor(baseBpm: number, changes: { beat: number; bpm: number; ramp?: boolean }[] = []) {
    const pts = [...changes].sort((a, b) => a.beat - b.beat);
    let cur = { beat: 0, bpm: baseBpm };
    let s = 0;
    for (const p of pts) {
      if (p.beat > cur.beat) {
        const seg: TempoSeg = { b0: cur.beat, b1: p.beat, bpm0: cur.bpm, bpm1: p.ramp ? p.bpm : cur.bpm, s0: s };
        this.segs.push(seg);
        s += this.segSec(seg, p.beat - cur.beat);
      }
      cur = { beat: p.beat, bpm: p.bpm };
    }
    this.segs.push({ b0: cur.beat, b1: Infinity, bpm0: cur.bpm, bpm1: cur.bpm, s0: s });
  }

  private segSec(g: TempoSeg, x: number): number {
    if (!Number.isFinite(g.b1) || g.bpm1 === g.bpm0) return (60 * x) / g.bpm0;
    const k = (g.bpm1 - g.bpm0) / (g.b1 - g.b0);
    return (60 / k) * Math.log((g.bpm0 + k * x) / g.bpm0);
  }

  sec(beat: number): number {
    let g = this.segs[0];
    for (const s of this.segs) if (beat >= s.b0) g = s;
    return g.s0 + this.segSec(g, beat - g.b0);
  }
}

// ---------------------------------------------------------------------------
// Renderer
// ---------------------------------------------------------------------------

const DYN: Record<string, number> = { ppp: 0.15, pp: 0.25, p: 0.38, mp: 0.5, mf: 0.65, f: 0.8, ff: 0.92, fff: 1 };
const dynLevel = (l: number | string): number => (typeof l === "number" ? l : DYN[l] ?? 0.8);

/** Gain curve for a track's dynamics (level 0.8 = "f" = unity). */
function dynamicsCurve(points: { beat: number; level: number | string }[], tempo: TempoMap, total: number, sr: number): Float32Array {
  const pts = [...points].sort((a, b) => a.beat - b.beat).map((p) => ({ i: Math.round(tempo.sec(p.beat) * sr), g: dynLevel(p.level) / 0.8 }));
  const out = new Float32Array(total);
  let k = 0;
  for (let i = 0; i < total; i++) {
    while (k < pts.length && pts[k].i <= i) k++;
    if (k === 0) out[i] = pts[0].g;
    else if (k >= pts.length) out[i] = pts[pts.length - 1].g;
    else {
      const a = pts[k - 1];
      const b = pts[k];
      out[i] = a.g + ((b.g - a.g) * (i - a.i)) / Math.max(1, b.i - a.i);
    }
  }
  return out;
}

/** Instruments that sound one pitch at a time: a slur ends the previous note. */
const MONO = new Set<string>(["violin", "cello", "contrabass", "trumpet", "french_horn", "trombone", "flute", "oboe", "clarinet", "taepyeongso", "voice", "shakuhachi", "bass_808", "wobble_bass"]);
/** Fretted strings: chords ring together, but a slurred or slid single note (hammer-on, pull-off, slide) is played on
 *  the same string as the note before it, so that one stops. */
const SAME_STRING_SLUR = new Set<string>(["acoustic_guitar", "electric_guitar", "bass_guitar", "gayageum", "geomungo", "koto", "shamisen"]);
/**
 * Winds and brass ("model"): a tongued note stops the note before it with the tongue (TONGUE_STOP in model/types.ts).
 * Value: how long before the next tongued note the tongue closes, so the air (reed, lips) is stopped for this time
 * (design values, set by measuring the dip at the note boundary): 20 ms on flute and reeds (the tongue on the reed or
 * at the teeth stops the sound at once: about −19 dB flute, −31 dB reeds); 30 ms on brass, whose long bores ring on
 * after the lips stop (about −16 dB trumpet, −13 dB trombone, −10 dB horn). Never more than 20% of the note.
 */
export const TONGUED: Record<string, number> = { flute: 0.02, oboe: 0.02, clarinet: 0.02, taepyeongso: 0.02, trumpet: 0.03, french_horn: 0.03, trombone: 0.03, shakuhachi: 0.02 };
/** a note whose end lies closer than this before the next tongued note (its breath release would still sound) is
 *  stopped by the tongue; with a longer rest it ends with its own breath release (design value: longer than the
 *  winds' and brass' 40–80 ms releases). A rest this long is also where the player breathes (check.ts uses it too) */
export const TONGUE_REACH = 0.1;

const DEFAULT_SEND: Partial<Record<InstrumentName, { reverb: number; delay: number }>> = {
  bass_synth: { reverb: 0.25, delay: 0 },
  bass_guitar: { reverb: 0.25, delay: 0 },
  drum_kit: { reverb: 0.25, delay: 0 },
  drum_machine: { reverb: 0.15, delay: 0 },
  bass_808: { reverb: 0.05, delay: 0 },
  wobble_bass: { reverb: 0.1, delay: 0 },
  transition_fx: { reverb: 0.6, delay: 0 },
  janggu: { reverb: 0.5, delay: 0 },
  taiko: { reverb: 0.4, delay: 0 },
  tsuzumi: { reverb: 0.7, delay: 0 },
  japanese_perc: { reverb: 0.7, delay: 0 },
  pad_strings: { reverb: 1, delay: 0 },
  organ: { reverb: 1, delay: 0 },
  contrabass: { reverb: 0.5, delay: 0 },
  timpani: { reverb: 0.7, delay: 0 },
  string_section: { reverb: 1, delay: 0 },
  choir: { reverb: 1, delay: 0 },
};

// ---------------------------------------------------------------------------
// Expression: vibrato, glide, pitch bend
// ---------------------------------------------------------------------------

const VIB_PRESETS: Record<string, Vibrato> = {
  none: { depth: 0, rate: 5.5, delay: 0, amp: 0 },
  subtle: { depth: 8, rate: 5, delay: 0.35, amp: 0.02 },
  normal: { depth: 16, rate: 5.4, delay: 0.25, amp: 0.04 },
  expressive: { depth: 32, rate: 5.8, delay: 0.15, amp: 0.08 },
};

type VibratoInput = string | { depth_cents?: number; rate_hz?: number; delay_sec?: number; amp_depth?: number };

export function resolveVibrato(v: VibratoInput | undefined): Vibrato | undefined {
  if (v === undefined) return undefined;
  if (typeof v === "string") return VIB_PRESETS[v] ?? VIB_PRESETS.normal;
  const d = VIB_PRESETS.normal;
  return { depth: v.depth_cents ?? d.depth, rate: v.rate_hz ?? d.rate, delay: v.delay_sec ?? d.delay, amp: v.amp_depth ?? d.amp };
}

/** Vibrato fade-in: 0 before `delay`, full after a further 0.3 s. */
export const vibratoRamp = (t: number, v: Vibrato): number => (t < v.delay ? 0 : Math.min(1, (t - v.delay) / 0.3));

/**
 * Cents → frequency ratio curve for a note: glide from `glideCents` over `glideSec`, plus a normalized bend curve.
 * `slideMax` (cents): the widest slide the instrument can play continuously. A wider glide or bend is not swept:
 * the pitch moves in whole semitones. A glide then holds the old note and changes straight to the new one at the
 * glide's end (a slur: no siren, no chromatic run), unless `runs` is set: fretted instruments (guitars, geomungo)
 * slide over the frets, a fast run of semitone steps.
 */
function pitchCurve(
  glideCents: number,
  glideSec: number,
  bend: { t: number; cents: number }[] | undefined,
  durSec: number,
  slideMax = Infinity,
  runs = false,
): (t: number) => number {
  const pts = bend ? [...bend].sort((a, b) => a.t - b.t) : [];
  const reach = Math.max(Math.abs(glideCents), ...pts.map((p) => Math.abs(p.cents)));
  const stepped = reach > slideMax + 1e-9;
  // a fret slide takes about 50 ms per semitone (design value), within the glide's time
  const steps = Math.round(Math.abs(glideCents) / 100);
  const slide = Math.min(glideSec, stepped ? (runs ? Math.max(0.12, steps * 0.05) : 0) : 0.12);
  return (t: number) => {
    let c = 0;
    if (glideCents !== 0 && glideSec > 0 && t < glideSec) {
      // a player holds the old pitch, then shifts quickly at the end of the glide (stepped, no run: at once)
      const x = slide > 0 ? Math.max(0, (t - (glideSec - slide)) / slide) : 0;
      c += glideCents * (stepped ? 1 - x : 1 - x * x * (3 - 2 * x));
    }
    if (pts.length) {
      const u = durSec > 0 ? t / durSec : 1;
      if (u <= pts[0].t) c += pts[0].cents;
      else if (u >= pts[pts.length - 1].t) c += pts[pts.length - 1].cents;
      else {
        let k = 1;
        while (pts[k].t < u) k++;
        const a = pts[k - 1];
        const b = pts[k];
        c += a.cents + ((b.cents - a.cents) * (u - a.t)) / Math.max(1e-9, b.t - a.t);
      }
    }
    if (stepped) c = Math.round(c / 100) * 100;
    return Math.pow(2, c / 1200);
  };
}

/**
 * Applies pitch (glide/bend) and vibrato to a finished voice by variable-rate
 * resampling, for voices that don't handle them natively. Formants shift with
 * the pitch, which is fine for the small intervals these are meant for.
 */
function applyExpression(voice: Rendered, sr: number, pitch: ((t: number) => number) | undefined, vib: Vibrato | undefined, phase: number): Rendered {
  const chans = Array.isArray(voice) ? voice : [voice];
  const n = chans[0].length;
  const pos = new Float64Array(n);
  const gain = new Float32Array(n);
  let p = 0;
  let vph = phase;
  let out = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    let r = pitch ? pitch(t) : 1;
    let g = 1;
    if (vib && (vib.depth > 0 || vib.amp > 0)) {
      vph += vib.rate / sr;
      const w = vibratoRamp(t, vib) * Math.sin(2 * Math.PI * vph);
      r *= Math.pow(2, (vib.depth * w) / 1200);
      g = 1 + vib.amp * w;
    }
    if (p >= n - 2) break;
    pos[i] = p;
    gain[i] = g;
    p += r;
    out = i + 1;
  }
  const res = chans.map((x) => {
    const y = new Float32Array(n);
    for (let i = 0; i < out; i++) {
      const q = pos[i];
      const j = Math.floor(q);
      const f = q - j;
      // 4-point cubic Hermite
      const xm = x[Math.max(0, j - 1)], x0 = x[j], x1 = x[j + 1], x2 = x[Math.min(n - 1, j + 2)];
      const c1 = 0.5 * (x1 - xm);
      const c2 = xm - 2.5 * x0 + 2 * x1 - 0.5 * x2;
      const c3 = 0.5 * (x2 - xm) + 1.5 * (x0 - x1);
      y[i] = (((c3 * f + c2) * f + c1) * f + x0) * gain[i];
    }
    const fade = Math.min(out, Math.round(0.005 * sr));
    for (let i = 0; i < fade; i++) y[out - 1 - i] *= i / fade;
    return y;
  });
  return Array.isArray(voice) ? [res[0], res[1]] : res[0];
}

/** glissando (fixed-pitch instruments): passing steps at most this many per second (design value: a fast keyboard or
 *  harp glissando sweeps about 20–30 notes a second; 24 keeps each step audible as a strike) */
const GLISS_MAX_RATE = 24;
/** … and at least this many per second: a slower run would be a scale, not a sweep (design value). A glide window
 *  longer than the run holds the previous note first, then sweeps, like the fret slide. */
const GLISS_MIN_RATE = 14;
/** passing steps are struck lighter than the written note (design value: ×0.7 velocity) */
const GLISS_VEL = 0.7;
/** the run may take at most this share of the written note, so the target note still sounds (design value) */
const GLISS_MAX_SHARE = 0.75;
const WHITE = new Set([0, 2, 4, 5, 7, 9, 11]);

/**
 * A glissando from `from` to `to` (midi) over the white keys strictly between them, inside the glide window that
 * starts at `start` (beats). Returns the passing steps (start/dur in beats) and how far the written note moves
 * later: it is struck at the end of the window, where a glide reaches its pitch.
 */
export function glissRun(from: number, to: number, start: number, glideBeats: number, durBeats: number, tempo: TempoMap): { steps: { midi: number; start: number; dur: number }[]; shift: number } {
  const win = Math.min(glideBeats, durBeats * GLISS_MAX_SHARE);
  const t0 = tempo.sec(start);
  const winSec = tempo.sec(start + win) - t0;
  const dir = to > from ? 1 : -1;
  let keys: number[] = [];
  for (let m = from + dir; m !== to; m += dir) if (WHITE.has(((m % 12) + 12) % 12)) keys.push(m);
  if (!keys.length || winSec <= 0) return { steps: [], shift: win };
  // too many keys for the window at the fastest rate: keep an evenly spread subset (always ending next to the target)
  const fit = Math.floor(winSec * GLISS_MAX_RATE);
  if (fit <= 0) return { steps: [], shift: win };
  if (keys.length > fit) keys = Array.from({ length: fit }, (_, i) => keys[Math.round(((i + 1) * keys.length) / fit) - 1]);
  const iv = Math.min(winSec / keys.length, 1 / GLISS_MIN_RATE);
  const runStart = t0 + winSec - iv * keys.length;
  // seconds → beats at the local tempo of the window
  const spb = winSec / win;
  const steps = keys.map((midi, k) => ({ midi, start: start + (runStart - t0 + k * iv) / spb, dur: (2 * iv) / spb }));
  return { steps, shift: win };
}

// ---------------------------------------------------------------------------
// Filter automation (track `filter`): a resonant low-pass whose cutoff moves over time; a mix effect
// ---------------------------------------------------------------------------

const FILTER_BLOCK = 32;
/** 0..1 → Hz on a log scale: 0 = 20 Hz, 1 = 20 kHz */
export const filterHz = (c: number): number => 20 * Math.pow(1000, c);
/** 0..1 resonance → Q: 0 = 0.707 (no peak), 1 ≈ 11 (design value) */
const filterQ = (r: number): number => Math.SQRT1_2 * Math.pow(2, 4 * r);

/** Cutoff (Hz) and Q per FILTER_BLOCK samples: points interpolated linearly in log frequency and in resonance. */
function filterAutomation(points: { beat: number; cutoff?: number; cutoff_hz?: number; resonance?: number }[], tempo: TempoMap, total: number, sr: number) {
  const pts = [...points]
    .sort((a, b) => a.beat - b.beat)
    .map((p) => ({ i: tempo.sec(p.beat) * sr, c: p.cutoff ?? Math.log(p.cutoff_hz! / 20) / Math.log(1000), r: p.resonance ?? 0 }));
  const n = Math.ceil(total / FILTER_BLOCK) + 1;
  const fc = new Float32Array(n);
  const q = new Float32Array(n);
  let k = 0;
  for (let b = 0; b < n; b++) {
    const i = b * FILTER_BLOCK;
    while (k < pts.length && pts[k].i <= i) k++;
    let c: number, r: number;
    if (k === 0) ({ c, r } = pts[0]);
    else if (k >= pts.length) ({ c, r } = pts[pts.length - 1]);
    else {
      const a = pts[k - 1], z = pts[k];
      const u = (i - a.i) / Math.max(1, z.i - a.i);
      c = a.c + (z.c - a.c) * u;
      r = a.r + (z.r - a.r) * u;
    }
    fc[b] = Math.min(0.45 * sr, filterHz(c));
    q[b] = filterQ(r);
  }
  return { fc, q };
}

/** Run one voice (starting at absolute sample `at`) through the automated low-pass, from rest, with 50 ms for the
 *  filter's own ring. Linear, so filtering each voice equals filtering the track. */
function filterVoice(voice: Rendered, f: { fc: Float32Array; q: Float32Array }, at: number, sr: number): Rendered {
  const chans = Array.isArray(voice) ? voice : [voice];
  const out = chans.map((x) => {
    const y = new Float32Array(x.length + Math.round(0.05 * sr));
    let z1 = 0, z2 = 0;
    let b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
    for (let i = 0; i < y.length; i++) {
      if (i === 0 || (at + i) % FILTER_BLOCK === 0) {
        const blk = Math.min(f.fc.length - 1, Math.floor((at + i) / FILTER_BLOCK));
        const w0 = (2 * Math.PI * f.fc[blk]) / sr;
        const cs = Math.cos(w0), al = Math.sin(w0) / (2 * f.q[blk]);
        const a0 = 1 + al;
        b0 = (1 - cs) / 2 / a0; b1 = (1 - cs) / a0; b2 = b0; a1 = (-2 * cs) / a0; a2 = (1 - al) / a0;
      }
      const v = i < x.length ? x[i] : 0;
      const o = b0 * v + z1;
      z1 = b1 * v - a1 * o + z2;
      z2 = b2 * v - a2 * o;
      y[i] = o;
    }
    return y;
  });
  return (Array.isArray(voice) ? [out[0], out[1]] : out[0]) as Rendered;
}

function noteMidi(p: string | number, transpose: number, isDrum: boolean): number | null {
  const m = parsePitch(p);
  if (m === null) return null;
  return isDrum ? m : m + transpose;
}

// ---------------------------------------------------------------------------
// Style loudness matching: every style of an instrument is calibrated against its
// retro voice, so switching style never upsets the mix balance.
// ---------------------------------------------------------------------------

/** Wet gain for convolution reverbs, matched to the classic reverb's loudness. */
const CONV_WET = 0.55;

const calCache = new Map<string, number>();

function refPower(def: InstrumentDef, fn: (ctx: NoteContext) => Rendered | null, sr: number): number {
  const notes = def.calNotes ?? [Math.round((parsePitch(def.range[0])! + parsePitch(def.range[1])!) / 2)];
  let p = 0;
  let n = 0;
  for (const m of notes) {
    const v = fn({ midi: m, freq: midiToFreq(m), dur: 1, vel: 0.8, sampleRate: sr, rng: mulberry32(12345) });
    if (!v) continue;
    const chs = Array.isArray(v) ? v : [v];
    const w = Math.min(chs[0].length, Math.round(1.2 * sr));
    const k = chs.length === 2 ? 0.5 : 1;
    for (const ch of chs) for (let i = 0; i < w; i++) p += ch[i] * ch[i] * k;
    n += w;
  }
  return p / Math.max(1, n);
}

export function styleGain(def: InstrumentDef, style: Style, sr = SAMPLE_RATE): number {
  if (style === "retro" || def.styles[style] === def.styles.retro) return 1;
  const key = `${def.name}|${style}|${sr}`;
  let g = calCache.get(key);
  if (g === undefined) {
    const fn = styleRenderer(def, style);
    const ps = fn ? refPower(def, fn, sr) : 0;
    const pr = refPower(def, def.styles.retro, sr);
    g = ps > 0 && pr > 0 ? Math.min(20, Math.max(0.05, Math.sqrt(pr / ps))) : 1;
    calCache.set(key, g);
  }
  return g;
}

/** what a note sings: its own syllable or vowel, else the track's */
const sungOf = (tr: Score["tracks"][number], n: Score["tracks"][number]["notes"][number]) => n.syllable ?? n.vowel ?? tr.syllable ?? tr.vowel;

/** a preset singer's own range (unless the score changes the singer's build) */
export const singerRange = (tr: Score["tracks"][number]) => (tr.instrument === "voice" && tr.addons?.["voice.gender"] === undefined && tr.addons?.["voice.age"] === undefined ? VOICE_PRESETS[tr.voice ?? "clear_female"].range : undefined);

/** Articulations and add-ons that move or replace the written pitch on purpose. */
const UNSTEADY = /trill|tremolo|flutter|harmonic|col_legno|slide|fall|scoop|nonghyeon|bend/;

// ---------------------------------------------------------------------------
// One voice as plain data: everything a note's sound depends on is in its VoiceJob, so a note can be rendered in any
// order, in another thread, or taken from a cache, and always comes out the same (see parallel.ts).
// ---------------------------------------------------------------------------

interface CurveSpec {
  cents: number;
  sec: number;
  bend?: { t: number; cents: number }[];
  dur: number;
}

export interface VoiceJob {
  instrument: InstrumentName;
  style: Style;
  sr: number;
  midi: number;
  dur: number;
  vel: number;
  /** velocity before the dynamics curve (what `dynAt` starts from) */
  velPre: number;
  seed: number;
  attackScale: number;
  art?: Articulation;
  addons?: Record<string, number>;
  addonsFromTrack?: string[];
  chord?: number[];
  voice?: NoteContext["voice"];
  vowel?: string;
  prevVowel?: string;
  prevMidi?: number;
  tongueStop?: boolean;
  /** winds and brass: where in the breath this note is (see types.ts) */
  air?: { from: number; end?: boolean };
  /** seconds per beat (instruments with `machine`) */
  beat?: number;
  piano?: PianoControl;
  vib?: Vibrato;
  /** glide and pitch bend */
  pitch?: CurveSpec;
  /** a sung phrase, one entry per note */
  phrase?: (Omit<SungNote, "bend"> & { vel: number; bend?: CurveSpec })[];
  /** the track's dynamics from the note's start; `curveEnds`: it reaches the end of the piece (else it is a window) */
  curve?: Float32Array;
  curveEnds?: boolean;
  /** one stroke of a roll: no expression, slur or tremolo afterwards */
  stroke?: boolean;
  /** a slur into the next note ends this one at this sample */
  cut?: number;
  /** start phases (0..1) of the vibrato and tremolo that are applied afterwards */
  vibPhase: number;
  tremPhase: number;
}

export interface VoiceResult {
  /** null: the instrument has no sound for this pitch */
  voice: Rendered | null;
  /** add-ons the instrument's model could not use */
  ignored: string[];
  /** the voice read the dynamics beyond the window it was given: render it again with the whole curve */
  short?: boolean;
}

/** Render one voice. Reads nothing but the job. */
export function playVoice(j: VoiceJob): VoiceResult {
  const def: InstrumentDef = INSTRUMENTS[j.instrument];
  const { sr, vib, phrase, curve } = j;
  const ignored: string[] = [];
  let short = false;
  // expression hooks; a voice that calls one handles it, the rest get it applied afterwards
  const used = { pitch: false, vib: false };
  const pitchFn = j.pitch ? pitchCurve(j.pitch.cents, j.pitch.sec, j.pitch.bend, j.pitch.dur, def.slideCents ?? Infinity, def.slideRuns ?? false) : undefined;
  const curveAt = (t: number) => {
    if (!curve) return 1;
    const i = Math.max(0, Math.round(t * sr));
    if (i >= curve.length && !j.curveEnds) short = true;
    return curve[Math.min(curve.length - 1, i)];
  };
  const phraseVel = (t: number) => {
    const p = phrase!;
    let k = 0;
    while (k + 1 < p.length && t >= p[k + 1].t) k++;
    if (k === 0) return p[0].vel;
    const u = Math.min(1, (t - p[k].t) / 0.03);
    return p[k - 1].vel + (p[k].vel - p[k - 1].vel) * (0.5 - 0.5 * Math.cos(Math.PI * u));
  };
  const c: NoteContext = {
    midi: j.midi,
    freq: midiToFreq(j.midi),
    dur: j.dur,
    vel: j.vel,
    sampleRate: sr,
    rng: mulberry32(j.seed),
    articulation: j.art,
    attackScale: j.attackScale,
  };
  if (j.piano) c.pianoControl = j.piano;
  if (j.addons) {
    c.addons = j.addons;
    c.onIgnoredAddOn = (id) => ignored.push(id);
  }
  if (j.addonsFromTrack) c.addonsFromTrack = j.addonsFromTrack;
  if (j.chord) c.chord = j.chord;
  if (j.voice) c.voice = j.voice;
  if (j.vowel) c.vowel = j.vowel;
  if (j.prevVowel) c.prevVowel = j.prevVowel;
  if (j.prevMidi !== undefined) c.prevMidi = j.prevMidi;
  if (phrase)
    c.segments = phrase.map(({ bend, ...n }) => {
      const seg: SungNote = n;
      if (bend) seg.bend = pitchCurve(bend.cents, bend.sec, bend.bend, bend.dur, Infinity, false);
      return seg;
    });
  if (j.tongueStop) c.tongueStop = true;
  if (j.air) c.air = j.air;
  if (j.beat) c.beat = j.beat;
  if (phrase) c.dynAt = (t) => Math.max(0.05, Math.min(1, phraseVel(t) * curveAt(t)));
  else if (curve) c.dynAt = (t) => Math.max(0.05, Math.min(1, j.velPre * curveAt(t)));
  if (pitchFn)
    c.pitchAt = (t: number) => {
      used.pitch = true;
      return pitchFn(t);
    };
  if (vib)
    c.vibrato = () => {
      used.vib = true;
      return vib;
    };

  let voice = styleRenderer(def, j.style)!(c);
  if (!voice || j.stroke) return { voice, ignored, short };
  const needPitch = pitchFn && !used.pitch;
  const needVib = vib && !used.vib;
  if (needPitch || needVib) voice = applyExpression(voice, sr, needPitch ? pitchFn : undefined, needVib ? vib : undefined, j.vibPhase);
  // slur on a single-voice instrument: the old pitch stops shortly after the next note speaks
  if (j.cut !== undefined) {
    const c0 = j.cut;
    const fl = Math.round((j.air ? 0.024 : 0.04) * sr);
    for (const ch of Array.isArray(voice) ? voice : [voice]) {
      for (let i = c0; i < ch.length; i++) ch[i] *= i < c0 + fl ? 0.5 + 0.5 * Math.cos((Math.PI * (i - c0)) / fl) : 0;
    }
  }
  // sustained tremolo: fast bowed amplitude flutter
  if (j.art === "tremolo" && !def.percussive && !def.nativeTremolo && j.style !== "model") {
    for (const ch of Array.isArray(voice) ? voice : [voice]) {
      for (let i = 0; i < ch.length; i++) ch[i] *= 0.62 + 0.38 * Math.cos(2 * Math.PI * (12 * (i / sr) + j.tremPhase));
    }
  }
  return { voice, ignored, short };
}

/** A score made ready to render: its notes as jobs, and the mix that takes their voices in order. */
export interface RenderPlan {
  /** one entry per sounding note (a roll has one job per stroke), in mix order */
  notes: { jobs: VoiceJob[] }[];
  /** length as written (the sound rings on a little longer) */
  seconds: number;
  /** instrument and style of each track, for `setGain` */
  tracks: { instrument: InstrumentName; style: Style }[];
  /** loudness match (styleGain) of an instrument in a style; before its first note is mixed */
  setGain(instrument: InstrumentName, style: Style, gain: number): void;
  /** mix note `i`; call for every note, in order */
  mix(i: number, voices: VoiceResult[]): void;
  finish(): RenderResult;
  /** instead of `mix` and `finish`: the mix from its beginning on, while later notes are still missing. `raise` changes
   * the level of what is handed out, not of the result */
  stream(raise?: (sample: number) => number): PlanStream;
}

/** The mix piece by piece. The samples are those of `finish`, before its last step: raising the whole to the peak level. */
export interface PlanStream {
  /** the notes by time: the order to `take` them in */
  order: number[];
  /** note `i` is rendered; returns the audio that is now complete, or null */
  take(i: number, voices: VoiceResult[]): Float32Array[] | null;
  /** after the last note: the rest of the audio, and the result a plain render would give */
  end(): { rest: Float32Array[]; result: RenderResult };
}

/** `onProgress` (optional) is called with 0..1 while notes render (the mix/reverb stage follows at ~0.9).
 * `audit` (optional) listens in on every note and track; it never changes the sound. */
export function renderScore(score: Score, sampleRate = SAMPLE_RATE, onProgress?: (fraction: number) => void, audit?: RenderAudit): RenderResult {
  const plan = planScore(score, sampleRate, audit);
  for (const t of plan.tracks) plan.setGain(t.instrument, t.style, styleGain(INSTRUMENTS[t.instrument], t.style, sampleRate));
  plan.notes.forEach((n, i) => {
    if (onProgress && i % 32 === 0) onProgress((0.9 * (i + 1)) / plan.notes.length);
    plan.mix(i, n.jobs.map(playVoice));
  });
  return plan.finish();
}

/** Everything of a render except the voices themselves. */
export function planScore(score: Score, sampleRate = SAMPLE_RATE, audit?: RenderAudit): RenderPlan {
  const sr = sampleRate;
  const warnings: string[] = [];
  const [numStr] = score.time_signature.split("/");
  const beatsPerBar = Math.max(1, Number(numStr));
  const spb = 60 / score.bpm; // seconds per beat at the base tempo (delay sync)
  const tempo = new TempoMap(score.bpm, score.tempo_changes ?? []);

  // ---- expand repeats + chords into flat voice events ----
  interface Ev {
    track: number;
    midi: number;
    start: number; // beats
    dur: number; // beats
    vel: number;
    key: number;
    art?: Articulation;
    /** semitones from the previous note (glide), and glide length in beats */
    glideSemis?: number;
    glideBeats?: number;
    /** the previous note of the track is still sounding when this one starts (slur) */
    connected?: boolean;
    /** beat where the next, slurred note takes over (single-voice instruments): this one stops there */
    cutAt?: number;
    /** … and the key of that next note, for its small timing deviation */
    cutKey?: number;
    /** winds and brass: beat where the next, tongued note starts (the tongue stops this one just before) */
    tongueAt?: number;
    /** winds and brass: seconds since the player's last breath when this note starts; `end`: a breath follows it */
    air?: { from: number; end?: boolean };
    bend?: { t: number; cents: number }[];
    vib?: Vibrato;
    /** "model" style add-on choices (track, then note) */
    addons?: Record<string, number>;
    /** ids of `addons` set on the track only */
    addonsFromTrack?: string[];
    /** chord notes: the chord's sounding pitches, and a key shared by the whole chord */
    chord?: number[];
    chordKey?: number;
    /** sung vowel (voices), and the previous note's vowel and pitch when this one is slurred from it */
    vowel?: string;
    prevVowel?: string;
    prevMidi?: number;
    /** a sung phrase (instruments with `phrase`): this event carries the whole chain of connected legato notes,
     * itself first; the others are `merged` into it and not rendered on their own */
    segs?: Ev[];
    /** beats where the sung phrase before this one ends and where the next one starts */
    after?: number;
    until?: number;
    merged?: boolean;
  }
  const events: Ev[] = [];
  let musicalEnd = 0;
  // swing: off-beat notes move later (a time warp of note positions; none without score.swing)
  const swung = score.swing !== undefined && Math.abs(score.swing - 0.5) > 1e-9;
  const W = swingWarp(score.swing, score.swing_beats);
  score.tracks.forEach((tr, ti) => {
    const isDrum = !!(INSTRUMENTS[tr.instrument] as InstrumentDef).unpitched;
    const times = tr.repeat?.times ?? 1;
    const every = tr.repeat?.every_beats ?? 0;
    const trackVib = resolveVibrato(tr.vibrato);
    // highest sounding pitch of each note, for glides (previous note by start time)
    const tops = tr.notes.map((n) => {
      const ms = (Array.isArray(n.pitch) ? n.pitch : [n.pitch]).map((p) => noteMidi(p, tr.transpose, isDrum)).filter((m): m is number => m !== null);
      return ms.length ? Math.max(...ms) : null;
    });
    // (a written rest "R" is the same as an empty place)
    const order = tr.notes.map((_, i) => i).filter((i) => tops[i] !== null).sort((a, b) => tr.notes[a].start_beat - tr.notes[b].start_beat || a - b);
    const prevTop = new Map<number, number>();
    const prevIdx = new Map<number, number>(); // the previous note by start time
    const connected = new Set<number>(); // the previous note is still sounding when this one starts
    const cutBy = new Map<number, number>(); // the note that does it
    const cutAt = new Map<number, number>(); // single-voice instruments: a slur into the next note ends this one
    let last: number | null = null;
    let lastEnd = -Infinity;
    let lastIdx = -1;
    let lastSung = -Infinity; // seconds: where the last note really stops (staccato: 45 %)
    const leadIn = (INSTRUMENTS[tr.instrument] as InstrumentDef).leadIn;
    for (const i of order) {
      // a syllable's consonant leaves no room for a fresh start right after the last note: sung on in the same breath
      const lead = leadIn ? leadIn(sungOf(tr, tr.notes[i]), tr.notes[i].articulation) : 0;
      // (staccato syllables are short on purpose: they stay apart as long as their quick consonant fits)
      const spare = leadIn && lead < leadIn(sungOf(tr, tr.notes[i])) ? 0.02 : 0.06;
      if (lead > 0 && lastIdx >= 0 && tr.notes[i].start_beat > tr.notes[lastIdx].start_beat && tempo.sec(tr.notes[i].start_beat) - lastSung < lead + spare) {
        connected.add(i);
        cutAt.set(lastIdx, tr.notes[i].start_beat);
      }
      if (last !== null) prevTop.set(i, last);
      if (lastIdx >= 0) prevIdx.set(i, lastIdx);
      if (tr.notes[i].start_beat <= lastEnd + 0.05) {
        connected.add(i);
        const n = tr.notes[i];
        if (lastIdx >= 0 && (MONO.has(tr.instrument) || SAME_STRING_SLUR.has(tr.instrument)) && (n.articulation === "legato" || n.glide_beats)) {
          cutAt.set(lastIdx, n.start_beat);
          cutBy.set(lastIdx, i);
        }
      }
      lastIdx = i;
      if (tops[i] !== null) last = tops[i];
      lastEnd = Math.max(lastEnd, tr.notes[i].start_beat + tr.notes[i].duration_beats);
      const from = tempo.sec(tr.notes[i].start_beat);
      const len = tempo.sec(tr.notes[i].start_beat + tr.notes[i].duration_beats) - from;
      lastSung = Math.max(lastSung, from + (tr.notes[i].articulation === "staccato" ? Math.max(0.05, 0.45 * len) : len));
    }
    // winds and brass, over all the repeats as they are played (a repeat without a gap goes on in the same breath):
    // where the tongue stops a note for the next one, and where the player breathes
    const played = (r: number, i: number) => r * tr.notes.length + i;
    const tongueAt = new Map<number, number>(); // the next note is tongued (starts at this beat)
    const air = new Map<number, { from: number; end?: boolean }>(); // seconds since the player's last breath; end = a breath follows
    if (TONGUED[tr.instrument] !== undefined) {
      const line = Array.from({ length: times }, (_, r) => order.map((i) => {
        const n = tr.notes[i], start = n.start_beat + r * every, end = start + n.duration_beats;
        return { key: played(r, i), r, start, end, on: tempo.sec(W(start)), off: tempo.sec(W(end)), slurred: n.articulation === "legato" || !!n.glide_beats };
      })).flat().sort((a, b) => a.start - b.start || a.key - b.key);
      let breathAt = 0, silentFrom = -Infinity;
      let ending: number[] = []; // the notes that sound to the end of this breath (two parts may end together)
      const breathe = () => { for (const k of ending) air.get(k)!.end = true; };
      line.forEach((n, k) => {
        const p = line[k - 1];
        // (only one line after another: a note held on under the next (two parts written on one track) keeps sounding.
        // The first note of a repeat always has its own attack, so it is tongued)
        if (p && (!n.slurred || n.r !== p.r) && n.start > p.start && p.end <= n.start + 0.05) tongueAt.set(p.key, n.start);
        if (n.on - silentFrom >= TONGUE_REACH - 1e-6) {
          breathe();
          breathAt = n.on;
        }
        air.set(n.key, { from: Math.max(0, n.on - breathAt) });
        if (n.off > silentFrom + 1e-6) ending = [n.key];
        else if (n.off > silentFrom - 1e-6) ending.push(n.key);
        silentFrom = Math.max(silentFrom, n.off);
      });
      breathe();
    }
    const glissDef = (INSTRUMENTS[tr.instrument] as InstrumentDef).gliss;
    for (let r = 0; r < times; r++) {
      tr.notes.forEach((n, ni) => {
        const pitches = Array.isArray(n.pitch) ? n.pitch : [n.pitch];
        const prev = prevTop.get(ni);
        const s0 = W(n.start_beat + r * every);
        const sdur = swung ? W(n.start_beat + r * every + n.duration_beats) - s0 : n.duration_beats;
        let glide = n.glide_beats && prev !== undefined && tops[ni] !== null && !isDrum ? prev - tops[ni]! : 0;
        // fixed-pitch instruments: the glide is a glissando of re-struck steps; the written note sounds at its end
        let glissShift = 0;
        if (glide && glissDef) {
          const run = glissRun(prev!, tops[ni]!, s0, n.glide_beats!, sdur, tempo);
          run.steps.forEach((st, k) => {
            const ev: Ev = { track: ti, midi: st.midi, start: st.start, dur: st.dur, vel: n.velocity * GLISS_VEL, key: hashSeed(ti, r, ni, 1000 + k) };
            if (tr.addons || n.addons) ev.addons = { ...tr.addons, ...n.addons };
            if (tr.addons) {
              const own = Object.keys(tr.addons).filter((id) => !(n.addons && id in n.addons));
              if (own.length) ev.addonsFromTrack = own;
            }
            events.push(ev);
          });
          glissShift = run.shift;
          glide = 0;
        }
        // a note's own voice.vibrato is nearer to it than the track's vibrato
        const vib = n.vibrato !== undefined ? resolveVibrato(n.vibrato) : n.addons?.["voice.vibrato"] !== undefined ? undefined : trackVib;
        const chordMidis = pitches.length > 1 && !isDrum ? pitches.map((p) => noteMidi(p, tr.transpose, false)).filter((m): m is number => m !== null) : [];
        pitches.forEach((p, pi) => {
          const midi = noteMidi(p, tr.transpose, isDrum);
          musicalEnd = Math.max(musicalEnd, s0 + sdur);
          if (midi === null) return;
          const ev: Ev = { track: ti, midi, start: s0 + glissShift, dur: sdur - glissShift, vel: n.velocity, key: hashSeed(ti, r, ni, pi), art: n.articulation };
          if (connected.has(ni)) ev.connected = true;
          const vw = sungOf(tr, n);
          if (vw) {
            ev.vowel = vw;
            const pi0 = prevIdx.get(ni);
            if (connected.has(ni) && pi0 !== undefined) ev.prevVowel = sungOf(tr, tr.notes[pi0]);
          }
          if (connected.has(ni) && prev !== undefined) ev.prevMidi = prev;
          if (chordMidis.length > 1) {
            ev.chord = chordMidis;
            ev.chordKey = hashSeed(ti, r, ni, 0);
          }
          if (cutAt.has(ni) && pitches.length === 1) {
            ev.cutAt = W(cutAt.get(ni)! + r * every);
            if (cutBy.has(ni)) ev.cutKey = hashSeed(ti, r, cutBy.get(ni)!, 0);
          }
          const key = played(r, ni);
          if (air.has(key) && pitches.length === 1) ev.air = air.get(key);
          if (tongueAt.has(key) && pitches.length === 1) ev.tongueAt = W(tongueAt.get(key)!);
          if (glide) {
            ev.glideSemis = glide;
            ev.glideBeats = n.glide_beats;
          }
          if (n.pitch_bend && !isDrum) ev.bend = n.pitch_bend;
          if (vib && !isDrum) ev.vib = vib;
          if (tr.addons || n.addons) ev.addons = { ...tr.addons, ...n.addons };
          if (tr.addons) {
            const own = Object.keys(tr.addons).filter((id) => !(n.addons && id in n.addons));
            if (own.length) ev.addonsFromTrack = own;
          }
          events.push(ev);
        });
      });
    }
  });

  // ---- styles: resolve per track, fall back to retro where a style isn't offered ----
  const trackStyle: Style[] = [];
  let trackStyleGain: number[] = [];
  let warnedReal = false;
  score.tracks.forEach((tr, ti) => {
    const def: InstrumentDef = INSTRUMENTS[tr.instrument];
    const asked: StyleInput = tr.style ?? score.style;
    if (asked === "real" && !warnedReal) {
      warnedReal = true;
      warnings.push('style "real" was removed; rendering it as "model".');
    }
    let st: Style = asked === "real" ? "model" : asked;
    if (!styleRenderer(def, st)) {
      warnings.push(`track ${ti} (${tr.name ?? tr.instrument}): style "${st}" is not available for ${tr.instrument}; using "retro".`);
      st = "retro";
    }
    trackStyle.push(st);
  });
  const machine = score.tracks.map((tr) => !!(INSTRUMENTS[tr.instrument] as InstrumentDef).machine);
  const humanize = trackStyle.map((st, ti) => score.humanize ?? (st === "model" && !machine[ti] ? 0.35 : 0));
  /** the track plays connected notes as one voice (`phrase`) */
  const phrased = score.tracks.map((tr, ti) => !!(INSTRUMENTS[tr.instrument] as InstrumentDef).phrase && (trackStyle[ti] === "model" || (machine[ti] && trackStyle[ti] === "retro")));
  // ---- seating: pan (left–right) and depth (front–back) per track ----
  const seats = resolveSeats(score.tracks, trackStyle, score.seating ?? "auto");
  const shapes = seats.map((st) => depthShape(st.depth, sr));

  // ---- sung phrases: a chain of connected legato notes (or glides) on a `phrase` instrument is one voice ----
  {
    const byTrack = new Map<number, Ev[]>();
    for (const ev of events) {
      if (!phrased[ev.track] || ev.chord) continue;
      let l = byTrack.get(ev.track);
      if (!l) byTrack.set(ev.track, (l = []));
      l.push(ev);
    }
    for (const list of byTrack.values()) {
      list.sort((a, b) => a.start - b.start);
      let head: Ev | null = null;
      let tail: Ev | null = null;
      for (const ev of list) {
        if (head && tail && ev.connected && tail.cutAt !== undefined && Math.abs(ev.start - tail.cutAt) < 1e-6) {
          (head.segs ??= [head]).push(ev);
          ev.merged = true;
          head.cutAt = ev.cutAt;
        } else {
          if (tail) ev.after = tail.start + tail.dur;
          if (head) head.until = ev.start;
          head = ev;
        }
        tail = ev;
      }
    }
  }

  const hasPedals = !!score.pedals && score.tracks.some((t, i) => t.instrument === "piano" && trackStyle[i] === "model");
  if (hasPedals) for (const p of pedalEvents(score)) musicalEnd = Math.max(musicalEnd, p.beat);
  else if (score.pedals) warnings.push("Piano pedals require a piano track with model style.");
  let endBeats = score.length_beats ?? musicalEnd;
  if (score.loop && score.length_beats === undefined) endBeats = Math.ceil(musicalEnd / beatsPerBar - 1e-9) * beatsPerBar;
  if (endBeats <= 0) endBeats = beatsPerBar;
  const endSec = tempo.sec(endBeats);
  const pedalAt = hasPedals ? pianoTimeline(score, b => Math.round(tempo.sec(b) * sr), Math.round(endSec * sr), sr) : null;
  const delayTail = score.delay ? (score.delay.time_beats * spb * Math.log(0.001)) / Math.log(Math.max(0.05, score.delay.feedback)) : 0;
  const tailSec = 1.2 + 3.5 * score.reverb + Math.min(6, delayTail) + 4.5; // 4.5 s covers the longest instrument ring
  const total = Math.ceil((endSec + tailSec) * sr);

  const dryL = new Float32Array(total);
  const dryR = new Float32Array(total);
  const revBus = new Float32Array(total);
  const delBus = new Float32Array(total);

  // ---- per-track dynamics curves (crescendo / diminuendo) ----
  const curves = score.tracks.map((tr) => (tr.dynamics && tr.dynamics.length ? dynamicsCurve(tr.dynamics, tempo, total, sr) : null));

  // ---- filter automation (low-pass sweeps) ----
  const filters = score.tracks.map((tr) => (tr.filter && tr.filter.length ? filterAutomation(tr.filter, tempo, total, sr) : null));

  // ---- sidechain ducking: a gain curve per ducked track from its source track's hits (mix stage, not the tone) ----
  const duckCurves = score.tracks.map((tr, ti) => {
    const d = tr.duck;
    if (!d) return null;
    const src = typeof d.source === "number" ? d.source : score.tracks.findIndex((t) => t.name === d.source);
    if (src < 0 || src >= score.tracks.length || src === ti) {
      warnings.push(`track ${ti} (${tr.name ?? tr.instrument}): duck source ${JSON.stringify(d.source)} is not another track of this score; not ducked.`);
      return null;
    }
    const want = d.pitch !== undefined ? parsePitch(d.pitch) : null;
    const srcDef: InstrumentDef = INSTRUMENTS[score.tracks[src].instrument];
    const hz = humanize[src];
    // hit times as the source plays them (same humanize timing as the render loop below)
    const hits = events
      .filter((e) => e.track === src && (want === null || e.midi === want))
      .map((e) => {
        let jit = hz > 0 ? mulberry32(hashSeed(e.key, 0x68756d))() * 2 - 1 : 0;
        if (hz > 0 && srcDef.chordStroke && e.chordKey !== undefined) jit = mulberry32(hashSeed(e.chordKey, 0x68756d))() * 2 - 1;
        return Math.max(0, Math.round((tempo.sec(e.start) + jit * hz * 0.012) * sr));
      });
    const depth = new Float32Array(total); // dB below full level
    const A = Math.round(d.attack_ms * 0.001 * sr);
    const R = Math.max(1, Math.round(d.release_ms * 0.001 * sr));
    for (const h of hits) {
      // linear in dB: down to amount_db over the attack, back up over the release
      for (let k = 0; k < A + R && h + k < total; k++) {
        const v = d.amount_db * (k < A ? (k + 1) / A : 1 - (k - A) / R);
        if (v > depth[h + k]) depth[h + k] = v;
      }
    }
    const g = new Float32Array(total);
    for (let i = 0; i < total; i++) g[i] = depth[i] > 0 ? Math.pow(10, -depth[i] / 20) : 1;
    return g;
  });

  // ---- range sanity warnings ----
  const rangeIssues = new Map<number, { low: number; high: number }>();

  let rendered = 0;
  const unmappedByInst = new Map<string, Set<string>>();
  // add-ons the score chose that the instrument's model could not use (they would be silently ignored)
  const ignoredByInst = new Map<string, Set<string>>();
  const ignoredAddOn = (inst: string, id: string) => {
    if (!ignoredByInst.has(inst)) ignoredByInst.set(inst, new Set());
    ignoredByInst.get(inst)!.add(id);
  };
  // add-ons the score chose on a track whose style has none (add-ons are model only): "inst|style" → ids
  const offStyleAddOns = new Map<string, Set<string>>();
  const unmapped = (inst: string, m: number) => {
    if (!unmappedByInst.has(inst)) unmappedByInst.set(inst, new Set());
    unmappedByInst.get(inst)!.add(midiToName(m));
  };

  if (audit) {
    audit.begin({
      tracks: score.tracks.map((t) => ({ name: t.name ?? t.instrument, instrument: t.instrument, unpitched: !!(INSTRUMENTS[t.instrument] as InstrumentDef).unpitched })),
      sampleRate: sr,
      beatsPerBar,
      endBeats,
      sec: (b) => tempo.sec(b),
      loop: score.loop,
    });
  }
  // audit: the current track on its own (events come track by track)
  const solo = audit ? new Float32Array(total) : null;
  let soloTrack = -1;
  const flushSolo = () => {
    if (!audit || !solo || soloTrack < 0) return;
    audit.track(soloTrack, solo);
    solo.fill(0);
  };
  const auditVoice = (ev: Ev, voice: Rendered, startSample: number, dur: number) => {
    if (!audit || !solo) return;
    if (ev.track !== soloTrack) {
      flushSolo();
      soloTrack = ev.track;
    }
    const [a, b] = Array.isArray(voice) ? voice : [voice, voice];
    const at = startSample + shapes[ev.track].delay;
    const g = INSTRUMENTS[score.tracks[ev.track].instrument].gain * score.tracks[ev.track].volume * trackStyleGain[ev.track] * shapes[ev.track].gain * 0.5;
    const curve = curves[ev.track];
    const mono = new Float32Array(Math.max(0, Math.min(a.length, total - at)));
    for (let i = 0; i < mono.length; i++) solo[at + i] += mono[i] = (a[i] + b[i]) * g * (curve ? curve[startSample + i] : 1);
    const steady = !(ev.segs && (ev.segs.length > 1 || parseSyllable(ev.vowel).consonant)) && !ev.glideSemis && !ev.bend && ev.cutAt === undefined && (ev.vib?.depth ?? 0) <= 40 && !UNSTEADY.test(`${ev.art ?? ""} ${Object.keys(ev.addons ?? {}).join(" ")}`);
    audit.note({ track: ev.track, midi: ev.midi, start: ev.start, dur, steady }, mono);
  };

  /** A voice at its place in the mix: `add` puts the samples from `a` to `b` (positions in the piece) on the buses. */
  const place = (ti: number, voice: Rendered, startSample: number): { from: number; to: number; add: (a: number, b: number) => void } => {
    const tr = score.tracks[ti];
    const def: InstrumentDef = INSTRUMENTS[tr.instrument];
    const curve = curves[ti];
    const duck = duckCurves[ti];
    const sh = shapes[ti];
    const pan = seats[ti].pan * sh.panK;
    // depth: the direct sound is quieter, later and (air) duller; the reverb send rises (seating.ts)
    const g = def.gain * tr.volume * trackStyleGain[ti] * sh.gain;
    const theta = ((pan + 1) * Math.PI) / 4;
    const sends = DEFAULT_SEND[tr.instrument] ?? { reverb: 1, delay: 0.5 };
    const rs = ((tr.reverb_send ?? sends.reverb) * 0.5 * sh.send) / sh.gain;
    const ds = score.delay ? (tr.delay_send ?? sends.delay) * 0.5 : 0;
    const flt = filters[ti];
    if (flt) voice = filterVoice(voice, flt, startSample, sr); // the track's filter automation (a mix effect)
    startSample += sh.delay;
    if (sh.lp > 0) {
      // air absorption: one pole per voice, from rest (linear, so the same as filtering the track)
      const chans = Array.isArray(voice) ? voice.map((c) => Float32Array.from(c)) : [Float32Array.from(voice)];
      for (const c of chans) {
        let y = 0;
        for (let i = 0; i < c.length; i++) c[i] = y = (1 - sh.lp) * c[i] + sh.lp * y;
      }
      voice = (Array.isArray(voice) ? chans : chans[0]) as Rendered;
    }
    const n = Math.max(0, Math.min((Array.isArray(voice) ? voice[0] : voice).length, total - startSample));
    const from = startSample;
    const to = startSample + n;
    const d = sh.delay;
    if (Array.isArray(voice)) {
      // stereo voice: balance-style panning
      const [vl, vr] = voice;
      const gl = g * Math.SQRT1_2 * Math.min(1, 1 - pan);
      const gr = g * Math.SQRT1_2 * Math.min(1, 1 + pan);
      const add = (a: number, b: number) => {
        for (let j = Math.max(a, from); j < Math.min(b, to); j++) {
          const i = j - from;
          const c = (curve ? curve[j - d] : 1) * (duck ? duck[j - d] : 1);
          const l = vl[i] * gl * c;
          const r = vr[i] * gr * c;
          dryL[j] += l;
          dryR[j] += r;
          revBus[j] += (l + r) * rs;
          delBus[j] += (l + r) * ds;
        }
      };
      return { from, to, add };
    }
    const mono = voice;
    const gl = g * Math.cos(theta);
    const gr = g * Math.sin(theta);
    const add = (a: number, b: number) => {
      for (let j = Math.max(a, from); j < Math.min(b, to); j++) {
        const s = mono[j - from] * (curve ? curve[j - d] : 1) * (duck ? duck[j - d] : 1);
        dryL[j] += s * gl;
        dryR[j] += s * gr;
        const m = s * g * Math.SQRT1_2;
        revBus[j] += m * rs * 2;
        delBus[j] += m * ds * 2;
      }
    };
    return { from, to, add };
  };

  const notes: { jobs: VoiceJob[]; ev: Ev; startSample: number; durSec: number; roll?: number[] }[] = [];
  for (const ev of events) {
    if (ev.merged) continue;
    const tr = score.tracks[ev.track];
    const def: InstrumentDef = INSTRUMENTS[tr.instrument];
    // humanize: small deterministic timing/velocity deviations
    const hz = humanize[ev.track];
    const hr = mulberry32(hashSeed(ev.key, 0x68756d));
    const beat0 = tempo.sec(ev.start);
    // a syllable's consonant is sung before the beat; at the very start of the piece there is no room, so the vowel comes late
    let sung = def.leadIn && phrased[ev.track] && !ev.chord ? def.leadIn(ev.vowel, ev.art) : 0;
    if (phrased[ev.track] && !ev.chord) ev.segs ??= [ev];
    // before that the singer breathes in, as far as the silence allows
    let breath: BreathIn | undefined;
    if (ev.segs && def.breathIn) {
      const end = ev.segs[ev.segs.length - 1];
      const endSec = tempo.sec(end.start + end.dur);
      const q = { voice: tr.voice, addons: ev.addons, gapSec: beat0 - sung - (ev.after === undefined ? 0 : tempo.sec(ev.after)), first: ev.after === undefined };
      breath = { ...def.breathIn({ ...q, phraseSec: endSec - beat0, vel: ev.vel, bare: !parseSyllable(ev.vowel).consonant }), room: ev.until === undefined ? 9 : Math.max(0, tempo.sec(ev.until) - endSec) };
      sung += breath.lead;
    }
    const t0 = Math.max(0, beat0 - sung);
    let jit = hz > 0 ? hr() * 2 - 1 : 0;
    // one stroke across the strings: the whole chord shares one timing (the voice staggers the strings itself)
    if (hz > 0 && def.chordStroke && ev.chordKey !== undefined) jit = mulberry32(hashSeed(ev.chordKey, 0x68756d))() * 2 - 1;
    const startSample = Math.max(0, Math.round((t0 + jit * hz * 0.012) * sr));
    if (startSample >= total) continue;
    if (!def.unpitched) {
      const [rlo, rhi] = singerRange(tr) ?? def.range;
      const lo = parsePitch(rlo)!;
      const hi = parsePitch(rhi)!;
      if (ev.midi < lo - 5 || ev.midi > hi + 5) {
        const issue = rangeIssues.get(ev.track) ?? { low: 0, high: 0 };
        if (ev.midi < lo - 5) issue.low++;
        else issue.high++;
        rangeIssues.set(ev.track, issue);
      }
    }

    // ---- articulation ----
    let durSec = tempo.sec(ev.start + ev.dur) - beat0;
    let vel = hz > 0 ? Math.min(1, Math.max(0.05, ev.vel * (1 + (hr() * 2 - 1) * hz * 0.08))) : ev.vel;
    let attackScale = 1;
    switch (ev.art) {
      case "staccato":
        durSec = Math.max(0.05, durSec * 0.45);
        break;
      case "legato":
        durSec *= 1.08;
        // slurred into from a sounding note: the new pitch speaks at once (no fresh attack swell)
        attackScale = ev.connected ? 0.25 : 0.8;
        break;
      case "accent":
        vel = Math.min(1, vel * 1.2);
        attackScale = 0.5;
        break;
      case "marcato":
        vel = Math.min(1, vel * 1.25);
        durSec *= 0.75;
        attackScale = 0.35;
        break;
    }
    // winds and brass: the next note is tongued, and this one would still sound (or its breath release would) when it
    // starts: the tongue stops this note TONGUED[instrument] s (≤ 20% of the note) before the next one
    let tongueStop = false;
    if (ev.tongueAt !== undefined && trackStyle[ev.track] === "model") {
      const stop = tempo.sec(ev.tongueAt) - t0 - Math.min(TONGUED[tr.instrument], 0.2 * (tempo.sec(ev.start + ev.dur) - t0));
      if (ev.air?.end) {
        // a breath comes first, however short: the note fades into it, and a slurred note's extra length does not fill it
        durSec = Math.min(durSec, Math.max(tempo.sec(ev.start + ev.dur) - t0, stop - TONGUE_REACH));
      } else if (durSec + TONGUE_REACH > stop) {
        durSec = Math.max(0.02, Math.min(durSec, stop));
        tongueStop = true;
      }
    }
    // a slur: this note lasts until the next one really starts (both have their own small timing deviation)
    const late = ev.cutKey === undefined || hz <= 0 ? 0 : (mulberry32(hashSeed(ev.cutKey, 0x68756d))() * 2 - 1 - jit) * hz * 0.012;
    if (late > 0 && !ev.segs && durSec >= tempo.sec(ev.start + ev.dur) - beat0 - 1e-9) durSec = Math.max(durSec, tempo.sec(ev.cutAt!) - t0 + late);
    // a sung phrase: one voice from the first note to the end of the last; it moves pitch and mouth between the notes itself
    let phrase: VoiceJob["phrase"];
    if (ev.segs) {
      const segs = ev.segs;
      const last = segs[segs.length - 1];
      let lastSec = tempo.sec(last.start + last.dur) - tempo.sec(last.start);
      if (last.art === "legato") lastSec *= 1.08;
      else if (last.art === "staccato") lastSec = Math.max(0.05, lastSec * 0.45);
      else if (last.art === "marcato") lastSec *= 0.75;
      durSec = tempo.sec(last.start) - t0 + lastSec;
      durSec = Math.max(durSec, sung + 0.05);
      const on = segs.map((s, k) => (k === 0 ? sung : Math.max(sung, tempo.sec(s.start) - t0)));
      const segVel = segs.map((s, k) => {
        if (k === 0) return vel;
        const r = mulberry32(hashSeed(s.key, 0x68756d));
        return hz > 0 ? Math.min(1, Math.max(0.05, s.vel * (1 + (r() * 2 - 1) * hz * 0.08))) : s.vel;
      });
      phrase = segs.map((s, k) => {
        const n: NonNullable<VoiceJob["phrase"]>[number] = { t: on[k], midi: s.midi, vowel: s.vowel, vel: segVel[k], slide: s.addons?.["voice.glide"] };
        if (k === 0) n.breath = breath;
        else {
          // its own settings; the first note's are the voice's
          n.addons = s.addons ?? {};
          if (s.addonsFromTrack) n.addonsFromTrack = s.addonsFromTrack;
          if (s.vib) n.vibrato = s.vib;
        }
        if (s.glideSemis || s.bend) {
          const gSec = s.glideSemis ? tempo.sec(s.start + (s.glideBeats ?? 0)) - tempo.sec(s.start) : 0;
          n.bend = { cents: (s.glideSemis ?? 0) * 100, sec: gSec, bend: s.bend, dur: tempo.sec(s.start + s.dur) - tempo.sec(s.start) };
          n.held = !!s.glideSemis;
        }
        return n;
      });
    }
    // dynamics also colour the tone: softer passages are darker
    const curve = curves[ev.track];
    const velPre = vel;
    if (curve) vel = Math.max(0.05, Math.min(1, vel * (0.7 + 0.3 * Math.min(1.1, curve[Math.min(total - 1, startSample + Math.round((breath?.lead ?? 0) * sr))]))));
    const baseRng = hashSeed(ev.key, score.seed ?? 1);
    const style = trackStyle[ev.track];
    if (ev.addons && style !== "model" && !(machine[ev.track] && style === "retro")) {
      // only the model style plays add-ons; report what the score asked for (weight > 0), as for the model
      const key = `${tr.instrument}|${style}`;
      for (const [id, w] of Object.entries(ev.addons)) if ((w ?? 0) > 0) (offStyleAddOns.get(key) ?? offStyleAddOns.set(key, new Set()).get(key)!).add(id);
    }
    const job = (dur: number, v: number, seedSalt: number, offset = 0): VoiceJob => {
      const j: VoiceJob = {
        instrument: tr.instrument,
        style,
        sr,
        midi: ev.midi,
        dur,
        vel: v,
        velPre,
        seed: hashSeed(baseRng, seedSalt),
        attackScale,
        art: ev.art,
        addons: ev.addons,
        addonsFromTrack: ev.addonsFromTrack,
        chord: ev.chord,
        voice: tr.voice,
        vowel: ev.vowel,
        prevVowel: ev.prevVowel,
        prevMidi: ev.prevMidi,
        vib: ev.vib,
        phrase,
        vibPhase: (ev.key % 997) / 997,
        tremPhase: (ev.key % 1000) / 1000,
      };
      if (tongueStop) j.tongueStop = true;
      if (ev.air && style === "model") j.air = ev.air;
      if (machine[ev.track]) j.beat = tempo.sec(ev.start + 1) - beat0;
      if (pedalAt && tr.instrument === "piano" && style === "model") j.piano = pedalAt(startSample + Math.round(offset * sr), Math.max(1, Math.round(dur * sr)));
      if (!phrase && (ev.glideSemis || ev.bend)) j.pitch = { cents: (ev.glideSemis ?? 0) * 100, sec: ev.glideSemis ? tempo.sec(ev.start + (ev.glideBeats ?? 0)) - t0 : 0, bend: ev.bend, dur: durSec };
      if (curve) {
        j.curve = curve.subarray(startSample);
        j.curveEnds = true;
      }
      return j;
    };

    // percussive tremolo = a roll of repeated strokes
    if (ev.art === "tremolo" && def.percussive && !def.nativeTremolo) {
      const gap = 1 / 15;
      const strokes = Math.max(1, Math.floor(durSec / gap));
      const jobs: VoiceJob[] = [];
      const roll: number[] = [];
      for (let s = 0; s < strokes; s++) {
        jobs.push({ ...job(gap, vel * (0.55 + 0.1 * (s % 2)), s, s * gap), stroke: true });
        roll.push(startSample + Math.round(s * gap * sr));
      }
      notes.push({ jobs, ev, startSample, durSec, roll });
      continue;
    }
    const j = job(durSec, vel, 0);
    if (ev.cutAt !== undefined) j.cut = Math.max(0, Math.round((tempo.sec(ev.cutAt) - t0 + late + (j.air ? 0.006 : 0.03)) * sr));
    notes.push({ jobs: [j], ev, startSample, durSec });
  }

  /** what note `i` means for the warnings and the count */
  const note = (i: number, results: { ignored: string[]; silent: boolean }[]) => {
    const { ev, roll } = notes[i];
    const inst = score.tracks[ev.track].instrument;
    for (const { ignored, silent } of results) {
      for (const id of ignored) ignoredAddOn(inst, id);
      if (!silent) continue;
      unmapped(inst, ev.midi);
      if (!roll) return;
      break;
    }
    rendered++;
  };
  const outcome = (results: VoiceResult[]) => results.map((r) => ({ ignored: r.ignored, silent: !r.voice }));

  const mix = (i: number, results: VoiceResult[]) => {
    note(i, outcome(results));
    const { ev, startSample, durSec, roll } = notes[i];
    for (let s = 0; s < results.length; s++) {
      const { voice } = results[s];
      if (!voice) break;
      if (audit && !roll) auditVoice(ev, voice, startSample, durSec);
      const v = place(ev.track, voice, roll ? roll[s] : startSample);
      v.add(v.from, v.to);
    }
  };

  // ---- effects: the wet signal of the next stretch, onto the dry one ----
  let wets: { fx: SendEffect; bus: Float32Array; level: number }[] | undefined;
  const effects = (a: number, b: number) => {
    if (!wets) {
      wets = [];
      const type = score.reverb_type === "auto" ? (trackStyle.includes("model") ? "hall" : "classic") : score.reverb_type;
      if (score.reverb > 0) {
        const fx = type === "classic" ? new SchroederReverb(score.reverb, sr) : new Convolver(makeImpulseResponse(type, score.reverb, sr, score.seed ?? 7));
        wets.push({ fx, bus: revBus, level: (type === "classic" ? 0.9 : CONV_WET) * score.reverb });
      }
      if (score.delay && score.delay.mix > 0) wets.push({ fx: new PingPong(score.delay.time_beats * spb, score.delay.feedback, sr), bus: delBus, level: score.delay.mix });
    }
    for (const { fx, bus, level } of wets) {
      const [wl, wr] = fx.next(bus.subarray(a, b));
      for (let i = a; i < b; i++) {
        dryL[i] += wl[i - a] * level;
        dryR[i] += wr[i - a] * level;
      }
    }
  };

  const loopLen = Math.round(endSec * sr);
  const fadeLen = Math.round(0.05 * sr);
  const quiet = 10 ** (-72 / 20);
  /** cut the silence after the end and fade the last 50 ms; returns the length */
  const trim = (L: Float32Array, R: Float32Array): number => {
    let last = loopLen;
    for (let i = L.length - 1; i >= loopLen; i--) {
      if (Math.abs(L[i]) > quiet || Math.abs(R[i]) > quiet) {
        last = i;
        break;
      }
    }
    const length = Math.min(L.length, last + fadeLen);
    const fade = Math.min(length, fadeLen);
    for (let i = 0; i < fade; i++) {
      const g = i / fade;
      L[length - 1 - i] *= g;
      R[length - 1 - i] *= g;
    }
    return length;
  };

  const stream = (raise?: (sample: number) => number): PlanStream => {
    if (audit) throw new Error("The audio check needs the whole piece: it can't listen to a stream.");
    const order = notes.map((_, i) => i).sort((a, b) => notes[a].startSample - notes[b].startSample || a - b);
    // a loop is played once through and rings out; its file folds that ring onto the start, from the mix before the master
    const outL = score.loop ? new Float32Array(total) : dryL;
    const outR = score.loop ? new Float32Array(total) : dryR;
    const master = new Master(score.master_volume, sr);
    const seen: ReturnType<typeof outcome>[] = [];
    // added in the order of a plain render: sums of rounded numbers depend on it
    let sounding: { key: number; from: number; to: number; add: (a: number, b: number) => void }[] = [];
    let taken = 0;
    let made = 0; // finished up to here
    let given = 0; // handed out up to here
    let loud = loopLen; // last sample that keeps the end from being cut
    const run = (until: number) => {
      while (made < total && (made + BLOCK <= until || until >= total)) {
        const [a, b] = [made, Math.min(total, made + BLOCK)];
        for (const v of sounding) if (v.from < b) v.add(a, b);
        sounding = sounding.filter((v) => v.to > b);
        effects(a, b);
        if (score.loop) {
          outL.set(dryL.subarray(a, b), a);
          outR.set(dryR.subarray(a, b), a);
        }
        master.process(outL, outR, a, b);
        for (let i = b - 1; i >= Math.max(a, loud); i--) if (Math.abs(outL[i]) > quiet || Math.abs(outR[i]) > quiet) loud = i;
        made = b;
      }
    };
    const pieces = (to: number) => {
      const [l, r] = [outL.slice(given, to), outR.slice(given, to)];
      if (raise)
        for (let i = 0; i < l.length; i++) {
          l[i] = raise(l[i]);
          r[i] = raise(r[i]);
        }
      given = to;
      return channelsOf(l, r, 1);
    };
    return {
      order,
      take(i, results) {
        seen[i] = outcome(results);
        const { ev, startSample, roll } = notes[i];
        for (let s = 0; s < results.length; s++) {
          const { voice } = results[s];
          if (!voice) break;
          sounding.push({ key: i * 65536 + s, ...place(ev.track, voice, roll ? roll[s] : startSample) });
        }
        taken++;
        const next = taken < order.length ? notes[order[taken]].startSample : total;
        if (made + BLOCK > next && next < total) return null;
        sounding.sort((a, b) => a.key - b.key);
        run(next);
        // the last 50 ms will be faded, wherever they are: keep them until it is clear
        const to = Math.min(made, Math.max(loopLen, loud), total - fadeLen);
        return to > given ? pieces(to) : null;
      },
      end() {
        run(total);
        seen.forEach((r, i) => note(i, r));
        const length = trim(outL, outR);
        const rest = pieces(Math.max(given, length));
        return { rest, result: score.loop ? close(false) : close(true, length, master.maxRed) };
      },
    };
  };

  /** two channels, or one if the score is mono */
  const channelsOf = (L: Float32Array, R: Float32Array, gain: number): Float32Array[] => {
    if (gain !== 1) {
      for (let i = 0; i < L.length; i++) {
        L[i] *= gain;
        R[i] *= gain;
      }
    }
    if (score.stereo) return [L, R];
    const M = new Float32Array(L.length);
    for (let i = 0; i < M.length; i++) M[i] = 0.5 * (L[i] + R[i]);
    return [M];
  };

  const finish = (): RenderResult => {
    flushSolo();
    effects(0, total);
    return close(false);
  };

  /** From the mix with its effects to the result. `mastered`: a stream has done the master and the end already. */
  const close = (mastered: boolean, length = 0, maxRed = 0): RenderResult => {
    {
      for (const [inst, ids] of ignoredByInst)
        warnings.push(`${inst}: add-on${ids.size > 1 ? "s" : ""} ${[...ids].map((x) => `"${x}"`).join(", ")} had no effect (this instrument's model doesn't use ${ids.size > 1 ? "them" : "it"} yet); the notes played as normal.`);
      for (const [key, ids] of offStyleAddOns) {
        const [inst, st] = key.split("|");
        warnings.push(`${inst}: add-on${ids.size > 1 ? "s" : ""} ${[...ids].map((x) => `"${x}"`).join(", ")} had no effect in style "${st}" (add-ons are played only in style "model"); the notes played as normal.`);
      }
      for (const [inst, notes] of unmappedByInst) warnings.push(`${inst}: no stroke mapped to ${[...notes].join(", ")} (skipped). Use ${(INSTRUMENTS as Record<string, InstrumentDef>)[inst]?.strokeMap ?? "the documented note map"}.`);
    }
    for (const [ti, issue] of rangeIssues) {
      const tr = score.tracks[ti];
      const def = INSTRUMENTS[tr.instrument];
      const range = singerRange(tr) ?? def.range;
      warnings.push(
        `track ${ti} (${tr.name ?? tr.instrument}): ${issue.low} note(s) below and ${issue.high} above the recommended range ${range[0]}–${range[1]}.`,
      );
    }

    let L = dryL;
    let R = dryR;
    if (!mastered) {
      // ---- seamless loop: fold everything past the loop point back onto the start ----
      if (score.loop) {
        L = new Float32Array(loopLen);
        R = new Float32Array(loopLen);
        for (let i = 0; i < total; i++) {
          const j = i % loopLen;
          L[j] += dryL[i];
          R[j] += dryR[i];
        }
      }
      const master = new Master(score.master_volume, sr);
      if (score.loop) master.preroll(L, R);
      master.process(L, R, 0, L.length);
      maxRed = master.maxRed;
      length = score.loop ? L.length : trim(L, R);
    }
    L = L.subarray(0, length);
    R = R.subarray(0, length);

    // ---- loudness: lift quiet mixes to a -1 dBFS peak (only ever raises gain) ----
    let gain = 1;
    if (score.normalize) {
      let pk = 0;
      for (let i = 0; i < length; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
      const target = 10 ** (-1 / 20);
      if (pk > 1e-6 && pk < target) gain = Math.min(target / pk, 10 ** (24 / 20));
    }
    const channels = channelsOf(L, R, gain);

    // ---- stats ----
    let peak = 0;
    let sumSq = 0;
    let clipped = 0;
    for (const ch of channels) {
      for (let i = 0; i < ch.length; i++) {
        const a = Math.abs(ch[i]);
        if (a > peak) peak = a;
        if (a >= 0.9999) clipped++;
        sumSq += ch[i] * ch[i];
      }
    }
    const rms = Math.sqrt(sumSq / Math.max(1, length * channels.length));
    if (rendered === 0) warnings.push("No audible notes were rendered (all rests or unmapped).");

    return {
      channels,
      warnings,
      gain,
      ...(audit ? { audit: audit.report(channels) } : {}),
      stats: {
        duration_sec: +(length / sr).toFixed(3),
        channels: channels.length,
        sample_rate: sr,
        notes_rendered: rendered,
        peak: +peak.toFixed(4),
        peak_dbfs: +gainToDb(peak).toFixed(2),
        rms_dbfs: +gainToDb(rms).toFixed(2),
        clipped_samples: clipped,
        limiter_max_reduction_db: +gainToDb(Math.max(1, maxRed)).toFixed(2),
        bars: +(endBeats / beatsPerBar).toFixed(2),
      },
    };
  };

  return {
    notes,
    seconds: endSec,
    tracks: score.tracks.map((t, i) => ({ instrument: t.instrument, style: trackStyle[i] })),
    setGain: (instrument, style, g) => {
      score.tracks.forEach((t, i) => {
        if (t.instrument === instrument && trackStyle[i] === style) trackStyleGain[i] = g;
      });
    },
    mix,
    finish,
    stream,
  };
}
