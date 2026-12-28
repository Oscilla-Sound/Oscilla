/**
 * Double-reed woodwind (oboe) as a physically structured model:
 * double reed (valve) + narrow staple → truncated conical bore (stepped cylinders) + octave vents →
 * lattice of open tone holes → bell → air. No output EQ: the sound is the sum of what the open holes and the
 * bell radiate (d/dt of their volume flows), with a DC blocker only. Same building blocks as physical/reed.ts
 * (the clarinet); the helpers are copied here so the two files stay independent.
 *
 * Design values; sources:
 *  - Reed: a valve closed by pressure + quasi-static nonlinear flow u = ζ·(1 − x)·√|γ − p| (Schumacher, Acustica 48, 1981;
 *    Dalmont, Gilbert & Ollivier, JASA 114, 2003 — the single-reed notation is used as is for the double reed). Reed
 *    displacement is a second-order oscillator, flow in closed form (Guillemain, Kergomard & Voinier, JASA 118, 2005 — method only).
 *  - The double reed's narrow staple: head loss because the jet passing the reed gap does not fully recover its
 *    pressure inside the staple
 *    (Vergez, Almeida, Caussé & Rodet, "Toward a simple physical model of double-reed musical
 *    instruments: influence of aero-dynamical losses in the embouchure on the coupling between the reed and
 *    the bore", Acta Acustica united with Acustica 89, 2003; Almeida, Vergez & Caussé, "Quasistatic nonlinear
 *    characteristics of double-reed instruments", JASA 121, 2007 — citation to be verified).
 *    Added in the form γ − p = u²/(ζ(1−x))² + ψ·u² → effective opening A/√(1 + ψA²). The size of ψ is a design value
 *    (estimate).
 *  - Bore: a cone (truncated at the apex). The truncated apex part is replaced by the volume of the reed and staple: the
 *    truncated cone's volume V = π r0² x0 / 3 (x0 = distance to the apex) is placed as a lumped compliance at the reed point
 *    (Nederveen, "Acoustical aspects of woodwind instruments", 1969; Benade, "Fundamentals of Musical
 *    Acoustics", 1976 — principle; the coefficient reedVol is a design value). The cone is approximated by cylinder
 *    sections whose radius grows by a fixed ratio (step) (stepped cone, plane-wave scattering junctions; Scavone, "An
 *    acoustic analysis of single-reed woodwind instruments…", PhD thesis, Stanford 1997, discussion of conical
 *    waveguides — to be verified). A conical bore has all harmonics
 *    (a cone closed at the apex ≈ a pipe of the same length open at both ends; Fletcher & Rossing, "The Physics of Musical
 *    Instruments", Springer 1998).
 *    Dimensions (estimate): staple narrow-end radius ≈1.2 mm, bore-end (bell start) radius of the lowest note (B♭3) ≈7.5 mm.
 *  - Wall loss: α ≈ 3·10⁻⁵ √f / r [1/m] (Fletcher & Rossing 1998 — coefficient to be verified), fitted per section with that
 *    section's radius as a first-order filter.
 *  - Tone holes: shunt junctions, inertance + Keefe resistance (D. H. Keefe, JASA 72, 1982), placed at the positions of
 *    the lower notes like a fingering chart.
 *    Oboe holes are small with thick chimneys (bore wall): radius 2–2.8 mm, chimney (wall thickness) ≈6 mm (estimate;
 *    thick wooden wall — the longer the chimney, the lower the cutoff frequency of the hole lattice and the larger the
 *    chimney wall loss, so less treble escapes, straight from Keefe 1982's formulas).
 *  - Octave key: an inertance-resistance side hole at the pressure node of mode 2 (1/2 of the complete cone length,
 *    measured from the apex).
 *    Mode-3 fingerings (at 1/3·2/3) are also implemented but not used at the default (third 92): in this model F#6–G6 are
 *    also more stable with octave fingerings. Register boundaries are design values (oboe fingering practice: half-hole /
 *    octave key from around D5 — estimate).
 *  - Bell: 3-step stepped flare, the open end uses Levine & Schwinger (Phys. Rev. 73, 1948) |R| ≈ 1 − (ka)²/2, end
 *    correction 0.6133a.
 *  - Radiation: sum of the time derivatives of the volume flow leaving the open holes and the bell. The only output
 *    processing is a DC blocker.
 *    When the dimensionless pressure and flow are converted back to real magnitudes they are multiplied by the reed
 *    closing pressure p_M = K·H (reed stiffness × opening). Since ζ ∝ √H,
 *    p_M ∝ ζ²: relaxing the lips so the reed opens more (ζ↑) makes the sound louder at the same γ (ζ·γ definition:
 *    Kergomard-family notation, Dalmont et al. JASA 114, 2003). This is a unit conversion, not a filter.
 *  - Turbulence: small lowpassed noise multiplied onto the flow (design value).
 *  - Hole positions: each note's open end (half a wavelength from the apex) is scaled proportionally so the lowest
 *    note's end falls at the bell start
 *    (for the lowest two or three notes the holes crowd toward the bell, so fewer holes are open, as in reality). Design value.
 *  - Player: the lower the note, the more reed is taken and the lips relaxed (ζ × zetaLow, estimate); in the octave above
 *    the lips are tightened (ζ × zetaUp, estimate). Breath pressure rises with pitch (gammaOct; Fuks & Sundberg 1999 — to be verified).
 *    In this model mode 1 (the lowest register) is stable only when ζ is large (≈1 or more), because the cone's first
 *    impedance peak is 6–10 dB lower than the 2nd and 3rd (a property of the truncated cone). The blades close gradually
 *    from half the opening (layStart 0.5) (progressive contact, estimate):
 *    in the 1st version they closed all at once at the end (0.95), so the closing instant was sharp and f was nearly flat
 *    at 3–5 kHz (a "shrill" sound). The 2nd version softened the contact to reduce this treble (same method as the
 *    clarinet reed.ts).
 *  - Optional parameter shape (for the taepyeongso (태평소): lowest·bellN·bellPow): lowest note and a metal horn (several
 *    steps, flaring exponentially). Without it,
 *    the oboe values are used as is (same formulas, same result).
 *  - The pitch-correction table OBOE_TUNE is measured by rendering this model itself (not recordings). A few notes (D4, E4)
 *    have a window near the exact pitch where they jump an octave, so the value on the non-jumping side was chosen (see
 *    the report below). The rest are design values tuned by ear.
 */
import { TONGUE_STOP, type NoteInfo, type PhysIO, type PhysicalVoice } from "../types.js";
import { turbulence } from "./dsp.js";

export interface OboePhys {
  /** reed opening/embouchure ζ at p and f */
  zetaP: number;
  zetaF: number;
  /** embouchure in the low register: ζ × zetaLow at the lowest note, back to × 1 at midi zetaLowTo
   *  (oboists take more reed / relax the lips for the bottom notes — estimate) */
  zetaLow: number;
  zetaLowTo: number;
  /** breath pressure γ (re. reed closing pressure) at p and f */
  gammaP: number;
  gammaF: number;
  /** octave and top registers: firmer embouchure (ζ × zetaUp) and a wider breath range (γ at f = gammaUpF × the
   *  pitch factor) — players pinch for the upper register and blow harder (estimate) */
  zetaUp: number;
  gammaUpF: number;
  /** breath pressure rises with pitch: γ × (1 + gammaOct·(midi − 70)/12) (blowing pressure grows with pitch in the
   *  oboe: Fuks & Sundberg, "Blowing pressures in bassoon, clarinet, oboe and saxophone", Acustica 85, 1999 —
   *  to be verified; slope is a design value) */
  gammaOct: number;
  /** reed resonance Hz, and its Q at p and f (lip damping) */
  reedHz: number;
  reedQP: number;
  reedQF: number;
  /** where the blades start to meet progressively (fraction of the opening) */
  layStart: number;
  /** staple head loss ψ (dimensionless): 0 = none */
  psi: number;
  /** narrow end (staple) bore radius m, and bore radius where the bell starts on the lowest note m */
  staple: number;
  coneEnd: number;
  /** reed + staple volume re. the missing apex volume π r0² x0 / 3 */
  reedVol: number;
  /** radius ratio between neighbouring bore steps (finer = closer to a smooth cone, slower) */
  step: number;
  /** wall losses re. the textbook value */
  wall: number;
  /** tone holes: radius m and chimney m near the bell and at the top; open holes below the fingering */
  holeR: number;
  chimney: number;
  holeRTop: number;
  chimneyTop: number;
  holes: number;
  /** open holes below the fingering in the top (3rd-mode) register */
  topHoles: number;
  /** bell: length of each of its 3 steps m, mouth radius m */
  bellStep: number;
  bellMouth: number;
  /** octave vent: admittance corner × the 1st resonance, and its loss corner (same unit) */
  vent: number;
  ventLoss: number;
  /** midi where the octave (2nd mode) and the top (3rd mode) registers start */
  octave: number;
  third: number;
  /** extra breath per register step */
  lift: number;
  /** turbulence on the flow (fraction) */
  noise: number;
  attack: number;
  release: number;
  bite: number;
  biteTau: number;
}

/** another instrument on the same voice (taepyeongso): lowest note (midi); flared bell of N steps (each bellStep long)
 *  with radii r = rB + (mouth − rB)·(k/N)^pow. Absent = the oboe (B♭3, 3 steps at 0.2 / 0.5 / 1). */
export interface ReedShape {
  lowest: number;
  bellN: number;
  bellPow: number;
  /** fingering and blowing chart (sounding midi →): open holes below the note, lip opening (× ζ) and breath (× γ) */
  chart?: Record<number, { holes: number; lip: number; breath: number }>;
}

const C = 343;
/** lowest note (B♭3) */
const LOWEST = 58;

class Sos {
  b0 = 1; b1 = 0; b2 = 0; a1 = 0; a2 = 0;
  private x1 = 0; private x2 = 0; private y1 = 0; private y2 = 0;
  constructor(private sr: number, f: number, q: number) { this.set(f, q); }
  set(f: number, q: number): void {
    const w = (2 * Math.PI * Math.min(f, this.sr * 0.45)) / this.sr;
    const c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), a0 = 1 + al;
    this.b0 = (1 - c) / 2 / a0; this.b1 = (1 - c) / a0; this.b2 = this.b0;
    this.a1 = (-2 * c) / a0; this.a2 = (1 - al) / a0;
  }
  tick(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

/** one-pole g(1−a)/(1−a z⁻¹) with magnitude m1 at f1 and m2 at f2 */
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

/** pitch correction (cents) per semitone from `from` at h = 0, 0.5, 1; measured from this model itself */
export interface OboeTuning {
  from: number;
  p: number[];
  m: number[];
  f: number[];
}
export const OBOE_TUNE: OboeTuning = {
  from: 58,
  p: [0, 0, 103.9, 70.4, 61, 66.6, 72, 65, 61.5, 60.1, 59, 58, 63.7, 70.3, 69.4, 65.5, 63.8, 59.8, 64.1, 60.6, 59.4, 60.9, 53.6, 54.5, 45.7, 51.1, 29.5, 43.5, 25.5, -5.7, -29.4, -45.9, -80.9, -115.9],
  m: [-23.4, 0, 126.3, 77.7, 64.5, 72.3, 80, 72, 69, 67.3, 67.1, 67.1, 68.9, 79.2, 86.5, 91.4, 65.7, 60.8, 66.5, 64.5, 67.2, 68.9, 63, 62.7, 55.6, 59.3, 38.1, 49.8, 32.2, 1.2, -21.5, -38.7, -73.8, -85.9],
  f: [57.5, 0, 139.5, 92, 73.2, 81.8, 88, 85, 88.9, 82.4, 82.5, 80.4, 84.3, 110.3, 115.8, 116.6, 70.3, 66.2, 73.3, 74, 88, 83, 78.1, 76.1, 71.2, 72.3, 51.3, 61.3, 43, 12.1, -8.7, -27.2, -62.3, -28.5],
};
export function oboeTuneCents(midi: number, h: number, tb: OboeTuning = OBOE_TUNE): number {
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

/** bore mode a note plays on: 1, 2 (octave keys) or 3 (top) */
export const oboeRegister = (c: OboePhys, midi: number) => (midi >= c.third ? 3 : midi >= c.octave ? 2 : 1);

interface Junction {
  y1: number;
  y2: number;
  alpha: number;
  beta: number;
  uh: number;
  pPrev: number;
}
function hole(kh: number, wr: number, sr: number): { alpha: number; beta: number } {
  const e = wr / (2 * sr);
  return { alpha: (1 - e) / (1 + e), beta: kh / 2 / (1 + e) };
}

type Kind = 0 | 1 | 2 | 3; // main, lattice gap, tail, bell

/**
 * Oboe embouchure exceptions (sounding midi →): notes that jumped to an upper resonance in some performances, now and then
 * even on a plain note. Design values: the nearest lips and breath to the usual ones that held in 160 performances each.
 */
const OBOE_CHART: ReedShape["chart"] = {
  58: { holes: 6, lip: 1.2, breath: 1 },
  59: { holes: 6, lip: 1.2, breath: 1.08 },
  61: { holes: 6, lip: 1, breath: 1.08 },
  62: { holes: 6, lip: 1.2, breath: 1 },
  63: { holes: 6, lip: 1.2, breath: 1 },
  64: { holes: 6, lip: 1.2, breath: 0.92 },
  65: { holes: 6, lip: 1.4, breath: 0.92 },
  69: { holes: 6, lip: 1.2, breath: 1 },
  74: { holes: 6, lip: 1, breath: 0.85 },
  75: { holes: 6, lip: 0.85, breath: 1 },
};

export function oboeVoice(c: OboePhys, tune: OboeTuning = OBOE_TUNE, shape?: ReedShape): PhysicalVoice {
  return (n: NoteInfo, io: PhysIO): Float32Array => {
    // flow turbulence follows how hard the player blows: smooth when soft, rough only when loud
    // (the tongue's release is turbulent whatever the dynamic: full turbulence at the start, settling in ~40 ms (oboe 70 ms);
    // it also helps the soft low notes find their register, as a real attack does)
    const turbSus = c.noise * turbulence(n.h, 0.15);
    const turbOn = c.noise - turbSus;
    const turbK = Math.exp(-1 / (0.07 * io.sr));
    let turbE = 1;
    const sr = io.sr;
    const m2s = sr / C;
    const art = n.articulation;
    const reg = oboeRegister(c, n.midi);
    const own = (shape ? shape.chart : OBOE_CHART)?.[n.midi];
    const lowest = shape ? shape.lowest : LOWEST;
    const bellFr = shape ? Array.from({ length: shape.bellN }, (_, k) => Math.pow((k + 1) / shape.bellN, shape.bellPow)) : [0.2, 0.5, 1];
    const len = Math.max(64, Math.ceil((n.dur + c.release + 0.15) * sr));
    const out = new Float32Array(len);
    const F1 = n.f0 / reg;

    // ---- cone geometry (metres from the reed unless said otherwise) ----
    const fOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
    const bellLen = bellFr.length * c.bellStep + 0.6133 * c.bellMouth;
    // lowest note: complete cone (apex included) of half a wavelength ends at the bell mouth
    const coneLen = C / (2 * fOf(lowest)) - bellLen; // apex → bell start
    const tanT = c.coneEnd / coneLen;
    const x0 = c.staple / tanT; // missing apex length
    const rAt = (x: number) => (x0 + Math.max(0, x)) * tanT;
    const S0 = Math.PI * c.staple * c.staple; // reference area: the staple
    const yOf = (r: number) => (r / c.staple) ** 2;
    // reed → open hole of note m: the open ends of the notes, scaled so the lowest note's end is the bell's start
    // (the bell itself is the lowest note's last bit of tube), so the holes keep their relative spacing
    const holeScale = coneLen / (C / (2 * fOf(lowest)));
    const Lnom = (m: number) => (holeScale * C) / (2 * fOf(m)) - x0;
    const fullLen = coneLen - x0; // reed → bell start

    const fingering = n.midi - Math.round(12 * Math.log2(reg));
    let nOpen = Math.max(0, Math.min(own?.holes ?? (reg >= 3 ? c.topHoles : c.holes), Math.round(fingering - lowest)));
    const grade = (x: number) => Math.max(0, Math.min(1, (x - 0.15) / 0.35));
    const holes: { b: number; te: number; x: number }[] = [];
    for (let j = 0; j < nOpen; j++) {
      const x = Lnom(fingering - j);
      const g = grade(x);
      const b = c.holeRTop + (c.holeR - c.holeRTop) * g;
      const t = c.chimneyTop + (c.chimney - c.chimneyTop) * g;
      holes.push({ b, te: t + 1.4 * b, x });
    }
    const kRef = (2 * Math.PI * 2000) / C;
    const toneHole = (h: { b: number; te: number }) => {
      const t = h.te - 1.4 * h.b;
      const xi = 0.25 * (kRef * h.b) ** 2 + ((3e-5 * Math.sqrt(2000)) / h.b) * t;
      return hole((C / (h.te * sr)) * (h.b / c.staple) ** 2, (C * xi) / h.te, sr);
    };
    // first open hole's end correction (alone): ½(a/b)²·t_e with the local bore radius; the table fixes the rest
    const latticeEnd = nOpen > 0 ? 0.5 * holes[0].te * (rAt(holes[0].x) / holes[0].b) ** 2 : bellLen;

    // open holes must fit between the tuned main bore and the bell: the lowest fingerings have fewer below them
    const spanOf = (k: number) => {
      let s = 0;
      for (let j = 0; j + 1 < k; j++) s += Math.max(2.5 / m2s, holes[j + 1].x - holes[j].x);
      return s;
    };
    {
      const mainRaw = (reg * C) / (2 * n.f0 * Math.pow(2, oboeTuneCents(n.midi, n.h, tune) / 1200)) - x0 - latticeEnd;
      while (nOpen > 1 && mainRaw + spanOf(nOpen) > fullLen - 0.02) nOpen--;
      holes.length = nOpen;
    }
    const latticeSpanNom = spanOf(nOpen);
    // main bore length (reed → first open hole, or → bell start) for a target frequency
    const mainFor = (f: number, h: number) => {
      const fe = f * Math.pow(2, oboeTuneCents(n.midi, h, tune) / 1200);
      const Le = (reg * C) / (2 * fe); // complete-cone length of the playing mode
      return { main: Math.min(fullLen - latticeSpanNom - 2.5 / m2s, Math.max(0.02, Le - x0 - latticeEnd)), Le };
    };
    const nom = mainFor(n.f0, n.h);
    const mainNom = nom.main;
    // vents at the pressure nodes of the playing mode: k·Le/reg from the apex
    const ventX: number[] = [];
    for (let k = 1; k < reg; k++) ventX.push(Math.min(mainNom * 0.95, Math.max(0.004, (k * nom.Le) / reg - x0)));
    // breakpoints along the main: geometric (constant radius ratio) plus the vents
    const bp: number[] = [];
    for (let k = 1; ; k++) {
      const x = x0 * (Math.pow(c.step, k) - 1);
      if (x >= mainNom - 0.01) break;
      bp.push(x);
    }
    const minGap = 2.5 / m2s;
    const brk = [...bp.map((x) => ({ x, vent: false })), ...ventX.map((x) => ({ x, vent: true }))].sort((a, b) => a.x - b.x);
    const merged: { x: number; vent: boolean }[] = [];
    for (const b of brk) {
      const last = merged[merged.length - 1];
      const prevX = last ? last.x : 0;
      if (b.x - prevX < minGap) { if (b.vent && last) { last.x = b.x; last.vent = true; } else if (b.vent) merged.push(b); continue; }
      if (mainNom - b.x < minGap) continue;
      merged.push(b);
    }
    const kinds: Kind[] = [];
    const fracs: number[] = []; // main pieces: fraction of the main; tail pieces: fraction of the tail
    const radii: number[] = [];
    const juncHole: ({ alpha: number; beta: number } | null)[] = []; // hole at the junction after each section
    let prev = 0;
    for (const b of [...merged, { x: mainNom, vent: false }]) {
      kinds.push(0); fracs.push((b.x - prev) / mainNom); radii.push(rAt(0.5 * (prev + b.x)));
      juncHole.push(b.vent ? { alpha: 0, beta: -1 } : null); // vents filled in below (need the local area)
      prev = b.x;
    }
    const nMainS = kinds.length;
    // lattice: the first hole ends the main; gaps between holes; the last hole ends the last gap
    const gaps: number[] = [];
    for (let j = 0; j + 1 < nOpen; j++) gaps.push(Math.max(minGap, holes[j + 1].x - holes[j].x));
    const latticeSpan = gaps.reduce((s, v) => s + v, 0);
    if (nOpen > 0) juncHole[nMainS - 1] = toneHole(holes[0]);
    let xg = mainNom;
    for (let j = 0; j < gaps.length; j++) {
      kinds.push(1); fracs.push(gaps[j]); radii.push(rAt(xg + 0.5 * gaps[j])); juncHole.push(toneHole(holes[j + 1]));
      xg += gaps[j];
    }
    // tail: the rest of the cone to the bell (closed holes), split geometrically
    const tailNom = Math.max(minGap, fullLen - mainNom - latticeSpan);
    const tailStart = mainNom + latticeSpan;
    const tailPieces: number[] = [];
    {
      let a = tailStart;
      while (true) {
        const nx = (x0 + a) * c.step - x0;
        if (nx >= tailStart + tailNom - 0.01) { tailPieces.push(tailStart + tailNom - a); break; }
        tailPieces.push(nx - a);
        a = nx;
      }
    }
    let xt = tailStart;
    for (const L of tailPieces) {
      kinds.push(2); fracs.push(L / tailNom); radii.push(rAt(xt + 0.5 * L)); juncHole.push(null);
      xt += L;
    }
    // bell: 3 steps from the cone end to the mouth
    const rB = rAt(fullLen);
    for (const k of bellFr) { kinds.push(3); fracs.push(0); radii.push(rB + (c.bellMouth - rB) * k); juncHole.push(null); }
    const nS = kinds.length;
    const S = radii.map(yOf);
    // octave vents: inertance + loss, scaled with the local bore area so their effect does not depend on where they sit
    for (let j = 0; j < nMainS; j++) {
      const h = juncHole[j];
      if (h && h.beta < 0) {
        const khVent = ((4 * Math.PI * c.vent * F1) / sr) * S[j];
        juncHole[j] = hole(khVent, 2 * Math.PI * Math.max(20, c.ventLoss * F1), sr);
      }
    }
    const J: Junction[] = [];
    for (let j = 0; j < nS - 1; j++) {
      const h = juncHole[j] ?? { alpha: 1, beta: 0 };
      J.push({ y1: S[j], y2: S[j + 1], alpha: h.alpha, beta: h.beta, uh: 0, pPrev: 0 });
    }

    // open end
    const fk = (ka: number) => (ka * C) / (2 * Math.PI * c.bellMouth);
    const rad = onePoleFit(1 - 0.25 ** 2 / 2, fk(0.25), 1 - 0.7 ** 2 / 2, fk(0.7), sr);
    const endCorr = 0.6133 * c.bellMouth * m2s;

    // section lengths in samples for the current target frequency
    const lengths = (f: number, h: number, into: Float64Array) => {
      const main = mainFor(f, h).main;
      const tail = Math.max(minGap, fullLen - main - latticeSpan);
      for (let k = 0; k < nS; k++) {
        const kd = kinds[k];
        into[k] = kd === 0 ? fracs[k] * main * m2s : kd === 1 ? fracs[k] * m2s : kd === 2 ? fracs[k] * tail * m2s : c.bellStep * m2s + (k === nS - 1 ? endCorr : 0);
        if (into[k] < 2) into[k] = 2;
      }
    };
    const seg = new Float64Array(nS);
    lengths(n.f0, n.h, seg);
    const fw: Line[] = [], bw: Line[] = [];
    for (let k = 0; k < nS; k++) {
      const m = Math.ceil(kinds[k] === 0 || kinds[k] === 2 ? fracs[k] * fullLen * m2s + 8 : seg[k] + 4) + 16;
      fw.push(new Line(m)); bw.push(new Line(m));
    }
    const lossFor = (k: number) => {
      const lenM = Math.max(seg[k], 2) / m2s;
      const at = (f: number) => Math.exp(-c.wall * ((3e-5 * Math.sqrt(f)) / radii[k]) * lenM);
      return onePoleFit(at(n.f0), n.f0, at(4000), Math.max(4000, 2 * n.f0), sr);
    };
    const lfw = radii.map((_, k) => lossFor(k)), lbw = radii.map((_, k) => lossFor(k));
    const reed = new Sos(sr, c.reedHz, c.reedQP);
    // reed + staple volume standing in for the missing apex (compliance at the reed, trapezoidal)
    const V = (c.reedVol * S0 * x0) / 3;
    const gC = 2 * (V / (S0 * C)) * sr;
    const nzp = Math.exp((-2 * Math.PI * 3000) / sr);
    let nz = 0;

    // ---- breath ----
    const lift = c.lift * (reg - 1);
    const gk = Math.max(0.3, 1 + (c.gammaOct * (n.midi - 70)) / 12);
    let gp = c.gammaP * gk + lift, gf = (reg >= 2 ? c.gammaUpF : c.gammaF) * gk + lift * 0.5;
    const lowK = 1 + (c.zetaLow - 1) * Math.max(0, Math.min(1, (c.zetaLowTo - n.midi) / Math.max(1, c.zetaLowTo - lowest)));
    const upK = reg >= 2 ? c.zetaUp : 1;
    let zp = c.zetaP * lowK * upK, zf = c.zetaF * lowK * upK;
    if (own) { gp *= own.breath; gf *= own.breath; zp *= own.lip; zf *= own.lip; }
    let bite = c.bite;
    if (art === "harmonics") { gp *= 0.95; gf = gp + (gf - gp) * 0.4; bite = 0; }
    if (art === "sul_ponticello") { zp *= 1.25; zf *= 1.25; }
    if (art === "accent" || art === "marcato") bite *= art === "marcato" ? 2.4 : 1.8;
    if (io.slurred) bite = 0;
    // accent / marcato: a breath swell at the start, added to the dynamic (h, capped at 1) and so never past the
    // pressure the voice uses at ff (multiplying γ, as the generic accent gain did, shut the reed in the upper
    // registers: notes started 0.05–0.45 s late). Design values; the decay follows the generic accent technique.
    const accH = art === "marcato" ? 0.45 : art === "accent" ? 0.3 : 0;
    const accTau = art === "marcato" ? 0.12 : 0.15;
    const hAcc = (t: number) => (accH > 0 ? Math.min(1, accH * Math.exp(-t / accTau)) : 0);
    const clamp01 = (h: number) => Math.max(0, Math.min(1, h));
    const gammaOf = (h: number) => gp + (gf - gp) * clamp01(h);
    const zetaOf = (h: number) => zp + (zf - zp) * clamp01(h);
    let ctlT = -1, g0 = 0, g1 = 0, z0 = 0, z1 = 0, hNow = -1;
    const zRef = Math.max(1e-6, zf);
    const s0 = new Float64Array(nS), s1 = new Float64Array(nS);
    const step = 32;
    const ctl = (i: number) => {
      const blk = Math.floor(i / step);
      if (blk !== ctlT) {
        ctlT = blk;
        const ta = (blk * step) / sr, tb = ((blk + 1) * step) / sr;
        const ha = Math.min(1, (n.hAt ? n.hAt(ta) : n.h) + hAcc(ta)), hb = Math.min(1, (n.hAt ? n.hAt(tb) : n.h) + hAcc(tb));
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

    let dpPrev = 0, pPrev = 0, icPrev = 0, flowPrev = 0;
    let dcX = 0, dcY = 0;
    const dcR = Math.exp((-2 * Math.PI * 20) / sr);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const fr = ctl(i);
      for (let k = 0; k < nS; k++) seg[k] = s0[k] + (s1[k] - s0[k]) * fr;
      let env = i < durS ? Math.min(1, t / attack) : Math.max(0, 1 - (i - durS) / relS);
      if (tremolo && i < durS) env *= 0.75 + 0.25 * Math.cos(2 * Math.PI * 7 * t);
      const gs = g0 + (g1 - g0) * fr;
      const push = i < durS ? Math.min(1, bite * Math.exp(-t / c.biteTau)) * Math.max(0, 0.9 - gs) : 0;
      const gamma = (gs + push) * (env * env * (3 - 2 * env));

      const inc = lfw[last].tick(fw[last].read(seg[last]));
      const refl = -rad.tick(inc);
      bw[last].write(refl);
      let flow = (inc - refl) * S[last];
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
      const pin = lbw[0].tick(bw[0].read(seg[0] + 1));

      // double reed: blades close under the pressure difference (meeting progressively past layStart);
      // the staple's head loss narrows the effective opening: A_eff = A / √(1 + ψA²)
      const xl = reed.tick(dpPrev);
      const x = xl < c.layStart ? xl : c.layStart + (1 - c.layStart) * Math.tanh((xl - c.layStart) / (1 - c.layStart));
      const A0 = (z0 + (z1 - z0) * fr) * (1 - x);
      const A = A0 > 0 ? A0 / Math.sqrt(1 + c.psi * A0 * A0) : 0;
      const K = 2 * S[0] * pin + gC * pPrev + icPrev;
      const G = S[0] + gC;
      const Q = G * gamma - K;
      let u: number;
      if (A <= 0) u = 0;
      else if (Q >= 0) u = A * ((-A + Math.sqrt(A * A + 4 * G * Q)) / (2 * G));
      else u = -A * ((-A + Math.sqrt(A * A - 4 * G * Q)) / (2 * G));
      nz = nzp * nz + (1 - nzp) * (io.rng() * 2 - 1);
      if (u > 0) u *= 1 + (turbSus + turbOn * (turbE *= turbK)) * 4 * nz;
      const p = (u + K) / G;
      icPrev = gC * (p - pPrev) - icPrev;
      pPrev = p;
      dpPrev = gamma - p;
      fw[0].write(p - pin);

      // dimensional scale: pressures are p̃·p_M and p_M = K·H grows with the reed opening H, while ζ ∝ √H
      // (ζ = Z_c·w·H·√(2/(ρ·p_M))), so a relaxed, open embouchure (larger ζ) is also a louder one: × (ζ/ζ_f)²
      const zNow = z0 + (z1 - z0) * fr;
      const pM = (zNow / zRef) * (zNow / zRef);
      const y = (flow - flowPrev) * pM;
      flowPrev = flow;
      dcY = y - dcX + dcR * dcY;
      dcX = y;
      out[i] = dcY;
    }
    return out;
  };
}
