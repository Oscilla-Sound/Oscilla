/**
 * Small building blocks for model instruments and add-ons.
 * Pure helpers: no data, no measured numbers.
 */
import { Biquad, type Rng } from "../engine/oscillators.js";
import type { SourceOut } from "./types.js";

export const log2 = Math.log2;
export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
export const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
/** smooth 0→1 between a and b */
export const smooth = (x: number, a: number, b: number) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};

/**
 * Smooth random signal in −1..1 (cosine-interpolated random points `rate` per second).
 * Random access by time; points are made lazily so any t order works.
 */
export class SmoothNoise {
  private pts: number[] = [];
  constructor(
    private rng: Rng,
    private rate: number,
  ) {}
  private pt(i: number) {
    while (this.pts.length <= i) this.pts.push(this.rng() * 2 - 1);
    return this.pts[i];
  }
  at(t: number): number {
    const x = Math.max(0, t * this.rate);
    const i = Math.floor(x);
    const f = x - i;
    const w = 0.5 - 0.5 * Math.cos(Math.PI * f);
    return this.pt(i) * (1 - w) + this.pt(i + 1) * w;
  }
}

/**
 * Phase (in cycles) of an oscillator whose rate changes with time: ∫ rate(t) dt,
 * integrated on a fixed grid and cached, so lookups can come in any order.
 */
export class Phase {
  private grid: number[] = [0];
  constructor(
    private rate: (t: number) => number,
    private start = 0,
    private step = 0.002,
  ) {}
  at(t: number): number {
    const x = Math.max(0, t / this.step);
    const i = Math.floor(x);
    const g = this.grid;
    while (g.length <= i + 1) {
      const j = g.length - 1;
      g.push(g[j] + this.rate((j + 0.5) * this.step) * this.step);
    }
    return this.start + g[i] + (g[i + 1] - g[i]) * (x - i);
  }
}

/**
 * Band-limited noise with roughly unit rms (white noise through an RBJ bandpass,
 * level-corrected for its bandwidth). `hz` may change over time via `set`.
 */
export class BandNoise {
  private bp: Biquad;
  private g = 1;
  constructor(
    private rng: Rng,
    private sr: number,
    hz: number,
    private q: number,
  ) {
    this.bp = new Biquad("bandpass", sr, hz, q);
    this.gain(hz);
  }
  private gain(hz: number) {
    const f = Math.min(hz, this.sr * 0.45);
    this.g = 1 / (0.577 * Math.sqrt(Math.min(1, (Math.PI * f) / (this.q * this.sr))));
  }
  set(hz: number) {
    this.bp.set(hz, this.q);
    this.gain(hz);
  }
  next(): number {
    return this.bp.process(this.rng() * 2 - 1) * this.g;
  }
}

/** Unit-rms highpassed white noise (for hiss, sizzle). */
export class HighNoise {
  private hp: Biquad;
  private g: number;
  constructor(
    private rng: Rng,
    sr: number,
    hz: number,
  ) {
    this.hp = new Biquad("highpass", sr, hz, 0.7);
    this.g = 1 / (0.577 * Math.sqrt(Math.max(0.05, 1 - (2 * hz) / sr)));
  }
  next(): number {
    return this.hp.process(this.rng() * 2 - 1) * this.g;
  }
}

/** dB → amplitude for noise levels given re. the harmonic sum (0.25 rms). */
export const noiseAmp = (db: number) => 0.25 * Math.pow(10, db / 20);

// ---------------------------------------------------------------------------
// Source helpers (stage 2)
// ---------------------------------------------------------------------------

export interface HarmonicOpts {
  /** number of partials */
  n: number;
  /** spectral slope, dB per octave of partial number (negative = darker) */
  slope: number;
  /** extra dB on even partials (negative = clarinet-like odd emphasis) */
  even?: number;
  /** extra slope above partial `knee`, dB/oct */
  knee?: number;
  kneeSlope?: number;
  /** stretch (stiffness): ratio_k = k·sqrt(1 + B k²) */
  B?: number;
  /** per-partial extra dB (index 0 = fundamental) */
  extra?: (k: number) => number;
}

/** A harmonic (or slightly stretched) source with a few shape controls. */
export function harmonic(o: HarmonicOpts): SourceOut {
  const ratio: number[] = [];
  const db: number[] = [];
  for (let k = 1; k <= o.n; k++) {
    ratio.push(o.B ? k * Math.sqrt(1 + o.B * k * k) : k);
    let d = o.slope * log2(k);
    if (k % 2 === 0 && o.even) d += o.even;
    if (o.knee && k > o.knee) d += (o.kneeSlope ?? 0) * log2(k / o.knee);
    if (o.extra) d += o.extra(k - 1);
    db.push(d);
  }
  return { ratio, db };
}

/** Number of partials that fit under `maxHz` (at least 1, at most `cap`). */
export const partialsUnder = (f0: number, maxHz: number, cap = 64) => Math.max(1, Math.min(cap, Math.floor(maxHz / f0)));

// ---------------------------------------------------------------------------
// Resonator helpers (stage 4, absolute Hz)
// ---------------------------------------------------------------------------

/** A resonance peak in dB: gain at f, Q = f/bandwidth (log-frequency bell). */
export function peakDb(f: number, fc: number, gainDb: number, q: number): number {
  // bandwidth in octaves ≈ 1.4427 / q for moderate Q; bell shape on log2 axis
  const bwOct = 1.4427 / Math.max(0.3, q);
  const x = log2(f / fc) / (bwOct / 2);
  return gainDb / (1 + x * x);
}

/** Sum of peaks: [hz, dB, Q][] */
export const peaksDb = (f: number, peaks: [number, number, number][]) => {
  let d = 0;
  for (const [fc, g, q] of peaks) d += peakDb(f, fc, g, q);
  return d;
};

/** Smooth lowpass roll-off: 0 dB below fc, then `slope` dB/oct (negative). */
export const rolloffDb = (f: number, fc: number, slope: number) => {
  const x = log2(f / fc);
  return x <= -0.5 ? 0 : x >= 0.5 ? slope * x : (slope * (x + 0.5) * (x + 0.5)) / 2;
};

/** Smooth highpass: 0 dB above fc, `slope` dB/oct (positive) going down. */
export const highpassDb = (f: number, fc: number, slope: number) => rolloffDb(fc * fc / Math.max(1, f), fc, -slope);
