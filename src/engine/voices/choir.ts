/**
 * Choir ("real"): vowel formants over detuned voices.
 */
import { adsr, Biquad, cents, fadeEdges, TAU, WhiteNoise } from "../oscillators.js";
import type { NoteContext, Rendered } from "../types.js";
import { att, harmonicVoice, Jitter, ramp, subRng, velAmp } from "./common.js";

// ---------------------------------------------------------------------------
// Choir: 8 singers, each an additive voice shaped by a vowel formant envelope
// evaluated at its harmonics (male or female formants by register).
// ---------------------------------------------------------------------------

const VOWEL_F: [number, number, number][] = [[800, 80, 1], [1150, 90, 0.63], [2900, 120, 0.1], [3900, 130, 0.1]];
const VOWEL_M: [number, number, number][] = [[700, 70, 1], [1220, 80, 0.5], [2600, 100, 0.14], [3200, 120, 0.1]];

function vowelEnv(f: number, F: [number, number, number][]): number {
  let s = 0.004;
  for (const [fc, bw, g] of F) {
    const x = (f - fc) / (bw * 0.9);
    s += g / (1 + x * x);
  }
  return s;
}

export function choirReal(ctx: NoteContext): Rendered {
  const { freq, dur, vel, sampleRate: sr } = ctx;
  const rng = subRng(ctx.rng);
  const F = freq >= 260 ? VOWEL_F : VOWEL_M;
  const sv = ctx.vibrato ? ctx.vibrato() : null;
  const pitchAt = ctx.pitchAt;
  const singers = 8;
  const rel = 0.5;
  const len = Math.ceil((dur + rel + 0.15) * sr);
  const L = new Float32Array(len);
  const R = new Float32Array(len);
  for (let v = 0; v < singers; v++) {
    const r = subRng(rng);
    const delay = Math.floor(r() * 0.08 * sr);
    const n = len - delay;
    const env = adsr(n, sr, Math.max(0.05, dur - delay / sr), { attack: att(0.3 + r() * 0.15, ctx), decay: 0.5, sustain: 0.9, release: rel });
    const det = cents((r() * 2 - 1) * 9);
    const rate0 = 4.8 + r() * 1.2;
    const depth0 = 0.004 + r() * 0.003;
    // a score vibrato sets the choir's average; singers still differ a little
    const rate = sv ? sv.rate * (rate0 / 5.4) : rate0;
    const depth = sv ? (sv.depth / 1200) * Math.LN2 * (depth0 / 0.0055) : depth0;
    const vDelay = sv ? sv.delay : 0.25;
    const vph = r() * TAU;
    const pJ = new Jitter(r, 3, sr);
    const aJ = new Jitter(r, 0.7, sr);
    const hj = Array.from({ length: 40 }, () => new Jitter(r, 6 + r() * 10, sr / 32));
    const voice = harmonicVoice({
      len: n,
      sr,
      maxHarm: 40,
      maxFreq: 5000,
      freq: (i) => {
        const f = freq * det * (1 + depth * ramp(i / sr, vDelay, 0.5) * Math.sin(TAU * rate * (i / sr) + vph)) * (1 + 0.0015 * pJ.next());
        return pitchAt ? f * pitchAt((i + delay) / sr) : f;
      },
      amps: (_i, f0, nh, out) => {
        for (let h = 1; h <= nh; h++) out[h - 1] = Math.pow(h, -0.6) * vowelEnv(h * f0, F) * (1 + 0.1 * hj[h - 1].next());
      },
    });
    const pan = -0.85 + (1.7 * v) / (singers - 1);
    const th = ((pan + 1) * Math.PI) / 4;
    const gl = Math.cos(th);
    const gr = Math.sin(th);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const av = sv && sv.amp > 0 ? 1 + sv.amp * ramp(t, sv.delay, 0.5) * Math.sin(TAU * rate * t + vph) : 1;
      const s = voice[i] * env[i] * (1 + 0.1 * aJ.next()) * av;
      L[i + delay] += s * gl;
      R[i + delay] += s * gr;
    }
  }
  const noise = new WhiteNoise(rng);
  const b1 = new Biquad("bandpass", sr, F[0][0], 3);
  const b2 = new Biquad("bandpass", sr, F[1][0], 4);
  const hpL = new Biquad("highpass", sr, 90, 0.7);
  const hpR = new Biquad("highpass", sr, 90, 0.7);
  const benv = adsr(len, sr, dur, { attack: att(0.3, ctx), decay: 0.5, sustain: 0.9, release: rel });
  const k = (velAmp(vel) * 2.2) / Math.sqrt(singers);
  for (let i = 0; i < len; i++) {
    const nz = noise.next();
    const breath = (b1.process(nz) + 0.6 * b2.process(nz)) * 0.05 * benv[i];
    L[i] = hpL.process(L[i] + breath) * k;
    R[i] = hpR.process(R[i] + breath) * k;
  }
  fadeEdges(L, sr, 0.5, 4);
  fadeEdges(R, sr, 0.5, 4);
  return [L, R];
}
