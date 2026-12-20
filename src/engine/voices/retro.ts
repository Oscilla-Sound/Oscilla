/**
 * Shared "retro" (16-bit console) engines: bowed strings, string section,
 * brass and Karplus–Strong pluck.
 */
import { adsr, type ADSR, Biquad, cents, DCBlocker, fadeEdges, OnePoleLP, Osc, TAU, WhiteNoise } from "../oscillators.js";
import type { NoteContext, Rendered } from "../types.js";
import { att, buffer, velAmp, vibRamp } from "./common.js";

// Bowed strings (violin, cello, contrabass) — shared engine
// ---------------------------------------------------------------------------
interface BowedOpts {
  attack: number;
  release: number;
  detune: number; // ± cents between the two saws
  vibRate: number;
  vibDepth: number;
  vibDelay: number;
  body: [number, number, number][]; // peaking [freq, Q, gainDb]
  lp: number;
  lpQ: number;
  hp: number;
  noise: number;
  noiseBp: number;
}

export function bowedString(ctx: NoteContext, o: BowedOpts): Float32Array {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const env: ADSR = { attack: att(o.attack, ctx), decay: 0.35, sustain: 0.85, release: o.release };
  const out = buffer(dur + env.release + 0.05, sr);
  const amp = adsr(out.length, sr, dur, env);
  const o1 = new Osc("saw", sr, rng());
  const o2 = new Osc("saw", sr, rng());
  const body = o.body.map(([f, q, g]) => new Biquad("peaking", sr, f, q, g));
  const lp = new Biquad("lowpass", sr, o.lp, o.lpQ);
  const hp = new Biquad("highpass", sr, o.hp, 0.7);
  const bowBp = new Biquad("bandpass", sr, o.noiseBp, 0.9);
  const noise = new WhiteNoise(rng);
  const vibPhase = rng() * TAU;
  const k = velAmp(vel);
  const dLo = cents(-o.detune);
  const dHi = cents(o.detune);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const vib = 1 + o.vibDepth * vibRamp(t, o.vibDelay, 0.35) * Math.sin(TAU * o.vibRate * t + vibPhase);
    const f = freq * vib;
    let s = 0.5 * (o1.next(f * dLo) + o2.next(f * dHi));
    for (const b of body) s = b.process(s);
    s = lp.process(s) + bowBp.process(noise.next()) * o.noise;
    out[i] = hp.process(s) * amp[i] * k;
  }
  return out;
}

// string_section — 5 desks of bowed strings spread across the stereo field
// ---------------------------------------------------------------------------
export function stringSection(ctx: NoteContext): Rendered {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const env: ADSR = { attack: att(0.22, ctx), decay: 0.4, sustain: 0.88, release: 0.38 };
  const n = Math.ceil((dur + env.release + 0.08) * sr);
  const amp = adsr(n, sr, dur, env);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const detunes = [-14, -6, 0, 7, 13];
  const pans = [-0.85, -0.4, 0, 0.4, 0.85];
  const k = velAmp(vel) / Math.sqrt(detunes.length);
  detunes.forEach((dc, v) => {
    const osc = new Osc("saw", sr, rng());
    const rate = 5.0 + rng() * 0.9;
    const ph = rng() * TAU;
    const delay = Math.floor(rng() * 0.02 * sr); // players never start together
    const vd = 0.15 + rng() * 0.15;
    const th = ((pans[v] + 1) * Math.PI) / 4;
    const gl = Math.cos(th) * Math.SQRT2;
    const gr = Math.sin(th) * Math.SQRT2;
    const base = freq * cents(dc);
    for (let i = delay; i < n; i++) {
      const t = (i - delay) / sr;
      const s = osc.next(base * (1 + 0.004 * vibRamp(t, vd, 0.4) * Math.sin(TAU * rate * t + ph))) * amp[i - delay];
      L[i] += s * gl;
      R[i] += s * gr;
    }
  });
  const chain = () => [new Biquad("peaking", sr, 300, 1.1, 3), new Biquad("lowpass", sr, 2600, 0.8), new Biquad("highpass", sr, 110, 0.7)];
  const cl = chain();
  const cr = chain();
  for (let i = 0; i < n; i++) {
    let l = L[i];
    let r = R[i];
    for (const f of cl) l = f.process(l);
    for (const f of cr) r = f.process(r);
    L[i] = l * k;
    R[i] = r * k;
  }
  return [L, R];
}

// Orchestral brass (french_horn, trumpet, trombone) — shared engine.
// Brass gets brighter as it gets louder: the lowpass cutoff follows the envelope.
// ---------------------------------------------------------------------------
interface BrassOpts {
  attack: number;
  release: number;
  scoop: number; // cents below pitch at onset
  scoopTau: number;
  baseMul: number; // cutoff = freq * baseMul + sweep * vel * env
  sweep: number;
  q: number;
  peaks: [number, number, number][];
  finalLp: number;
  detune: number;
  vibDepth: number;
  triMix: number; // mellowing triangle layer
}

export function brassVoice(ctx: NoteContext, o: BrassOpts): Float32Array {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const env: ADSR = { attack: att(o.attack, ctx), decay: 0.35, sustain: 0.82, release: o.release };
  const out = buffer(dur + env.release + 0.05, sr);
  const amp = adsr(out.length, sr, dur, env);
  const o1 = new Osc("saw", sr, rng());
  const o2 = new Osc("saw", sr, rng());
  const tri = new Osc("triangle", sr, rng());
  const lp = new Biquad("lowpass", sr, freq * o.baseMul, o.q);
  const peaks = o.peaks.map(([f, q, g]) => new Biquad("peaking", sr, f, q, g));
  const fin = new Biquad("lowpass", sr, o.finalLp, 0.7);
  const hp = new Biquad("highpass", sr, 50, 0.7);
  const vibPh = rng() * TAU;
  const k = velAmp(vel);
  const punch = ctx.attackScale !== undefined && ctx.attackScale < 1 ? 1.6 : 1; // accents "blare"
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    if ((i & 15) === 0) {
      const e = amp[i];
      const overshoot = 1 + 0.6 * punch * Math.exp(-t / 0.05);
      lp.set(freq * o.baseMul + o.sweep * vel * Math.pow(e, 1.5) * overshoot, o.q);
    }
    const scoop = cents(-o.scoop * Math.exp(-t / o.scoopTau));
    const vib = 1 + o.vibDepth * vibRamp(t, 0.35, 0.4) * Math.sin(TAU * 5.2 * t + vibPh);
    const f = freq * scoop * vib;
    let s = 0.5 * (o1.next(f * cents(-o.detune)) + o2.next(f * cents(o.detune))) + o.triMix * tri.next(f);
    s = lp.process(s);
    for (const p of peaks) s = p.process(s);
    out[i] = hp.process(fin.process(s)) * amp[i] * k;
  }
  return out;
}

// Karplus–Strong plucked string (harp, pizzicato)
// ---------------------------------------------------------------------------
interface PluckOpts {
  t60: number; // seconds for fundamental to decay 60 dB
  brightness: number; // excitation lowpass base (Hz)
  maxLen: number; // seconds of ring after note-on, at most
  ringAfterOff: number; // seconds the string may keep ringing after note-off
}

export function karplusStrong(ctx: NoteContext, o: PluckOpts): Float32Array {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const period = sr / freq;
  const delayInt = Math.max(2, Math.floor(period - 0.6));
  const frac = period - 0.5 - delayInt; // averaging filter adds 0.5 sample
  const C = (1 - frac) / (1 + frac); // first-order allpass for fine tuning
  const loopGain = Math.pow(0.001, 1 / (freq * o.t60));

  // excitation: lowpassed noise burst (softer touch = darker pluck), zero mean
  const line = new Float32Array(delayInt);
  const exLp = new OnePoleLP(sr, o.brightness + 6000 * vel);
  let mean = 0;
  for (let i = 0; i < delayInt; i++) {
    line[i] = exLp.process(rng() * 2 - 1);
    mean += line[i];
  }
  mean /= delayInt;
  let peak = 1e-9;
  for (let i = 0; i < delayInt; i++) {
    line[i] -= mean;
    peak = Math.max(peak, Math.abs(line[i]));
  }
  for (let i = 0; i < delayInt; i++) line[i] /= peak;

  const len = Math.min(o.maxLen, Math.max(0.15, dur + o.ringAfterOff), o.t60 * 1.1);
  const out = buffer(len, sr);
  const dc = new DCBlocker(sr);
  let idx = 0;
  let prev = 0;
  let apX1 = 0;
  let apY1 = 0;
  for (let n = 0; n < out.length; n++) {
    const x = line[idx];
    const avg = 0.5 * (x + prev);
    prev = x;
    const ap = C * avg + apX1 - C * apY1;
    apX1 = avg;
    apY1 = ap;
    line[idx] = ap * loopGain;
    idx++;
    if (idx >= delayInt) idx = 0;
    out[n] = dc.process(x);
  }
  // damp gracefully at the end of the buffer
  const fadeN = Math.min(out.length, Math.floor(0.12 * sr));
  for (let i = 0; i < fadeN; i++) {
    const g = i / fadeN;
    out[out.length - 1 - i] *= g * g;
  }
  fadeEdges(out, sr, 0.3, 2);
  return out;
}
