/**
 * Single-reed woodwind (clarinet) as a physically structured model:
 * reed valve → mouthpiece cavity → cylindrical bore (+ register hole) → lattice of open tone holes → bell → air.
 * No output EQ: the sound is the sum of what the open holes and the bell radiate (d/dt of their volume flows),
 * with a DC blocker only.
 *
 * Design values; sources:
 *  - Reed: a valve opened and closed by pressure + nonlinear flow (R. T. Schumacher, "Ab initio calculations of the
 *    oscillations of a clarinet", Acustica 48, 1981; McIntyre, Schumacher & Woodhouse, JASA 74, 1983).
 *    Dimensionless flow u = ζ·(1 − x)·√|γ − p|·sign(γ − p) (Dalmont, Gilbert & Ollivier, "Nonlinear characteristics
 *    of single-reed instruments", JASA 114, 2003). Reed displacement x passes the pressure difference of one sample
 *    earlier through a second-order oscillator, and the flow is solved in closed form (Guillemain, Kergomard & Voinier,
 *    JASA 118, 2005 — method only, no numbers used).
 *    Reed resonance 2.5 kHz, Q from p 2.5 → f 1.2 (a firm lip force increases damping): estimate, to be verified.
 *    The reed gradually rolls closed onto the curved lay: from layStart the stiffness grows so it cannot pass the lay
 *    (progressive contact, estimate).
 *  - Mouthpiece: a short waveguide of 3 sections (tip/chamber/transition, area ratios mpTip·mpChamber, length ratios
 *    0.22/0.55/0.23, estimate) + a lumped volume at the reed point (compliance, trapezoidal integration), equivalent volume
 *    6 cm³ (estimate; at 4 cm³ F#4 jumps a twelfth at p, so it was raised — the upper resonances deviate more from the
 *    odd series). Default area ratio is 1 (plain tube):
 *    narrowing the tip (0.6) squeaks at p, widening the chamber (1.3–2) kills the clarion or brightens the f mid notes,
 *    so these are not used. The volume detunes the upper resonances from the
 *    odd series and shunts high frequencies at the reed (Benade, "Fundamentals of Musical
 *    Acoustics", 1976; Nederveen, "Acoustical aspects of woodwind instruments", 1969). Flow, pressure and volume are
 *    solved together in closed form.
 *  - Bore: cylindrical digital waveguide (J. O. Smith; same family as Cook & Scavone's STK Clarinet). Wall loss α ≈ 3·10⁻⁵ √f / r
 *    [1/m] (Fletcher & Rossing, "The Physics of Musical Instruments", Springer 1998 — coefficient to be verified) is
 *    distributed per section (per delay line in each direction) as first-order filters (fitted at the note pitch and at 4 kHz).
 *  - Tone holes: an open side hole = a shunt junction on the bore, hole impedance = inertance ρ·t_e/(πb²) + resistance
 *    ξ = ¼(kb)² (radiation) + α_b·t (chimney wall loss), taken at 2 kHz
 *    (D. H. Keefe, "Theory of the single woodwind tone hole" / "Experiments on the single woodwind tone hole",
 *    JASA 72, 1982; Välimäki, Karjalainen & Laakso, tone-hole waveguide models, 1993; Scavone & Cook,
 *    "Real-time computer modeling of woodwind instruments", 1998). Clarinet hole radius ≈4 mm, chimney ≈5 mm,
 *    spacing ≈30 mm, bore radius ≈7.5 mm: typical values (estimate). The lattice cutoff frequency comes from this
 *    lattice, not from a filter: Benade's formula f_c ≈ 0.11·c·(b/a)/√(s·t_e) (2s = spacing) gives ≈1.6 kHz for these
 *    values (the formula's constant to be verified).
 *  - Tone-hole layout: like a fingering chart, the j-th open hole sits at position Lnom(fingering − j); lower down they
 *    are larger and more widely spaced
 *    (linear interpolation between holeR/chimney ↔ holeRTop/chimneyTop, estimate). The default sets both ends equal.
 *  - Vocal tract resonance: the observation that in the top of the altissimo (vtFrom and above) players tune the vocal
 *    tract to the pitch
 *    (Fritz & Wolfe, "How do clarinet players adjust the resonances of their vocal tracts for different
 *    playing effects?", JASA 118, 2005; Chen, Smith & Wolfe, "Pitch bending and glissandi on the clarinet:
 *    roles of the vocal tract and partial tone hole closure", JASA 126, 2009 — citation to be verified).
 *    Added as a series resonant impedance upstream of the reed (second-order bandpass, Q 25). Strength vt = 60 is a
 *    design value (estimate).
 *  - Register hole: an inertance-resistance side hole placed at the pressure node of the playing mode (1/3 from the reed;
 *    altissimo 1/5·3/5; altissimo from sounding C#6 (85) — design value: differs from the altissimo start of the B♭
 *    clarinet fingering chart (written C#6 = sounding B5, 83). Starting at 83, notes 83 and 84 do not speak in this
 *    model, so it is set to 85).
 *    Larger than a real register hole (design value, to reliably suppress mode 1).
 *  - Bell: 3 short cylinders of increasing radius (stepped approximation of a flare), the end uses the open-pipe
 *    radiation reflection
 *    (Levine & Schwinger, "On the radiation of sound from an unflanged circular pipe", Phys. Rev. 73, 1948:
 *    low-frequency |R| ≈ 1 − (ka)²/2, end correction 0.6133a — fitted with a first-order filter). Bell dimensions are estimates.
 *  - Radiation: sum of the time derivatives of the volume flow leaving the open holes and the bell (monopole
 *    approximation, distance and directivity ignored).
 *  - Turbulence noise: small lowpassed noise multiplied onto the flow (level is a design value).
 *  - The pitch-correction table TUNE is measured by rendering this model itself (not recordings). Other levels and times
 *    are design values tuned by ear.
 */
import { TONGUE_STOP, type NoteInfo, type PhysIO, type PhysicalVoice } from "../types.js";
import { turbulence } from "./dsp.js";

export interface ReedPhys {
  /** reed embouchure parameter ζ at p and at f (players relax the lip for loud notes) */
  zetaP: number;
  zetaF: number;
  /** breath pressure γ (re. reed closing pressure) at p and at f */
  gammaP: number;
  gammaF: number;
  /** reed resonance Hz and quality factor (lip-damped) */
  reedHz: number;
  /** reed quality factor at p and at f: a firmer lip at f damps the reed more (estimate) */
  reedQP: number;
  reedQF: number;
  /** where the reed starts to roll onto the curved lay (fraction of the opening); from there the lay stiffens
   *  the reed progressively and it never passes the lay (estimate) */
  layStart: number;
  /** mouthpiece: total length m, tip/baffle and chamber cross-sections re. the bore (estimate) */
  mpLen: number;
  mpTip: number;
  mpChamber: number;
  /** the reed's own swept volume, m³, as a small compliance at the reed (estimate) */
  mpVol: number;
  /** bore radius m */
  radius: number;
  /** bore wall losses re. the textbook viscothermal value */
  wall: number;
  /** tone holes near the bell: radius m, chimney m; and how many open holes below the fingering (max) */
  holeR: number;
  chimney: number;
  /** the same at the top of the upper joint (holes are graded between) */
  holeRTop: number;
  chimneyTop: number;
  holes: number;
  /** open holes below the vents in altissimo (cross-)fingerings */
  altHoles: number;
  /** bell: length of each of its 3 steps m, and its mouth radius m */
  bellStep: number;
  bellMouth: number;
  /** register vent: admittance corner as a multiple of the 1st resonance, and its R/M corner (same unit) */
  vent: number;
  ventLoss: number;
  /** midi where the clarion (×3, the twelfth) and the altissimo (×5) registers start */
  clarion: number;
  altissimo: number;
  /** midi where the top altissimo notes (7th resonance) start */
  top: number;
  /** vocal tract: players tune a tract resonance near the note in the altissimo. Its impedance peak
   *  re. the bore's characteristic impedance, its Q, and the midi where players start tuning it (estimate) */
  vt: number;
  vtQ: number;
  vtFrom: number;
  /** extra breath pressure per register step (the vents add loss) */
  lift: number;
  /** turbulence on the flow (fraction) */
  noise: number;
  /** breath ramp at the note start, s, and the release ramp, s */
  attack: number;
  release: number;
  /** tongue release push, as a fraction of the way from γ to 0.9, decaying with biteTau s */
  bite: number;
  biteTau: number;
}

const C = 343; // speed of sound, m/s
/** lowest written note's sounding pitch (D3) and the lowest altissimo-fingering offset */
const LOWEST = 50;
/** fingering chart exceptions (sounding midi → open holes below the fingering, or below the vents in the altissimo). Design
 *  values (estimate): real fingerings differ note by note.
 *  - Clarion C5, D5, D#5, E5 (72, 74–76): with the default count C5 was dull (its 3rd partial 19 dB down) between bright
 *    neighbours, so D5 stuck out after it. With these the brightness rises evenly.
 *  - Altissimo: with the default count, D#6 (87) speaks 6–10 dB weaker than its neighbours, and D6, E6, F6 and G6 (86, 88,
 *    89, 91) sound their octave up to 13 dB louder than the note itself: a sudden high beep. With one or two open holes the
 *    fundamental leads.
 *  - C#6 (85): as the first altissimo note its octave stood up to 7 dB over the note, and other counts put it 20–50 cents out
 *    of tune. It is played as the top of the clarion instead (`altissimo` 86), with two holes and LIPS. */
const OPEN_HOLES: Record<number, number> = { 72: 2, 74: 3, 75: 3, 76: 6, 85: 2, 86: 2, 87: 2, 88: 1, 89: 2, 91: 1 };

/** notes with their own lip opening (× ζ) and breath (× γ), as a player sets them (design values) */
const LIPS: Record<number, { lip: number; breath: number }> = { 85: { lip: 0.75, breath: 0.95 } };

/** 2nd-order section with a phase query. */
class Sos {
  b0 = 1; b1 = 0; b2 = 0; a1 = 0; a2 = 0;
  private x1 = 0; private x2 = 0; private y1 = 0; private y2 = 0;
  constructor(private sr: number, f: number, q: number) {
    this.set(f, q);
  }
  set(f: number, q: number): void {
    const sr = this.sr;
    const w = (2 * Math.PI * Math.min(f, sr * 0.45)) / sr;
    const c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), a0 = 1 + al;
    this.b0 = (1 - c) / 2 / a0; this.b1 = (1 - c) / a0; this.b2 = this.b0;
    this.a1 = (-2 * c) / a0;
    this.a2 = (1 - al) / a0;
  }
  tick(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
  phase(f: number, sr: number): number {
    const w = (2 * Math.PI * f) / sr;
    const nr = this.b0 + this.b1 * Math.cos(w) + this.b2 * Math.cos(2 * w);
    const ni = -this.b1 * Math.sin(w) - this.b2 * Math.sin(2 * w);
    const dr = 1 + this.a1 * Math.cos(w) + this.a2 * Math.cos(2 * w);
    const di = -this.a1 * Math.sin(w) - this.a2 * Math.sin(2 * w);
    return Math.atan2(ni, nr) - Math.atan2(di, dr);
  }
}

/** RBJ bandpass, unity gain at the centre (a resonance used as an impedance) */
class Bp {
  private b0: number; private b2: number; private a1: number; private a2: number;
  private x1 = 0; private x2 = 0; private y1 = 0; private y2 = 0;
  constructor(sr: number, f: number, q: number) {
    const w = (2 * Math.PI * Math.min(f, sr * 0.45)) / sr;
    const al = Math.sin(w) / (2 * q), a0 = 1 + al;
    this.b0 = al / a0; this.b2 = -al / a0; this.a1 = (-2 * Math.cos(w)) / a0; this.a2 = (1 - al) / a0;
  }
  tick(x: number): number {
    const y = this.b0 * x + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

/** one-pole g(1−a)/(1−a z⁻¹) with magnitude m1 at f1 and m2 at f2 (f2 > f1, m2 < m1) — a physical loss/load fit */
function onePoleFit(m1: number, f1: number, m2: number, f2: number, sr: number): Sos {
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
  const s = new Sos(sr, 1000, 0.7);
  s.b0 = g * (1 - a); s.b1 = 0; s.b2 = 0; s.a1 = -a; s.a2 = 0;
  return s;
}

/** fractional delay line (4-point Lagrange read, as in dsp.ts) */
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

/**
 * Pitch correction, cents added to the target before the main bore is cut (the mouthpiece, the holes' end
 * corrections, the reed and the bell pull the playing frequency). Measured from this model itself (not a
 * recording) per semitone from midi 48 at h = 0, 0.5, 1; piecewise linear in h. Made by scratchpad/cla/tune.mjs.
 */
export interface Tuning {
  from: number;
  p: number[];
  m: number[];
  f: number[];
}
export const TUNE: Tuning = {
  from: 48,
  p: [-259, -274.2, -281.2, 33.1, 28.7, 38.4, 36.1, 33.2, 36.5, 39.4, 38.6, 32.7, 31, 29.7, 27.9, 24.7, 23.7, 23.1, 24.6, 23.2, 23.6, 27.2, 36.4, 52.1, 37.8, 35.9, 34, 33.1, 31.1, 29.3, 27.1, 24.4, 21.2, 16.8, 14.3, 3.2, 0, 58.7, 110.6, 179.2, 192.3, 210.8, 230.3, 260.3, 273.4, 318, 377.6, 553.5, 452.7],
  m: [-236.3, -249.3, -263.8, 38.9, 40.6, 41.7, 40.9, 39.9, 39.5, 38.6, 37.3, 34.1, 33.4, 31.4, 27.1, 26.9, 24.4, 20.9, 21.9, 20.4, 20.7, 23.8, 34.7, 39.7, 42, 40.3, 39.3, 39.3, 37.3, 34.5, 31.2, 29.3, 25.3, 21.3, 17.8, 14, 6, 73.4, 138.9, 211.5, 225, 241.1, 260.8, 298.1, 315.1, 380.9, 446, 730.8, 633.3],
  f: [-233.2, -245.8, -260, 41.1, 43.6, 44.5, 44.1, 43.2, 42.6, 41.9, 40.9, 38.1, 36.9, 35.3, 31.5, 30.9, 29.6, 25.8, 27.4, 26.9, 26.5, 29.8, 38.1, 42.5, 45.1, 43.9, 42.6, 42.5, 41.1, 38.6, 35.6, 33.4, 30.1, 26.3, 22.9, 19.4, 11.7, 92, 171, 251.5, 263.3, 286.5, 308.4, 348.9, 371, 473.4, 374.1, 280.3, 151.7],
};
/** dynamic (h) ceiling of the reed state in the top altissimo register (see the voice) */
export const TOP_H = 0.7;

export function tuneCents(midi: number, h: number, tb: Tuning = TUNE): number {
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

/** s until the breath turbulence is fully there in the chalumeau (design value) */
const SETTLE = 0.1;

/** which bore resonance a note plays on: 1 (chalumeau), 3 (clarion, a twelfth), 5 (altissimo), 7 (top altissimo) */
export const registerOf = (c: ReedPhys, midi: number) => (midi >= c.top ? 7 : midi >= c.altissimo ? 5 : midi >= c.clarion ? 3 : 1);

/** junction between section j and j+1: area step and an optional side hole */
interface Junction {
  /** admittances (areas re. the bore) left and right */
  y1: number;
  y2: number;
  /** hole as an inertance + resistance, trapezoidal (passive): u = α·u' + β·(p + p'); β = 0 = no hole */
  alpha: number;
  beta: number;
  uh: number;
  pPrev: number;
}

/** a side hole whose flow gain is kh per sample (κ/sr) and whose R/M corner is wr rad/s */
function hole(kh: number, wr: number, sr: number): { alpha: number; beta: number } {
  const e = wr / (2 * sr);
  return { alpha: (1 - e) / (1 + e), beta: kh / 2 / (1 + e) };
}

export function clarinetVoice(c: ReedPhys, tune: Tuning = TUNE): PhysicalVoice {
  return (n: NoteInfo, io: PhysIO): Float32Array => {
    // flow turbulence follows how hard the player blows: smooth when soft, rough only when loud
    // (from the clarion up the tongue's release is turbulent whatever the dynamic: full turbulence at the start, settling
    // in ~40 ms. In the chalumeau there is no register vent to hold the note, and noise during the attack threw about one
    // note in 500 onto its twelfth, a real crack: there the turbulence comes in as the note settles, over SETTLE s)
    const chalumeau = registerOf(c, n.midi) === 1;
    const turbSus = c.noise * turbulence(n.h, 0.15);
    const turbOn = chalumeau ? 0 : c.noise - turbSus;
    const turbK = Math.exp(-1 / (0.04 * io.sr));
    let turbE = 1;
    const sr = io.sr;
    const m2s = sr / C; // metres → samples
    const art = n.articulation;
    const reg = registerOf(c, n.midi);
    const len = Math.max(64, Math.ceil((n.dur + c.release + 0.15) * sr));
    const out = new Float32Array(len);
    const F1 = n.f0 / reg;

    // ---- geometry ----
    // fingering: the chalumeau fingering a twelfth (or two octaves + a third) below; open holes below it
    const fingering = n.midi - Math.round(12 * Math.log2(reg));
    // altissimo fingerings are cross-fingerings: the holes below the vents stay mostly closed (one open)
    const nOpen = Math.max(0, Math.min(OPEN_HOLES[n.midi] ?? (reg >= 5 ? c.altHoles : c.holes), Math.round(fingering - LOWEST)));
    // tone holes follow a fingering chart (estimate): the open holes below the fingering sit where the notes one,
    // two… semitones lower have theirs (position ≈ the quarter wavelength of that note), so spacing grows down
    // the body; radius and chimney are graded from the upper joint to the lower one.
    const Lnom = (m: number) => C / (4 * 440 * Math.pow(2, (m - 69) / 12));
    const grade = (x: number) => Math.max(0, Math.min(1, (x - 0.15) / 0.35)); // 0 = upper joint, 1 = near the bell
    const holes: { b: number; te: number; x: number }[] = [];
    for (let j = 0; j < nOpen; j++) {
      const x = Lnom(fingering - j);
      const g = grade(x);
      const b = c.holeRTop + (c.holeR - c.holeRTop) * g;
      const t = c.chimneyTop + (c.chimney - c.chimneyTop) * g;
      holes.push({ b, te: t + 1.4 * b, x }); // effective height: inner + outer end corrections ≈ 1.4b (estimate)
    }
    // Keefe 1982 open-hole resistance ξ = ¼(kb)² (radiation) + α_b·t (viscothermal in the chimney), taken at 2 kHz;
    // as an R/M corner: c·ξ / t_e. Inertance flow gain per sample: (c / t_e)·(b/a)² / sr.
    const kRef = (2 * Math.PI * 2000) / C;
    const toneHole = (h: { b: number; te: number }) => {
      const t = h.te - 1.4 * h.b;
      const xi = 0.25 * (kRef * h.b) ** 2 + ((3e-5 * Math.sqrt(2000)) / h.b) * t;
      return hole((C / (h.te * sr)) * (h.b / c.radius) ** 2, (C * xi) / h.te, sr);
    };
    const khVent = (4 * Math.PI * c.vent * F1) / sr;
    const ventHole = hole(khVent, 2 * Math.PI * Math.max(20, c.ventLoss * F1), sr);
    // mouthpiece (estimate): a distributed, stepped cavity from the reed: narrow tip/baffle → wider chamber →
    // throat narrowing to the bore at the tenon (lengths 22% / 55% / 23% of mpLen; areas re. the bore)
    const mpA = [c.mpTip, c.mpChamber, 0.5 * (c.mpChamber + 1)];
    const mpL = [0.22 * c.mpLen, 0.55 * c.mpLen, 0.23 * c.mpLen].map((l) => Math.max(2, l * m2s));
    const nMp = mpA.length;
    const mpLen = mpL.reduce((s, v) => s + v, 0);
    // the reed's own swept volume as a small compliance at the reed (estimate)
    const Sb = Math.PI * c.radius * c.radius;
    const gC = 2 * (c.mpVol / (Sb * C)) * sr;
    // low-frequency equivalent length of the mouthpiece + reed volume (volume / bore area)
    const mpEq = mpA.reduce((s, a, k) => s + a * mpL[k], 0) + (c.mpVol / Sb) * m2s;
    const fullMain = Lnom(LOWEST) * m2s - mpEq - (3 * c.bellStep + 0.6133 * c.bellMouth) * m2s;
    // lattice end-correction estimate (first open hole alone): ½(a/b)²·t_e; the table fixes the rest.
    // no open hole: the bell (and its end correction) ends the tube
    const latticeEnd = nOpen > 0 ? (0.5 * holes[0].te * m2s) / (holes[0].b / c.radius) ** 2 : (3 * c.bellStep + 0.6133 * c.bellMouth) * m2s + 2;
    const gaps: number[] = [];
    for (let j = 0; j + 1 < nOpen; j++) gaps.push((holes[j + 1].x - holes[j].x) * m2s);
    const latticeSpan = gaps.reduce((s, v) => s + v, 0);
    const nV = (reg - 1) / 2; // register vents
    // sections: [mouthpiece × 3][main × (nV+1)][lattice gaps × (nOpen−1)][tail][bell × 3]
    const nMain = nV + 1;
    const nGap = gaps.length;
    const S: number[] = [...mpA]; // areas re. bore
    for (let k = 0; k < nMain; k++) S.push(1);
    for (let k = 0; k < nGap; k++) S.push(1);
    S.push(1); // tail
    const bellR = [c.radius + (c.bellMouth - c.radius) * 0.2, c.radius + (c.bellMouth - c.radius) * 0.5, c.bellMouth];
    for (const r of bellR) S.push((r / c.radius) ** 2);
    const nS = S.length;
    const iMain = nMp, iGap = nMp + nMain, iTail = iGap + nGap, iBell = iTail + 1;
    const J: Junction[] = [];
    for (let j = 0; j < nS - 1; j++) {
      let h = { alpha: 1, beta: 0 };
      if (j >= iMain && j < iMain + nV) h = ventHole; // after main piece: a register vent
      if (nOpen > 0 && j >= iGap - 1 && j < iTail) h = toneHole(holes[j - (iGap - 1)]); // open tone holes
      J.push({ y1: S[j], y2: S[j + 1], alpha: h.alpha, beta: h.beta, uh: 0, pPrev: 0 });
    }

    // open end: Levine–Schwinger |R| ≈ 1 − (ka)²/2 fitted at ka = 0.25 and 0.7; end correction 0.6133a
    const fk = (ka: number) => (ka * C) / (2 * Math.PI * c.bellMouth);
    const rad = onePoleFit(1 - 0.25 ** 2 / 2, fk(0.25), 1 - 0.7 ** 2 / 2, fk(0.7), sr);
    const endCorr = 0.6133 * c.bellMouth * m2s;

    // section lengths (samples); only the main bore pieces follow the pitch
    const fixedLen = new Float64Array(nS);
    for (let k = 0; k < nMp; k++) fixedLen[k] = mpL[k];
    for (let k = 0; k < nGap; k++) fixedLen[iGap + k] = Math.max(2, gaps[k]);
    for (let k = 0; k < 3; k++) fixedLen[iBell + k] = c.bellStep * m2s + (k === 2 ? endCorr : 0);
    const lengths = (f: number, h: number, into: Float64Array) => {
      const fe = f * Math.pow(2, tuneCents(n.midi, h, tune) / 1200);
      const q = sr / (4 * fe); // quarter wavelength of the note
      const total = reg * q - mpEq - latticeEnd; // main bore one-way
      into.set(fixedLen);
      let used = 0;
      for (let k = 0; k < nMain - 1; k++) used += into[iMain + k] = k === 0 ? Math.max(2, q - mpEq) : 2 * q; // the vent at the mode's node, counting the mouthpiece's equivalent length
      const last = Math.max(2, total - used);
      into[iMain + nMain - 1] = last;
      into[iTail] = Math.max(2, fullMain - (used + last) - latticeSpan);
    };
    const seg = new Float64Array(nS);
    lengths(Math.max(20, n.f0 / 1.6), 0, seg);
    const fw: Line[] = [], bw: Line[] = [];
    for (let k = 0; k < nS; k++) {
      const m = Math.ceil(Math.max(seg[k], fullMain)) + 16;
      fw.push(new Line(m)); bw.push(new Line(m));
    }
    // distributed viscothermal wall loss: every line (one way through a section) gets exp(−α·len),
    // α = 3·10⁻⁵ √f / r, fitted as a one-pole at the note and at 4 kHz
    const secR = S.map((a) => c.radius * Math.sqrt(a));
    const lossFor = (k: number) => {
      const lenM = Math.max(seg[k], 2) / m2s;
      const at = (f: number) => Math.exp(-c.wall * ((3e-5 * Math.sqrt(f)) / secR[k]) * lenM);
      return onePoleFit(at(n.f0), n.f0, at(4000), Math.max(4000, 2 * n.f0), sr);
    };
    const lfw = S.map((_, k) => lossFor(k)), lbw = S.map((_, k) => lossFor(k));
    const reed = new Sos(sr, c.reedHz, c.reedQP);
    // vocal tract resonance in series upstream of the reed (bandpass impedance, peak = vtAmt at the note)
    const vtAmt = n.midi >= c.vtFrom ? c.vt * Math.min(1, (n.midi - c.vtFrom + 1) / 3) : 0;
    // the player tunes the tract (and picks the altissimo fingering) with the note: the tuning correction applies to both
    // top altissimo (7th resonance): above mf the reed is pushed shut and the note falls apart (measured: A6 and
    // up lost their pitch at h = 1, then sounded with a burst on the release as the breath fell back through the
    // working range). Players hold the embouchure there, so the reed state stops at TOP_H (design value).
    const hMax = reg >= 7 ? TOP_H : 1;
    const hOf = (h: number) => Math.min(hMax, h);
    const vtr = new Bp(sr, n.f0 * Math.pow(2, tuneCents(n.midi, hOf(n.h), tune) / 1200), c.vtQ);
    let uPrev = 0;
    const nzp = Math.exp((-2 * Math.PI * 3000) / sr);
    let nz = 0;

    // ---- breath ----
    const lift = (c.lift * (reg - 1)) / 2;
    let gp = c.gammaP + lift, gf = c.gammaF + lift * 0.5;
    let zp = c.zetaP, zf = c.zetaF;
    const lips = LIPS[n.midi];
    if (lips) { gp *= lips.breath; gf *= lips.breath; zp *= lips.lip; zf *= lips.lip; }
    let bite = c.bite;
    if (art === "harmonics") { gp *= 0.95; gf = gp + (gf - gp) * 0.4; bite = 0; } // subtone-like: soft
    if (art === "sul_ponticello") { zp *= 1.25; zf *= 1.25; } // more reed in the mouth: brighter
    if (art === "accent" || art === "marcato") bite *= art === "marcato" ? 2.4 : 1.8;
    if (io.slurred) bite = 0;
    // accent / marcato: a breath swell at the start, added to the dynamic (h) and so never past the pressure the
    // voice uses at ff. (Multiplying γ instead, as the generic accent gain did, pressed the reed shut: the note
    // started 0.1–0.5 s late.) Size and decay are design values, the decay follows the generic accent technique.
    const accH = art === "marcato" ? 0.45 : art === "accent" ? 0.3 : 0;
    const accTau = art === "marcato" ? 0.12 : 0.15;
    const hAcc = (t: number) => (accH > 0 ? accH * Math.exp(-t / accTau) : 0);
    const clamp01 = (h: number) => Math.max(0, Math.min(1, h));
    const gammaOf = (h: number) => gp + (gf - gp) * clamp01(h);
    const zetaOf = (h: number) => zp + (zf - zp) * clamp01(h);
    let ctlT = -1, g0 = 0, g1 = 0, z0 = 0, z1 = 0, hNow = -1;
    const s0 = new Float64Array(nS), s1 = new Float64Array(nS);
    const step = 32;
    const ctl = (i: number) => {
      const blk = Math.floor(i / step);
      if (blk !== ctlT) {
        ctlT = blk;
        const ta = (blk * step) / sr, tb = ((blk + 1) * step) / sr;
        const ha = hOf((n.hAt ? n.hAt(ta) : n.h) + hAcc(ta)), hb = hOf((n.hAt ? n.hAt(tb) : n.h) + hAcc(tb));
        g0 = gammaOf(ha) * io.gainAt(ta);
        g1 = gammaOf(hb) * io.gainAt(tb);
        z0 = zetaOf(ha);
        z1 = zetaOf(hb);
        if (Math.abs(ha - hNow) > 0.01) { hNow = ha; reed.set(c.reedHz, c.reedQP + (c.reedQF - c.reedQP) * clamp01(ha)); }
        lengths(io.f0At(ta), ha, s0);
        lengths(io.f0At(tb), hb, s1);
      }
      return (i - blk * step) / step;
    };
    const attack = io.slurred ? 0.006 : c.attack * (1.4 - 0.8 * n.h) * Math.max(0.3, n.attackScale);
    const rel = art === "choke" ? 0.006 : n.tongueStop ? TONGUE_STOP : art === "staccato" ? 0.02 : c.release * (n.air?.end ? 1.8 : 1);
    const durS = Math.round(n.dur * sr);
    const relS = Math.max(1, Math.round(rel * sr));
    const tremolo = art === "tremolo";
    const last = nS - 1;

    let dpPrev = 0;
    let pPrev = 0, icPrev = 0;
    let flowPrev = 0;
    let dcX = 0, dcY = 0;
    const dcR = Math.exp((-2 * Math.PI * 20) / sr);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const fr = ctl(i);
      for (let k = 0; k < nS; k++) seg[k] = s0[k] + (s1[k] - s0[k]) * fr;
      let env = i < durS ? Math.min(1, t / attack) : Math.max(0, 1 - (i - durS) / relS);
      if (tremolo && i < durS) env *= 0.75 + 0.25 * Math.cos(2 * Math.PI * 7 * t); // breath pulses
      const gs = g0 + (g1 - g0) * fr;
      const push = i < durS ? Math.min(1, bite * Math.exp(-t / c.biteTau)) * Math.max(0, 0.9 - gs) : 0;
      let gamma = (gs + push) * (env * env * (3 - 2 * env));

      // bell mouth: radiation reflectance (inverting, lowpass in ka); the rest leaves as sound
      // (left-going lines are written before they are read in a tick: read at d + 1)
      const inc = lfw[last].tick(fw[last].read(seg[last]));
      const refl = -rad.tick(inc);
      bw[last].write(refl);
      let flow = (inc - refl) * S[last]; // volume flow out of the bell (bore units)
      // junctions right to left: area steps, open tone holes, register vents
      for (let j = last - 1; j >= 0; j--) {
        const jn = J[j];
        const p1 = lfw[j].tick(fw[j].read(seg[j]));
        const p2 = lbw[j + 1].tick(bw[j + 1].read(seg[j + 1] + 1));
        const ysum = jn.y1 + jn.y2;
        let pJ: number;
        if (jn.beta > 0) {
          pJ = (2 * (jn.y1 * p1 + jn.y2 * p2) - jn.alpha * jn.uh - jn.beta * jn.pPrev) / (ysum + jn.beta);
          jn.uh = jn.alpha * jn.uh + jn.beta * (pJ + jn.pPrev);
          jn.pPrev = pJ;
          flow += jn.uh;
        } else pJ = (2 * (jn.y1 * p1 + jn.y2 * p2)) / ysum;
        fw[j + 1].write(pJ - p2);
        bw[j].write(pJ - p1);
      }
      const pin = lbw[0].tick(bw[0].read(seg[0] + 1)); // wave arriving back at the mouthpiece

      // reed: displacement from the previous pressure difference, rolling onto the lay (progressive contact,
      // never past it); flow and mouthpiece pressure solved together in closed form. The mouthpiece volume is a
      // compliance at this node (trapezoidal: i_c = g·(p − p') − i_c'), so u = (y₀ + g)·p − K.
      const xl = reed.tick(dpPrev);
      const x = xl < c.layStart ? xl : c.layStart + (1 - c.layStart) * Math.tanh((xl - c.layStart) / (1 - c.layStart));
      const A = (z0 + (z1 - z0) * fr) * (1 - x);
      // mouth pressure: breath minus the tract's response to the flow it supplies
      if (vtAmt > 0) gamma -= vtAmt * vtr.tick(uPrev);
      const K = 2 * S[0] * pin + gC * pPrev + icPrev; // bore flow = y₀·(p − 2·p_in), y₀ = tip area
      const G = S[0] + gC;
      const Q = G * gamma - K; // (1 + g)·(γ − p) when u = 0
      let u: number;
      if (A <= 0) u = 0;
      else if (Q >= 0) u = A * ((-A + Math.sqrt(A * A + 4 * G * Q)) / (2 * G));
      else u = -A * ((-A + Math.sqrt(A * A - 4 * G * Q)) / (2 * G));
      nz = nzp * nz + (1 - nzp) * (io.rng() * 2 - 1);
      if (u > 0) u *= 1 + (turbSus * (chalumeau ? Math.min(1, t / SETTLE) ** 2 : 1) + turbOn * (turbE *= turbK)) * 4 * nz;
      uPrev = u;
      const p = (u + K) / G;
      icPrev = gC * (p - pPrev) - icPrev;
      pPrev = p;
      dpPrev = gamma - p;
      fw[0].write(p - pin);

      // radiated pressure ∝ d/dt of the flows leaving the holes and the bell
      const y = flow - flowPrev;
      flowPrev = flow;
      dcY = y - dcX + dcR * dcY;
      dcX = y;
      out[i] = dcY;
    }
    return out;
  };
}
