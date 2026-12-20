/**
 * Family add-ons (electronic).
 *
 * Design values; sources: synthesizer design principles — amplitude response of resonant low-pass filters (2-/4-pole |H(jω)|),
 * filter/amp ADSR envelopes, unison detune (complex magnitude of a sum of oscillators = beating),
 * Bessel-function sidebands J_n(β) of 2-operator FM (Chowning, JAES 21(7), 1973). Numbers are design values set from these
 * principles and by ear; no numbers measured from recordings are used.
 */
import { clamp } from "../lib.js";
import type { AddOnDef, NoteInfo } from "../types.js";

const LN1000 = 6.9078;
const ELEC = ["electronic" as const];

// ---------------------------------------------------------------------------
// Waveforms as Fourier series (shared by the electronic instruments)
// ---------------------------------------------------------------------------

/** dB of partial n (1-based) of a saw/square mix: odd = 1/n, even = (1 − square)/n. */
export function sawSquareDb(n: number, square: number): number {
  const a = n % 2 === 1 ? 1 : Math.max(1e-6, 1 - square);
  return 20 * Math.log10(a / n);
}

/** dB of partial n of a pulse with duty w (0..0.5): |sin(π n w)| / n. Zeros → −120 dB. */
export function pulseDb(n: number, w: number): number {
  const a = Math.abs(Math.sin(Math.PI * n * w)) / n;
  return a < 1e-6 ? -120 : 20 * Math.log10(a);
}

// ---------------------------------------------------------------------------
// Bessel functions and 2-op FM spectrum
// ---------------------------------------------------------------------------

/** J_n(x) for integer n ≥ 0 by its power series (fine for x up to ~12). */
export function besselJ(n: number, x: number): number {
  const hx = x / 2;
  let term = 1;
  for (let i = 1; i <= n; i++) term *= hx / i;
  let s = term;
  const h2 = hx * hx;
  for (let j = 1; j < 60; j++) {
    term *= -h2 / (j * (j + n));
    s += term;
    if (Math.abs(term) < 1e-13 && j > hx) break;
  }
  return s;
}

export type FmP = {
  /** modulation index at p / f velocity (note start) */
  betaP: number;
  betaF: number;
  /** index the note settles to */
  betaSus: number;
  /** time constant of the index fall, s */
  betaTau: number;
  /** index scaling with pitch: β × (261.6/f0)^betaKey */
  betaKey: number;
  /** tine operator: modulator ratio, index, level (dB re. the main pair), decay time constant (s) */
  tineRatio: number;
  tineBeta: number;
  tineLevel: number;
  tineTau: number;
  /** partial ceiling, Hz */
  maxHz: number;
};

export const FM_DEFAULTS: FmP = {
  betaP: 0.9,
  betaF: 2.6,
  betaSus: 0.55,
  betaTau: 0.4,
  betaKey: 0.35,
  tineRatio: 14,
  tineBeta: 1.6,
  tineLevel: -10,
  tineTau: 0.1,
  maxHz: 12000,
};

/** Number of harmonics the FM spectrum uses for f0. */
export const fmPartials = (f0: number, p: FmP) => Math.max(2, Math.min(40, Math.floor(p.maxHz / f0)));

/**
 * Magnitudes of harmonics 1..N of a 1:1 FM pair sin(ωt + β sin ωt) plus a tine pair
 * (carrier ω, modulator R·ω) whose sidebands n = ±1, ±2 land on harmonics |1 ± nR|.
 * 1:1 pair: harmonic m = J_{m−1}(β) + (−1)^m J_{m+1}(β) (lower sidebands fold over).
 */
export function fmSpectrum(f0: number, h: number, p: FmP, t: number, out?: Float64Array): Float64Array {
  const N = fmPartials(f0, p);
  const a = out ?? new Float64Array(N);
  const key = Math.pow(261.6 / f0, p.betaKey);
  const b0 = (p.betaP + (p.betaF - p.betaP) * h) * key;
  const bs = p.betaSus * key;
  const beta = bs + (b0 - bs) * Math.exp(-t / Math.max(0.005, p.betaTau));
  let jPrev = besselJ(0, beta);
  let jCur = besselJ(1, beta);
  for (let m = 1; m <= N; m++) {
    const jNext = besselJ(m + 1, beta);
    a[m - 1] = Math.abs(jPrev + (m % 2 === 0 ? jNext : -jNext));
    jPrev = jCur;
    jCur = jNext;
  }
  const tl = Math.pow(10, p.tineLevel / 20) * (0.4 + 0.6 * h) * Math.exp(-t / Math.max(0.002, p.tineTau));
  if (tl > 1e-6) {
    const R = Math.max(2, Math.round(p.tineRatio));
    for (let nn = 1; nn <= 2; nn++) {
      const j = Math.abs(besselJ(nn, p.tineBeta)) * tl;
      for (const s of [-1, 1]) {
        const m = Math.abs(1 + s * nn * R);
        if (m >= 1 && m <= N) a[m - 1] += j;
      }
    }
  }
  return a;
}

const ampDb = (a: number) => 20 * Math.log10(Math.max(a, 1e-5));

export const fm: AddOnDef<FmP> = {
  id: "synth.fm",
  slot: "fm",
  description:
    "2-operator FM (1:1) brightness over time: the modulation index falls from β0 (set by velocity) to betaSus with betaTau s, and each harmonic follows its Bessel amplitude; a tine pair (ratio tineRatio) adds bell partials that die in tineTau s. Use with a source made by fmSpectrum(t=0) with the same params.",
  families: ELEC,
  defaults: FM_DEFAULTS,
  create(n, p) {
    const base = fmSpectrum(n.f0, n.h, p, 0);
    const baseDb = Array.from(base, ampDb);
    const cur = new Float64Array(base.length);
    let lastT = -1;
    return {
      db(t, k) {
        if (k >= cur.length) return 0;
        if (t !== lastT) {
          fmSpectrum(n.f0, n.h, p, t, cur);
          lastT = t;
        }
        return ampDb(cur[k]) - baseDb[k];
      },
    };
  },
};

// ---------------------------------------------------------------------------
// synth.filter: resonant lowpass with its own envelope
// ---------------------------------------------------------------------------
export type FilterP = {
  /** cutoff with the envelope closed, Hz at middle C (velocity 0.5 point) */
  cutoff: number;
  /** resonance Q (0.707 = flat, higher = peak of 20·log10(Q) dB at the cutoff) */
  res: number;
  /** 2 = 12 dB/oct, 4 = 24 dB/oct */
  poles: number;
  /** envelope amount, octaves above the cutoff at full envelope */
  envOct: number;
  /** envelope attack, decay (to ~95 %), sustain (0..1), release (to ~95 %), s */
  attack: number;
  decay: number;
  sustain: number;
  release: number;
  /** 0..1: how much the cutoff follows the pitch (1 = constant brightness in partials) */
  keyTrack: number;
  /** octaves the closed cutoff moves from soft to hard playing */
  velOct: number;
  /** 0..1: how much the envelope amount depends on velocity */
  velEnv: number;
};

/** Envelope value 0..1 at t (attack, decay to sustain, release after key-up). */
function adsEnv(t: number, up: number, A: number, tauD: number, S: number, tauR: number): number {
  const pre = (u: number) => (u < A ? Math.sin((Math.PI / 2) * (u / A)) : S + (1 - S) * Math.exp(-(u - A) / tauD));
  if (t <= up) return pre(t);
  return pre(up) * Math.exp(-(t - up) / tauR);
}

/** Magnitude of the resonant lowpass, dB, at x = f / fc. */
export function lowpassDb(x: number, q: number, poles: number): number {
  const x2 = x * x;
  const u = (1 - x2) * (1 - x2);
  let d = -10 * Math.log10(u + x2 / (q * q));
  if (poles >= 4) d -= 10 * Math.log10(u + 2 * x2); // second section, Butterworth (Q = 0.707)
  return d;
}

export const filter: AddOnDef<FilterP> = {
  id: "synth.filter",
  slot: "filter",
  description:
    "Resonant lowpass (2 or 4 poles, Q = res) with its own ADSR: cutoff Hz at middle C, envOct octaves of sweep, keyTrack follows pitch, velOct/velEnv make hard notes brighter. Long attack = brass 'swell', short decay = bass 'pluck'.",
  families: ELEC,
  defaults: { cutoff: 800, res: 1, poles: 4, envOct: 2, attack: 0.005, decay: 0.3, sustain: 0.3, release: 0.3, keyTrack: 0.5, velOct: 1, velEnv: 0.6 },
  create(n: NoteInfo, p) {
    const base = p.cutoff * Math.pow(2, (p.keyTrack * (n.midi - 60)) / 12 + p.velOct * (n.h - 0.5));
    const amt = p.envOct * (1 - p.velEnv + p.velEnv * n.h);
    const A = Math.max(0.001, p.attack * n.attackScale);
    const tauD = Math.max(0.005, p.decay) / 3;
    const tauR = Math.max(0.005, p.release) / 3;
    const S = clamp(p.sustain, 0, 1);
    const q = Math.max(0.3, p.res);
    let lastT = -1;
    let fc = base;
    return {
      db(t, _k, fk) {
        if (t !== lastT) {
          fc = clamp(base * Math.pow(2, amt * adsEnv(t, n.dur, A, tauD, S, tauR)), 20, 20000);
          lastT = t;
        }
        return lowpassDb(fk / fc, q, p.poles);
      },
    };
  },
};

// ---------------------------------------------------------------------------
// synth.adsr: amplifier envelope (attack, decay to sustain, optional slow fade)
// ---------------------------------------------------------------------------
export const adsr: AddOnDef<{ attack: number; curve: number; decay: number; sustain: number; fade: number; keyScale: number }> = {
  id: "synth.adsr",
  slot: "envelope",
  description:
    "Amp envelope: rise in `attack` s, fall in `decay` s (to ~95 %) to `sustain` dB, then keep falling to −60 dB in `fade` s (0 = hold, as an organ-like synth). keyScale shortens decay/fade for higher notes ((261.6/f0)^keyScale). Release is the generic `release`.",
  families: ELEC,
  defaults: { attack: 0.005, curve: 0.5, decay: 0.3, sustain: -3, fade: 0, keyScale: 0 },
  create(n, p) {
    const sc = Math.pow(261.6 / n.f0, p.keyScale);
    const A = Math.max(0.001, p.attack * n.attackScale);
    const S = Math.pow(10, p.sustain / 20);
    const tauD = Math.max(0.003, p.decay * sc) / 3;
    const kF = p.fade > 0 ? LN1000 / (p.fade * sc) : 0;
    return {
      gain(t) {
        if (t < A) {
          const x = t / A;
          return (1 - p.curve) * x + p.curve * Math.sin((Math.PI / 2) * x);
        }
        const u = t - A;
        return (S + (1 - S) * Math.exp(-u / tauD)) * (kF ? Math.exp(-u * kF) : 1);
      },
    };
  },
};

// ---------------------------------------------------------------------------
// synth.unison: several detuned oscillators (supersaw-style) without extra partials
// ---------------------------------------------------------------------------
/**
 * J copies of the same oscillator detuned by c_j cents sum, per partial, to a phasor
 * Σ a_j e^{i(2π f_k (2^{c_j/1200} − 1) t + φ_jk)}; its magnitude is the exact beat envelope
 * of that partial. Higher partials beat faster (∝ f_k), as in a real detuned stack.
 * (The small frequency offsets themselves are not reproduced; ensemble detune covers that.)
 */
export const unison: AddOnDef<{ voices: number; detune: number; side: number; spread: number; floor: number; keep: number }> = {
  id: "synth.unison",
  slot: "unison",
  description:
    "Detuned unison stack: `voices` oscillators spread over ±detune cents (side voices at `side` dB re. the centre), random spread 0..1 of the offsets. Each partial beats with the true envelope of the stack (higher partials faster): the moving, chorused shimmer of a supersaw pad. Partials below `keep` Hz beat less (fully steady below keep/2), so the fundamental does not throb.",
  families: ELEC,
  defaults: { voices: 3, detune: 10, side: -1, spread: 0.25, floor: -30, keep: 0 },
  create(n, p, rng) {
    const J = Math.round(clamp(p.voices, 1, 9));
    const rate: number[] = [];
    const amp: number[] = [];
    const mid = (J - 1) / 2;
    for (let j = 0; j < J; j++) {
      const pos = J === 1 ? 0 : j / mid - 1;
      const c = p.detune * pos * (1 + p.spread * 0.5 * (rng() * 2 - 1));
      rate.push(Math.pow(2, c / 1200) - 1);
      amp.push(Math.abs(pos) < 1e-9 ? 1 : Math.pow(10, p.side / 20));
    }
    const norm2 = 1 / amp.reduce((s, a) => s + a * a, 0);
    const floor2 = Math.pow(10, p.floor / 10);
    const ph: Float64Array[] = [];
    return {
      db(t, k, _fk, ratio) {
        const fk = n.f0 * ratio;
        // low-end steadiness: 0 below keep/2, full above 2·keep (log-frequency ramp)
        const u = p.keep > 0 ? clamp(0.5 + Math.log2(fk / p.keep) / 2, 0, 1) : 1;
        if (u === 0) return 0;
        while (ph.length <= k) {
          const v = new Float64Array(J);
          for (let j = 0; j < J; j++) v[j] = rng() * 2 * Math.PI;
          ph.push(v);
        }
        const w = 2 * Math.PI * fk * t;
        const phk = ph[k];
        let re = 0;
        let im = 0;
        for (let j = 0; j < J; j++) {
          const th = w * rate[j] + phk[j];
          re += amp[j] * Math.cos(th);
          im += amp[j] * Math.sin(th);
        }
        return u * 10 * Math.log10(Math.max(floor2, (re * re + im * im) * norm2));
      },
    };
  },
};

export const ELECTRONIC_ADDONS: AddOnDef<any>[] = [filter, adsr, unison, fm];
