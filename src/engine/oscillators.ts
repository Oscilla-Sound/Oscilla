/**
 * Core DSP building blocks: band-limited oscillators (PolyBLEP), noise sources,
 * RBJ-cookbook biquad filters, one-pole filters, envelopes and a seeded PRNG.
 * Everything is plain math on Float32Array / numbers. No dependencies.
 */

export const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// Pitch helpers
// ---------------------------------------------------------------------------

export const midiToFreq = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);
export const cents = (c: number): number => Math.pow(2, c / 1200);
export const dbToGain = (db: number): number => Math.pow(10, db / 20);
export const gainToDb = (g: number): number => (g <= 0 ? -Infinity : 20 * Math.log10(g));

// ---------------------------------------------------------------------------
// Seeded PRNG (mulberry32) so every render is deterministic.
// ---------------------------------------------------------------------------

export type Rng = () => number;

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hash a few integers into a 32-bit seed. */
export function hashSeed(...parts: number[]): number {
  let h = 2166136261 >>> 0;
  for (const p of parts) {
    h ^= Math.floor(p) & 0xffffffff;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

// ---------------------------------------------------------------------------
// PolyBLEP band-limited oscillators
// ---------------------------------------------------------------------------

/** PolyBLEP residual for a discontinuity at phase 0. t, dt in cycles. */
export function polyBlep(t: number, dt: number): number {
  if (t < dt) {
    t /= dt;
    return t + t - t * t - 1;
  }
  if (t > 1 - dt) {
    t = (t - 1) / dt;
    return t * t + t + t + 1;
  }
  return 0;
}

export type Waveform = "sine" | "saw" | "square" | "pulse" | "triangle";

/**
 * Phase-accumulating oscillator. Call `next(freq)` once per sample.
 * `pulseWidth` (0..1) applies to "pulse"/"square" and can be modulated (PWM).
 */
export class Osc {
  phase: number;
  pulseWidth = 0.5;
  constructor(public type: Waveform, public sampleRate: number, phase = 0) {
    this.phase = phase % 1;
  }

  next(freq: number): number {
    const dt = Math.min(0.5, Math.max(0, freq / this.sampleRate));
    const t = this.phase;
    let out: number;
    switch (this.type) {
      case "sine":
        out = Math.sin(TAU * t);
        break;
      case "saw":
        out = 2 * t - 1 - polyBlep(t, dt);
        break;
      case "square":
      case "pulse": {
        const pw = this.type === "square" ? 0.5 : Math.min(0.95, Math.max(0.05, this.pulseWidth));
        out = t < pw ? 1 : -1;
        out += polyBlep(t, dt);
        out -= polyBlep((t + 1 - pw) % 1, dt);
        out -= 2 * pw - 1; // remove DC offset of asymmetric pulses
        break;
      }
      case "triangle":
        out = 1 - 4 * Math.abs(t - 0.5);
        break;
    }
    this.phase += dt;
    if (this.phase >= 1) this.phase -= 1;
    return out;
  }
}

// ---------------------------------------------------------------------------
// Noise
// ---------------------------------------------------------------------------

export class WhiteNoise {
  constructor(private rng: Rng) {}
  next(): number {
    return this.rng() * 2 - 1;
  }
}

/** Paul Kellet's economy pink-noise filter. */
export class PinkNoise {
  private b0 = 0;
  private b1 = 0;
  private b2 = 0;
  constructor(private rng: Rng) {}
  next(): number {
    const w = this.rng() * 2 - 1;
    this.b0 = 0.99765 * this.b0 + w * 0.099046;
    this.b1 = 0.963 * this.b1 + w * 0.2965164;
    this.b2 = 0.57 * this.b2 + w * 1.0526913;
    return (this.b0 + this.b1 + this.b2 + w * 0.1848) * 0.2;
  }
}

/**
 * 808-style "metallic" noise: six detuned square waves at inharmonic ratios.
 * Great raw material for hi-hats and cymbals once high-passed.
 */
export class MetalNoise {
  private oscs: Osc[];
  private freqs = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0];
  constructor(sampleRate: number, private tune = 1, rng: Rng = Math.random) {
    this.oscs = this.freqs.map(() => new Osc("square", sampleRate, rng()));
  }
  next(): number {
    let s = 0;
    for (let i = 0; i < this.oscs.length; i++) s += this.oscs[i].next(this.freqs[i] * this.tune * 1.7);
    return s / this.oscs.length;
  }
}

// ---------------------------------------------------------------------------
// Filters
// ---------------------------------------------------------------------------

export type BiquadType = "lowpass" | "highpass" | "bandpass" | "peaking" | "notch";

/** RBJ Audio-EQ-Cookbook biquad, transposed direct form II. */
export class Biquad {
  private b0 = 1;
  private b1 = 0;
  private b2 = 0;
  private a1 = 0;
  private a2 = 0;
  private z1 = 0;
  private z2 = 0;

  constructor(
    public type: BiquadType,
    public sampleRate: number,
    freq: number,
    q = Math.SQRT1_2,
    gainDb = 0,
  ) {
    this.set(freq, q, gainDb);
  }

  set(freq: number, q = Math.SQRT1_2, gainDb = 0): this {
    const sr = this.sampleRate;
    const f = Math.min(sr * 0.45, Math.max(10, freq));
    const w0 = (TAU * f) / sr;
    const cosw = Math.cos(w0);
    const sinw = Math.sin(w0);
    const alpha = sinw / (2 * Math.max(0.05, q));
    let b0: number, b1: number, b2: number, a0: number, a1: number, a2: number;
    switch (this.type) {
      case "lowpass":
        b0 = (1 - cosw) / 2;
        b1 = 1 - cosw;
        b2 = (1 - cosw) / 2;
        a0 = 1 + alpha;
        a1 = -2 * cosw;
        a2 = 1 - alpha;
        break;
      case "highpass":
        b0 = (1 + cosw) / 2;
        b1 = -(1 + cosw);
        b2 = (1 + cosw) / 2;
        a0 = 1 + alpha;
        a1 = -2 * cosw;
        a2 = 1 - alpha;
        break;
      case "bandpass": // constant 0 dB peak gain
        b0 = alpha;
        b1 = 0;
        b2 = -alpha;
        a0 = 1 + alpha;
        a1 = -2 * cosw;
        a2 = 1 - alpha;
        break;
      case "notch":
        b0 = 1;
        b1 = -2 * cosw;
        b2 = 1;
        a0 = 1 + alpha;
        a1 = -2 * cosw;
        a2 = 1 - alpha;
        break;
      case "peaking": {
        const A = Math.pow(10, gainDb / 40);
        b0 = 1 + alpha * A;
        b1 = -2 * cosw;
        b2 = 1 - alpha * A;
        a0 = 1 + alpha / A;
        a1 = -2 * cosw;
        a2 = 1 - alpha / A;
        break;
      }
    }
    this.b0 = b0 / a0;
    this.b1 = b1 / a0;
    this.b2 = b2 / a0;
    this.a1 = a1 / a0;
    this.a2 = a2 / a0;
    return this;
  }

  process(x: number): number {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }

  processBuffer(buf: Float32Array): Float32Array {
    for (let i = 0; i < buf.length; i++) buf[i] = this.process(buf[i]);
    return buf;
  }
}

/** One-pole lowpass (6 dB/oct). Cheap smoothing / damping. */
export class OnePoleLP {
  private y = 0;
  private a = 0;
  constructor(private sampleRate: number, freq: number) {
    this.set(freq);
  }
  set(freq: number): void {
    this.a = Math.exp((-TAU * Math.min(freq, this.sampleRate * 0.49)) / this.sampleRate);
  }
  process(x: number): number {
    this.y = x * (1 - this.a) + this.y * this.a;
    return this.y;
  }
}

/** DC blocker (one-pole highpass ~ 20 Hz). */
export class DCBlocker {
  private x1 = 0;
  private y1 = 0;
  private r: number;
  constructor(sampleRate: number) {
    this.r = 1 - (TAU * 20) / sampleRate;
  }
  process(x: number): number {
    const y = x - this.x1 + this.r * this.y1;
    this.x1 = x;
    this.y1 = y;
    return y;
  }
}

// ---------------------------------------------------------------------------
// Envelopes
// ---------------------------------------------------------------------------

export interface ADSR {
  attack: number; // seconds
  decay: number; // seconds (time constant-ish: reaches ~sustain after `decay`)
  sustain: number; // 0..1
  release: number; // seconds to reach -60 dB after note-off
}

/** Envelope level while the key is held (t < noteDuration). */
function heldLevel(t: number, env: ADSR): number {
  const a = Math.max(0.001, env.attack);
  if (t < a) {
    // slightly convex attack, reads as "smooth" to the ear
    const x = t / a;
    return Math.sin((x * Math.PI) / 2);
  }
  const td = t - a;
  const d = Math.max(0.001, env.decay);
  return env.sustain + (1 - env.sustain) * Math.exp((-4.6 * td) / d);
}

/**
 * Render an ADSR envelope into a buffer of `length` samples.
 * `noteDur` is the key-down time in seconds. Release is exponential (−60 dB at `release`).
 */
export function adsr(length: number, sampleRate: number, noteDur: number, env: ADSR): Float32Array {
  const out = new Float32Array(length);
  const relLevel = heldLevel(noteDur, env);
  const r = Math.max(0.005, env.release);
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    out[i] = t < noteDur ? heldLevel(t, env) : relLevel * Math.exp((-6.9 * (t - noteDur)) / r);
  }
  fadeEdges(out, sampleRate);
  return out;
}

/** Tiny fades at buffer edges so no note ever starts or ends with a click. */
export function fadeEdges(buf: Float32Array, sampleRate: number, inMs = 0.5, outMs = 4): void {
  const nIn = Math.min(buf.length, Math.floor((inMs / 1000) * sampleRate));
  for (let i = 0; i < nIn; i++) buf[i] *= i / nIn;
  const nOut = Math.min(buf.length, Math.floor((outMs / 1000) * sampleRate));
  for (let i = 0; i < nOut; i++) buf[buf.length - 1 - i] *= i / nOut;
}

/** Exponential decay helper: value of e^(-t/tau). */
export const expDecay = (t: number, tau: number): number => Math.exp(-t / Math.max(1e-4, tau));

/** Symmetric soft saturation. */
export const softClip = (x: number): number => Math.tanh(x);
