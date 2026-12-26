/**
 * "chip" style — NES/2A03-flavoured 8-bit voices.
 *
 * Authentic quirks that make chiptune sound like chiptune:
 *  - envelopes and vibrato update at the 60 Hz frame rate, volume in 16 steps
 *  - pitches snap to what an 11-bit period register can actually produce
 *  - 12.5 / 25 / 50 % pulse duties, a 4-bit stepped 32-step triangle
 *  - LFSR noise (long mode = hiss, short mode = metallic) for percussion
 */
import { Biquad, cents, fadeEdges, Osc } from "../oscillators.js";
import type { NoteContext, Rendered } from "../types.js";

export type ChipWave = "pulse12" | "pulse25" | "pulse50" | "triangle";

export interface ChipCfg {
  wave: ChipWave;
  a: number;
  d: number;
  s: number;
  r: number;
  /** [delay s, depth cents, rate Hz] */
  vib?: [number, number, number];
  /** cents below pitch at note-on, gliding up over 50 ms */
  slide?: number;
  /** ring out (ignore note-off) — mallets, plucks */
  ring?: boolean;
  /** pitch multiplier at onset decaying to 1 with this time constant: [mult, tau] */
  sweep?: [number, number];
  /** climb: [pitch multiplier reached, seconds] */
  rise?: [number, number];
}

const CPU = 1789773;
const DUTY: Record<string, number> = { pulse12: 0.125, pulse25: 0.25, pulse50: 0.5 };
const TRI32 = Array.from({ length: 32 }, (_, i) => (i < 16 ? 15 - i : i - 16)).map((v) => v / 7.5 - 1);

/** Frequency the 2A03 can actually play nearest to `f`. */
function nesFreq(f: number, triangle: boolean): number {
  const div = triangle ? 32 : 16;
  const period = Math.max(8, Math.min(2047, Math.round(CPU / (div * f) - 1)));
  return CPU / (div * (period + 1));
}

function envAt(t: number, dur: number, c: ChipCfg): number {
  const held = (x: number) => (x < c.a ? (c.a > 0 ? x / c.a : 1) : c.d > 0 ? Math.max(c.s, 1 - ((1 - c.s) * (x - c.a)) / c.d) : c.s);
  if (c.ring || t < dur) return held(t);
  const l = held(dur);
  return c.r > 0 ? Math.max(0, l * (1 - (t - dur) / c.r)) : 0;
}

/** Shared output stage: NES-ish 90 Hz highpass and 14 kHz lowpass. */
function nesOut(buf: Float32Array, sr: number): Float32Array {
  const hp = new Biquad("highpass", sr, 90, 0.7);
  const lp = new Biquad("lowpass", sr, 14000, 0.7);
  for (let i = 0; i < buf.length; i++) buf[i] = lp.process(hp.process(buf[i]));
  fadeEdges(buf, sr, 0.3, 3);
  return buf;
}

export function chipTone(ctx: NoteContext, c: ChipCfg): Rendered {
  const { freq, dur, vel, sampleRate: sr } = ctx;
  const lenSec = c.ring ? c.a + c.d + 0.03 : dur + c.r + 0.03;
  const len = Math.ceil(lenSec * sr);
  const out = new Float32Array(len);
  const tri = c.wave === "triangle";
  const osc = new Osc("pulse", sr, 0);
  osc.pulseWidth = DUTY[c.wave] ?? 0.5;
  const frameLen = sr / 60;
  const volScale = 0.4 + 0.6 * vel;
  let ph = 0;
  let frame = -1;
  let level = 0;
  let fq = freq;
  for (let i = 0; i < len; i++) {
    const fi = Math.floor(i / frameLen);
    if (fi !== frame) {
      frame = fi;
      const tf = fi / 60;
      // during the attack a frame takes the level the ramp reaches by its end: read at its start, the first frame
      // of every attacked voice was silent and its notes started a frame (~17 ms) late
      const te = tf < c.a ? Math.min(c.a, tf + 1 / 60) : tf;
      level = Math.round(envAt(te, dur, c) * volScale * 15) / 15;
      let f = freq;
      if (c.slide) f *= cents(-c.slide * Math.max(0, 1 - tf / 0.05));
      if (c.sweep) f *= 1 + (c.sweep[0] - 1) * Math.exp(-tf / c.sweep[1]);
      if (c.rise) f *= c.rise[0] ** Math.min(1, tf / c.rise[1]);
      if (c.vib && tf > c.vib[0]) {
        const x = (tf * c.vib[2]) % 1;
        f *= cents(c.vib[1] * (x < 0.5 ? 4 * x - 1 : 3 - 4 * x));
      }
      fq = nesFreq(f, tri);
    }
    let s: number;
    if (tri) {
      ph += fq / sr;
      ph -= Math.floor(ph);
      s = TRI32[Math.floor(ph * 32) & 31];
    } else {
      s = osc.next(fq);
    }
    out[i] = s * level * 0.5;
  }
  return nesOut(out, sr);
}

/** 15-bit LFSR noise channel clocked at `rate` Hz. */
class Lfsr {
  private reg = 1;
  private acc = 0;
  private bit = 1;
  constructor(private short: boolean, private sr: number) {}
  next(rate: number): number {
    this.acc += rate / this.sr;
    while (this.acc >= 1) {
      this.acc -= 1;
      const fb = (this.reg & 1) ^ ((this.reg >> (this.short ? 6 : 1)) & 1);
      this.reg = (this.reg >> 1) | (fb << 14);
      this.bit = this.reg & 1;
    }
    return this.bit ? 1 : -1;
  }
}

function chipPerc(
  ctx: NoteContext,
  len: number,
  parts: { tri?: (t: number) => number; triEnv?: (t: number) => number; noise?: { short: boolean; rate: number | ((t: number) => number); env: (t: number) => number } },
): Float32Array {
  const sr = ctx.sampleRate;
  const n = Math.ceil(len * sr);
  const out = new Float32Array(n);
  const lfsr = parts.noise ? new Lfsr(parts.noise.short, sr) : null;
  const frameLen = sr / 60;
  let ph = 0;
  let frame = -1;
  let tl = 0;
  let nl = 0;
  let fq = 0;
  let nr = 0;
  const vs = 0.4 + 0.6 * ctx.vel;
  for (let i = 0; i < n; i++) {
    const fi = Math.floor(i / frameLen);
    if (fi !== frame) {
      frame = fi;
      const tf = fi / 60;
      tl = parts.triEnv ? Math.round(parts.triEnv(tf) * vs * 15) / 15 : 0;
      nl = parts.noise ? Math.round(parts.noise.env(tf) * vs * 15) / 15 : 0;
      nr = parts.noise ? (typeof parts.noise.rate === "number" ? parts.noise.rate : parts.noise.rate(tf)) : 0;
      fq = parts.tri ? nesFreq(parts.tri(tf), true) : 0;
    }
    let s = 0;
    if (parts.tri) {
      ph += fq / sr;
      ph -= Math.floor(ph);
      s += TRI32[Math.floor(ph * 32) & 31] * tl;
    }
    if (lfsr && parts.noise) s += lfsr.next(nr) * nl * 0.6;
    out[i] = s * 0.5;
  }
  return nesOut(out, sr);
}

const lin = (len: number) => (t: number) => Math.max(0, 1 - t / len);
const CHIP_TOM: Record<number, number> = { 41: 90, 43: 110, 45: 135, 47: 160, 48: 190, 50: 225 };

export function chipDrum(ctx: NoteContext): Rendered | null {
  const m = Math.round(ctx.midi);
  const trim = 0.9;
  let s: Float32Array;
  if (m === 35 || m === 36) s = chipPerc(ctx, 0.16, { tri: (t) => 50 + 200 * Math.exp(-t / 0.025), triEnv: lin(0.15), noise: { short: false, rate: 4000, env: lin(0.02) } });
  else if (m === 38 || m === 40) s = chipPerc(ctx, 0.2, { tri: () => 190, triEnv: lin(0.05), noise: { short: false, rate: 14000, env: lin(0.18) } });
  else if (m === 39) s = chipPerc(ctx, 0.2, { noise: { short: false, rate: 9000, env: (t) => (t < 0.05 ? (Math.floor(t * 60) % 2 ? 0.4 : 1) : lin(0.18)(t)) } });
  else if (m === 37) s = chipPerc(ctx, 0.05, { tri: () => 1700, triEnv: lin(0.04) });
  else if (m === 42 || m === 44) s = chipPerc(ctx, 0.07, { noise: { short: true, rate: 55000, env: lin(0.05) } });
  else if (m === 46) s = chipPerc(ctx, 0.32, { noise: { short: true, rate: 55000, env: lin(0.3) } });
  else if (m === 49) s = chipPerc(ctx, 1.0, { noise: { short: false, rate: 40000, env: lin(0.95) } });
  else if (m === 51) s = chipPerc(ctx, 0.6, { noise: { short: true, rate: 30000, env: lin(0.55) } });
  else if (CHIP_TOM[m]) {
    const b = CHIP_TOM[m];
    s = chipPerc(ctx, 0.28, { tri: (t) => b * (1 + 0.8 * Math.exp(-t / 0.05)), triEnv: lin(0.26) });
  } else return null;
  for (let i = 0; i < s.length; i++) s[i] *= trim;
  return s;
}

export const chip = (c: ChipCfg) => (ctx: NoteContext): Rendered => chipTone(ctx, c);

/** Timpani in chip style: a triangle "boom" with a pitch drop. */
export const chipTimpani = chip({ wave: "triangle", a: 0, d: 0.6, s: 0, r: 0, ring: true, sweep: [1.25, 0.05] });

/** transition_fx in chip style: noise whose clock climbs or falls, or a falling triangle; volume in 60 Hz steps. */
export function chipFx(ctx: NoteContext): Rendered | null {
  const D = Math.max(0.1, ctx.dur);
  const up = (t: number) => (t < D ? 0.1 + 0.9 * (t / D) ** 2 : 0);
  switch (Math.round(ctx.midi)) {
    case 36:
      return chipPerc(ctx, D, { noise: { short: false, rate: (t) => 2000 * 25 ** (t / D), env: up } });
    case 38:
      return chipTone({ ...ctx, freq: 147 }, { wave: "pulse25", a: D * 0.95, d: 0, s: 1, r: 0, rise: [4, D] });
    case 40:
      return chipPerc(ctx, D, { noise: { short: false, rate: 40000, env: (t) => (t < D ? Math.exp((4 * (t - D)) / D) : 0) } });
    case 41:
      return chipPerc(ctx, D, { noise: { short: false, rate: (t) => 40000 * 25 ** (-t / D), env: lin(D) } });
    case 43:
      return chipPerc(ctx, 1.2, { tri: (t) => 45 + 150 * Math.exp(-t / 0.05), triEnv: lin(1), noise: { short: false, rate: 6000, env: lin(0.8) } });
    case 45:
      return chipPerc(ctx, D, { tri: (t) => 160 * 0.25 ** (t / D), triEnv: lin(D) });
  }
  return null;
}
