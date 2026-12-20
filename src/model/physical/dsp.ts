/**
 * DSP building blocks for physical models (waveguides, modal bodies). Pure math, no data.
 * All per-sample objects are small classes with a `tick`, so a model reads like its block diagram.
 */
import type { Rng } from "../../engine/oscillators.js";

/** Delay line with a fractional read (4-point Lagrange). Write one sample per tick, read `d` ≥ 1 samples back. */
export class Delay {
  private buf: Float64Array;
  private w = 0;
  constructor(private n: number) {
    this.buf = new Float64Array(n);
  }
  write(x: number): void {
    this.buf[this.w] = x;
    this.w = this.w + 1 === this.n ? 0 : this.w + 1;
  }
  private at(k: number): number {
    let i = this.w - k;
    while (i < 0) i += this.n;
    return this.buf[i];
  }
  read(d: number): number {
    d = Math.max(1, Math.min(this.n - 3, d));
    const i = Math.floor(d);
    const f = d - i;
    const ym1 = i > 1 ? this.at(i - 1) : this.at(i);
    const y0 = this.at(i);
    const y1 = this.at(i + 1);
    const y2 = this.at(i + 2);
    const c1 = y1 - ym1 / 3 - y0 / 2 - y2 / 6;
    const c2 = (ym1 + y1) / 2 - y0;
    const c3 = (y2 - ym1) / 6 + (y0 - y1) / 2;
    return ((c3 * f + c2) * f + c1) * f + y0;
  }
  /** add v to the line where read(d) looks (linear split between the two nearest samples; for injecting a force) */
  add(d: number, v: number): void {
    d = Math.max(1, Math.min(this.n - 3, d));
    const i = Math.floor(d);
    const f = d - i;
    let a = this.w - i;
    while (a < 0) a += this.n;
    let b = a - 1;
    if (b < 0) b += this.n;
    this.buf[a] += v * (1 - f);
    this.buf[b] += v * f;
  }
  clear(): void {
    this.buf.fill(0);
  }
}

/** One-pole lowpass y = (1−p)·x + p·y (unity gain at DC). */
export class OnePole {
  y = 0;
  constructor(public p: number) {}
  tick(x: number): number {
    this.y = (1 - this.p) * x + this.p * this.y;
    return this.y;
  }
  /** phase delay in samples at frequency f (for tuning a loop that contains this filter) */
  delayAt(f: number, sr: number): number {
    const w = (2 * Math.PI * f) / sr;
    return Math.atan2(this.p * Math.sin(w), 1 - this.p * Math.cos(w)) / w;
  }
}

/** RBJ biquad: lowpass, highpass, bandpass (constant peak), peaking EQ. */
export class Biquad {
  private b0 = 1;
  private b1 = 0;
  private b2 = 0;
  private a1 = 0;
  private a2 = 0;
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;
  constructor(
    private type: "lp" | "hp" | "bp" | "peak",
    private sr: number,
    f: number,
    q: number,
    gainDb = 0,
  ) {
    this.set(f, q, gainDb);
  }
  set(f: number, q: number, gainDb = 0): void {
    const w = (2 * Math.PI * Math.min(f, this.sr * 0.49)) / this.sr;
    const c = Math.cos(w);
    const s = Math.sin(w);
    const al = s / (2 * q);
    const A = Math.pow(10, gainDb / 40);
    let b0: number, b1: number, b2: number, a0: number, a1: number, a2: number;
    switch (this.type) {
      case "lp":
        b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al;
        break;
      case "hp":
        b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al;
        break;
      case "bp":
        b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al;
        break;
      default:
        b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A;
    }
    this.b0 = b0 / a0;
    this.b1 = b1 / a0;
    this.b2 = b2 / a0;
    this.a1 = a1 / a0;
    this.a2 = a2 / a0;
  }
  tick(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

/** A mode of a modal body: frequency Hz, quality factor, signed gain. */
export interface Mode {
  f: number;
  q: number;
  g: number;
}

/**
 * Modal resonator bank (sum of two-pole resonators, constant peak gain) plus a direct path.
 * Equivalent to driving a body with its modal impulse response; signs make anti-resonances between modes.
 */
export class ModalBank {
  private a1: Float64Array;
  private a2: Float64Array;
  private b: Float64Array;
  private g: Float64Array;
  private y1: Float64Array;
  private y2: Float64Array;
  private x1 = 0;
  private x2 = 0;
  constructor(
    modes: Mode[],
    sr: number,
    private direct = 0,
  ) {
    const ok = modes.filter((m) => m.f > 10 && m.f < sr * 0.45);
    const n = ok.length;
    this.a1 = new Float64Array(n);
    this.a2 = new Float64Array(n);
    this.b = new Float64Array(n);
    this.g = new Float64Array(n);
    this.y1 = new Float64Array(n);
    this.y2 = new Float64Array(n);
    ok.forEach((m, i) => {
      const w = (2 * Math.PI * m.f) / sr;
      const r = Math.exp(-w / (2 * Math.max(0.5, m.q)));
      this.a1[i] = 2 * r * Math.cos(w);
      this.a2[i] = -r * r;
      this.b[i] = (1 - r * r) / 2;
      this.g[i] = m.g;
    });
  }
  tick(x: number): number {
    const dx = x - this.x2;
    this.x2 = this.x1;
    this.x1 = x;
    let y = this.direct * x;
    const { a1, a2, b, g, y1, y2 } = this;
    for (let i = 0; i < a1.length; i++) {
      const v = b[i] * dx + a1[i] * y1[i] + a2[i] * y2[i];
      y2[i] = y1[i];
      y1[i] = v;
      y += g[i] * v;
    }
    return y;
  }
}

/**
 * Dense irregular body modes between `from` and `to` Hz (mean spacing `spacing`, Q in [qLo, qHi],
 * random signs and log-normal sizes) from a fixed seed, so a body is the same on every note.
 */
export function denseModes(seed: number, from: number, to: number, spacing: number, qLo: number, qHi: number, gain: number): Mode[] {
  let x = seed >>> 0 || 1;
  const rnd = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out: Mode[] = [];
  for (let f = from + rnd() * spacing; f < to; f += spacing * (0.4 + 1.2 * rnd())) {
    out.push({ f, q: qLo + (qHi - qLo) * rnd(), g: (rnd() < 0.5 ? -1 : 1) * Math.exp(0.5 * (rnd() * 2 - 1)) * gain });
  }
  return out;
}

/** Smoothly evaluate a control function every `step` samples and interpolate (cheap per-sample controls). */
export class Control {
  private t0 = -1;
  private v0 = 0;
  private v1 = 0;
  constructor(
    private fn: (t: number) => number,
    private sr: number,
    private step = 32,
  ) {}
  at(i: number): number {
    const blk = Math.floor(i / this.step);
    if (blk !== this.t0) {
      this.t0 = blk;
      this.v0 = this.fn((blk * this.step) / this.sr);
      this.v1 = this.fn(((blk + 1) * this.step) / this.sr);
    }
    return this.v0 + ((this.v1 - this.v0) * (i - blk * this.step)) / this.step;
  }
}

/** White noise in −1..1 from the note's rng. */
export const white = (rng: Rng) => rng() * 2 - 1;

/**
 * How much flow turbulence a player's blowing makes, 0..1 of the model's `noise` (its ff value), from the
 * dynamic h (0 = pp … 1 = ff). Turbulence grows with flow speed (Reynolds number): a soft, slow airstream is
 * nearly laminar and smooth, a hard one is rough. Shape lo + (1 − lo)·h² is a design value (only the direction has a
 * basis: turbulence strength grows with flow speed and Reynolds number — the numbers are tuned by ear). lo = what is
 * left at pp (a flute's jet stays a bit breathy when soft, so it keeps more).
 */
export function turbulence(h: number, lo: number): number {
  const x = Math.max(0, Math.min(1, h));
  return lo + (1 - lo) * x * x;
}
