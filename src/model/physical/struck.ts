/**
 * Struck solid bodies (small gong, wooden bars, wood block, bowl bell, a drum's wooden shell): a set of vibration modes
 * hit by a striker through a nonlinear contact, with the hand's damping and, for hollow bodies, the air inside.
 *
 * Design values; sources:
 *  - Modal synthesis: each mode is a damped mass–spring driven by ψ·F (Fletcher & Rossing, "The Physics of Musical
 *    Instruments", 2nd ed., Springer 1998, ch. 2–3). The body moves back at the contact, so the striker feels it.
 *  - Contact: Hunt–Crossley force F = kδ^α(1 + λδ̇) (Hunt & Crossley, J. Appl. Mech. 42, 1975), as in physical/drums.ts.
 *  - Free–free bar ratios 1 : 2.756 : 5.404 : 8.933 (Euler–Bernoulli beam, textbook).
 *  - Ring (bowl rim) bending: f_m ∝ m(m²−1)/√(m²+1), m = 2, 3, 4… (thin ring, textbook).
 *  - Flat round plate with a free edge: f / f(2,0) = 1, 1.73 (0,1), 2.33 (3,0), 3.91 (1,1), 4.11 (4,0), 6.30 (5,0),
 *    6.71 (2,1), 7.34 (0,2) (thin-plate theory, table in Fletcher & Rossing ch. 3).
 *  - A round body that is not perfectly round splits each m ≥ 1 mode into two, a little apart: they beat (Fletcher &
 *    Rossing ch. 21, bells). The strike and listening angles decide how deep the beating is.
 *  - Radiation: a bending mode's moving patches cancel each other more the shorter its wavelength; net volume ∝ 1/k² ∝ 1/f.
 *    So the output is the modal acceleration × f1/f (design formula, estimate).
 *  - The contact is computed at 4× the sample rate (a hard contact lasts 0.1–0.3 ms).
 */
import { Biquad } from "./dsp.js";
import { contactK, type Beater } from "./drums.js";

const TAU = 2 * Math.PI;
const OS = 4;

export interface StruckMode {
  /** Hz */
  f: number;
  /** T60, s */
  t60: number;
  /** modal mass, kg */
  m: number;
  /** mode shape at the strike point (1 = the largest motion) */
  psi: number;
  /** mode shape at a second contact point (StruckHit.at = 1); omitted = psi */
  psi2?: number;
  /** radiation weight on top of the f1/f rule (default 1) */
  out?: number;
  /** nodal diameters (m ≥ 1) and split of the pair, Hz; omitted = a single mode */
  order?: number;
  split?: number;
}

export interface StruckDef {
  modes: StruckMode[];
  striker: Beater;
  /** air inside a hollow body, driven by the wall's volume acceleration [Hz, Q, gain] */
  cavity?: [number, number, number][];
  /** the wall's own share of the sound when there is a cavity (default 1) */
  wall?: number;
  /** a hand or fingers rest on the body: extra T60, s (decay rates add); omitted = free */
  holdT60?: number;
  /** listening angle re. the body's axis of asymmetry, rad (default 0.6) */
  micTh?: number;
}

export interface StruckHit {
  /** s after the render start */
  t: number;
  vel: number;
  /** strike angle re. the axis of asymmetry, rad; strike speed factor */
  th?: number;
  vK?: number;
  /** contact point: 0 (default) = psi, 1 = psi2 */
  at?: 0 | 1;
}

/** frequency ratios (textbook, see above) */
export const FREE_BAR_RATIO = [1, 2.756, 5.404, 8.933];
export const ringRatio = (m: number) => (m * (m * m - 1)) / Math.sqrt(m * m + 1) / (6 / Math.sqrt(5));

/** Down to `sr` from OS × sr: two 2nd-order low-passes above the audible modes (numerical, not a tone filter). */
export function decimate(x: Float32Array, os: number, sr: number): Float32Array {
  const d1 = new Biquad("lp", sr * os, 0.46 * sr, 0.54);
  const d2 = new Biquad("lp", sr * os, 0.46 * sr, 1.31);
  const out = new Float32Array(Math.floor(x.length / os));
  for (let i = 0, j = 0; j < out.length; j++) {
    let o = 0;
    for (let s = 0; s < os; s++) o = d2.tick(d1.tick(x[i++]));
    out[j] = o;
  }
  return out;
}

/** Render one or more strikes on one body that keeps ringing between them. Arbitrary scale. */
export function renderStruck(def: StruckDef, hits: StruckHit[], mute: number, muteT60: number, sr: number, maxSec: number): Float32Array {
  const hz = sr * OS;
  const T = 1 / hz;
  const f1 = Math.min(...def.modes.map((m) => m.f));
  const mic = def.micTh ?? 0.6;
  // expand the split pairs
  type M = { f: number; sig: number; m: number; out: number; psi: (th: number, at?: 0 | 1) => number };
  const ms: M[] = [];
  for (const d of def.modes) {
    if (d.f > 0.45 * sr) continue;
    const sig = 6.9078 / d.t60 + (def.holdT60 ? 6.9078 / def.holdT60 : 0);
    const out = ((d.out ?? 1) * f1) / d.f;
    const q = d.order ?? 0;
    if (q > 0) {
      const sp = (d.split ?? 0) / 2;
      ms.push({ f: d.f - sp, sig, m: d.m, out: out * Math.cos(q * mic), psi: (th) => d.psi * Math.cos(q * th) });
      ms.push({ f: d.f + sp, sig: sig * 1.03, m: d.m, out: out * Math.sin(q * mic), psi: (th) => d.psi * Math.sin(q * th) });
    } else ms.push({ f: d.f, sig, m: d.m, out, psi: (_th, at) => (at ? (d.psi2 ?? d.psi) : d.psi) });
  }
  const K = ms.length;
  const x = new Float64Array(K);
  const xp = new Float64Array(K);
  const c1 = new Float64Array(K);
  const c2 = new Float64Array(K);
  const b = new Float64Array(K);
  const g = Float64Array.from(ms, (m) => m.out);
  const coefs = (extra: number) => {
    for (let k = 0; k < K; k++) {
      const r = Math.exp(-(ms[k].sig + extra) * T);
      c1[k] = 2 * r * Math.cos(TAU * ms[k].f * T);
      c2[k] = r * r;
      b[k] = (T * T) / ms[k].m;
    }
  };
  coefs(0);
  const bt = def.striker;
  const kc = contactK(bt, bt.vRef, bt.tau);
  const todo = [...hits].sort((p, q) => p.t - q.t);
  let next = 0;
  let on = false;
  let pos = 0;
  let vel = 0;
  let dPrev = 0;
  let psi: Float64Array = new Float64Array(K);
  const cav = (def.cavity ?? []).map(([f, q]) => new Biquad("bp", sr, f, q));
  // decimation to sr: two 2nd-order low-passes well above the modes (numerical, not a tone filter)
  const d1 = new Biquad("lp", hz, 0.46 * sr, 0.54);
  const d2 = new Biquad("lp", hz, 0.46 * sr, 1.31);
  const N = Math.round(maxSec * sr);
  const out = new Float32Array(N);
  const muteN = Number.isFinite(mute) ? Math.round(mute * sr) : Infinity;
  let y1 = 0;
  let y2 = 0;
  let peak = 0;
  let quiet = 0;
  let end = N;
  let nextN = todo.length ? Math.round(todo[0].t * sr) : Infinity;
  for (let i = 0; i < N; i++) {
    if (i === muteN) coefs(6.9078 / muteT60);
    if (i >= nextN) {
      const h = todo[next++];
      nextN = next < todo.length ? Math.max(i + 1, Math.round(todo[next].t * sr)) : Infinity;
      psi = Float64Array.from(ms, (m) => m.psi(h.th ?? 0.4, h.at));
      pos = 0;
      for (let k = 0; k < K; k++) pos += psi[k] * x[k];
      vel = bt.vRef * Math.pow(Math.max(0.03, h.vel) / 0.7, bt.vExp) * (h.vK ?? 1);
      on = true;
      dPrev = 0;
    }
    let o = 0;
    for (let s = 0; s < OS; s++) {
      let F = 0;
      if (on) {
        let w = 0;
        for (let k = 0; k < K; k++) w += psi[k] * x[k];
        const d = pos - w;
        if (d > 0) F = Math.max(0, kc * Math.pow(d, bt.alpha) * (1 + bt.lambda * (d - dPrev) * hz));
        else if (vel < 0) on = false;
        dPrev = d;
        vel -= (F / bt.mass) * T;
        pos += vel * T;
      }
      let y = 0;
      for (let k = 0; k < K; k++) {
        const xn = c1[k] * x[k] - c2[k] * xp[k] + (F !== 0 ? b[k] * F * psi[k] : 0);
        xp[k] = x[k];
        x[k] = xn;
        y += g[k] * xn;
      }
      o = d2.tick(d1.tick((y - 2 * y1 + y2) * hz * hz));
      y2 = y1;
      y1 = y;
    }
    if (cav.length) {
      let c = 0;
      for (let q = 0; q < cav.length; q++) c += def.cavity![q][2] * cav[q].tick(o);
      o = (def.wall ?? 1) * o + c;
    }
    out[i] = o;
    const ao = Math.abs(o);
    if (ao > peak) peak = ao;
    if (next >= todo.length && i > 0.02 * sr) {
      quiet = ao < peak * 3e-4 ? quiet + 1 : 0;
      if (quiet > 0.03 * sr) {
        end = i + 1;
        break;
      }
    }
  }
  return end < N ? out.slice(0, end) : out;
}
