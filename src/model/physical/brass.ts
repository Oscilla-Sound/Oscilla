/**
 * Lip-reed (brass) instrument as a physically structured model:
 * lips (outward-striking valve) → mouthpiece cup (volume) → throat → backbore → leadpipe →
 * main cylindrical tube (valves / slide set its length; nonlinear steepening) → [taper] → flaring bell → air.
 * No output EQ: the sound is the volume flow leaving the bell seen through the bell mouth's radiation resistance
 * (d/dt while the mouth is small against the wavelength), with a DC blocker only.
 *
 * Design values; sources:
 *  - Lips: an outward-opening ("swinging door", outward-striking) one-degree-of-freedom mass-spring-damper valve. The
 *    difference between mouth pressure P and mouthpiece pressure p opens the lips
 *    (Fletcher, "Excitation mechanisms in woodwind and brass instruments",
 *    Acustica 43, 1979; N. H. Fletcher & T. D. Rossing, "The Physics of Musical Instruments", 2nd ed., Springer
 *    1998, ch. 13–14; S. Adachi & M. Sato, "Trumpet sound simulation using a two-dimensional lip vibration model",
 *    JASA 99, 1996 — method only, no numbers used; P. R. Cook, STK Brass — only the idea of tuning the lip resonance to the note).
 *    An outward-opening valve sounds above its own resonance (Fletcher 1979): in this model lip resonance = note × 0.7,
 *    with Q 10 the note locks stably onto the intended harmonic (design value, found by rendering; at 0.8 or above it
 *    jumps to an upper harmonic).
 *    Lip-gap flow = Bernoulli + inertia of the air in the lip gap ρ·d/(w·h) (valve flow equation of Fletcher & Rossing
 *    1998; the inertia term has little effect at d ≈ 3 mm — estimate). When the lips meet they are pushed back by contact
 *    stiffness and damping: a soft, lossy contact
 *    (design value, estimate) — this loss sets most of the difference between the round sound of p and the brightness of f.
 *    Lip width w, rest gap h₀ (smaller for higher notes), mass per area μ = μ₀·(f_ref/f_lip)^lipMuExp: design values (estimate).
 *    The player tunes the note with the lips: the pitch correction goes into both tube length and lip resonance.
 *  - Tongued attack: pressure rises in 1–2 ms, and the pressure built up behind the tongue pushes a little extra for a
 *    moment (bite, τ 20–30 ms; design value).
 *    A slur uses a small breath accent without the tongue (the renderer cuts the previous note and starts anew, so it
 *    speaks again at almost the same speed).
 *  - Blowing pressure: higher for higher notes (N. H. Fletcher & A. Tarnopolsky, "Blowing pressure, power, and spectrum in
 *    trumpet playing", JASA 105, 1999 — trend only, no numbers used). Here, per note, a multiple of this model's
 *    oscillation threshold pressure (a table measured by rendering the model) (interpolated by h^1.5), with a soft ceiling
 *    pMax·tanh(P/pMax) (design value).
 *  - Mouthpiece: cup = lumped volume at the lip point (compliance V/(ρc²), trapezoidal integration), throat = a narrow short
 *    tube, backbore = a widening cone. The Helmholtz resonance of cup volume and throat (popping frequency) becomes the
 *    body (formant) of the sound — structure, not a filter (Benade, "Fundamentals of Musical Acoustics", 1976; Fletcher &
 *    Rossing 1998). Dimensions are typical values (estimate).
 *  - Tube: mouthpiece, leadpipe, taper and bell as cylinder steps one sample (c/sr ≈ 7.8 mm) long (Kelly–Lochbaum lattice,
 *    J. O. Smith, "Physical Audio Signal Processing"); the main cylinder (whose length valves/slide change) as a
 *    fractional delay line.
 *    The bell is a Bessel horn r(z) ∝ (z + z₀)^(−ε) (z = distance from the bell mouth; Benade 1976; Fletcher & Rossing 1998 —
 *    ε value is an estimate). The bell's reflection becomes frequency dependent by itself in these steps (low notes reflect
 *    inside the horn, high notes escape) → the resonance series and brightness arise from the geometry.
 *  - Wall loss: α ≈ 3·10⁻⁵ √f / r [1/m] (Fletcher & Rossing 1998 — coefficient to be verified), summed over all sections
 *    as Σ L/r into the main-cylinder delay-line filter: a first-order filter (fitted at the note and at lossFitHz) + a
 *    second first-order filter that fits the √f loss at 12 kHz.
 *    The forward-wave loss is split across the nonlinear sections, so the wall damps the high components while the
 *    wavefront steepens.
 *  - Nonlinear wave steepening: a travelling wave at pressure p runs at c(1 + β·p/(ρc²)), β = (γ+1)/2 = 1.2
 *    (A. Hirschberg, J. Gilbert, R. Msallam & A. P. J. Wijnands, "Shock waves in trombones", JASA 99, 1996;
 *    R. Msallam et al., "Physical model of the trombone including nonlinear effects", Acta Acustica 86, 2000 —
 *    volume/page to be verified). The forward wave of the main cylinder is split into nl sections, and each section's
 *    delay is changed to d·(1 − β·p/(ρc²)) (in loud notes the wavefront steepens and 'blare' appears). shock = 1 is the
 *    physical value.
 *  - Horn hand: a section near the mouth inside the bell that reduces the area (the hand partly blocks the bell, as
 *    structure; size is an estimate).
 *  - Radiation: the bell mouth uses the Levine–Schwinger open-pipe reflection (|R| ≈ 1 − (ka)²/2, end correction 0.6133a;
 *    Phys. Rev. 73, 1948), fitted with a first-order filter. Sound = the volume flow U leaving the bell with the radiation
 *    resistance applied: when the mouth is small against the wavelength
 *    (ka < √2) the monopole approximation d/dt; when large the radiation resistance becomes constant at ρc/S, so radiated
 *    power ∝ |U|² (a first-order expression joining the two limits of the piston radiation resistance
 *    Re Z ≈ ρc/S·(ka)²/2 ↔ ρc/S; Fletcher & Rossing 1998 — chapter number to be verified; the approximation joining the
 *    two limits is a design value).
 *    The boundary is ≈ 1.3 kHz for a trumpet bell (a ≈ 6 cm), trombone ≈ 0.7 kHz, horn ≈ 0.5 kHz. The only other output
 *    processing is DC blocking.
 *  - The pitch-correction table (tune) and threshold-pressure table (thr) are values measured by rendering this model
 *    itself (not recordings). Other levels and times are design values.
 */
import { TONGUE_STOP, type NoteInfo, type PhysIO, type PhysicalVoice } from "../types.js";
import { turbulence } from "./dsp.js";

export interface BrassPhys {
  /** lip: width m, rest opening m at the reference note, mass per area kg/m² at the reference note, Q */
  lipW: number;
  lipH0: number;
  lipMu: number;
  lipMuExp: number;
  /** rest opening scales as (f_ref/f)^lipH0Exp */
  lipH0Exp: number;
  lipQ: number;
  /** lip resonance re. the note */
  lipRatio: number;
  /** air channel between the lips, m (its inertance ρ·d/(w·h) rounds the flow pulses; 0 = quasi-static) */
  lipDepth: number;
  /** lip contact when pressed together: stiffness re. the lip's own (× ω²) and damping (× ω) */
  contact: number;
  contactDamp: number;
  /** reference midi for the lip and pressure scalings */
  refMidi: number;
  /** blowing pressure at h = 0 and h = 1, as multiples of the note's oscillation threshold */
  pP: number;
  pF: number;
  /** threshold estimate when no measured table: pRef Pa at the reference note × (f/f_ref)^pExp */
  pRef: number;
  pExp: number;
  /** highest blowing pressure, Pa (players' limit) */
  pMax: number;
  /** mouthpiece: cup volume m³, throat radius m and length m, backbore length m */
  cupVol: number;
  throatR: number;
  throatLen: number;
  backLen: number;
  /** leadpipe: entry radius m, length m (to the bore radius) */
  leadR: number;
  leadLen: number;
  /** main cylindrical bore radius m */
  boreR: number;
  /** conical taper after the cylinder (bell section): length m and end radius m (0 = none) */
  taperLen: number;
  taperR: number;
  /** bell flare: length m, mouth radius m, Bessel exponent ε */
  bellLen: number;
  bellR: number;
  bellEps: number;
  /** hand in the bell: area fraction closed (0 = none), its distance from the mouth m and spread m */
  hand: number;
  handPos: number;
  handSpread: number;
  /** wall loss re. the textbook value */
  wall: number;
  /** upper frequency where the one-pole wall-loss fit matches α ∝ √f exactly, Hz (above it the fit under-damps) */
  lossFitHz: number;
  /** nonlinear steepening re. the physical value (0 = linear), and the number of lumped sections */
  shock: number;
  /** turbulence riding on the lip flow (fraction) */
  noise: number;
  /** pressure ramp at the note start s, release ramp s */
  attack: number;
  release: number;
  /** the tongue push shrinks above midi biteFrom: × (f_from/f)^biteHiExp */
  biteFrom: number;
  biteHiExp: number;
  /** accent / marcato: extra tongue push (added to bite) and breath pressure factor */
  accPush: number;
  accBreath: number;
  marPush: number;
  marBreath: number;
  /** tongue-release push (fraction of P), decay s */
  bite: number;
  biteTau: number;
}

/** which bore resonance (partial number) a note plays on */
export type PartialPicker = (midi: number) => number;

const C = 343;
const RHO = 1.2;
const RC2 = RHO * C * C;
const BETA = 1.2;
const NL = 4;

/** fractional delay line (4-point Lagrange read, as in reed.ts) */
class Line {
  private buf: Float64Array;
  private w = 0;
  constructor(private n: number) { this.buf = new Float64Array(n); }
  write(x: number): void { this.buf[this.w] = x; this.w = this.w + 1 === this.n ? 0 : this.w + 1; }
  private at(k: number): number { let i = this.w - k; while (i < 0) i += this.n; return this.buf[i]; }
  read(d: number): number {
    d = Math.max(2, Math.min(this.n - 3, d));
    const i = Math.floor(d), f = d - i;
    const ym1 = this.at(i - 1), y0 = this.at(i), y1 = this.at(i + 1), y2 = this.at(i + 2);
    const c1 = y1 - ym1 / 3 - y0 / 2 - y2 / 6;
    const c2 = (ym1 + y1) / 2 - y0;
    const c3 = (y2 - ym1) / 6 + (y0 - y1) / 2;
    return ((c3 * f + c2) * f + c1) * f + y0;
  }
}

/** one-pole g(1−a)/(1−a z⁻¹) with magnitude m1 at f1 and m2 at f2 (f2 > f1, m2 < m1) */
class OnePoleFit {
  private g = 1; private a = 0; private y = 0;
  constructor(m1: number, f1: number, m2: number, f2: number, sr: number) {
    const w1 = (2 * Math.PI * f1) / sr, w2 = (2 * Math.PI * f2) / sr;
    const r = (m1 * m1) / (m2 * m2);
    const A = 1 - r, B = -2 * (Math.cos(w2) - r * Math.cos(w1));
    let a = 0;
    if (Math.abs(A) > 1e-12) {
      const disc = Math.max(0, B * B - 4 * A * A);
      const r1 = (-B - Math.sqrt(disc)) / (2 * A), r2 = (-B + Math.sqrt(disc)) / (2 * A);
      a = r1 >= 0 && r1 < 1 ? r1 : r2 >= 0 && r2 < 1 ? r2 : 0;
    }
    this.a = a;
    this.g = (m1 * Math.sqrt(1 - 2 * a * Math.cos(w1) + a * a)) / (1 - a);
  }
  tick(x: number): number { this.y = this.g * (1 - this.a) * x + this.a * this.y; return this.y; }
  mag(f: number, sr: number): number {
    const w = (2 * Math.PI * f) / sr;
    return (this.g * (1 - this.a)) / Math.sqrt(1 - 2 * this.a * Math.cos(w) + this.a * this.a);
  }
}

/**
 * Wall loss T(f) = exp(−A·√f) as two cascaded one-poles: the first matches T at the note and at f2, the second
 * (unity at the note) adds the attenuation the first one misses at fHi, where one pole alone flattens out.
 */
class WallLoss {
  private p1: OnePoleFit;
  private p2: OnePoleFit | null = null;
  constructor(T: (f: number) => number, f0: number, f2: number, fHi: number, sr: number) {
    this.p1 = new OnePoleFit(T(f0), f0, T(f2), f2, sr);
    if (fHi > f2 && fHi < 0.45 * sr) {
      const r = T(fHi) / this.p1.mag(fHi, sr);
      if (r < 0.999) this.p2 = new OnePoleFit(1, f0, r, fHi, sr);
    }
  }
  tick(x: number): number { const y = this.p1.tick(x); return this.p2 ? this.p2.tick(y) : y; }
}

/** pitch correction table, cents added to the target before the main tube is cut (measured from this model) */
export interface Tuning {
  from: number;
  p: number[];
  m: number[];
  f: number[];
}
/** oscillation threshold (Pa) per midi from `from`, measured from this model (not a recording) */
export interface Threshold {
  from: number;
  pa: number[];
}
export function thresholdPa(c: BrassPhys, midi: number, f: number, th?: Threshold): number {
  if (th && th.pa.length) {
    const x = Math.max(0, Math.min(th.pa.length - 1, midi - th.from));
    const i = Math.min(th.pa.length - 2, Math.floor(x));
    if (i < 0) return th.pa[0];
    const fr = x - i;
    return th.pa[i] * (1 - fr) + th.pa[i + 1] * fr;
  }
  return c.pRef * Math.pow(f / (440 * Math.pow(2, (c.refMidi - 69) / 12)), c.pExp);
}

export function tuneCents(midi: number, h: number, tb?: Tuning): number {
  if (!tb) return 0;
  const at = (row: number[]) => {
    if (!row.length) return 0;
    const x = Math.max(0, Math.min(row.length - 1, midi - tb.from));
    const i = Math.min(row.length - 2, Math.floor(x));
    if (i < 0) return row[0];
    const fr = x - i;
    return row[i] * (1 - fr) + row[i + 1] * fr;
  };
  const hh = Math.max(0, Math.min(1, h));
  return hh < 0.5 ? at(tb.p) + (at(tb.m) - at(tb.p)) * hh * 2 : at(tb.m) + (at(tb.f) - at(tb.m)) * (hh - 0.5) * 2;
}

/**
 * Fingering logic: the open tube's harmonic series (partials `usable`, pedal at `pedal` midi) lowered by
 * 0..maxDrop semitones (valves or slide positions); the note takes the partial needing the smallest drop.
 * A double horn passes a second series used from `switchMidi` up.
 */
export function harmonicFingering(pedal: number, usable: number[], maxDrop = 6, pedal2 = 0, switchMidi = 999): PartialPicker {
  return (midi: number) => {
    const ped = midi >= switchMidi && pedal2 > 0 ? pedal2 : pedal;
    let best = usable[0], bestDrop = 1e9;
    for (const n of usable) {
      const open = ped + 12 * Math.log2(n);
      const drop = open - midi;
      if (drop > -0.5 && drop < bestDrop) { bestDrop = drop; best = n; }
    }
    if (bestDrop > maxDrop + 0.5) {
      // below the lowest open note minus the drop: take the lowest partial (lipped down)
      return usable[0];
    }
    return best;
  };
}

export interface Geometry {
  /** relative areas (re. the bore) of the pre-cylinder lattice (throat … leadpipe), one section per sample */
  pre: number[];
  /** taper + bell lattice */
  post: number[];
  /** Σ L/r over the fixed sections, m/m */
  lossLR: number;
  /** fixed length (both lattices), samples */
  fixedSamp: number;
}

/**
 * Hand-stopping (the add-on mute.horn): the hand closes the bell throat almost completely (closed area fraction
 * STOPPED_CLOSE, over STOPPED_SPREAD × the instrument's hand extent). Structure, not a filter: the bore's resonances
 * move and the tone turns brassy, nasal and quiet. Design values (estimate), chosen by rendering this model.
 */
export const STOPPED_CLOSE = 0.96;
export const STOPPED_SPREAD = 0.6;

export function geometry(c: BrassPhys, sr: number, stopped = false): Geometry {
  const dx = C / sr;
  const pre: number[] = [], post: number[] = [];
  const S0 = c.boreR * c.boreR;
  let lossLR = 0;
  const add = (arr: number[], r: number) => { arr.push((r * r) / S0); lossLR += dx / r; };
  const nTh = Math.max(1, Math.round(c.throatLen / dx));
  for (let k = 0; k < nTh; k++) add(pre, c.throatR);
  const nBb = Math.max(1, Math.round(c.backLen / dx));
  for (let k = 0; k < nBb; k++) add(pre, c.throatR + ((c.leadR - c.throatR) * (k + 0.5)) / nBb);
  const nLp = Math.max(1, Math.round(c.leadLen / dx));
  for (let k = 0; k < nLp; k++) add(pre, c.leadR + ((c.boreR - c.leadR) * (k + 0.5)) / nLp);
  const rT = c.taperLen > 0 && c.taperR > 0 ? c.taperR : c.boreR;
  if (c.taperLen > 0 && c.taperR > 0) {
    const n = Math.max(1, Math.round(c.taperLen / dx));
    for (let k = 0; k < n; k++) add(post, c.boreR + ((rT - c.boreR) * (k + 0.5)) / n);
  }
  // Bessel flare: r(z) = bellR · (z0 / (z0 + z))^ε, z = distance from the mouth
  const nB = Math.max(2, Math.round(c.bellLen / dx));
  const q = Math.pow(rT / c.bellR, 1 / c.bellEps);
  const z0 = (c.bellLen * q) / (1 - q);
  for (let k = 0; k < nB; k++) {
    const z = c.bellLen - (k + 0.5) * dx * (c.bellLen / (nB * dx));
    let r = c.bellR * Math.pow(z0 / (z0 + z), c.bellEps);
    const hand = stopped ? STOPPED_CLOSE : c.hand;
    if (hand > 0) {
      const u = (z - c.handPos) / (stopped ? c.handSpread * STOPPED_SPREAD : c.handSpread);
      const s = 1 - hand * Math.exp(-u * u);
      r *= Math.sqrt(Math.max(0.02, s));
    }
    add(post, r);
  }
  return { pre, post, lossLR, fixedSamp: pre.length + post.length };
}


/**
 * The air column from the mouthpiece throat to the bell mouth. Each sample: arrive() reads every wave arriving
 * at a junction and returns the wave arriving back at the cup; depart(p) sends the cup pressure p into the throat.
 */
export class Bore {
  readonly Y0: number; // throat admittance, m³/(s·Pa)
  private pre: number[]; private post: number[];
  private fPre: Float64Array; private bPre: Float64Array; private fPost: Float64Array; private bPost: Float64Array;
  private fPreN: Float64Array; private bPreN: Float64Array; private fPostN: Float64Array; private bPostN: Float64Array;
  private lf: Line[] = []; private lb: Line;
  private nlPrev = new Float64Array(NL); private dPrev = new Float64Array(NL).fill(-1);
  private lossF: WallLoss[] = []; private lossB: WallLoss; private rad: OnePoleFit;
  private carry = 0; private intoB = 0;
  /** main tube length, samples (set per sample by the caller) */
  Lm: number;
  /** bell flow (relative units) of the last arrive() */
  flow = 0;
  constructor(private c: BrassPhys, g: Geometry, sr: number, Lmax: number, Lnow: number, fNote: number) {
    this.pre = g.pre; this.post = g.post;
    const nPre = g.pre.length, nPost = g.post.length;
    this.fPre = new Float64Array(nPre); this.bPre = new Float64Array(nPre);
    this.fPreN = new Float64Array(nPre); this.bPreN = new Float64Array(nPre);
    this.fPost = new Float64Array(nPost); this.bPost = new Float64Array(nPost);
    this.fPostN = new Float64Array(nPost); this.bPostN = new Float64Array(nPost);
    for (let k = 0; k < NL; k++) this.lf.push(new Line(Math.ceil(Lmax / NL) + 40));
    this.lb = new Line(Math.ceil(Lmax) + 40);
    this.Lm = Lnow;
    const S0 = Math.PI * c.boreR * c.boreR;
    this.Y0 = (g.pre[0] * S0) / (RHO * C);
    // lumped wall loss, one way through the whole bore
    const lossAt = (f: number) => Math.exp(-c.wall * 3e-5 * Math.sqrt(f) * (g.lossLR + (Lnow * (C / sr)) / c.boreR));
    const f2 = Math.max(c.lossFitHz, 2 * fNote);
    // forward: the loss is spread over the nonlinear pieces, so the wall damps the highs while the front steepens
    // (losses and steepening act together along the tube, as in the real bore — Hirschberg et al. 1996)
    const fHi = 12000;
    for (let k = 0; k < NL; k++) this.lossF.push(new WallLoss((f) => lossAt(f) ** (1 / NL), fNote, f2, fHi, sr));
    this.lossB = new WallLoss(lossAt, fNote, f2, fHi, sr);
    // bell mouth radiation reflectance (Levine–Schwinger, fitted at ka 0.25 and 0.7)
    const fk = (ka: number) => (ka * C) / (2 * Math.PI * c.bellR);
    this.rad = new OnePoleFit(1 - 0.25 ** 2 / 2, fk(0.25), 1 - 0.7 ** 2 / 2, fk(0.7), sr);
  }
  arrive(): number {
    const { pre, post, fPre, bPre, fPost, bPost, fPreN, bPreN, fPostN, bPostN, nlPrev, dPrev } = this;
    const nPre = pre.length, nPost = post.length;
    // main tube forward, in NL nonlinear pieces: the delay shrinks with the wave's own pressure
    const dk = this.Lm / NL;
    const sh = (this.c.shock * BETA) / RC2;
    for (let k = 0; k < NL; k++) {
      let d = dk * (1 - sh * nlPrev[k]);
      const dp = dPrev[k];
      if (dp >= 0) d = d < dp - 0.5 ? dp - 0.5 : d > dp + 0.5 ? dp + 0.5 : d;
      dPrev[k] = d;
      nlPrev[k] = this.lossF[k].tick(this.lf[k].read(d));
    }
    const mainF = nlPrev[NL - 1];
    const mainB = this.lossB.tick(this.lb.read(this.Lm));
    for (let k = 0; k + 1 < nPre; k++) {
      const y1 = pre[k], y2 = pre[k + 1];
      const pJ = (2 * (y1 * fPre[k] + y2 * bPre[k + 1])) / (y1 + y2);
      fPreN[k + 1] = pJ - bPre[k + 1];
      bPreN[k] = pJ - fPre[k];
    }
    {
      const y1 = pre[nPre - 1];
      const pJ = (2 * (y1 * fPre[nPre - 1] + mainB)) / (y1 + 1);
      this.carry = pJ - mainB;
      bPreN[nPre - 1] = pJ - fPre[nPre - 1];
    }
    {
      const y2 = post[0];
      const pJ = (2 * (mainF + y2 * bPost[0])) / (1 + y2);
      fPostN[0] = pJ - bPost[0];
      this.intoB = pJ - mainF;
    }
    for (let k = 0; k + 1 < nPost; k++) {
      const y1 = post[k], y2 = post[k + 1];
      const pJ = (2 * (y1 * fPost[k] + y2 * bPost[k + 1])) / (y1 + y2);
      fPostN[k + 1] = pJ - bPost[k + 1];
      bPostN[k] = pJ - fPost[k];
    }
    const inc = fPost[nPost - 1];
    const refl = -this.rad.tick(inc);
    bPostN[nPost - 1] = refl;
    this.flow = (inc - refl) * post[nPost - 1];
    return bPre[0];
  }
  /** wave leaving the cup into the throat */
  depart(fwd: number): void {
    this.fPreN[0] = fwd;
    this.lf[0].write(this.carry);
    for (let k = 1; k < NL; k++) this.lf[k].write(this.nlPrev[k - 1]);
    this.lb.write(this.intoB);
    this.fPre.set(this.fPreN); this.bPre.set(this.bPreN); this.fPost.set(this.fPostN); this.bPost.set(this.bPostN);
  }
}

/** main tube length (samples) that puts resonance `partial` at f (before the tuning table) */
export function mainSamples(c: BrassPhys, g: Geometry, sr: number, partial: number, f: number): number {
  const endCorr = 0.6133 * c.bellR * (sr / C);
  return Math.max(4, (partial * sr) / (2 * f) - g.fixedSamp - endCorr);
}

/** input impedance of the bore (cup volume included) re. the throat's characteristic impedance, for checks */
export function boreImpedance(c: BrassPhys, partial: number, f: number, sr: number, N = 1 << 15, stopped = false): Float64Array {
  const g = geometry(c, sr, stopped);
  const L = mainSamples(c, g, sr, partial, f);
  const b = new Bore({ ...c, shock: 0 }, g, sr, L + 8, L, f);
  const gC = 2 * (c.cupVol / RC2) * sr, G = b.Y0 + gC;
  const pOut = new Float64Array(N);
  let pPrev = 0, icPrev = 0;
  for (let i = 0; i < N; i++) {
    const pin = b.arrive();
    const u = i === 0 ? b.Y0 : 0; // flow impulse (units: Y0 → unit pressure at Zc)
    const K = 2 * b.Y0 * pin + gC * pPrev + icPrev;
    const p = (u + K) / G;
    icPrev = gC * (p - pPrev) - icPrev;
    pPrev = p;
    b.depart(p - pin);
    pOut[i] = p;
  }
  return pOut;
}

/** |X(f)| of a response by direct DTFT (half-Hann taper), at one frequency */
function dtftMag(x: Float64Array, f: number, sr: number): number {
  const w = (2 * Math.PI * f) / sr, N = x.length;
  let re = 0, im = 0;
  for (let i = 0; i < N; i++) {
    const v = x[i] * (0.5 + 0.5 * Math.cos((Math.PI * i) / N));
    re += v * Math.cos(w * i);
    im -= v * Math.sin(w * i);
  }
  return Math.hypot(re, im);
}

/** the impedance peak nearest `f` within ±`span` (ratio), refined by golden-section search */
function peakNear(x: Float64Array, f: number, span: number, sr: number): number {
  const steps = 48;
  let best = f, bestM = -1, prev = -1, rising = false;
  const cands: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const fi = f * Math.pow(span, (2 * i) / steps - 1);
    const m = dtftMag(x, fi, sr);
    if (m > bestM) { bestM = m; best = fi; }
    if (prev >= 0 && m < prev && rising) cands.push(f * Math.pow(span, (2 * (i - 1)) / steps - 1));
    rising = prev < 0 || m > prev;
    prev = m;
  }
  if (cands.length) best = cands.reduce((a, b) => (Math.abs(Math.log(b / f)) < Math.abs(Math.log(a / f)) ? b : a));
  let lo = best / Math.pow(span, 2 / steps), hi = best * Math.pow(span, 2 / steps);
  for (let k = 0; k < 20; k++) {
    const m1 = lo + (hi - lo) * 0.382, m2 = lo + (hi - lo) * 0.618;
    if (dtftMag(x, m1, sr) > dtftMag(x, m2, sr)) hi = m2; else lo = m1;
  }
  return (lo + hi) / 2;
}

/**
 * How far hand-stopping moves the bore resonance the note plays on (ratio, stopped / open). The player fingers and
 * lips the stopped note into tune; the voice does the same by changing the main tube length by this ratio.
 * Found from the bore's own input impedance (not a table).
 */
export function stoppedShift(c: BrassPhys, partial: number, f: number, sr: number): number {
  const N = 1 << 13;
  const fo = peakNear(boreImpedance(c, partial, f, sr, N), f, 1.15, sr);
  const fm = peakNear(boreImpedance(c, partial, f, sr, N, true), fo, 1.18, sr);
  return Math.max(0.8, Math.min(1.25, fm / fo));
}

export function brassVoice(c: BrassPhys, pick: PartialPicker, tune?: Tuning, thr?: Threshold): PhysicalVoice {
  const geos = new Map<string, Geometry>();
  const shifts = new Map<string, number>();
  return (n: NoteInfo, io: PhysIO): Float32Array => {
    // flow turbulence follows how hard the player blows: smooth when soft, rough only when loud
    // (the tongue's release is turbulent whatever the dynamic: full turbulence at the start, settling in ~40 ms;
    // it also helps the soft low notes find their register, as a real attack does)
    const turbSus = c.noise * turbulence(n.h, 0.15);
    const turbOn = c.noise - turbSus;
    const turbK = Math.exp(-1 / (0.04 * io.sr));
    let turbE = 1;
    const sr = io.sr;
    const dt = 1 / sr;
    const stopped = (n.addons?.["mute.horn"] ?? 0) > 0;
    const gKey = `${sr}:${stopped}`;
    let g = geos.get(gKey);
    if (!g) { g = geometry(c, sr, stopped); geos.set(gKey, g); }
    const art = n.articulation;
    const partial = pick(n.midi);
    const len = Math.max(64, Math.ceil((n.dur + c.release + 0.2) * sr));
    const out = new Float32Array(len);
    // stopped: the tube is retuned so the moved resonance lands where the open one was
    let shift = 1;
    if (stopped) {
      const sKey = `${sr}:${partial}:${n.midi}`;
      let v = shifts.get(sKey);
      if (v === undefined) { v = stoppedShift(c, partial, n.f0, sr); shifts.set(sKey, v); }
      shift = v;
    }
    const mainLen = (f: number, h: number) => mainSamples(c, g, sr, partial, (f / shift) * Math.pow(2, tuneCents(n.midi, h, tune) / 1200));
    const bore = new Bore(c, g, sr, mainLen(Math.max(20, n.f0 / 1.6), 0) + 32, mainLen(n.f0, n.h), n.f0);

    // ---- mouthpiece cup (compliance at the lip node) ----
    const Y0 = bore.Y0;
    const gC = 2 * (c.cupVol / RC2) * sr;
    const G = Y0 + gC;

    // ---- lips ----
    const fRef = 440 * Math.pow(2, (c.refMidi - 69) / 12);
    const fLip0 = n.f0 * c.lipRatio * Math.pow(2, tuneCents(n.midi, n.h, tune) / 1200);
    const mu = c.lipMu * Math.pow(fRef / fLip0, c.lipMuExp);
    const h0 = c.lipH0 * Math.pow(fRef / n.f0, c.lipH0Exp);
    const Aflow = c.lipW * Math.sqrt(2 / RHO);
    let x = 0, v = 0;

    // ---- breath ----
    const clamp01 = (h: number) => Math.max(0, Math.min(1, h));
    const thrPa = thresholdPa(c, n.midi, n.f0, thr);
    let pLo = c.pP, pHi = c.pF;
    // above biteFrom the tongue push (accents included) is made smaller: there a fixed relative push over-opens the stiff,
    // light lips and the note starts several dB over its held level (seen in renders of this model; design value)
    let bite = c.bite;
    // the renderer already raises an accented note's velocity (×1.2 accent, ×1.25 marcato) for the additive voices;
    // here that would multiply the breath on top of the voice's own accent, so it is taken back out of h
    const velBoost = art === "accent" ? 1.2 : art === "marcato" ? 1.25 : 1;
    const hAcc = velBoost > 1 ? (n.vel - n.vel / velBoost) / 0.65 : 0;
    // accents: a harder tongue stroke (more push) over a slightly stronger breath; both stay under the soft ceiling
    if (art === "accent") { bite += c.accPush; pLo *= c.accBreath; pHi *= c.accBreath; }
    if (art === "marcato") { bite += c.marPush; pLo *= c.marBreath; pHi *= c.marBreath; }
    if (art === "harmonics") { pHi = pLo + (pHi - pLo) * 0.4; bite *= 0.3; } // soft, covered
    // slur: no tongue stroke, but each note is rendered from rest (the renderer cuts the previous one), so the
    // breath accent of the lip slur restarts the buzz almost as fast as a tongued note (design value)
    if (io.slurred) bite *= 0.8;
    bite *= Math.min(1, Math.pow(440 * Math.pow(2, (c.biteFrom - 69) / 12) / n.f0, c.biteHiExp));
    // players' lungs and lips set a ceiling that is approached gradually, not hit (soft limit at pMax, design value)
    const pOf = (h: number) => (pLo + (pHi - pLo) * clamp01(h) ** 1.5) * thrPa;
    const attack = io.slurred ? 0.002 : c.attack * Math.max(0.5, n.attackScale);
    const rel = art === "choke" ? 0.006 : n.tongueStop ? TONGUE_STOP : art === "staccato" ? 0.025 : c.release * (n.air?.end ? 1.8 : 1);
    const durS = Math.round(n.dur * sr);
    const relS = Math.max(1, Math.round(rel * sr));
    const flutter = art === "flutter", tremolo = art === "tremolo";

    let ctlB = -1, P0 = 0, P1 = 0, L0 = 0, L1 = 0, W0 = 0, W1 = 0;
    const step = 32;
    let pPrev = 0, icPrev = 0, dpPrev = 0, uPrev = 0;
    let flowPrev = 0, dcX = 0, dcY = 0, radY = 0;
    const KK = 2 * sr, wRad = (Math.SQRT2 * C) / c.bellR;
    const dcR = Math.exp((-2 * Math.PI * 20) / sr);
    const nzp = Math.exp((-2 * Math.PI * 2500) / sr);
    let nz = 0;
    for (let i = 0; i < len; i++) {
      const t = i * dt;
      const blk = Math.floor(i / step);
      if (blk !== ctlB) {
        ctlB = blk;
        const ta = (blk * step) / sr, tb = ((blk + 1) * step) / sr;
        const ha = (n.hAt ? n.hAt(ta) : n.h) - hAcc, hb = (n.hAt ? n.hAt(tb) : n.h) - hAcc;
        P0 = pOf(ha) * io.gainAt(ta); P1 = pOf(hb) * io.gainAt(tb);
        const fa = io.f0At(ta), fb = io.f0At(tb);
        L0 = mainLen(fa, ha); L1 = mainLen(fb, hb);
        // the player lips the note into tune: the tuning correction applies to the lip tension as well as the tube
        W0 = 2 * Math.PI * fa * c.lipRatio * Math.pow(2, tuneCents(n.midi, ha, tune) / 1200);
        W1 = 2 * Math.PI * fb * c.lipRatio * Math.pow(2, tuneCents(n.midi, hb, tune) / 1200);
      }
      const fr = (i - blk * step) / step;
      bore.Lm = L0 + (L1 - L0) * fr;
      const w = W0 + (W1 - W0) * fr;

      let env = i < durS ? Math.min(1, t / attack) : Math.max(0, 1 - (i - durS) / relS);
      if (tremolo && i < durS) env *= 0.8 + 0.2 * Math.cos(2 * Math.PI * 6 * t);
      if (flutter && i < durS) env *= 0.65 + 0.35 * Math.cos(2 * Math.PI * 24 * t); // rolled tongue
      const Ps = P0 + (P1 - P0) * fr;
      const push = i < durS ? bite * Math.exp(-t / c.biteTau) : 0;
      // soft ceiling on the total, tongue push included
      const P = c.pMax * Math.tanh((Ps * (1 + push) * (env * env * (3 - 2 * env))) / c.pMax);

      const pin = bore.arrive();

      // lips: outward-striking valve driven by the previous pressure difference
      const mut = mu * (fLip0 / (w / (2 * Math.PI))) ** c.lipMuExp;
      const hcur = h0 + x;
      let acc = dpPrev / mut - w * w * x - (w / c.lipQ) * v;
      if (hcur < 0) acc += -c.contact * w * w * hcur - c.contactDamp * w * v; // lips pressed together: soft, lossy contact
      v += acc * dt;
      x += v * dt;
      const hOpen = Math.max(0, h0 + x);
      // Bernoulli flow and cup pressure in closed form (cup compliance, trapezoidal)
      const K = 2 * Y0 * pin + gC * pPrev + icPrev;
      let u: number;
      if (hOpen <= 1e-7) u = 0;
      else if (c.lipDepth <= 0) {
        // quasi-static Bernoulli: u = w·h·√(2|P − p|/ρ)·sign
        const Q = G * P - K, A = Aflow * hOpen;
        u = Q >= 0 ? A * ((-A + Math.sqrt(A * A + 4 * G * Q)) / (2 * G)) : -A * ((-A + Math.sqrt(A * A - 4 * G * Q)) / (2 * G));
      } else {
        // Bernoulli + the inertance of the air in the lip channel (ρ·d/(w·h)), backward Euler:
        // L·(u − u')·sr = P − p − ρ/2·u|u|/(w·h)², p = (u + K)/G
        const wh = c.lipW * hOpen;
        const Lsr = ((RHO * c.lipDepth) / wh) * sr;
        const a = RHO / (2 * wh * wh);
        const B = Lsr + 1 / G;
        const R = Lsr * uPrev + P - K / G;
        u = (2 * R) / (B + Math.sqrt(B * B + 4 * a * Math.abs(R)));
      }
      uPrev = u;
      nz = nzp * nz + (1 - nzp) * (io.rng() * 2 - 1);
      if (u > 0) u *= 1 + (turbSus + turbOn * (turbE *= turbK)) * 4 * nz;
      const p = (u + K) / G;
      icPrev = gC * (p - pPrev) - icPrev;
      pPrev = p;
      dpPrev = P - p;
      bore.depart(p - pin);

      // radiated pressure: d/dt of the bell flow while the mouth is small against the wavelength (ka < √2),
      // the constant radiation resistance of a large mouth above (power ∝ Re Z_rad·|U|²)
      radY = (KK * (bore.flow - flowPrev) + (KK - wRad) * radY) / (KK + wRad);
      flowPrev = bore.flow;
      const y = radY;
      dcY = y - dcX + dcR * dcY;
      dcX = y;
      out[i] = dcY;
    }
    return out;
  };
}
