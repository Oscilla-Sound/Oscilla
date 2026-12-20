/**
 * Procedural retro sound effects. Each preset is a small, deterministic DSP recipe.
 * A `seed` adds slight pitch/timing variation so repeated effects don't sound robotic.
 */
import { Biquad, Osc, Rng, TAU, WhiteNoise, fadeEdges, mulberry32 } from "./oscillators.js";
import { SAMPLE_RATE } from "./wav.js";

export const SFX_PRESETS = ["coin", "jump", "laser", "explosion", "hit", "powerup", "select", "heal"] as const;
export type SfxPreset = (typeof SFX_PRESETS)[number];

export const SFX_DESCRIPTIONS: Record<SfxPreset, string> = {
  coin: "Two-note pulse chime (B5 → E6). Pickups, currency.",
  jump: "Rising 25% pulse sweep. Jumps, bounces.",
  laser: "Fast falling zap with PWM. Shots, beams.",
  explosion: "Crunchy sample-and-hold noise with a low thump. Bombs, deaths, impacts.",
  hit: "Short noise crack + dropping square. Damage, punches.",
  powerup: "Rising arpeggio ladder with vibrato. Upgrades, level-ups.",
  select: "Tiny UI blip. Menu cursor / confirm.",
  heal: "Soft sparkling major arpeggio with echo. Healing, save points, magic.",
};

interface Variation {
  pitch: number; // multiplier
  time: number; // multiplier
  rng: Rng;
}

const buf = (sec: number, sr: number) => new Float32Array(Math.max(1, Math.ceil(sec * sr)));

function coin(sr: number, v: Variation): Float32Array {
  const T1 = 0.07 * v.time;
  const out = buf(T1 + 0.45 * v.time, sr);
  const osc = new Osc("square", sr);
  const lp = new Biquad("lowpass", sr, 9000, 0.7);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const f = (t < T1 ? 987.77 : 1318.51) * v.pitch;
    const a = t < T1 ? 0.8 : 0.8 * Math.exp(-(t - T1) / (0.13 * v.time));
    out[i] = lp.process(osc.next(f)) * a;
  }
  return out;
}

function jump(sr: number, v: Variation): Float32Array {
  const T = 0.26 * v.time;
  const out = buf(T + 0.04, sr);
  const osc = new Osc("pulse", sr);
  osc.pulseWidth = 0.25;
  const lp = new Biquad("lowpass", sr, 7000, 0.7);
  const f0 = 170 * v.pitch;
  const f1 = 640 * v.pitch;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const x = Math.min(1, t / T);
    const f = f0 * Math.pow(f1 / f0, Math.pow(x, 0.6));
    const a = Math.min(1, t / 0.004) * Math.max(0, 1 - t / (T + 0.04));
    out[i] = lp.process(osc.next(f)) * a;
  }
  return out;
}

function laser(sr: number, v: Variation): Float32Array {
  const out = buf(0.28 * v.time, sr);
  const osc = new Osc("pulse", sr);
  const lp = new Biquad("lowpass", sr, 8000, 0.7);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const f = (1700 * Math.exp(-t / (0.055 * v.time)) + 170) * v.pitch;
    osc.pulseWidth = 0.5 - 0.35 * Math.min(1, t / 0.2); // PWM sweep makes it "zap"
    const a = Math.min(1, t / 0.002) * Math.exp(-t / (0.11 * v.time));
    out[i] = lp.process(osc.next(f)) * a;
  }
  return out;
}

function explosion(sr: number, v: Variation): Float32Array {
  const out = buf(1.3 * v.time, sr);
  const lp = new Biquad("lowpass", sr, 4000, 0.9);
  let held = 0;
  let holdPhase = 1;
  let ph = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    // NES-style noise: sample-and-hold rate falls over time -> crunchy rumble
    const holdHz = (9000 * Math.exp(-t / 0.28) + 500) * v.pitch;
    holdPhase += holdHz / sr;
    if (holdPhase >= 1) {
      holdPhase -= 1;
      held = v.rng() * 2 - 1;
    }
    if ((i & 31) === 0) lp.set(4500 * Math.exp(-t / (0.25 * v.time)) + 160, 0.9);
    const noise = lp.process(held);
    const f = (30 + 45 * Math.exp(-t / 0.08)) * v.pitch;
    ph += f / sr;
    const thump = Math.sin(TAU * ph) * Math.exp(-t / 0.16);
    const a = (1 - Math.exp(-t / 0.002)) * Math.exp(-t / (0.35 * v.time));
    out[i] = Math.tanh(1.8 * (noise * a + 0.7 * thump));
  }
  return out;
}

function hit(sr: number, v: Variation): Float32Array {
  const out = buf(0.2 * v.time, sr);
  const osc = new Osc("square", sr);
  const noise = new WhiteNoise(v.rng);
  const hp = new Biquad("highpass", sr, 1000, 0.7);
  const lp = new Biquad("lowpass", sr, 6000, 0.7);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const f = (420 * Math.exp(-t / 0.035) + 85) * v.pitch;
    const tone = osc.next(f) * 0.6 * Math.exp(-t / (0.05 * v.time));
    const crack = hp.process(noise.next()) * 0.9 * Math.exp(-t / 0.018);
    out[i] = Math.tanh(1.5 * lp.process(tone + crack));
  }
  return out;
}

function powerup(sr: number, v: Variation): Float32Array {
  const step = 0.045 * v.time;
  const steps = 16;
  const T = step * steps;
  const out = buf(T + 0.2, sr);
  const osc = new Osc("pulse", sr);
  const lp = new Biquad("lowpass", sr, 8000, 0.7);
  const arp = [0, 4, 7, 12];
  const base = 523.25 * v.pitch; // C5
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const k = Math.min(steps - 1, Math.floor(t / step));
    const semis = arp[k % 4] + 2 * Math.floor(k / 4);
    const vib = 1 + 0.006 * Math.sin(TAU * 12 * t);
    osc.pulseWidth = 0.5 - 0.25 * (t / (T + 0.2));
    const a = t < T ? 0.7 : 0.7 * Math.exp(-(t - T) / 0.06);
    out[i] = lp.process(osc.next(base * Math.pow(2, semis / 12) * vib)) * a;
  }
  return out;
}

function select(sr: number, v: Variation): Float32Array {
  const T1 = 0.03 * v.time;
  const out = buf(T1 + 0.07 * v.time, sr);
  const osc = new Osc("pulse", sr);
  osc.pulseWidth = 0.5;
  const lp = new Biquad("lowpass", sr, 7000, 0.7);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const f = (t < T1 ? 880 : 1760) * v.pitch;
    const a = t < T1 ? 0.6 : 0.6 * Math.exp(-(t - T1) / (0.025 * v.time));
    out[i] = lp.process(osc.next(f)) * a;
  }
  return out;
}

function heal(sr: number, v: Variation): Float32Array {
  const out = buf(1.4 * v.time, sr);
  const notes = [1046.5, 1318.51, 1567.98, 2093.0, 2637.02]; // C6 E6 G6 C7 E7
  const gap = 0.085 * v.time;
  const phases = notes.map(() => 0);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    let s = 0;
    for (let n = 0; n < notes.length; n++) {
      const tn = t - n * gap;
      if (tn < 0) continue;
      const f = notes[n] * v.pitch * (1 + 0.004 * Math.sin(TAU * 7 * tn));
      phases[n] += f / sr;
      phases[n] -= Math.floor(phases[n]);
      const x = phases[n];
      const tone = Math.sin(TAU * x) + 0.25 * (1 - 4 * Math.abs(x - 0.5)); // sine + a touch of triangle
      s += tone * Math.min(1, tn / 0.004) * Math.exp(-tn / 0.3) * 0.35;
    }
    out[i] = s;
  }
  // a simple feedback echo makes it sparkle
  const d = Math.floor(0.11 * sr);
  for (let i = d; i < out.length; i++) out[i] += out[i - d] * 0.35;
  return out;
}

const RECIPES: Record<SfxPreset, (sr: number, v: Variation) => Float32Array> = {
  coin,
  jump,
  laser,
  explosion,
  hit,
  powerup,
  select,
  heal,
};

export interface SfxOptions {
  /** integer seed; when given, adds slight pitch (±6%) and timing (±8%) variation */
  seed?: number;
  /** output peak level 0..1 (default 0.85) */
  volume?: number;
  sampleRate?: number;
}

export function generateSfx(preset: SfxPreset, opts: SfxOptions = {}): Float32Array {
  const sr = opts.sampleRate ?? SAMPLE_RATE;
  const recipe = RECIPES[preset];
  if (!recipe) throw new Error(`Unknown SFX preset "${preset}". Available: ${SFX_PRESETS.join(", ")}`);
  const hasSeed = opts.seed !== undefined && opts.seed !== null;
  const rng = mulberry32(hasSeed ? (opts.seed as number) : 0x5eed);
  const v: Variation = hasSeed
    ? { pitch: 1 + (rng() - 0.5) * 0.12, time: 1 + (rng() - 0.5) * 0.16, rng }
    : { pitch: 1, time: 1, rng };
  const out = recipe(sr, v);

  // normalise to the requested peak, then guarantee click-free edges
  let peak = 0;
  for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
  const target = Math.min(0.98, Math.max(0, opts.volume ?? 0.85));
  const g = peak > 0 ? target / peak : 0;
  for (let i = 0; i < out.length; i++) out[i] *= g;
  fadeEdges(out, sr, 0.3, 6);
  return out;
}
