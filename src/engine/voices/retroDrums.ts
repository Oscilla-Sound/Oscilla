/**
 * Drum kit ("retro") and the General-MIDI drum map shared by every style.
 */
import { Biquad, fadeEdges, MetalNoise, Osc, TAU, WhiteNoise } from "../oscillators.js";
import type { NoteContext, Rendered } from "../types.js";
import { buffer, velAmp } from "./common.js";

// drum_kit — percussion mapped by MIDI pitch (General MIDI-ish)
// ---------------------------------------------------------------------------

export const DRUM_MAP: Record<number, { note: string; name: string }> = {
  35: { note: "B1", name: "Kick (alt)" },
  36: { note: "C2", name: "Kick" },
  37: { note: "C#2", name: "Rimshot / side stick" },
  38: { note: "D2", name: "Snare" },
  39: { note: "D#2", name: "Clap" },
  40: { note: "E2", name: "Snare (alt)" },
  41: { note: "F2", name: "Low floor tom" },
  42: { note: "F#2", name: "Closed hi-hat" },
  43: { note: "G2", name: "Retro tom (low)" },
  44: { note: "G#2", name: "Pedal hi-hat" },
  45: { note: "A2", name: "Mid tom" },
  46: { note: "A#2", name: "Open hi-hat" },
  47: { note: "B2", name: "Mid-high tom" },
  48: { note: "C3", name: "High tom" },
  49: { note: "C#3", name: "Crash cymbal" },
  50: { note: "D3", name: "Highest tom" },
  51: { note: "D#3", name: "Ride cymbal" },
};

const TOM_FREQ: Record<number, number> = { 41: 82, 43: 105, 45: 130, 47: 155, 48: 185, 50: 220 };

function kick(ctx: NoteContext): Float32Array {
  const { vel, sampleRate: sr, rng } = ctx;
  const out = buffer(0.5, sr);
  const noise = new WhiteNoise(rng);
  const clickHp = new Biquad("highpass", sr, 1800, 0.7);
  let ph = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const f = 45 + 105 * Math.exp(-t / 0.032); // 150 Hz -> 45 Hz
    ph += f / sr;
    const body = Math.sin(TAU * ph) * Math.exp(-t / 0.2);
    const click = clickHp.process(noise.next()) * 0.5 * Math.exp(-t / 0.0018) + 0.35 * Math.sin(TAU * 1000 * t) * Math.exp(-t / 0.003);
    out[i] = Math.tanh(1.6 * (body + click)) / Math.tanh(1.6);
  }
  return out;
}

function snare(ctx: NoteContext): Float32Array {
  const { sampleRate: sr, rng, vel } = ctx;
  const out = buffer(0.35, sr);
  const noise = new WhiteNoise(rng);
  const hp = new Biquad("highpass", sr, 1800, 0.7);
  const snap = new Biquad("peaking", sr, 5000, 1.0, 3);
  const tri = new Osc("triangle", sr, 0);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const body = tri.next(200 * (1 + 0.15 * Math.exp(-t / 0.015))) * 0.75 * Math.exp(-t / 0.055);
    const rattle = snap.process(hp.process(noise.next())) * (0.45 + 0.25 * vel) * Math.exp(-t / 0.09);
    out[i] = body + rattle;
  }
  return out;
}

function clap(ctx: NoteContext): Float32Array {
  const { sampleRate: sr, rng } = ctx;
  const out = buffer(0.35, sr);
  const noise = new WhiteNoise(rng);
  const bp = new Biquad("bandpass", sr, 1200, 1.1);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    let e = 0;
    for (const off of [0, 0.011, 0.022]) if (t >= off) e = Math.max(e, Math.exp(-(t - off) / 0.006));
    if (t >= 0.022) e = Math.max(e, 0.6 * Math.exp(-(t - 0.022) / 0.08));
    out[i] = bp.process(noise.next()) * 2.2 * e;
  }
  return out;
}

function hat(ctx: NoteContext, tau: number, len: number): Float32Array {
  const { sampleRate: sr, rng } = ctx;
  const out = buffer(len, sr);
  const metal = new MetalNoise(sr, 1, rng);
  const noise = new WhiteNoise(rng);
  const hp = new Biquad("highpass", sr, 7000, 0.8);
  const hp2 = new Biquad("highpass", sr, 6000, 0.7);
  const bright = new Biquad("peaking", sr, 10500, 1.2, 4);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const s = 0.7 * metal.next() + 0.45 * noise.next();
    out[i] = bright.process(hp2.process(hp.process(s))) * Math.exp(-t / tau);
  }
  return out;
}

function tom(ctx: NoteContext, base: number): Float32Array {
  const { sampleRate: sr, rng } = ctx;
  const out = buffer(0.6, sr);
  const noise = new WhiteNoise(rng);
  const nLp = new Biquad("lowpass", sr, 3000, 0.7);
  let ph = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const f = base * (1 + 0.7 * Math.exp(-t / 0.05)); // pitched drop
    ph += f / sr;
    const body = Math.sin(TAU * ph) * Math.exp(-t / 0.18);
    const stick = nLp.process(noise.next()) * 0.3 * Math.exp(-t / 0.01);
    out[i] = Math.tanh(1.3 * (body + stick));
  }
  return out;
}

function cymbal(ctx: NoteContext, tau: number, len: number, hpHz: number): Float32Array {
  const { sampleRate: sr, rng } = ctx;
  const out = buffer(len, sr);
  const metal = new MetalNoise(sr, 1.37, rng);
  const noise = new WhiteNoise(rng);
  const hp = new Biquad("highpass", sr, hpHz, 0.7);
  const lp = new Biquad("lowpass", sr, 14000, 0.7);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const s = 0.5 * metal.next() + 0.6 * noise.next();
    const e = Math.exp(-t / tau) * (1 - Math.exp(-t / 0.002));
    out[i] = lp.process(hp.process(s)) * e;
  }
  return out;
}

function rimshot(ctx: NoteContext): Float32Array {
  const { sampleRate: sr, rng } = ctx;
  const out = buffer(0.12, sr);
  const noise = new WhiteNoise(rng);
  const bp = new Biquad("bandpass", sr, 1700, 3);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    out[i] = (bp.process(noise.next()) * 3 + 0.5 * Math.sin(TAU * 1700 * t)) * Math.exp(-t / 0.012);
  }
  return out;
}

/** Per-piece level trims so the kit is balanced out of the box. */
const DRUM_TRIM: Record<string, number> = {
  kick: 1.0,
  snare: 0.8,
  clap: 0.55,
  hat: 0.4,
  ohat: 0.35,
  tom: 0.8,
  cymbal: 0.3,
  rim: 0.45,
};

export function drumKit(ctx: NoteContext): Rendered | null {
  const m = Math.round(ctx.midi);
  let s: Float32Array;
  let trim: number;
  if (m === 35 || m === 36) [s, trim] = [kick(ctx), DRUM_TRIM.kick];
  else if (m === 38 || m === 40) [s, trim] = [snare(ctx), DRUM_TRIM.snare];
  else if (m === 39) [s, trim] = [clap(ctx), DRUM_TRIM.clap];
  else if (m === 37) [s, trim] = [rimshot(ctx), DRUM_TRIM.rim];
  else if (m === 42) [s, trim] = [hat(ctx, 0.017, 0.12), DRUM_TRIM.hat];
  else if (m === 44) [s, trim] = [hat(ctx, 0.012, 0.09), DRUM_TRIM.hat * 0.8];
  else if (m === 46) [s, trim] = [hat(ctx, 0.085, 0.6), DRUM_TRIM.ohat];
  else if (m === 49) [s, trim] = [cymbal(ctx, 0.55, 2.4, 4500), DRUM_TRIM.cymbal];
  else if (m === 51) [s, trim] = [cymbal(ctx, 0.35, 1.6, 7000), DRUM_TRIM.cymbal * 0.7];
  else if (TOM_FREQ[m]) [s, trim] = [tom(ctx, TOM_FREQ[m]), DRUM_TRIM.tom];
  else return null;
  const k = velAmp(ctx.vel) * trim;
  for (let i = 0; i < s.length; i++) s[i] *= k;
  fadeEdges(s, ctx.sampleRate, 0.05, 5);
  return s;
}
