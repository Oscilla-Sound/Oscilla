/**
 * Shared DSP helpers for the retro / chip voices and the choir: velocity
 * curve, articulation-aware attack, vibrato ramps and a harmonic-oscillator voice.
 */
import { mulberry32, type Rng, TAU } from "../oscillators.js";
import type { NoteContext } from "../types.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
export const velAmp = (v: number): number => Math.pow(clamp(v, 0.05, 1), 1.3);
export const att = (base: number, ctx: NoteContext): number => Math.max(0.003, base * (ctx.attackScale ?? 1));
export const ramp = (t: number, delay: number, r: number): number => (t < delay ? 0 : Math.min(1, (t - delay) / r));
export const subRng = (rng: Rng): Rng => mulberry32(Math.floor(rng() * 4294967296));
/** Gaussian bump on a log-frequency axis (for formants / bell resonances). */
export const bump = (f: number, fc: number, widthOct: number): number => {
  const o = Math.log2(Math.max(1, f) / fc);
  return Math.exp(-(o * o) / (2 * widthOct * widthOct));
};

/** Smooth random signal in [-1, 1] (cosine-interpolated random points). */
export class Jitter {
  private a = 0;
  private b: number;
  private ph = 1;
  private inc: number;
  constructor(private rng: Rng, rateHz: number, callRate: number) {
    this.inc = rateHz / callRate;
    this.b = rng() * 2 - 1;
  }
  next(): number {
    this.ph += this.inc;
    if (this.ph >= 1) {
      this.ph -= Math.floor(this.ph);
      this.a = this.b;
      this.b = this.rng() * 2 - 1;
    }
    const x = this.ph;
    return this.a + (this.b - this.a) * x * x * (3 - 2 * x);
  }
}

// ---------------------------------------------------------------------------
// Harmonic (additive) engine — harmonics locked to a moving fundamental.
// Uses the Chebyshev recurrence sin(nθ) = 2cosθ·sin((n−1)θ) − sin((n−2)θ),
// so 40 harmonics cost ~40 multiply-adds per sample.
// ---------------------------------------------------------------------------

interface HarmOpts {
  len: number;
  sr: number;
  maxHarm: number;
  maxFreq: number;
  /** instantaneous f0; called exactly once per sample, in order */
  freq(i: number): number;
  /** fill harmonic amplitudes (index 0 = fundamental); called once per 32-sample block */
  amps(i: number, f0: number, nh: number, out: Float32Array): void;
}

export function harmonicVoice(o: HarmOpts): Float32Array {
  const { len, sr } = o;
  const out = new Float32Array(len);
  const BL = 32;
  const N = o.maxHarm;
  const f0a = new Float32Array(len);
  for (let i = 0; i < len; i++) f0a[i] = o.freq(i);
  const nhOf = (f: number) => Math.max(1, Math.min(N, Math.floor(o.maxFreq / Math.max(1, f))));
  const cur = new Float32Array(N);
  const nxt = new Float32Array(N);
  const stp = new Float32Array(N);
  const fill = (i: number, dst: Float32Array) => {
    const f = f0a[Math.min(i, len - 1)];
    dst.fill(0);
    const nh = nhOf(f);
    o.amps(i, f, nh, dst);
    for (let n = 1; n <= nh; n++) {
      const w = (o.maxFreq - n * f) / (0.15 * o.maxFreq); // fade harmonics near the ceiling
      if (w < 1) dst[n - 1] *= Math.max(0, w);
    }
  };
  fill(0, cur);
  let ph = 0;
  for (let b = 0; b < len; b += BL) {
    const e = Math.min(len, b + BL);
    fill(e, nxt);
    const nh = Math.max(nhOf(f0a[b]), nhOf(f0a[e - 1]));
    const inv = 1 / (e - b);
    for (let k = 0; k < nh; k++) stp[k] = (nxt[k] - cur[k]) * inv;
    for (let i = b; i < e; i++) {
      ph += f0a[i] / sr;
      ph -= Math.floor(ph);
      const th = TAU * ph;
      const s1 = Math.sin(th);
      const c2 = 2 * Math.cos(th);
      let sp = 0;
      let sc = s1;
      let acc = cur[0] * s1;
      cur[0] += stp[0];
      for (let n = 1; n < nh; n++) {
        const sn = c2 * sc - sp;
        sp = sc;
        sc = sn;
        acc += cur[n] * sn;
        cur[n] += stp[n];
      }
      out[i] = acc;
    }
    cur.set(nxt);
  }
  return out;
}

export const buffer = (seconds: number, sr: number): Float32Array =>
  new Float32Array(Math.max(1, Math.ceil(seconds * sr)));

/** Delayed vibrato depth ramp: 0 before `delay`, ramps to 1 over `ramp` seconds. */
export const vibRamp = (t: number, delay: number, ramp: number): number =>
  t < delay ? 0 : Math.min(1, (t - delay) / ramp);
