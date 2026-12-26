/**
 * Building blocks of the electronic instruments (supersaw, synth_pluck, bass_808, wobble_bass, drum_machine,
 * transition_fx): what an analog-style synthesizer is made of, run in the time domain at twice the sample rate.
 *
 * Here the filter and the overdrive are parts of the instrument, as the bore is part of a flute: nothing is applied to a
 * finished sound.
 *
 * Design values; sources: band-limited steps (PolyBLEP; Välimäki & Huovilainen, IEEE Signal Processing Magazine 24(2), 2007);
 * state-variable filter with trapezoidal integrators (Zavalishin, "The Art of VA Filter Design"), which stays stable while its
 * cutoff moves fast; windowed-sinc decimation. No numbers measured from recordings or from hardware are used.
 */
import { polyBlep } from "../../engine/oscillators.js";
import type { NoteInfo, PhysIO } from "../types.js";

/** oversampling factor of every voice */
export const OS = 2;
/** pitch, envelopes and cutoffs are read every CTRL oversampled samples */
export const CTRL = 16;

export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (x: number) => {
  const u = clamp(x, 0, 1);
  return u * u * (3 - 2 * u);
};
export const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/** A phase accumulator with the classic waveforms. `dt` = frequency / sample rate. */
export class Vco {
  constructor(public ph = 0) {}
  private step(dt: number) {
    this.ph += dt;
    if (this.ph >= 1) this.ph -= Math.floor(this.ph);
  }
  saw(dt: number): number {
    const t = this.ph;
    const y = 2 * t - 1 - polyBlep(t, dt);
    this.step(dt);
    return y;
  }
  pulse(dt: number, w: number): number {
    const t = this.ph;
    const y = (t < w ? 1 : -1) + polyBlep(t, dt) - polyBlep((t + 1 - w) % 1, dt) - (2 * w - 1);
    this.step(dt);
    return y;
  }
  sine(dt: number): number {
    const y = Math.sin(2 * Math.PI * this.ph);
    this.step(dt);
    return y;
  }
}

/** State-variable filter: low, band (0 dB at the peak) and high outputs of the same two integrators. */
export class Svf {
  private g = 0;
  private k = 1;
  private a = 1;
  private s1 = 0;
  private s2 = 0;
  low = 0;
  band = 0;
  high = 0;
  constructor(private sr: number, fc = 1000, q = Math.SQRT1_2) {
    this.set(fc, q);
  }
  set(fc: number, q: number) {
    this.g = Math.tan((Math.PI * clamp(fc, 5, 0.45 * this.sr)) / this.sr);
    this.k = 1 / Math.max(0.3, q);
    this.a = 1 / (1 + this.g * (this.g + this.k));
  }
  run(x: number) {
    const { g, k } = this;
    this.high = (x - (g + k) * this.s1 - this.s2) * this.a;
    const v1 = g * this.high + this.s1;
    this.s1 = g * this.high + v1;
    const v2 = g * v1 + this.s2;
    this.s2 = g * v1 + v2;
    this.low = v2;
    this.band = v1 * k;
  }
  lp(x: number): number {
    this.run(x);
    return this.low;
  }
  hp(x: number): number {
    this.run(x);
    return this.high;
  }
  bp(x: number): number {
    this.run(x);
    return this.band;
  }
}

/** 24 dB/oct resonant low-pass: a resonant section, then a flat one. */
export class Lp4 {
  private a: Svf;
  private b: Svf;
  constructor(sr: number) {
    this.a = new Svf(sr);
    this.b = new Svf(sr);
  }
  set(fc: number, q: number) {
    this.a.set(fc, q);
    this.b.set(fc, 0.62);
  }
  lp(x: number): number {
    return this.b.lp(this.a.lp(x));
  }
}

const TAPS = 47;
/** low-pass at 0.45 of the output rate, Blackman window */
const FIR = (() => {
  const h = new Float64Array(TAPS);
  const mid = (TAPS - 1) / 2;
  const fc = 0.45 / OS;
  let sum = 0;
  for (let i = 0; i < TAPS; i++) {
    const x = i - mid;
    const w = 0.42 - 0.5 * Math.cos((2 * Math.PI * i) / (TAPS - 1)) + 0.08 * Math.cos((4 * Math.PI * i) / (TAPS - 1));
    h[i] = (x === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * x) / (Math.PI * x)) * w;
    sum += h[i];
  }
  return h.map((v) => v / sum);
})();

/** Oversampled buffer → output rate, without delay. */
export function decimate(x: Float64Array): Float32Array {
  const n = Math.floor(x.length / OS);
  const out = new Float32Array(n);
  const mid = (TAPS - 1) / 2;
  for (let i = 0; i < n; i++) {
    const c = i * OS - mid;
    const a = Math.max(0, -c);
    const b = Math.min(TAPS, x.length - c);
    let s = 0;
    for (let j = a; j < b; j++) s += FIR[j] * x[c + j];
    out[i] = s;
  }
  return out;
}

/** An oversampled voice of `seconds`: `ctrl` runs every CTRL samples (time in s), `tick` once per sample. */
export function runVoice(seconds: number, sr: number, ctrl: (t: number) => void, tick: (t: number) => number): Float32Array {
  const srx = sr * OS;
  const x = new Float64Array(Math.max(CTRL, Math.ceil(seconds * srx)));
  for (let i = 0; i < x.length; i++) {
    if (i % CTRL === 0) ctrl(i / srx);
    x[i] = tick(i / srx);
  }
  return decimate(x);
}

/** Loudness of a velocity re. velocity 0.7 (the engine's velocity curve). */
export const velLevel = (v: number) => Math.pow(clamp(v, 0.05, 1) / 0.7, 1.3);

/**
 * Pitch (Hz) and level of a keyboard line at t: one note, or the legato line of a single-voice synth (`segs`), where the
 * oscillator keeps running and only its pitch moves: over `porta` s, or as the score's glide says.
 */
export function line(n: NoteInfo, io: PhysIO, porta = 0.018): { f(t: number): number; level(t: number): number } {
  const segs = n.segs;
  if (!segs?.length) return { f: (t) => io.f0At(t), level: () => velLevel(n.vel) };
  const at = (t: number) => {
    let k = 0;
    while (k + 1 < segs.length && t >= segs[k + 1].t) k++;
    return k;
  };
  /** semitones of note k at t, its own glide and bend included */
  const semis = (k: number, t: number) => segs[k].midi + (segs[k].bend ? 12 * Math.log2(segs[k].bend!(t - segs[k].t)) : 0);
  return {
    f(t) {
      const k = at(t);
      let m = semis(k, t);
      if (k > 0 && !segs[k].held) {
        const u = (t - segs[k].t) / porta;
        if (u < 1) m = lerp(semis(k - 1, segs[k].t), m, smooth(u));
      }
      return hz(m) * Math.pow(2, (io.centsAt?.(t) ?? 0) / 1200);
    },
    level(t) {
      const k = at(t);
      const v = velLevel(segs[k].vel ?? n.vel);
      return k === 0 ? v : lerp(velLevel(segs[k - 1].vel ?? n.vel), v, smooth((t - segs[k].t) / 0.02));
    },
  };
}

/** Amplifier envelope: attack, exponential fall to `sustain` (time constant `decay`), release (−60 dB in `release`) at key-up. */
export function ampEnv(t: number, dur: number, e: { attack: number; decay: number; sustain: number; release: number }): number {
  const held = (u: number) => (u < e.attack ? Math.sin((Math.PI / 2) * (u / e.attack)) : e.sustain + (1 - e.sustain) * Math.exp(-(u - e.attack) / e.decay));
  return t < dur ? held(t) : held(dur) * Math.exp((-6.9 * (t - dur)) / e.release);
}

/** A score setting (physical add-on, weight 0..1) or its default. */
export const setting = (n: NoteInfo, id: string, def: number): number => n.addons?.[id] ?? def;

/** Six square waves at unrelated pitches: the raw metal of an electronic hi-hat or cymbal. The ratios are design values. */
export class SquareMetal {
  private o: Vco[];
  private static R = [1, 1.342, 1.617, 2.113, 2.761, 3.274];
  constructor(rng: () => number) {
    this.o = SquareMetal.R.map(() => new Vco(rng()));
  }
  next(dt: number): number {
    let s = 0;
    for (let i = 0; i < 6; i++) s += this.o[i].pulse(dt * SquareMetal.R[i], 0.5);
    return s / 2.45; // unit power
  }
}
