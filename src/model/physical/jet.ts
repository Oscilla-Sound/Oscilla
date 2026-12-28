/**
 * Air-jet woodwind (concert flute) as a physically structured model:
 * player's jet → embouchure window (jet drive + vortex loss) → cork cavity | tapered head joint → cylindrical bore
 * → lattice of open tone holes → open foot → air.
 * No output EQ: the sound is the sum of what the embouchure hole, the open holes and the foot radiate
 * (d/dt of their volume flows), with a DC blocker only.
 *
 * Design values; sources:
 *  - Jet drive: the jet leaving the lip slit (height h, width H) crosses the embouchure hole and hits the edge (labium).
 *    The acoustic velocity v in the embouchure hole deflects the jet near the lips, and that deflection travels along
 *    the jet at speed c_p ≈ 0.5·U_j and grows:
 *    η(t) = G·(h/U_j)·v(t − τ), τ = W / c_p (W = lip–edge distance). At the edge the jet flow splits in/out:
 *    Q_in = b·H·U_j·(1 + tanh((η − y₀)/b)), b = 2h/5 (Bickley jet half-width). The change of the flow entering the bore
 *    makes a pressure source at the embouchure hole: Δp = (ρ·δ_d / S_w)·dQ_in/dt, δ_d ≈ (4/π)·√(2hW).
 *    (N. H. Fletcher & T. D. Rossing, "The Physics of Musical Instruments", 2nd ed., Springer 1998, ch. 16;
 *    M.-P. Verge, A. Hirschberg, R. Caussé, "Sound production in recorderlike instruments II. A simulation
 *    model", JASA 101, 1997; B. Fabre & A. Hirschberg, "Physical modeling of flue instruments: a review of
 *    lumped models", Acta Acustica united with Acustica 86, 2000 — the form of the equations is from this family; the
 *    constants c_p/U_j ≈ 0.5, b = 2h/5 and the δ_d formula are to be verified. J. W. Coltman, "Jet drive mechanisms in
 *    edge tones and organ pipes", JASA 60, 1976 — the jet-drive concept.)
 *    Gain G (= e^{α_i·W}, spatial growth of the jet instability wave) is a design value (estimate). The jet offset from
 *    the edge y₀/b sets the strength of the even harmonics (Fletcher & Douglas, "Harmonic generation in organ pipes,
 *    recorders, and flutes", JASA 68, 1980 — qualitative conclusions only); the value is a design value.
 *  - Vortex loss: a nonlinear resistance from vortices shed at the edge that limits large amplitudes,
 *    Δp_v = −(ρ/2)·(v/α_v)²·sign(v)
 *    (B. Fabre, A. Hirschberg, A. P. J. Wijnands, "Vortex shedding in steady oscillation of a flue organ
 *    pipe", Acustica 82, 1996 — α_v ≈ 0.6 to be verified). This loss is what keeps the sound from getting rough when
 *    blown hard.
 *  - Overblowing: for each note the player changes the jet speed U_j (blowing pressure P = ½ρU_j²) and W to keep τ·f
 *    (pitch) nearly constant. With the same fingering, when τ gets short relative to the bore's fundamental period, the
 *    2nd or 3rd resonance is selected (Fletcher & Rossing ch. 16;
 *    N. H. Fletcher, "Acoustical correlates of flute performance technique", JASA 57, 1975 — qualitative).
 *    Jet speed 20–60 m/s (J. Wolfe, UNSW "Flute acoustics" — literature value). The allocation by pitch and dynamic is a
 *    design value.
 *    Registers: 1st octave (C4–C#5) on resonance 1, 2nd octave (D5–C#6) on resonance 2 of the same fingering, 3rd octave
 *    on resonances 3·4 of cross-fingerings — real 3rd-octave fingerings differ note by note (design value, estimate).
 *  - Head joint: cork cavity (cork to embouchure center ≈17 mm) + a head joint narrowing toward the cork (parabolic taper
 *    approximated by 3 steps) (Fletcher & Rossing ch. 16; Benade, "Fundamentals of Musical Acoustics", 1976 —
 *    dimensions are typical values, estimate).
 *  - Embouchure hole: a shunt junction on the bore. The effective radius and height (lip plate + bore wall) of the hole
 *    partly covered by the lip set the inertance, radiation resistance ¼(kb)² and chimney wall loss (Keefe 1982's
 *    tone-hole formulas used as is — applying them to the embouchure hole is an estimate).
 *    The jet pressure source and the vortex loss sit in series at the outer end of the embouchure hole.
 *  - Bore: cylindrical digital waveguide (J. O. Smith, "Physical Audio Signal Processing"; same family as P. R. Cook's STK
 *    Flute model — the tanh jet split above is used instead of STK's cubic polynomial). Wall loss α ≈ 3·10⁻⁵ √f / r
 *    [1/m] (Fletcher & Rossing — coefficient to be verified) distributed per section as first-order filters.
 *  - Tone holes: an open side hole = shunt junction, inertance ρ·t_e/(πb²) + resistance ¼(kb)² + α_b·t (D. H. Keefe, JASA
 *    72, 1982; Scavone & Cook 1998). The large holes of the Boehm flute (radius ≈6.5 mm, chimney ≈3 mm, bore radius
 *    ≈9.5 mm: typical values, estimate).
 *    The lattice cutoff comes from the lattice, not from a filter (Wolfe: "a little above 2 kHz" — literature value; by
 *    Benade's formula these dimensions give ≈1.7–2 kHz, the formula's constant to be verified).
 *  - End (foot): open-pipe radiation reflection (Levine & Schwinger, Phys. Rev. 73, 1948: |R| ≈ 1 − (ka)²/2, end
 *    correction 0.6133a).
 *  - Radiation: sum of the time derivatives of the volume flow leaving the embouchure hole, the open holes and the foot
 *    (monopole approximation). The embouchure hole and the foot are a bore length apart, so heard exactly from the side
 *    (90°) they cancel at the even resonances: the listening position is placed at micAngle (75°, design value) from the
 *    bore axis and the path difference x·cosθ/c to each source is added as a delay (distance attenuation and directivity
 *    ignored).
 *  - Player choices (design values, estimate): per-register jet gain (ampReg, ampHi, amp4), τ multipliers for resonances
 *    2·4 (jr2, jr4), and the number of open holes standing in for the cross-fingerings of the 3rd octave and above
 *    (holes3, holes4). For unintended breath changes (accent, tremolo, vibrato) W is readjusted, so τ follows the real
 *    jet only partly (jetFollow).
 *  - Breath noise: only the turbulence of the jet itself (small lowpassed noise added to η). There is no noise layer
 *    added to the output.
 *  - The pitch-correction table TUNE is measured by rendering this model itself (not recordings). Other levels and times
 *    are design values tuned by ear.
 */
import { TONGUE_STOP, type NoteInfo, type PhysIO, type PhysicalVoice } from "../types.js";
import { turbulence } from "./dsp.js";

export interface JetPhys {
  /** bore radius m (main body) */
  radius: number;
  /** head joint radius at the cork m (parabolic taper, 3 steps) and the tapered length from the embouchure m */
  corkR: number;
  headLen: number;
  /** cork to embouchure centre m */
  corkLen: number;
  /** embouchure window: effective radius with the lip covering part of it m, and its height (lip plate riser + wall) m */
  embR: number;
  embT: number;
  /** bore wall losses re. the textbook viscothermal value */
  wall: number;
  /** tone holes: radius m, chimney m, how many open holes below the fingering are modelled */
  holeR: number;
  chimney: number;
  holes: number;
  /** open holes modelled below the fingering in the third octave (cross-fingerings close some of them, estimate) */
  holes3: number;
  /** the same on the 4th resonance (notes above C7) */
  holes4: number;
  /** lip slit height h (m) at p and at f, and the lip opening width H (m) */
  slitP: number;
  slitF: number;
  slitW: number;
  /** jet speed m/s at the lowest and highest note, at p and at f */
  uLoP: number;
  uLoF: number;
  uHiP: number;
  uHiF: number;
  /** jet transit time × note frequency (the player's lip-to-edge choice) at p and at f */
  jrP: number;
  jrF: number;
  /** during the breath ramp the jet is slower and its waves arrive later; the transit time uses at least this
   *  fraction of the target jet speed (1 = the player's W tracks the jet from the start) */
  jetFloor: number;
  /** how much the jet transit time follows breath changes the player did not intend (accents, tremolo, vibrato):
   *  0 = W re-matched at once, 1 = W fixed */
  jetFollow: number;
  /** jet transit multiplier on the 2nd resonance (second octave) */
  jr2: number;
  /** jet transit multiplier on the 4th resonance (the player shortens the jet further for the top notes) */
  jr4: number;
  /** disturbance convection speed re. the jet speed */
  cp: number;
  /** jet amplification e^{α_i W} at p and at f (lowest note), its extra per register step, and its multiplier
   *  at the top note, rising from the 3rd-resonance notes (the player's W and jet thickness change with the register) */
  ampP: number;
  ampF: number;
  ampReg: number;
  ampHi: number;
  /** jet offset re. the edge, in units of the jet half-width b, at p and at f (players change the lip–edge
   *  geometry with dynamics, Fletcher 1975) */
  offsetP: number;
  offsetF: number;
  /** vortex shedding contraction α_v (0 = off) */
  vortex: number;
  /** jet turbulence (fraction of b) */
  noise: number;
  /** listener angle from the flute axis, degrees (90 = broadside: window and foot cancel for even modes) */
  micAngle: number;
  /** midi where the 2nd, 3rd and 4th resonances start (the 4th is only used above the flute's C7) */
  reg2: number;
  reg3: number;
  reg4: number;
  /** extra jet amplification on the 4th resonance (notes past the range) */
  amp4: number;
  /** breath ramp at the note start s, release ramp s, tongue push (extra pressure fraction, decaying with tongueTau s) */
  attack: number;
  release: number;
  tongue: number;
  tongueTau: number;
}

const C = 343; // speed of sound, m/s
const RHO = 1.2; // air density, kg/m³
/** lowest note of the (C-foot) flute */
const LOWEST = 60;

/** 2nd-order section used as a one-pole loss/load fit */
export class Sos {
  b0 = 1; b1 = 0; b2 = 0; a1 = 0; a2 = 0;
  private x1 = 0; private x2 = 0; private y1 = 0; private y2 = 0;
  tick(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

/** one-pole g(1−a)/(1−a z⁻¹) with magnitude m1 at f1 and m2 at f2 (f2 > f1, m2 < m1) — a physical loss/load fit */
export function onePoleFit(m1: number, f1: number, m2: number, f2: number, sr: number): Sos {
  const w1 = (2 * Math.PI * f1) / sr, w2 = (2 * Math.PI * f2) / sr;
  const r = (m1 * m1) / (m2 * m2);
  const A = 1 - r, B = -2 * (Math.cos(w2) - r * Math.cos(w1));
  let a = 0;
  if (Math.abs(A) > 1e-12) {
    const disc = Math.max(0, B * B - 4 * A * A);
    const r1 = (-B - Math.sqrt(disc)) / (2 * A), r2 = (-B + Math.sqrt(disc)) / (2 * A);
    a = r1 >= 0 && r1 < 1 ? r1 : r2 >= 0 && r2 < 1 ? r2 : 0;
  }
  const g = (m1 * Math.sqrt(1 - 2 * a * Math.cos(w1) + a * a)) / (1 - a);
  const s = new Sos();
  s.b0 = g * (1 - a); s.a1 = -a;
  return s;
}

/** fractional delay line (4-point Lagrange read) */
export class Line {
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

/** pitch correction table: cents added to the target before the bore is cut, per semitone from `from`, one row per
 *  dynamic level at h = 0, 1/(n−1), … 1 (piecewise linear in h and midi) */
export interface JetTuning {
  from: number;
  rows: number[][];
}
export function jetTuneCents(midi: number, h: number, tb: JetTuning): number {
  const at = (row: number[]) => {
    if (!row.length) return 0;
    const x = Math.max(0, Math.min(row.length - 1, midi - tb.from));
    const i = Math.min(row.length - 2, Math.floor(x));
    if (i < 0) return row[0];
    const fr = x - i;
    return row[i] * (1 - fr) + row[i + 1] * fr;
  };
  const n = tb.rows.length;
  if (n === 0) return 0;
  if (n === 1) return at(tb.rows[0]);
  const y = Math.max(0, Math.min(1, h)) * (n - 1);
  const k = Math.min(n - 2, Math.floor(y));
  return at(tb.rows[k]) + (at(tb.rows[k + 1]) - at(tb.rows[k])) * (y - k);
}

/** which bore resonance a note plays on */
export const jetRegisterOf = (c: JetPhys, midi: number) => (midi >= c.reg4 ? 4 : midi >= c.reg3 ? 3 : midi >= c.reg2 ? 2 : 1);

interface Junction {
  y1: number;
  y2: number;
  alpha: number;
  beta: number;
  uh: number;
  pPrev: number;
}

/** a side hole whose flow gain is kh per sample and whose R/M corner is wr rad/s (trapezoidal, passive) */
export function hole(kh: number, wr: number, sr: number): { alpha: number; beta: number } {
  const e = wr / (2 * sr);
  return { alpha: (1 - e) / (1 + e), beta: kh / 2 / (1 + e) };
}

/** least dynamic (h) the flute plays at the top of the 3rd register (C7); 0 at its start */
export const TOP_H_FLOOR = 0.15;

export function fluteVoice(c: JetPhys, tune?: JetTuning): PhysicalVoice {
  return (n: NoteInfo, io: PhysIO): Float32Array => {
    // flow turbulence follows how hard the player blows: smooth when soft, rough only when loud
    // (the tongue's release is turbulent whatever the dynamic: full turbulence at the start, settling in ~40 ms;
    // it also helps the soft low notes find their register, as a real attack does)
    const turbSus = c.noise * turbulence(n.h, 0.35);
    const turbOn = c.noise - turbSus;
    const turbK = Math.exp(-1 / (0.04 * io.sr));
    let turbE = 1;
    const sr = io.sr;
    const m2s = sr / C;
    const art = n.articulation;
    let reg = jetRegisterOf(c, n.midi);
    // harmonics: the same note as the next resonance up of a lower fingering (a natural harmonic)
    if (art === "harmonics" && reg < 3 && n.midi - Math.round(12 * Math.log2(reg + 1)) >= LOWEST) reg += 1;
    const len = Math.max(64, Math.ceil((n.dur + c.release + 0.15) * sr));
    const out = new Float32Array(len);
    const tuneC = (h: number) => (tune ? jetTuneCents(n.midi, h, tune) : 0);

    // ---- geometry ----
    const fingering = n.midi - Math.round(12 * Math.log2(reg));
    const nOpen = Math.max(0, Math.min(reg >= 4 ? c.holes4 : reg >= 3 ? c.holes3 : c.holes, fingering - LOWEST));
    const Lhalf = (m: number) => C / (2 * 440 * Math.pow(2, (m - 69) / 12)); // m
    const Sb = Math.PI * c.radius * c.radius;
    // embouchure window as a side branch: inertance (height + end corrections ≈ 1.6·r with the lip and face near, estimate)
    const embTe = c.embT + 1.6 * c.embR;
    const kRef = (2 * Math.PI * 2000) / C;
    const branch = (b: number, t: number, te: number) => {
      const xi = 0.25 * (kRef * b) ** 2 + ((3e-5 * Math.sqrt(2000)) / b) * t;
      return hole((C / (te * sr)) * (b / c.radius) ** 2, (C * xi) / te, sr);
    };
    const emb = branch(c.embR, c.embT, embTe);
    const embKh = (C / (embTe * sr)) * (c.embR / c.radius) ** 2;
    const embWr = (C * (0.25 * (kRef * c.embR) ** 2 + ((3e-5 * Math.sqrt(2000)) / c.embR) * c.embT)) / embTe;
    const embEq = embTe * (c.radius / c.embR) ** 2; // m of bore
    const holeTe = c.chimney + 1.4 * c.holeR;
    const toneHole = branch(c.holeR, c.chimney, holeTe);
    const endCorrM = 0.6133 * c.radius;
    const latticeEnd = nOpen > 0 ? 0.5 * holeTe * (c.radius / c.holeR) ** 2 : endCorrM;
    const gaps: number[] = [];
    for (let j = 0; j + 1 < nOpen; j++) gaps.push((Lhalf(fingering - j - 1) - Lhalf(fingering - j)) * m2s);
    const latticeSpan = gaps.reduce((s, v) => s + v, 0);
    // sections: [cork][head × 3][main][lattice gaps × (nOpen−1)][tail]
    const headR = [0, 1, 2].map((k) => c.corkR + (c.radius - c.corkR) * (1 - ((2 - k) / 3) ** 2));
    const S: number[] = [(c.corkR / c.radius) ** 2, ...headR.map((r) => (r / c.radius) ** 2), 1];
    for (let k = 0; k < gaps.length; k++) S.push(1);
    S.push(1);
    const nS = S.length;
    const iMain = 4, iGap = 5, iTail = iGap + gaps.length;
    const J: Junction[] = [];
    for (let j = 0; j < nS - 1; j++) {
      let h = { alpha: 1, beta: 0 };
      if (j === 0) h = emb;
      if (nOpen > 0 && j >= iGap - 1 && j < iTail) h = toneHole;
      J.push({ y1: S[j], y2: S[j + 1], alpha: h.alpha, beta: h.beta, uh: 0, pPrev: 0 });
    }
    // open foot: Levine–Schwinger reflectance fitted at ka = 0.25 and 0.7; end correction 0.6133a
    const fk = (ka: number) => (ka * C) / (2 * Math.PI * c.radius);
    const rad = onePoleFit(1 - 0.25 ** 2 / 2, fk(0.25), 1 - 0.7 ** 2 / 2, fk(0.7), sr);

    const headSeg = (c.headLen / 3) * m2s;
    const fullMain = (Lhalf(LOWEST) - embEq - c.headLen - endCorrM) * m2s;
    const fixedLen = new Float64Array(nS);
    fixedLen[0] = Math.max(2, c.corkLen * m2s);
    for (let k = 1; k <= 3; k++) fixedLen[k] = headSeg;
    for (let k = 0; k < gaps.length; k++) fixedLen[iGap + k] = Math.max(2, gaps[k]);
    const lengths = (f: number, h: number, into: Float64Array) => {
      const fe = f * Math.pow(2, tuneC(h) / 1200);
      const half = (reg * sr) / (2 * fe); // acoustic length of the fingering, samples
      into.set(fixedLen);
      const main = Math.max(2, half - (embEq + c.headLen + latticeEnd) * m2s);
      into[iMain] = main;
      into[iTail] = Math.max(2, fullMain - main - latticeSpan);
    };
    const seg = new Float64Array(nS);
    lengths(Math.max(20, n.f0 / 1.6), 0, seg);
    const fw: Line[] = [], bw: Line[] = [];
    for (let k = 0; k < nS; k++) {
      const m = Math.ceil(Math.max(seg[k], fullMain)) + 16;
      fw.push(new Line(m)); bw.push(new Line(m));
    }
    const secR = S.map((a) => c.radius * Math.sqrt(a));
    const lossFor = (k: number) => {
      const lenM = Math.max(seg[k], 2) / m2s;
      const at = (f: number) => Math.exp(-c.wall * ((3e-5 * Math.sqrt(f)) / secR[k]) * lenM);
      return onePoleFit(at(n.f0), n.f0, at(4000), Math.max(4000, 2 * n.f0), sr);
    };
    const lfw = S.map((_, k) => lossFor(k)), lbw = S.map((_, k) => lossFor(k));

    // ---- the player ----
    const clamp01 = (h: number) => Math.max(0, Math.min(1, h));
    const x = clamp01((n.midi - LOWEST) / 36);
    let jrP = c.jrP, jrF = c.jrF;
    let tongue = c.tongue;
    const soft = art === "harmonics";
    if (soft) { jrP *= 1.05; jrF *= 1.05; }
    if (art === "accent" || art === "marcato") tongue *= art === "marcato" ? 2 : 1.5;
    if (io.slurred) tongue = 0;
    // jet speed (m/s) and lip-to-edge distance chosen per note and dynamic; the jet transit time then follows the
    // actual jet speed, so a louder or softer breath inside a note moves the pitch and the colour like a real jet
    const uOf = (h: number) => {
      const hh = clamp01(h) * (soft ? 0.6 : 1);
      const lo = c.uLoP + (c.uLoF - c.uLoP) * hh, hi = c.uHiP + (c.uHiF - c.uHiP) * hh;
      return lo + (hi - lo) * x;
    };
    const jrOf = (h: number) => (jrP + (jrF - jrP) * clamp01(h)) * (reg >= 4 ? c.jr4 : reg === 2 ? c.jr2 : 1);
    const slitOf = (h: number) => c.slitP + (c.slitF - c.slitP) * clamp01(h);
    const xTop = clamp01((n.midi - c.reg3) / Math.max(1, LOWEST + 36 - c.reg3));
    // the top of the 3rd register will not speak pianissimo (measured: C7 silent at h = 0 and dropping out under the
    // tremolo's breath pulses at h ≈ 0.08); the player blows at least this hard there, rising across the register
    // (design value: the smallest floor that made C7 speak at every dynamic)
    const hFloor = TOP_H_FLOOR * xTop;
    const ampOf = (h: number) => (c.ampP + (c.ampF - c.ampP) * clamp01(h) * (soft ? 0.5 : 1)) * (1 + c.ampReg * (reg - 1)) * (1 + (c.ampHi - 1) * xTop) * (reg >= 4 ? c.amp4 : 1);
    const fNote = n.f0;
    // jet delay buffer (window velocity history)
    const tauMaxS = Math.ceil((3 * Math.max(c.jrP, c.jrF) * sr) / fNote) + 8;
    const vLine = new Line(Math.max(16, tauMaxS + 8));

    // a soft jet takes up to 0.4 s to build its oscillation, so the player starts the note with a small puff: at least this
    // hard for 60 ms, then back to the written dynamic (design values; no change at mf and above)
    const puff = (t: number) => (io.slurred ? 0 : 0.5 * (t < 0.06 ? 1 : Math.exp(-(t - 0.06) / 0.05)));
    let ctlT = -1;
    const s0 = new Float64Array(nS), s1 = new Float64Array(nS);
    let P0 = 0, P1 = 0, U0 = 0, U1 = 0, W0 = 0, W1 = 0, h0 = 0, h1 = 0, G0 = 0, G1 = 0, o0 = 0, o1 = 0;
    const step = 32;
    const ctl = (i: number) => {
      const blk = Math.floor(i / step);
      if (blk !== ctlT) {
        ctlT = blk;
        const ta = (blk * step) / sr, tb = ((blk + 1) * step) / sr;
        const ha = Math.max(hFloor, puff(ta), n.hAt ? n.hAt(ta) : n.h), hb = Math.max(hFloor, puff(tb), n.hAt ? n.hAt(tb) : n.h);
        const ua = uOf(ha), ub = uOf(hb);
        U0 = ua; U1 = ub;
        P0 = 0.5 * RHO * ua * ua * io.gainAt(ta);
        P1 = 0.5 * RHO * ub * ub * io.gainAt(tb);
        // W = τ·c_p·U_j with τ = jr / f
        W0 = (jrOf(ha) / io.f0At(ta)) * c.cp * ua;
        W1 = (jrOf(hb) / io.f0At(tb)) * c.cp * ub;
        h0 = slitOf(ha); h1 = slitOf(hb);
        G0 = ampOf(ha); G1 = ampOf(hb);
        o0 = c.offsetP + (c.offsetF - c.offsetP) * clamp01(ha); o1 = c.offsetP + (c.offsetF - c.offsetP) * clamp01(hb);
        lengths(io.f0At(ta), ha, s0);
        lengths(io.f0At(tb), hb, s1);
      }
      return (i - blk * step) / step;
    };
    const attack = io.slurred ? 0.008 : c.attack * (1.3 - 0.6 * n.h) * Math.max(0.3, n.attackScale);
    const rel = art === "choke" ? 0.006 : n.tongueStop ? TONGUE_STOP : art === "staccato" ? 0.025 : c.release * (n.air?.end ? 1.8 : 1);
    const durS = Math.round(n.dur * sr);
    const relS = Math.max(1, Math.round(rel * sr));
    const tremolo = art === "tremolo";
    const flutter = art === "flutter";
    const last = nS - 1;
    const uScale = Sb / (RHO * C); // bore-unit flow (Pa) → m³/s
    const Sw = Math.PI * c.embR * c.embR;
    const nzp = Math.exp((-2 * Math.PI * 2500) / sr);
    let nz = 0;
    let qPrev = 0;
    let flowPrev = 0;
    // radiated sound at a listener at angle θ from the flute's axis (toward the foot): monopoles at the window, the
    // open holes and the foot, each with its own path; sum of their flows, then d/dt (design value: θ = micAngle)
    const cosT = Math.cos((c.micAngle * Math.PI) / 180);
    const xMax = (fullMain + c.headLen * m2s + 8) * Math.abs(cosT) + 4;
    const acc = new Float64Array(len + Math.ceil(xMax) + 8);
    let iNow = 0;
    const put = (u: number, x: number) => {
      const d = Math.max(0, xMax - x * cosT);
      const k = Math.floor(d), f = d - k;
      acc[iNow + k] += u * (1 - f);
      acc[iNow + k + 1] += u * f;
    };
    let dcX = 0, dcY = 0;
    const dcR = Math.exp((-2 * Math.PI * 20) / sr);
    let vPrev = 0;
    let xi = 0;
    const xiLeak = Math.exp((-2 * Math.PI * 30) / sr);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      iNow = i;
      const fr = ctl(i);
      for (let k = 0; k < nS; k++) seg[k] = s0[k] + (s1[k] - s0[k]) * fr;
      let env = i < durS ? Math.min(1, t / attack) : Math.max(0, 1 - (i - durS) / relS);
      env = env * env * (3 - 2 * env);
      if (tremolo && i < durS) env *= 0.8 + 0.2 * Math.cos(2 * Math.PI * 7 * t); // breath pulses
      if (flutter && i < durS) env *= 0.75 + 0.25 * Math.cos(2 * Math.PI * 24 * t); // rolled tongue chopping the jet
      const push = i < durS ? tongue * Math.exp(-t / c.tongueTau) : 0;
      const P = (P0 + (P1 - P0) * fr) * env * (1 + push);
      const Uj = Math.sqrt((2 * Math.max(0, P)) / RHO);
      const Wd = W0 + (W1 - W0) * fr;
      const hs = h0 + (h1 - h0) * fr;
      const b = 0.4 * hs; // Bickley jet half-width b = 2h/5
      // jet transit: disturbances ride at c_p·U_j; a slow (starting) jet arrives late (floor keeps the line finite)
      // the player keeps W matched to the intended jet: the transit time follows the actual jet only partly
      // (jetFollow), and never a jet slower than jetFloor × the intended one
      const Ut = U0 + (U1 - U0) * fr;
      const Ujd = Ut * Math.pow(Math.max(c.jetFloor, Uj / Math.max(1e-3, Ut)), c.jetFollow);
      const tau = Math.min(tauMaxS, (Wd / (c.cp * Math.max(1e-3, Ujd))) * sr);
      nz = nzp * nz + (1 - nzp) * (io.rng() * 2 - 1);
      const xDel = vLine.read(Math.max(2, tau));
      // deflection at the edge: the jet leaves the lip moving with the air in the window (acoustic displacement ξ,
      // Fletcher's jet-wave form) and the disturbance grows on the way (G). Sign: with this model's directions
      // (window flow + outward, source + into the pipe) the oscillating branch is η = +G·ξ(t − τ); the sign and τ
      // together set the loop phase (τ·f ≈ 0.43 puts the 1st resonance in phase, the 3rd/4th out of it).
      const eta = (G0 + (G1 - G0) * fr) * xDel + (turbSus + turbOn * (turbE *= turbK)) * b * nz * 4;
      const q = b * c.slitW * Uj * (1 + Math.tanh((eta - (o0 + (o1 - o0) * fr) * b) / Math.max(1e-6, b)));
      const dq = (q - qPrev) * sr;
      qPrev = q;
      const deltaD = (4 / Math.PI) * Math.sqrt(2 * hs * Math.max(1e-4, Wd));
      // pressure source at the window (inward positive) and the vortex-shedding loss against the window flow
      const ps = (RHO * deltaD / Sw) * dq;
      // vortex shedding: Δp_v = (ρ/2)(v/α_v)²·sign v = a flow-dependent resistance R_v = ρ|v|/(2α_v²S) in series
      // with the window, taken at the last sample's |v| (semi-implicit, stays passive)
      {
        const e = (embWr + (c.vortex > 0 ? Math.abs(vPrev) / (2 * c.vortex * c.vortex * embTe) : 0)) / (2 * sr);
        J[0].alpha = (1 - e) / (1 + e);
        J[0].beta = embKh / 2 / (1 + e);
      }

      // foot: radiation reflectance; the rest leaves as sound
      const inc = lfw[last].tick(fw[last].read(seg[last]));
      const refl = -rad.tick(inc);
      bw[last].write(refl);
      const flow = (inc - refl) * S[last];
      // listener: each radiator arrives (x·cosθ)/c earlier the further it sits toward the listener's side
      let xPos = 0;
      for (let k = 1; k < nS; k++) xPos += seg[k];
      put(flow, xPos);
      xPos -= seg[last];
      for (let j = last - 1; j >= 0; j--) {
        const jn = J[j];
        const p1 = lfw[j].tick(fw[j].read(seg[j]));
        const p2 = lbw[j + 1].tick(bw[j + 1].read(seg[j + 1] + 1));
        const ysum = jn.y1 + jn.y2;
        let pJ: number;
        if (jn.beta > 0) {
          // hole flow out: u' = α·u + β·(Δp + Δp'), Δp = p_J − p_outside; at the embouchure the outside is the jet source
          const pe = j === 0 ? ps : 0;
          pJ = (2 * (jn.y1 * p1 + jn.y2 * p2) - jn.alpha * jn.uh - jn.beta * (jn.pPrev - pe)) / (ysum + jn.beta);
          const d = pJ - pe;
          jn.uh = jn.alpha * jn.uh + jn.beta * (d + jn.pPrev);
          jn.pPrev = d;
          put(jn.uh, xPos);
        } else pJ = (2 * (jn.y1 * p1 + jn.y2 * p2)) / ysum;
        fw[j + 1].write(pJ - p2);
        bw[j].write(pJ - p1);
        xPos -= seg[j];
      }
      // cork: closed end
      fw[0].write(lbw[0].tick(bw[0].read(seg[0] + 1)));
      // window velocity (outward), m/s
      const v = (J[0].uh * uScale) / Sw;
      vPrev = v;
      xi = xiLeak * xi + v / sr; // acoustic displacement (leaky integral: no drift)
      vLine.write(xi);

      const y = acc[i] - flowPrev;
      flowPrev = acc[i];
      dcY = y - dcX + dcR * dcY;
      dcX = y;
      out[i] = dcY;
    }
    return out;
  };
}
