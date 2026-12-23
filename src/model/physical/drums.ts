/**
 * Drum kit as physical models: modal membranes with a nonlinear stick/beater contact, two heads coupled
 * through the shell's air, snare wires as a one-sided contact on the bottom head, cymbals and hi-hats as a
 * dense lossless filter network with passive nonlinear allpasses, a stick on the rim, and hand claps in a
 * small room.
 *
 * Design values; sources:
 *  - Membrane modes: natural frequencies of a circular membrane f_mn = j_mn·c/(2πa) (j_mn = n-th zero of the Bessel
 *    function J_m, c = √(T/σ)), mode shape J_m(j_mn r/a)·cos mθ, modal mass σπa²J_{m+1}(j_mn)²/ε_m. Textbook results
 *    (Fletcher & Rossing, "The Physics of Musical Instruments", 2nd ed., Springer 1998, ch. 3 & 18;
 *    Rossing, "Science of Percussion Instruments", World Scientific 2000). Bessel zeros are computed directly in code.
 *  - Air loading: an air mass ≈ 2ρ_air/k (both sides) attached to a mode of wavenumber k = j/a lowers the low modes more.
 *    The principle is Fletcher & Rossing ch. 18's (timpani) explanation of air loading. The 2ρ/k form is a design formula
 *    built from a plane-wave approximation (to be verified).
 *  - Two-head coupling: the stiffness of the air in the shell K = ρc²/V links the volume displacements of the two heads
 *    (Rossing 2000, two-headed drums; Fletcher & Rossing ch. 18). A few shell modes are driven by the pressure inside the
 *    shell (mode values are estimates).
 *  - Stick/beater contact: Hunt–Crossley force F = kδ^α(1 + λδ̇) (Hunt & Crossley, "Coefficient of restitution
 *    interpreted as damping in vibroimpact", J. Appl. Mech. 42, 1975; application to percussion: Avanzini & Rocchesso,
 *    "Modeling collision sounds: non-linear contact force", DAFx 2001). α = 1.5 (Hertz, round stick tip),
 *    felt beater α = 2.5 (piano-hammer felt range, estimate). k is back-calculated from a design contact time.
 *  - Tension modulation (pitch drop): ΔT/T0 = (Eh/2T0)·⟨|∇u|²⟩ (geometric nonlinearity of the membrane, Avanzini &
 *    Marogna, "Efficient synthesis of tension modulation in strings and membranes based on energy estimation", JASA
 *    131(1), 2012). Mylar E ≈ 4 GPa is a typical PET film value (to be verified).
 *  - Snare wires: a bundle of masses and springs pressed against the bottom head, a one-sided contact (zero force when
 *    apart) → a buzz that separates and strikes as the head moves (simplified from the principle of Bilbao, "Time domain
 *    simulation and sound synthesis for the snare drum",
 *    JASA 131(1), 2012). The wires' own ringing is a few broad resonances (frequencies estimated).
 *    Opt-in WireDef.strand: the wires as tensioned strings (mass–spring chains fixed at the bearing edges), with every
 *    point of the chain in one-sided contact with the bottom head (Bilbao 2012). The collision force excites the bottom
 *    head's high-mode field (FDN).
 *    Without strand, the old lumped-group path is unchanged (kick and toms are bit-identical).
 *  - The high membrane modes (hundreds) are not placed one by one but represented statistically by feeding the contact
 *    force into a lossless feedback delay network (FDN, Jot & Chaigne, AES 1991) with the same mode density (Weyl
 *    formula dN/df = 2πAf/c²).
 *  - Cymbals/hi-hat: Pierce & Van Duyne's passive nonlinear allpass ("A passive nonlinear digital
 *    filter design which facilitates physics-based sound synthesis of highly nonlinear musical instruments",
 *    JASA 101(2), 1997) inside the same FDN, so the larger the amplitude, the more the modes smear and the energy
 *    spreads. Principles of nonlinear vibration and chaos:
 *    Chaigne, Touzé & Thomas, Acoust. Sci. Tech. 26(5), 2005. Plate mode density n = A/(4π)·√(ρh/D)
 *    (Cremer & Heckl, "Structure-Borne Sound"). Hi-hat open/closed/pedal = the same plate with only the damping different.
 *  - Side stick: free–free bar mode ratios 1 : 2.756 : 5.404 : 8.933 (Euler–Bernoulli beam); the force hitting the rim
 *    also excites the snare body. Hand clap: a few palm collisions (Repp, "The sound of two hands clapping", JASA 81(4),
 *    1987) → air resonance between the hands → a small room (FDN). Resonance and spacing values are design values (to
 *    be verified).
 *  - No numbers measured from recordings are used. Sizes, times and levels are all design values tuned by ear.
 */
import type { NoteInfo, PhysIO } from "../types.js";
import { Biquad } from "./dsp.js";

const TAU = 2 * Math.PI;
const RHO_AIR = 1.2;
const C_AIR = 343;

// ---------------------------------------------------------------------------
// Bessel functions and membrane modes
// ---------------------------------------------------------------------------

/** J_m(x) by Bessel's integral over a full period (trapezoid rule is spectrally exact here). */
export function besselJ(m: number, x: number): number {
  const K = 160;
  let s = 0;
  for (let i = 0; i < K; i++) {
    const t = (TAU * i) / K;
    s += Math.cos(m * t - x * Math.sin(t));
  }
  return s / K;
}

interface MemMode {
  m: number;
  j: number;
  /** J_{m+1}(j) for the modal mass */
  jn1: number;
}

const zeroCache = new Map<number, MemMode[]>();
/** all (m, n) cosine modes with j_mn < jMax, sorted by j */
function membraneModes(jMax: number): MemMode[] {
  const key = Math.round(jMax * 100);
  const hit = zeroCache.get(key);
  if (hit) return hit;
  const out: MemMode[] = [];
  for (let m = 0; m < 40; m++) {
    let found = 0;
    let x0 = Math.max(0.5, m);
    let y0 = besselJ(m, x0);
    for (let x = x0 + 0.05; x < jMax; x += 0.05) {
      const y = besselJ(m, x);
      if (y0 * y < 0) {
        let lo = x - 0.05;
        let hi = x;
        for (let it = 0; it < 40; it++) {
          const mid = 0.5 * (lo + hi);
          if (besselJ(m, lo) * besselJ(m, mid) <= 0) hi = mid;
          else lo = mid;
        }
        const j = 0.5 * (lo + hi);
        out.push({ m, j, jn1: besselJ(m + 1, j) });
        found++;
      }
      y0 = y;
      x0 = x;
    }
    if (!found && m > 2) break;
  }
  out.sort((a, b) => a.j - b.j);
  zeroCache.set(key, out);
  return out;
}

// ---------------------------------------------------------------------------
// Feedback delay network with optional passive nonlinear allpasses
// ---------------------------------------------------------------------------

/** deterministic LCG in [0, 1) */
export function lcg(seed: number): () => number {
  let x = seed >>> 0 || 1;
  return () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function hadamard(v: Float64Array): void {
  const n = v.length;
  for (let h = 1; h < n; h *= 2) {
    for (let i = 0; i < n; i += 2 * h) {
      for (let j = i; j < i + h; j++) {
        const a = v[j];
        const b = v[j + h];
        v[j] = a + b;
        v[j + h] = a - b;
      }
    }
  }
  const s = 1 / Math.sqrt(n);
  for (let i = 0; i < n; i++) v[i] *= s;
}

/**
 * Lossless Hadamard FDN (N = 8 or 16) with a first-order loss filter per line (Jot) and, optionally,
 * a Pierce–Van Duyne passive nonlinear allpass per line: a normalised (orthogonal) first-order section
 * whose coefficient switches with the size of its state. It never adds energy, but large motion keeps
 * moving the modes, which smears the lines and spreads energy across the spectrum.
 */
export class FDN {
  readonly N: number;
  private bufs: Float64Array[];
  private idx: Int32Array;
  private len: Int32Array;
  private lb: Float64Array;
  private lp: Float64Array;
  private ly: Float64Array;
  private st: Float64Array;
  private v: Float64Array;
  inG: Float64Array;
  outG: Float64Array;
  /** nonlinear allpass: coefficient below / above the threshold, threshold (signal units) */
  nlLo = 0;
  nlHi = 0;
  nlThr = Infinity;
  private cLo = 1;
  private cHi = 1;
  constructor(
    delays: number[],
    private sr: number,
    seed: number,
  ) {
    this.N = delays.length;
    this.len = Int32Array.from(delays.map((d) => Math.max(2, Math.round(d))));
    this.bufs = Array.from(this.len, (l) => new Float64Array(l));
    this.idx = new Int32Array(this.N);
    this.lb = new Float64Array(this.N);
    this.lp = new Float64Array(this.N);
    this.ly = new Float64Array(this.N);
    this.st = new Float64Array(this.N);
    this.v = new Float64Array(this.N);
    const r = lcg(seed);
    this.inG = Float64Array.from({ length: this.N }, () => (r() < 0.5 ? -1 : 1) * (0.6 + 0.8 * r()));
    this.outG = Float64Array.from({ length: this.N }, () => (r() < 0.5 ? -1 : 1) * (0.6 + 0.8 * r()));
  }
  /** T60 at DC and at Nyquist, s */
  setDecay(t60lo: number, t60hi: number): void {
    for (let i = 0; i < this.N; i++) {
      const m = this.len[i] + 1;
      const g0 = Math.pow(10, (-3 * m) / (this.sr * Math.max(1e-3, t60lo)));
      const gp = Math.pow(10, (-3 * m) / (this.sr * Math.max(1e-3, t60hi)));
      const p = (g0 - gp) / (g0 + gp);
      this.lp[i] = p;
      this.lb[i] = g0 * (1 - p);
    }
  }
  setNonlinear(lo: number, hi: number, thr: number): void {
    this.nlLo = lo;
    this.nlHi = hi;
    this.nlThr = thr;
    this.cLo = Math.sqrt(1 - lo * lo);
    this.cHi = Math.sqrt(1 - hi * hi);
  }
  tick(x: number): number {
    const { N, bufs, idx, lb, lp, ly, st, v, inG, outG } = this;
    const nl = this.nlThr < Infinity;
    let out = 0;
    for (let i = 0; i < N; i++) {
      const d = bufs[i][idx[i]];
      let y = lb[i] * d + lp[i] * ly[i];
      ly[i] = y;
      if (nl) {
        const s = st[i];
        // Pierce–Van Duyne: the coefficient's sign follows the state's sign (a scale-free nonlinearity that
        // keeps smearing the quiet tail); above the threshold a larger coefficient (strong, loud-only chaos)
        const big = s > this.nlThr || s < -this.nlThr;
        const k = (big ? this.nlHi : this.nlLo) * (s >= 0 ? 1 : -1);
        const c = big ? this.cHi : this.cLo;
        // orthogonal rotation [y; s'] = [−k c; c k]·[x; s]: energy-preserving whatever k is
        const yo = -k * y + c * s;
        st[i] = c * y + k * s;
        y = yo;
      }
      v[i] = y;
      out += outG[i] * y;
    }
    hadamard(v);
    for (let i = 0; i < N; i++) {
      const b = bufs[i];
      b[idx[i]] = v[i] + inG[i] * x;
      idx[i] = idx[i] + 1 === this.len[i] ? 0 : idx[i] + 1;
    }
    return out;
  }
}

/** N delay lengths (samples) spread around a mean, mutually different, from a seed */
function spreadDelays(n: number, mean: number, seed: number): number[] {
  const r = lcg(seed);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    let d = Math.round(mean * (0.55 + (0.9 * (i + r())) / n));
    while (out.includes(d)) d++;
    out.push(Math.max(3, d));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Contact
// ---------------------------------------------------------------------------

export interface Beater {
  /** effective mass, kg */
  mass: number;
  /** contact exponent (1.5 Hertz sphere; 2.5 felt) */
  alpha: number;
  /** contact time on a rigid surface at vRef, s (sets the stiffness) */
  tau: number;
  /** strike speed at velocity 0.7, m/s */
  vRef: number;
  /** Hunt–Crossley damping, s/m */
  lambda: number;
  /** strike speed ∝ (velocity/0.7)^vExp */
  vExp: number;
  /**
   * opt-in: damping on the true compression rate δ̇ (Hunt & Crossley 1975) instead of the stick speed. The felt's
   * hysteresis then damps the beater bouncing on the head (the felt–mass ringing), as a real felt does. Omitted =
   * the original (stick-speed) form, bit-identical.
   */
  relDamp?: boolean;
}

/** stiffness k of F = kδ^α giving contact time τ at speed v on a rigid surface (energy balance, τ ≈ 2.9·δmax/v) */
export function contactK(b: Beater, v: number, tau: number): number {
  const dmax = (tau * v) / 2.9;
  return ((b.alpha + 1) * b.mass * v * v) / (2 * Math.pow(dmax, b.alpha + 1));
}

// ---------------------------------------------------------------------------
// Membrane drums
// ---------------------------------------------------------------------------

export interface HeadDef {
  /** surface density, kg/m² */
  sigma: number;
  /** film thickness, m (in-plane stiffness Eh for tension modulation) */
  h: number;
  /** highest Bessel zero kept */
  jMax: number;
  /** T60 of the (0,1) mode and of the other low modes, s */
  t60_01: number;
  t60: number;
  /** T60 falls as (f1/f)^hiExp */
  hiExp: number;
}

export interface DrumDef {
  /** head radius, m; shell depth, m */
  a: number;
  depth: number;
  /** batter (0,1) target, Hz (before the air coupling) */
  f01: number;
  batter: HeadDef;
  /** resonant head and its (0,1) re. the batter's; omitted = single-headed */
  reso?: HeadDef & { ratio: number; out: number };
  /** cavity air stiffness scale (a port lets air out: < 1) */
  air: number;
  /**
   * opt-in: single head over a closed kettle (timpani). Effective kettle depth = kettle volume / (πa²), m. The kettle's
   * air stiffness ρc²/V then acts on the head's volume-changing (0,n) modes as it does between two heads. Omitted =
   * a single head has no cavity (bit-identical).
   */
  kettle?: number;
  /** air loading scale (1 = the 2ρ/k estimate) */
  airLoad: number;
  /** strike radius / a, mic position, near-field weight */
  strikeR: number;
  micR: number;
  micTh: number;
  near: number;
  beater: Beater;
  /** high-mode field: level, T60 s */
  hiLevel: number;
  hiT60: number;
  /** shell modes driven by the cavity pressure [Hz, Q, gain] */
  shell: [number, number, number][];
  shellLevel: number;
  /** tension-modulation scale (1 = Mylar Eh) */
  glide: number;
  /** snare wires on the resonant head */
  wires?: WireDef;
  /** output tone: lowpass Hz of the radiated sound (mic + room), 0 = none */
  lpHz: number;
  /** opt-in: cap on the tension rise ΔT/T0 (numerical guard of the tension modulation); omitted = 0.6 */
  glideMax?: number;
  /**
   * opt-in: samples between tension-modulation updates; omitted = 32. A deep glide updated in steps of 32 samples
   * leaves stepping sidebands near sr/32 (≈ 1.4 kHz); a shorter step keeps the glide smooth.
   */
  glideBlk?: number;
}

export interface WireDef {
  /** contact groups across the head, wire mass per group kg */
  groups: number;
  mass: number;
  /** strainer preload per group, N */
  preload: number;
  /** wire suspension resonance Hz, and its Q */
  fw: number;
  qw: number;
  /** contact resonance Hz (sets the contact stiffness) */
  fc: number;
  /** wire ring resonances [Hz, Q] and output level */
  ring: [number, number][];
  level: number;
  /**
   * Optional distributed strands (opt-in; omitted = the lumped mass–spring groups above, unchanged).
   * Each simulated bundle is a tensioned string (a mass–spring chain fixed at the bearing edges) lying
   * across the head; every chain point is a one-sided contact on the snare-side head. A string's local
   * impedance √(Tμ) is small and fast, so the wires follow the head and leave it within a head cycle: the
   * buzz starts with the head and is chopped by the head's own motion (the wire–membrane collision principle of Bilbao 2012).
   */
  strand?: WireStrand;
}

export interface WireStrand {
  /** strands in the set, tension per strand N, mass per length kg/m */
  count: number;
  tension: number;
  mu: number;
  /** simulated bundles (each = count/bundles strands) and contact points per bundle */
  bundles: number;
  points: number;
  /** lateral width of the set across the head, fraction of a */
  width: number;
  /** total static pressing force of the set on the head (strainer over the snare beds), N */
  press: number;
  /** unevenness of the pressing force across the set, ±fraction (fixed per drum) */
  pressSpread?: number;
  /** T60 of the strands' own vibration (coil friction), s */
  t60: number;
  /** radiation scale of the strand set (ring + direct + field) re. the lumped groups' */
  out: number;
  /** snare-side head high-mode field driven by the wire impacts: level, T60 s */
  field: number;
  fieldT60: number;
  /** per-hit spread of the strand's starting state (the set never rests exactly the same), m/s rms */
  jitter: number;
  /**
   * opt-in: the strands rest this far below the snare-side head, m (strainer released: the throw-off lowers the
   * set; they touch only when the head swings down further). Omitted = resting on the head (unchanged).
   */
  gap?: number;
}

/** per-hit controls */
export interface Hit {
  vel: number;
  /** strike radius offset (fraction of a), stiffer contact factor */
  dr: number;
  hard: number;
  /** extra force pulse at the rim (side stick / rimshot), N peak; 0 = none */
  rimF?: number;
  rimTau?: number;
  /** opt-in: time of the rim pulse, s (a flam's main stroke); omitted = 0 */
  rimT?: number;
  /** mute time s (hand damping starts) or Infinity */
  mute: number;
  /** stick contact on/off (side stick: the head is driven only through the rim) */
  stick: boolean;
  /** strike azimuth, rad (opt-in; omitted = 0, the old fixed strike line) */
  th?: number;
  /** strike speed factor (opt-in per-hit stick-speed spread; omitted = 1) */
  vK?: number;
  /**
   * opt-in: more strokes in the same render, on the head as it is still moving (rolls, flams, drags). The first
   * stroke is the hit itself at t = 0 with hand 0. Omitted = one stroke (unchanged).
   */
  strokes?: Stroke[];
  /**
   * opt-in press (buzz) stroke: after each stroke the hand keeps pushing its stick into the head with this force,
   * N, for pressSec s, then lifts it. The stick bounces on the head (each bounce lower and closer, from the
   * contact and head losses) until it rests on it, damping the head. Omitted/0 = free strokes (unchanged).
   */
  press?: number;
  pressSec?: number;
  /** press stroke: the fingers' grip damps the stick's motion, N·s/m (omitted = 0) */
  grip?: number;
  /** opt-in: head tension over time re. the rest tension (tsuzumi: the hand squeezes the cords while the heads ring); omitted = 1 */
  tension?: (t: number) => number;
}

/** one more stroke inside a render (Hit.strokes) */
export interface Stroke {
  /** time after the render start, s */
  t: number;
  vel: number;
  /** strike radius offset (fraction of a) and azimuth, rad; speed factor */
  dr: number;
  th?: number;
  vK?: number;
  /** which stick (0 = the hit's own, 1 = the other hand) */
  hand: 0 | 1;
}

/** Mylar in-plane stiffness E ≈ 4 GPa (typical PET film value, to be verified) */
const E_MYLAR = 4e9;

interface HeadState {
  K: number;
  m: Int32Array;
  w0: Float64Array; // rad/s, small amplitude
  M: Float64Array; // modal mass
  sig: Float64Array; // decay rate 1/s
  vol: Float64Array; // ∫ψ dA
  grad: Float64Array; // (j/a)²·∫ψ² dA / (πa²) for tension modulation
  x: Float64Array;
  xp: Float64Array;
  c1: Float64Array;
  c2: Float64Array;
  b: Float64Array;
  T0: number;
  Eh: number;
}

function makeHead(def: DrumDef, hd: HeadDef, f01: number, sr: number): HeadState {
  const a = def.a;
  const modes = membraneModes(hd.jMax);
  const K = modes.length;
  const j01 = modes[0].j;
  // air-loaded surface density per mode; tension from the loaded (0,1) target
  const sEff = (j: number) => hd.sigma + (def.airLoad * 2 * RHO_AIR * a) / j;
  const T0 = sEff(j01) * Math.pow((TAU * f01 * a) / j01, 2);
  const st: HeadState = {
    K,
    m: new Int32Array(K),
    w0: new Float64Array(K),
    M: new Float64Array(K),
    sig: new Float64Array(K),
    vol: new Float64Array(K),
    grad: new Float64Array(K),
    x: new Float64Array(K),
    xp: new Float64Array(K),
    c1: new Float64Array(K),
    c2: new Float64Array(K),
    b: new Float64Array(K),
    T0,
    Eh: E_MYLAR * hd.h,
  };
  const T = 1 / sr;
  modes.forEach((md, k) => {
    const se = sEff(md.j);
    const w = (md.j / a) * Math.sqrt(T0 / se);
    const eps = md.m === 0 ? 1 : 0.5;
    const area = Math.PI * a * a * md.jn1 * md.jn1 * eps; // ∫ψ² dA
    st.m[k] = md.m;
    st.w0[k] = Math.min(w, 0.45 * TAU * sr);
    st.M[k] = se * area;
    const f = w / TAU;
    const t60 = (k === 0 ? hd.t60_01 : hd.t60) * Math.pow(f01 / Math.max(f01, f), hd.hiExp);
    st.sig[k] = 6.9078 / Math.max(0.005, t60);
    st.vol[k] = md.m === 0 ? (TAU * a * a * besselJ(1, md.j)) / md.j : 0;
    st.grad[k] = ((md.j / a) * (md.j / a) * area) / (Math.PI * a * a);
    st.b[k] = (T * T) / st.M[k];
  });
  setCoefs(st, 1, 1, sr);
  return st;
}

/** frequency scale s (tension) and damping scale on every mode */
function setCoefs(st: HeadState, s: number, dampK: number, sr: number): void {
  const T = 1 / sr;
  for (let k = 0; k < st.K; k++) {
    const w = Math.min(st.w0[k] * s, 0.45 * TAU * sr);
    const r = Math.exp(-st.sig[k] * dampK * T);
    st.c1[k] = 2 * r * Math.cos(w * T);
    st.c2[k] = r * r;
  }
}

/** ΔT/T0 from the modal amplitudes (time-averaged |∇u|²) */
function tensionRise(st: HeadState, s: number, sr: number): number {
  const T = 1 / sr;
  let g = 0;
  for (let k = 0; k < st.K; k++) {
    const th = st.w0[k] * s * T;
    const sn = Math.sin(th);
    const x = st.x[k];
    const xp = st.xp[k];
    const A2 = (x * x + xp * xp - 2 * x * xp * Math.cos(th)) / Math.max(1e-12, sn * sn);
    g += 0.5 * A2 * st.grad[k];
  }
  return ((st.Eh / (2 * st.T0)) * g);
}

const shape = (st: HeadState, a: number, modes: MemMode[], r: number, th: number) =>
  Float64Array.from({ length: st.K }, (_, k) => besselJ(modes[k].m, (modes[k].j * Math.min(r, 0.999 * a)) / a) * Math.cos(modes[k].m * th));

/**
 * Render one drum hit. Units are SI inside (m, N, kg); the output is the radiated volume acceleration
 * (second difference of the weighted displacement), arbitrary scale.
 */
export function renderDrum(def: DrumDef, hit: Hit, sr: number, maxSec: number, rng: () => number): Float32Array {
  const a = def.a;
  const B = makeHead(def, def.batter, def.f01, sr);
  const bModes = membraneModes(def.batter.jMax);
  const R = def.reso ? makeHead(def, def.reso, def.f01 * def.reso.ratio, sr) : null;
  const rModes = def.reso ? membraneModes(def.reso.jMax) : [];
  const rs = Math.max(0, Math.min(0.95, def.strikeR + hit.dr)) * a;
  const psiS = shape(B, a, bModes, rs, hit.th ?? 0);
  const psiRim = shape(B, a, bModes, 0.93 * a, 0);
  const gB = shape(B, a, bModes, def.micR * a, def.micTh);
  for (let k = 0; k < B.K; k++) gB[k] = B.vol[k] + def.near * Math.PI * a * a * gB[k];
  const gR = R ? Float64Array.from({ length: R.K }, (_, k) => def.reso!.out * R.vol[k]) : new Float64Array(0);
  const Kair = def.reso ? (def.air * RHO_AIR * C_AIR * C_AIR) / (Math.PI * a * a * def.depth) : def.kettle ? (def.air * RHO_AIR * C_AIR * C_AIR) / (Math.PI * a * a * def.kettle) : 0;

  // contact
  const bt = def.beater;
  const v0 = bt.vRef * Math.pow(Math.max(0.03, hit.vel) / 0.7, bt.vExp) * (hit.vK ?? 1);
  const kc = contactK(bt, bt.vRef, bt.tau) * hit.hard;
  let sPos = 0;
  let sVel = hit.stick ? v0 : 0;
  let contactOn = hit.stick;
  let Fprev = 0;
  let dPrev = 0;
  const gMax = def.glideMax ?? 0.6;

  // opt-in: several strokes / press strokes — two sticks (hands), each with its own contact (same law as above)
  const multi = !!(hit.strokes && hit.strokes.length) || !!hit.press;
  const press = hit.press ?? 0;
  const pressN = Math.round((hit.pressSec ?? 0) * sr);
  const grip = press ? (hit.grip ?? 0) : 0;
  type Stick = { psi: Float64Array; pos: number; vel: number; on: boolean; dPrev: number; t0: number; pEnd: number };
  const sticks: Stick[] = multi
    ? [
        { psi: psiS, pos: 0, vel: hit.stick ? v0 : 0, on: hit.stick, dPrev: 0, t0: 0, pEnd: hit.stick ? pressN : 0 },
        { psi: psiS, pos: 0, vel: 0, on: false, dPrev: 0, t0: 0, pEnd: 0 },
      ]
    : [];
  const strokes = multi
    ? (hit.strokes ?? [])
        .map((k) => ({
          n: Math.max(1, Math.round(k.t * sr)),
          hand: k.hand,
          v: bt.vRef * Math.pow(Math.max(0.03, k.vel) / 0.7, bt.vExp) * (k.vK ?? 1),
          psi: shape(B, a, bModes, Math.max(0, Math.min(0.95, def.strikeR + k.dr)) * a, k.th ?? 0),
        }))
        .sort((x, y) => x.n - y.n)
    : [];
  let nextStroke = 0;
  const fStick = multi ? new Float64Array(B.K) : null;
  // the render may not stop before the last stroke (and its press) is over
  const lastN = strokes.length ? strokes[strokes.length - 1].n + pressN : pressN;

  // rim pulse (half sine) into the head near the rim
  const rimN = hit.rimF ? Math.max(2, Math.round((hit.rimTau ?? 3e-4) * sr)) : 0;
  const rim0 = hit.rimT ? Math.round(hit.rimT * sr) : 0;

  // snare wires
  const W = def.wires && R ? def.wires : null;
  const S = W && W.strand ? W.strand : null;
  const G = W && !S ? W.groups : 0;
  const wPsi: Float64Array[] = [];
  const wy = new Float64Array(G);
  const wv = new Float64Array(G);
  const wF = new Float64Array(G);
  const wFp = new Float64Array(G);
  let wk = 0;
  let kcw = 0;
  let cw = 0;
  const wireRing: Biquad[] = [];
  if (W && R && !S) {
    for (let i = 0; i < G; i++) {
      const xpos = (-0.75 + (1.5 * (i + 0.5)) / G) * a;
      wPsi.push(shape(R, a, rModes, Math.abs(xpos), xpos < 0 ? Math.PI : 0));
    }
    wk = W.mass * Math.pow(TAU * W.fw, 2);
    // contact stiffness from the reduced mass of wire and head (driving-point mass Σψ²/M at the wire)
    let inv = 0;
    for (let k = 0; k < R.K; k++) inv += (wPsi[0][k] * wPsi[0][k]) / R.M[k];
    for (const ps of wPsi) {
      let iv = 0;
      for (let k = 0; k < R.K; k++) iv += (ps[k] * ps[k]) / R.M[k];
      inv = Math.max(inv, iv);
    }
    const mRed = 1 / (1 / W.mass + inv);
    kcw = mRed * Math.pow(TAU * W.fc, 2);
    cw = (W.mass * TAU * W.fw) / W.qw;
  }
  if (W && R) for (const [f, q] of W.ring) wireRing.push(new Biquad("bp", sr, f, q));

  // distributed strands (opt-in): bundles of tensioned strings, each point a one-sided contact
  const SP = S ? S.bundles * S.points : 0;
  const sPsi: Float64Array[] = [];
  const sy = new Float64Array(SP);
  const sv = new Float64Array(SP);
  const sFp = new Float64Array(SP);
  const sAcc = new Float64Array(SP);
  const sM = new Float64Array(SP); // point mass
  const sKs = new Float64Array(SP); // chain spring T/dx
  const sSign = new Float64Array(SP);
  const fR = new Float64Array(R ? R.K : 0);
  const sPr = new Float64Array(SP); // static pressing force per point
  let sKc = 0;
  let sSig = 0;
  const sGap = S?.gap ?? 0;
  let fld: FDN | null = null;
  let fldHp: Biquad | null = null;
  if (S && W && R) {
    const nPer = S.count / S.bundles;
    // a real set never lies perfectly flat: some strands press harder than others (fixed for the drum)
    const un = lcg(0x5a17e);
    for (let q = 0; q < SP; q++) sPr[q] = (S.press / SP) * Math.max(0.05, 1 + (S.pressSpread ?? 0) * (2 * un() - 1));
    sFp.set(sPr);
    sSig = 6.9078 / Math.max(0.005, S.t60);
    for (let g = 0; g < S.bundles; g++) {
      const yy = (-0.5 + (g + 0.5) / S.bundles) * S.width * a;
      // the strand rests on the head between the two bearing-edge crossings
      const Lh = 2 * Math.sqrt(Math.max(0, a * a - yy * yy));
      const dx = Lh / (S.points + 1);
      for (let j = 0; j < S.points; j++) {
        const xx = -Lh / 2 + (j + 1) * dx;
        sPsi.push(shape(R, a, rModes, Math.hypot(xx, yy), Math.atan2(yy, xx)));
        const q = g * S.points + j;
        sM[q] = S.mu * nPer * dx;
        sKs[q] = (S.tension * nPer) / dx;
        // neighbouring bundles sit over different parts of the head's high-mode pattern
        sSign[q] = (g + j) & 1 ? 1 : -1;
      }
    }
    // contact stiffness: point mass against the contact resonance fc (same meaning as the lumped groups)
    sKc = sM[0] * Math.pow(TAU * W.fc, 2);
    // all points press on the same head modes in parallel: keep the stiffest head mode the contacts make
    // (Σψ²·k/M) well inside the explicit update's range (ωT ≤ 0.5), or the contact itself pumps energy in
    let worst = 0;
    for (let k = 0; k < R.K; k++) {
      let s2 = 0;
      for (const ps of sPsi) s2 += ps[k] * ps[k];
      worst = Math.max(worst, s2 / R.M[k]);
    }
    sKc = Math.min(sKc, Math.pow(0.5 * sr, 2) / Math.max(1e-9, worst), sM[0] * Math.pow(0.5 * sr, 2));
    // the set never starts exactly at rest (the last stroke, the player's hand on the drum)
    for (let q = 0; q < SP; q++) sv[q] = S.jitter * (rng() + rng() + rng() - 1.5) * 2;
    const cR = Math.sqrt(R.T0 / def.reso!.sigma);
    const fR01 = (rModes[0].j / (TAU * a)) * cR;
    const densR = Math.min(0.12, (0.5 * TAU * Math.PI * a * a * 2000) / (cR * cR));
    fld = new FDN(spreadDelays(8, (densR * sr) / 8, 11 + Math.floor(rng() * 1000)), sr, 57);
    fld.setDecay(S.fieldT60, S.fieldT60 * 0.35);
    // the explicit modes cover the low range; the field stands for the head's modes above them
    fldHp = new Biquad("hp", sr, Math.max(800, 6 * fR01), 0.7);
  }
  const wireDt = 1 / sr;

  // shell
  const shell = def.shell.map(([f, q]) => new Biquad("bp", sr, f, q));
  // high-mode field: membrane modal density at 2 kHz (Weyl), cosine modes only
  const cMem = Math.sqrt(B.T0 / def.batter.sigma);
  const dens = Math.min(0.12, (0.5 * TAU * Math.PI * a * a * 2000) / (cMem * cMem));
  const hi = new FDN(spreadDelays(8, (dens * sr) / 8, 7 + Math.floor(rng() * 1000)), sr, 99);
  hi.setDecay(def.hiT60, def.hiT60 * 0.35);
  const hiHp = new Biquad("hp", sr, Math.max(500, 6 * def.f01), 0.7);
  const lp = def.lpHz > 0 ? new Biquad("lp", sr, def.lpHz, 0.6) : null;
  const dcHp = new Biquad("hp", sr, 20, 0.7);

  const N = Math.round(maxSec * sr);
  const out = new Float32Array(N);
  const muteN = Number.isFinite(hit.mute) ? Math.round(hit.mute * sr) : Infinity;
  let damp = 1;
  let y1 = 0;
  let y2 = 0;
  let peak = 0;
  let quiet = 0;
  let end = N;
  let s = 1;
  const BLK = def.glideBlk ?? 32;
  const T = 1 / sr;

  for (let i = 0; i < N; i++) {
    if (i % BLK === 0) {
      // tension modulation (pitch glide) and hand damping
      const rise = def.glide * tensionRise(B, s, sr);
      s = Math.sqrt(1 + Math.min(gMax, rise));
      const tens = hit.tension ? Math.sqrt(Math.max(0.05, hit.tension(i / sr))) : 1;
      if (hit.tension) s *= tens;
      if (i >= muteN) damp = Math.min(12, damp * 1.15);
      setCoefs(B, s, damp, sr);
      if (R) {
        const rr = def.glide * tensionRise(R, 1, sr);
        const sR = Math.sqrt(1 + Math.min(gMax, rr));
        setCoefs(R, hit.tension ? sR * tens : sR, damp, sr);
      }
    }
    // --- sense: strike point, head volumes, wire points
    let F = 0;
    if (multi) {
      while (nextStroke < strokes.length && strokes[nextStroke].n === i) {
        const k = strokes[nextStroke++];
        const st = sticks[k.hand];
        // the stick comes down onto the head where it is now
        let w = 0;
        for (let q = 0; q < B.K; q++) w += k.psi[q] * B.x[q];
        st.psi = k.psi;
        st.pos = w;
        st.vel = k.v;
        st.on = true;
        st.dPrev = 0;
        st.t0 = i;
        st.pEnd = i + pressN;
      }
      fStick!.fill(0);
      for (const st of sticks) {
        if (!st.on) continue;
        let w = 0;
        for (let q = 0; q < B.K; q++) w += st.psi[q] * B.x[q];
        const d = st.pos - w;
        let f = 0;
        if (d > 0) {
          // a pressed stick rests on the head: damping on the true compression rate (as relDamp)
          const dd = bt.relDamp || press ? (d - st.dPrev) * sr : st.vel;
          f = kc * Math.pow(d, bt.alpha) * (1 + bt.lambda * dd);
          if (f < 0) f = 0;
        }
        st.dPrev = d;
        // the hand pushes the stick down while pressing, then lifts it
        const fh = press ? (i < st.pEnd ? press : -press) : 0;
        st.vel += ((fh - f - grip * st.vel) / bt.mass) * T;
        st.pos += st.vel * T;
        if (press ? i >= st.pEnd && d <= 0 && st.vel < 0 : i - st.t0 > 0.03 * sr && st.vel < 0) st.on = false;
        if (f !== 0) for (let q = 0; q < B.K; q++) fStick![q] += f * st.psi[q];
        F += f;
      }
    } else if (contactOn) {
      let w = 0;
      for (let k = 0; k < B.K; k++) w += psiS[k] * B.x[k];
      const d = sPos - w;
      if (d > 0) {
        // relative speed approximated by the stick speed (head is far slower at the point); opt-in: true δ̇
        const dd = bt.relDamp ? (d - dPrev) * sr : sVel;
        F = kc * Math.pow(d, bt.alpha) * (1 + bt.lambda * dd);
        if (F < 0) F = 0;
      }
      dPrev = d;
      sVel -= (F / bt.mass) * T;
      sPos += sVel * T;
      if (i > 0.03 * sr && sVel < 0) contactOn = false;
    }
    let Frim = 0;
    if (i >= rim0 && i < rim0 + rimN) Frim = hit.rimF! * Math.sin((Math.PI * (i - rim0 + 0.5)) / rimN);
    let Vb = 0;
    for (let k = 0; k < B.K; k++) Vb += B.vol[k] * B.x[k];
    let Vr = 0;
    if (R) for (let k = 0; k < R.K; k++) Vr += R.vol[k] * R.x[k];
    const p = Kair * (Vb + Vr);

    // --- snare wires: one-sided contact around the static (preloaded) state
    let wireOut = 0;
    if (W && R) {
      for (let g = 0; g < G; g++) {
        const ps = wPsi[g];
        let xh = 0;
        for (let k = 0; k < R.K; k++) xh += ps[k] * R.x[k];
        // head displacement is positive into the drum (up); the wire presses up from below
        let fc = W.preload + kcw * (wy[g] - xh);
        if (fc < 0) fc = 0;
        wF[g] = fc;
        const acc = (-wk * wy[g] - cw * wv[g] + W.preload - fc) / W.mass;
        wv[g] += acc * wireDt;
        wy[g] += wv[g] * wireDt;
        wireOut += (g & 1 ? 1 : -1) * (fc - wFp[g]);
        wFp[g] = fc;
      }
    }

    // --- distributed strands: chain dynamics + one-sided contact with the snare-side head
    if (S && W && R) {
      fR.fill(0);
      for (let q = 0; q < SP; q++) {
        const ps = sPsi[q];
        let xh = 0;
        for (let k = 0; k < R.K; k++) xh += ps[k] * R.x[k];
        let fc = sGap ? sPr[q] + sKc * (sy[q] - sGap - xh) : sPr[q] + sKc * (sy[q] - xh);
        if (fc < 0) fc = 0;
        const j = q % S.points;
        const yl = j > 0 ? sy[q - 1] : 0;
        const yr = j < S.points - 1 ? sy[q + 1] : 0;
        sAcc[q] = (sKs[q] * (yl - 2 * sy[q] + yr) - 2 * sM[q] * sSig * sv[q] + sPr[q] - fc) / sM[q];
        const df = fc - sFp[q];
        wireOut += sSign[q] * df;
        sFp[q] = fc;
        const dfc = fc - sPr[q];
        if (dfc !== 0) for (let k = 0; k < R.K; k++) fR[k] += dfc * ps[k];
      }
      for (let q = 0; q < SP; q++) {
        sv[q] += sAcc[q] * wireDt;
        sy[q] += sv[q] * wireDt;
      }
    }

    // --- update batter
    let y = 0;
    {
      const { x, xp, c1, c2, b, vol } = B;
      for (let k = 0; k < B.K; k++) {
        const f = (fStick ? fStick[k] : F * psiS[k]) + Frim * psiRim[k] - p * vol[k];
        const xn = c1[k] * x[k] - c2[k] * xp[k] + b[k] * f;
        xp[k] = x[k];
        x[k] = xn;
        y += gB[k] * xn;
      }
    }
    if (R) {
      const { x, xp, c1, c2, b, vol } = R;
      for (let k = 0; k < R.K; k++) {
        let f = -p * vol[k];
        if (W) for (let g = 0; g < G; g++) f += (wF[g] - W.preload) * wPsi[g][k];
        if (S) f += fR[k];
        const xn = c1[k] * x[k] - c2[k] * xp[k] + b[k] * f;
        xp[k] = x[k];
        x[k] = xn;
        y += gR[k] * xn;
      }
    }
    // radiated: volume acceleration
    let o = (y - 2 * y1 + y2) * sr * sr;
    y2 = y1;
    y1 = y;
    // shell, driven by the cavity pressure
    if (def.reso) for (let q = 0; q < shell.length; q++) o += def.shellLevel * def.shell[q][2] * shell[q].tick(p) * 0.3;
    // high-mode field, driven by the force rate
    const dF = F + Frim - Fprev;
    Fprev = F + Frim;
    o += def.hiLevel * hiHp.tick(hi.tick(dF * (damp > 1 ? 0 : 1)));
    if (W) {
      let r = 0;
      for (const bq of wireRing) r += bq.tick(wireOut);
      if (fld && S) o += 100 * W.level * S.out * (r + 0.15 * wireOut + S.field * fldHp!.tick(fld.tick(wireOut * (damp > 1 ? 0.3 : 1))));
      else o += 100 * W.level * (r + 0.15 * wireOut);
    }
    if (lp) o = lp.tick(o);
    o = dcHp.tick(o);
    out[i] = o;
    // stop when quiet
    const ao = Math.abs(o);
    if (ao > peak) peak = ao;
    if (i > lastN + 0.05 * sr) {
      if (ao < peak * 3e-4) quiet++;
      else quiet = 0;
      if (quiet > 0.03 * sr) {
        end = i + 1;
        break;
      }
    }
  }
  return end < N ? out.slice(0, end) : out;
}

// ---------------------------------------------------------------------------
// Cymbals and hi-hats
// ---------------------------------------------------------------------------

export interface PlateDef {
  /** diameter m, thickness m (brass): modal density n = A/(4π)·√(ρh/D) */
  diam: number;
  h: number;
  /** FDN density multiple of the plate's modal density (split pairs, two plates…) */
  density: number;
  /** T60 at DC / at Nyquist, s */
  t60lo: number;
  t60hi: number;
  /** stick contact time at velocity 0.7, s (a half-sine force) */
  tau: number;
  /** nonlinear allpass coefficients and threshold in units of the vel-0.7 strike amplitude */
  nlLo: number;
  nlHi: number;
  nlThr: number;
  /** highpass Hz (cymbals radiate the lowest modes weakly) and output tilt lowpass Hz */
  hpHz: number;
  lpHz: number;
  seed: number;
  /** opt-in: a second (bottom) plate and the plate-on-plate contact (hi-hat). Omitted = one plate, bit-identical. */
  pair?: PlatePair;
}

/**
 * Hi-hat: two plates on one rod. The top plate rests on (closed), is held just above (open) or is brought down
 * onto (pedal) the bottom plate; they touch along the rim. The contact is passive (Pierce–Van Duyne style): at
 * each rim point an orthogonal rotation exchanges energy between the two plates' lines while they touch (angle
 * switched by the local overlap of the plates' displacements), plus Coulomb friction while the foot presses
 * them together. It never adds energy, but the plates chattering on each other smear the lines into a wash,
 * and the foot's pressure sets how much the plates damp each other. Used only through PlateDef.pair.
 */
export interface PlatePair {
  /** bottom plate thickness m (heavier than the top) and FDN density multiple; its free T60 at DC / Nyquist, s */
  h: number;
  density: number;
  t60lo: number;
  t60hi: number;
  /** rest gap at the rim in units of the vel-0.7 plate displacement (rms); < 0 = pressed together by the foot */
  gap: number;
  /** per-hit gap scatter, same units (uniform ±gapJit/2): the foot never presses twice the same */
  gapJit: number;
  /** contact points round the rim (≤ 16; line i belongs to point i mod points) */
  points: number;
  /** overlap scale of the contact, units as gap: contact weight w = 1 − e^(−δ/soft) (small = hard metal edge) */
  soft: number;
  /** coupling angle per pass at full contact, rad (energy exchange between the touching plates) */
  theta: number;
  /**
   * friction of the pressed plates as a T60, s, at DC / at Nyquist (the rim moves most in the low modes, so they
   * lose most), reached at a preload of `press` (units as gap); none when the plates are held apart
   */
  t60c: number;
  t60cHi: number;
  press: number;
  /** bottom plate's share of the radiated sound */
  out: number;
  /** displacement readout: leaky integration of the lines above this frequency, Hz (low modes carry the motion) */
  disp: number;
  /** nonlinear allpass thresholds spread log-evenly over this many octaves round nlThr (0 = all equal) */
  spread: number;
  /** pedal: time for the closing contact to run round the rim from the first touch, s */
  stagger: number;
  /** per-hit chance that a line's strike-pattern sign flips (strike point scatter vs. the bending wavelength) */
  flip: number;
}

export interface PlateHit {
  vel: number;
  /** contact time scale (soft mallet > 1) */
  tauK: number;
  /** nonlinearity scale (edge > 1, bell < 1) */
  nlK: number;
  /** choke time s or Infinity; damped T60 */
  mute: number;
  muteT60: number;
  /**
   * opt-in (hi-hat pedal, needs PlateDef.pair): no stick — the foot brings the top plate down onto the bottom
   * one; this is the plate-on-plate contact time at velocity 0.7, s. The impact force goes into both plates
   * along the rim. Omitted = stick hit.
   */
  drop?: number;
}

const BRASS = { E: 1.0e11, rho: 8500, nu: 0.33 };

export function plateDensity(p: PlateDef): number {
  const D = (BRASS.E * p.h ** 3) / (12 * (1 - BRASS.nu ** 2));
  const A = Math.PI * (p.diam / 2) ** 2;
  return (A / (4 * Math.PI)) * Math.sqrt((BRASS.rho * p.h) / D);
}

export function renderPlate(p: PlateDef, hit: PlateHit, sr: number, maxSec: number, rng: () => number): Float32Array {
  if (p.pair) return renderPlatePair(p, p.pair, hit, sr, maxSec, rng);
  const modesPerHz = plateDensity(p) * p.density;
  const mean = (modesPerHz * sr) / 16;
  const net = new FDN(spreadDelays(16, mean, p.seed), sr, p.seed + 1);
  // where the stick lands: a different input pattern on each hit
  for (let i = 0; i < 16; i++) net.inG[i] *= 0.75 + 0.5 * rng();
  net.setDecay(p.t60lo, p.t60hi);
  // strike amplitude ∝ momentum / contact time; Hertz: τ ∝ v^(−1/5)
  const v = Math.pow(Math.max(0.03, hit.vel) / 0.7, 1.2);
  const tau = p.tau * hit.tauK * Math.pow(v, -0.2);
  const nT = Math.max(2, Math.round(tau * sr));
  // half-sine force whose area (the stick's momentum change) is ∝ v
  const amp = (v * Math.PI) / (2 * nT);
  // the threshold is fixed in plate units (the rms line state after a vel-0.7 stick hit), so louder hits
  // drive the plate further into the nonlinear regime
  const nRef = Math.max(2, Math.round(p.tau * sr));
  const eRef = ((Math.PI / (2 * nRef)) ** 2 * nRef) / 2;
  const rmsRef = Math.sqrt(eRef / mean);
  net.setNonlinear(p.nlLo, p.nlHi, (p.nlThr * rmsRef) / Math.max(0.05, hit.nlK));
  const hp = new Biquad("hp", sr, p.hpHz, 0.7);
  const hp2 = new Biquad("hp", sr, p.hpHz, 0.7);
  const lp = new Biquad("lp", sr, p.lpHz, 0.7);
  const N = Math.round(maxSec * sr);
  const out = new Float32Array(N);
  const muteN = Number.isFinite(hit.mute) ? Math.round(hit.mute * sr) : Infinity;
  let peak = 0;
  let quiet = 0;
  let end = N;
  let muted = false;
  for (let i = 0; i < N; i++) {
    if (!muted && i >= muteN) {
      net.setDecay(hit.muteT60, hit.muteT60 * 0.7);
      muted = true;
    }
    const f = i < nT ? amp * Math.sin((Math.PI * (i + 0.5)) / nT) : 0;
    const y = net.tick(f);
    // radiated sound: the network output through the tone filters (weak lowest modes, air/mic roll-off)
    const o = lp.tick(hp2.tick(hp.tick(y)));
    out[i] = o;
    const ao = Math.abs(o);
    if (ao > peak) peak = ao;
    if (i > 0.05 * sr) {
      if (ao < peak * 2e-4) quiet++;
      else quiet = 0;
      if (quiet > 0.03 * sr) {
        end = i + 1;
        break;
      }
    }
  }
  return end < N ? out.slice(0, end) : out;
}

/** one plate's lines for the hi-hat pair: the same Jot loss filter and nonlinear allpass as FDN.tick */
class PlateLines {
  readonly N: number;
  bufs: Float64Array[];
  idx: Int32Array;
  len: Int32Array;
  lb: Float64Array;
  lp: Float64Array;
  ly: Float64Array;
  st: Float64Array;
  y: Float64Array;
  inG: Float64Array;
  outG: Float64Array;
  nlLo = 0;
  nlHi = 0;
  nl = false;
  cLo = 1;
  cHi = 1;
  thr: Float64Array;
  constructor(
    delays: number[],
    private sr: number,
    seed: number,
  ) {
    this.N = delays.length;
    this.len = Int32Array.from(delays.map((d) => Math.max(2, Math.round(d))));
    this.bufs = Array.from(this.len, (l) => new Float64Array(l));
    this.idx = new Int32Array(this.N);
    this.lb = new Float64Array(this.N);
    this.lp = new Float64Array(this.N);
    this.ly = new Float64Array(this.N);
    this.st = new Float64Array(this.N);
    this.y = new Float64Array(this.N);
    this.thr = new Float64Array(this.N).fill(Infinity);
    const r = lcg(seed);
    this.inG = Float64Array.from({ length: this.N }, () => (r() < 0.5 ? -1 : 1) * (0.6 + 0.8 * r()));
    this.outG = Float64Array.from({ length: this.N }, () => (r() < 0.5 ? -1 : 1) * (0.6 + 0.8 * r()));
  }
  setDecay(t60lo: number, t60hi: number): void {
    for (let i = 0; i < this.N; i++) {
      const m = this.len[i] + 1;
      const g0 = Math.pow(10, (-3 * m) / (this.sr * Math.max(1e-3, t60lo)));
      const gp = Math.pow(10, (-3 * m) / (this.sr * Math.max(1e-3, t60hi)));
      const p = (g0 - gp) / (g0 + gp);
      this.lp[i] = p;
      this.lb[i] = g0 * (1 - p);
    }
  }
  /** thresholds spread log-evenly over `spread` octaves round thr (scrambled over the lines) */
  setNonlinear(lo: number, hi: number, thr: number, spread: number): void {
    for (let i = 0; i < this.N; i++) this.thr[(i * 7) % this.N] = thr * Math.pow(2, spread * (i / (this.N - 1) - 0.5));
    this.nlLo = lo;
    this.nlHi = hi;
    this.nl = thr < Infinity;
    this.cLo = Math.sqrt(1 - lo * lo);
    this.cHi = Math.sqrt(1 - hi * hi);
  }
  /** read the lines (loss filter, nonlinear allpass) into y */
  read(): void {
    const { N, bufs, idx, lb, lp, ly, st, y, thr } = this;
    for (let i = 0; i < N; i++) {
      let v = lb[i] * bufs[i][idx[i]] + lp[i] * ly[i];
      ly[i] = v;
      if (this.nl) {
        const s = st[i];
        const big = s > thr[i] || s < -thr[i];
        const k = (big ? this.nlHi : this.nlLo) * (s >= 0 ? 1 : -1);
        const c = big ? this.cHi : this.cLo;
        const vo = -k * v + c * s;
        st[i] = c * v + k * s;
        v = vo;
      }
      y[i] = v;
    }
  }
  out(): number {
    let o = 0;
    for (let i = 0; i < this.N; i++) o += this.outG[i] * this.y[i];
    return o;
  }
  /** mix (Hadamard) and write back with the inputs: x·inG (stick) + add (forces at the rim points) */
  write(x: number, add: Float64Array | null): void {
    const { N, bufs, idx, y, inG } = this;
    hadamard(y);
    for (let i = 0; i < N; i++) {
      bufs[i][idx[i]] = y[i] + inG[i] * x + (add ? add[i] : 0);
      idx[i] = idx[i] + 1 === this.len[i] ? 0 : idx[i] + 1;
    }
  }
}

/**
 * Hi-hat as two plates in contact along the rim (the opt-in path of renderPlate, see PlatePair).
 *
 * Design values; sources:
 *  - Two plates: the top and bottom plates are each a lossless FDN with their own mode density n = A/(4π)·√(ρh/D)
 *    (Cremer & Heckl, "Structure-Borne Sound", plate mode density; Fletcher & Rossing 1998 ch. 3). A thicker bottom
 *    plate has sparser modes.
 *  - Contact: at each rim contact point the overlap δ is measured from the difference of the two plates' displacements
 *    (a fixed random projection of the line outputs = standing in for the mode shapes at that point, estimate).
 *    Displacement is the integral of velocity, so low modes dominate → the line outputs are integrated above disp Hz.
 *    On contact the line pairs of the two plates are mixed by an orthogonal rotation (energy preserving — the passive
 *    nonlinear principle of Pierce & Van Duyne, "A passive nonlinear
 *    digital filter design which facilitates physics-based sound synthesis of highly nonlinear musical
 *    instruments", JASA 101(2), 1997, extended to contact between two plates). The one-sided contact that sticks and
 *    separates (chattering) smears the lines into a broad band (same principle as the snare wires, Bilbao 2012; the
 *    energy cascade from the plates' geometric nonlinearity is Chaigne, Touzé & Thomas, Acoust. Sci. Tech. 26(5), 2005).
 *  - Friction: Coulomb friction is proportional to the normal force → only under the static preload pressed by the foot
 *    (gap < 0), damping proportional to the preload.
 *    The short clashes of an open hat have almost no sliding, so friction is 0 (estimate).
 *  - Pedal: a collision of the top plate onto the bottom plate without a stick. The bottom plate is tilted (the tilt
 *    for air release), so one side touches first and the contact travels around the rim. Each point gets equal and
 *    opposite forces (action and reaction), Hertz contact time ∝ v^(−1/5).
 *  - Strike-point scatter: even a scatter of about 1 cm, smaller than the bending wavelength (0.9 mm brass, about 3.4 cm
 *    at 5 kHz: k = (ω²ρh/D)^(1/4)), changes the sign of the high modes' shapes → each strike flips the input sign of
 *    some lines.
 */
function renderPlatePair(p: PlateDef, P: PlatePair, hit: PlateHit, sr: number, maxSec: number, rng: () => number): Float32Array {
  const mean = (plateDensity(p) * p.density * sr) / 16;
  const top = new PlateLines(spreadDelays(16, mean, p.seed), sr, p.seed + 1);
  const bot = new PlateLines(spreadDelays(16, (plateDensity({ ...p, h: P.h }) * P.density * sr) / 16, p.seed + 2), sr, p.seed + 3);
  const N = top.N;
  // where the stick lands: a different input pattern on each hit
  for (let i = 0; i < N; i++) top.inG[i] *= (0.75 + 0.5 * rng()) * (rng() < P.flip ? -1 : 1);
  const v = Math.pow(Math.max(0.03, hit.vel) / 0.7, 1.2);
  const drop = hit.drop !== undefined && hit.drop > 0;
  const tau = (drop ? hit.drop! : p.tau * hit.tauK) * Math.pow(v, -0.2);
  const nT = Math.max(2, Math.round(tau * sr));
  const amp = (v * Math.PI) / (2 * nT);
  // plate units: the rms line state after a vel-0.7 stick hit (as in renderPlate)
  const nRef = Math.max(2, Math.round(p.tau * sr));
  const eRef = ((Math.PI / (2 * nRef)) ** 2 * nRef) / 2;
  const rmsRef = Math.sqrt(eRef / mean);
  const thr = (p.nlThr * rmsRef) / Math.max(0.05, hit.nlK);
  top.setNonlinear(p.nlLo, p.nlHi, thr, P.spread);
  bot.setNonlinear(p.nlLo, p.nlHi, thr, P.spread);
  // rim contact points: fixed readouts (the plates' mode shapes there), reciprocal force inputs
  const M = Math.max(1, Math.min(N, Math.round(P.points)));
  const rr = lcg(p.seed + 4);
  const sc = 1 / Math.sqrt(N);
  const Rt = Array.from({ length: M }, () => Float64Array.from({ length: N }, () => (rr() < 0.5 ? -sc : sc)));
  const Rb = Array.from({ length: M }, () => Float64Array.from({ length: N }, () => (rr() < 0.5 ? -sc : sc)));
  // pedal: first touch on one side, then round the rim (each point's start ±20 %)
  const t0 = new Int32Array(M);
  const first = Math.floor(rng() * M);
  for (let m = 0; m < M; m++) {
    const dist = Math.min((m - first + M) % M, (first - m + M) % M) / (M / 2);
    t0[m] = Math.round(dist * P.stagger * sr * (0.8 + 0.4 * rng()));
  }
  const dropEnd = drop ? Math.max(...t0) + nT : 0;
  const addT = new Float64Array(N);
  const addB = new Float64Array(N);
  const gap = (P.gap + P.gapJit * (rng() - 0.5)) * rmsRef;
  const soft = Math.max(1e-6, P.soft * rmsRef);
  // Coulomb friction ∝ the foot's static preload (none when the plates are held apart): its loss adds to the
  // plates' own (decay rates add)
  const fstat = Math.min(1, Math.max(0, -gap) / Math.max(1e-9, P.press * rmsRef));
  const both = (t: number, tc: number) => 1 / (1 / Math.max(1e-3, t) + fstat / Math.max(1e-3, tc));
  top.setDecay(both(p.t60lo, P.t60c), both(p.t60hi, P.t60cHi));
  bot.setDecay(both(P.t60lo, P.t60c), both(P.t60hi, P.t60cHi));
  // displacement readout: leaky integrator; a broadband line signal keeps ≈ √(π·disp/sr) of its rms → renormalise
  const dA = 1 - Math.exp((-2 * Math.PI * P.disp) / sr);
  const dG = 1 / Math.sqrt((Math.PI * P.disp) / sr);
  const dz = new Float64Array(M);
  const w = new Float64Array(M);
  const hp = new Biquad("hp", sr, p.hpHz, 0.7);
  const hp2 = new Biquad("hp", sr, p.hpHz, 0.7);
  const lp = new Biquad("lp", sr, p.lpHz, 0.7);
  const L = Math.round(maxSec * sr);
  const out = new Float32Array(L);
  const muteN = Number.isFinite(hit.mute) ? Math.round(hit.mute * sr) : Infinity;
  let peak = 0;
  let quiet = 0;
  let end = L;
  let muted = false;
  const yt = top.y;
  const yb = bot.y;
  for (let i = 0; i < L; i++) {
    if (!muted && i >= muteN) {
      top.setDecay(hit.muteT60, hit.muteT60 * 0.7);
      bot.setDecay(hit.muteT60, hit.muteT60 * 0.7);
      muted = true;
    }
    top.read();
    bot.read();
    // overlap at each rim point (top moving down / bottom moving up closes the gap)
    for (let m = 0; m < M; m++) {
      let du = 0;
      const rt = Rt[m];
      const rb = Rb[m];
      for (let k = 0; k < N; k++) du += rt[k] * yt[k] - rb[k] * yb[k];
      dz[m] += dA * (du - dz[m]);
      const d = -(gap + dz[m] * dG);
      w[m] = d > 0 ? 1 - Math.exp(-d / soft) : 0;
    }
    // touching points: energy exchange between the plates (an orthogonal rotation: lossless)
    for (let k = 0; k < N; k++) {
      const wk = w[k % M];
      if (wk <= 0) continue;
      const th = P.theta * wk;
      const c = Math.cos(th);
      const s = Math.sin(th);
      const a = yt[k];
      const b = yb[k];
      yt[k] = c * a - s * b;
      yb[k] = s * a + c * b;
    }
    const y = top.out() + P.out * bot.out();
    let add = false;
    if (i < dropEnd) {
      addT.fill(0);
      addB.fill(0);
      for (let m = 0; m < M; m++) {
        const j = i - t0[m];
        if (j < 0 || j >= nT) continue;
        const fm = (amp * Math.sin((Math.PI * (j + 0.5)) / nT)) / Math.sqrt(M);
        for (let k = 0; k < N; k++) {
          addT[k] += Rt[m][k] * fm;
          addB[k] -= Rb[m][k] * fm;
        }
      }
      add = true;
    }
    const f = !drop && i < nT ? amp * Math.sin((Math.PI * (i + 0.5)) / nT) : 0;
    top.write(f, add ? addT : null);
    bot.write(0, add ? addB : null);
    const o = lp.tick(hp2.tick(hp.tick(y)));
    out[i] = o;
    const ao = Math.abs(o);
    if (ao > peak) peak = ao;
    if (i > 0.05 * sr) {
      if (ao < peak * 2e-4) quiet++;
      else quiet = 0;
      if (quiet > 0.03 * sr) {
        end = i + 1;
        break;
      }
    }
  }
  return end < L ? out.slice(0, end) : out;
}

// ---------------------------------------------------------------------------
// Clap
// ---------------------------------------------------------------------------

export interface ClapDef {
  /** number of slaps (min, max), gap s (mean), hand-cavity resonance Hz, Q */
  nMin: number;
  nMax: number;
  gap: number;
  cavHz: number;
  cavQ: number;
  /** room: T60 s, mean delay s, wet level */
  roomT60: number;
  roomDelay: number;
  room: number;
}

export function renderClap(c: ClapDef, vel: number, sr: number, rng: () => number): Float32Array {
  const N = Math.round(0.6 * sr);
  const out = new Float32Array(N);
  const room = new FDN(spreadDelays(8, c.roomDelay * sr, 31), sr, 32);
  room.setDecay(c.roomT60, c.roomT60 * 0.3);
  const v = Math.pow(Math.max(0.03, vel) / 0.7, 1.1);
  const n = c.nMin + Math.floor(rng() * (c.nMax - c.nMin + 1));
  // each slap: its own hand-cavity tuning (the hands never meet the same way twice; Repp 1987)
  const slaps: { t: number; amp: number; bp: Biquad; lp: Biquad; dec: number }[] = [];
  let t = 0;
  for (let k = 0; k < n; k++) {
    const last = k === n - 1;
    slaps.push({
      t: Math.round(t * sr),
      amp: (last ? 1 : 0.55 + 0.3 * rng()) * v,
      bp: new Biquad("bp", sr, c.cavHz * (0.85 + 0.3 * rng()), c.cavQ),
      lp: new Biquad("lp", sr, 2500 + 4500 * Math.min(1, v), 0.7),
      dec: Math.exp(-1 / ((last ? 0.006 : 0.0025) * sr)),
    });
    t += c.gap * (0.7 + 0.6 * rng());
  }
  const nz = lcg(Math.floor(rng() * 1e9));
  const env = slaps.map(() => 0);
  for (let i = 0; i < N; i++) {
    let dry = 0;
    for (let k = 0; k < slaps.length; k++) {
      const s = slaps[k];
      if (i === s.t) env[k] = s.amp;
      if (i >= s.t && env[k] > 1e-5) {
        const x = (nz() * 2 - 1) * env[k];
        env[k] *= s.dec;
        // slap = broadband burst; the air pushed out of the cupped hands rings the cavity
        dry += s.lp.tick(x) * 0.5 + s.bp.tick(x) * 1.6;
      }
    }
    out[i] = dry + c.room * room.tick(dry);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Stick on the rim (side stick): free–free stick modes
// ---------------------------------------------------------------------------

/** free–free beam mode ratios (Euler–Bernoulli): (β_n L)² ratios */
export const FREE_BAR = [1, 2.756, 5.404, 8.933];

export function renderStick(f1: number, q: number, vel: number, sr: number, len: number, tau: number): Float32Array {
  const out = new Float32Array(len);
  const v = Math.pow(Math.max(0.03, vel) / 0.7, 1.2);
  const nT = Math.max(2, Math.round(tau * Math.pow(v, -0.2) * sr));
  const bank = FREE_BAR.map((r, k) => new Biquad("bp", sr, f1 * r, q / Math.sqrt(k + 1)));
  const gains = [1, 0.6, 0.35, 0.2];
  for (let i = 0; i < len; i++) {
    const f = i < nT ? (v * Math.sin((Math.PI * (i + 0.5)) / nT)) / nT : 0;
    let o = 0;
    for (let k = 0; k < bank.length; k++) o += gains[k] * bank[k].tick(f);
    out[i] = o;
  }
  return out;
}
