/**
 * Family builders for strings: bowed (Helmholtz stick-slip), plucked, struck (piano).
 *
 * Design values; sources: how strings vibrate.
 *  - Bow: Helmholtz motion (stick-slip) → the bridge force is a sawtooth (1/n). Harmonics at multiples of the bow position β are weakened
 *    (Raman/Schelleng comb). More bow force sharpens the sawtooth corner and raises the high harmonics
 *    (Cremer 1974; Woodhouse, "The acoustics of the violin: a review", Rep. Prog. Phys. 77, 2014 §2.1).
 *  - Body (bowed): signature modes A0/CBR/B1−/B1+ (Strad3D; Woodhouse 2014 Fig. 16), a cluster of modes around ~1 kHz and
 *    a 2–3 kHz bridge hill, steep fall above the hill (Woodhouse 2014 §3.3.3), modal overlap > 1 above 1–2 kHz (§3.1) →
 *    a dense sum of modes with random signs (a jagged response). Vibrato moving across it makes each partial swell with a different level
 *    (Fletcher & Sanders, JASA 41, 1967; Gough, ASA 146th meeting lay paper, 2003). Radiation of a small source ∝ ω → rising tilt.
 *    Peak heights/Q, mode spacing/Q/σ, tilt and corners are design values. cello/bass values are estimates (docs/research/bowed.md).
 *  - Pluck: bridge force coefficients ∝ sin(nπβ)/n; a soft finger rounds the corner, tilting toward 1/n².
 *    Harp pluck point 1/3–2/5, finger-width cutoff 7–10 kHz (Chadefaux et al., JASA 131, 2012);
 *    harp soundbox T1/A0 ≈154/172 Hz, radiation 140–230 Hz (Le Carrou, Gautier & Foltête, JASA 121, 2007).
 *  - Piano: stiff-string inharmonicity f_n = n f0 √(1+B n²), B grows toward the treble (top ≈0.024, Fletcher 1964).
 *    Hammer contact time bass ≈4 ms → top <1 ms, ±20 % from p to ff at C4 (Askenfelt & Jansson 1990) → corner goes as f0^0.35,
 *    dynamics mainly via felt nonlinearity (slope above the corner). Strike position β≈1/8 comb (shallow notches because of hammer width).
 *    Bass phantom partials f_m+f_n (Conklin 1999; Bank & Sujbert, JASA 117, 2005). The soundboard radiates the bass poorly.
 *    Detailed sources and which values are design values: docs/research/plucked.md.
 * No numbers measured from recordings are used.
 */
import { clamp, highpassDb, lerp, log2, partialsUnder, peaksDb, rolloffDb, smooth } from "../lib.js";
import type { AddOnUse, Family, ModelSpec, SourceOut, TechniqueSpec } from "../types.js";
import type { Articulation } from "../../engine/types.js";
import { mulberry32 } from "../../engine/oscillators.js";

export const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

// ---------------------------------------------------------------------------
// Bodies (resonators in absolute Hz)
// ---------------------------------------------------------------------------
export interface Body {
  /** [Hz, dB, Q] resonance peaks: air mode, main wood modes, bridge hill */
  peaks: [number, number, number][];
  /** below this the body radiates poorly (volume source under the air mode) */
  low: number;
  lowSlope: number;
  /** above this the bridge stops passing energy */
  top: number;
  topSlope: number;
  /** dense-mode ripple (dB) starting around `rippleFrom` Hz (sinusoid ripple; ignored when `modes` is set) */
  ripple: number;
  rippleFrom: number;
  /** ripple phases / mode draw (a fixed design choice per body so two bodies differ) */
  seed: number;
  /**
   * optional: a dense set of body modes instead of the sinusoid ripple. Modes from `from` to `to` Hz,
   * mean spacing `spacing` Hz, quality factor `q`; their summed response (random signs → peaks and
   * anti-resonance dips) is detrended over ±1/6 octave and scaled to `sd` dB standard deviation,
   * dips clipped at −`floor` dB. The large-scale shape (signature modes, bridge hill) stays in `peaks`.
   */
  modes?: { from: number; to: number; spacing: number; q: number; sd: number; floor: number };
  /**
   * optional: rising trend `[fromHz, toHz, dB/oct]` of the radiated response. A small (monopole-like) source
   * radiates pressure ∝ ω × volume velocity, so for a constant bridge force the radiated level rises with
   * frequency until the bridge/body stop passing energy (physics; slope value = design value).
   */
  tilt?: [number, number, number];
}

/**
 * violin. Literature values: signature modes A0 270–290, CBR 380–420, B1− 430–480, B1+ 510–580 Hz (Strad3D, Woodhouse 2014 Fig. 16:
 * CBR 436, B1− 454, B1+ 538 Hz); a cluster of modes around ~1 kHz + a 2–3 kHz "bridge hill", hill peak ≈ B1 peak, steep fall above the hill
 * (Woodhouse 2014 §3.3.3); modal overlap > 1 at 1–2 kHz (Woodhouse 2014 §3.1).
 * Design values: each peak height/Q, mode spacing 45 Hz · Q 40 (→ overlap ≈ 1 at 1.8 kHz), jaggedness σ 5.5 dB, corner frequency.
 */
export const VIOLIN_BODY: Body = {
  peaks: [
    [275, 9, 14], // A0
    [405, 2, 14], // CBR (radiates little)
    [460, 9, 18], // B1−
    [540, 9, 16], // B1+
    [1000, 2.5, 2.2], // ~1 kHz cluster
    [2700, 10, 1.5], // bridge hill
  ],
  low: 265,
  lowSlope: 12,
  top: 4300,
  topSlope: -13,
  ripple: 0,
  rippleFrom: 600,
  seed: 1,
  tilt: [350, 2800, 2.5],
  modes: { from: 600, to: 12000, spacing: 45, q: 40, sd: 4.5, floor: 12 },
};

/**
 * viola: body ≈ 15% longer than a violin but tuned a fifth lower (estimate: modes ≈ 0.85× violin).
 * Design values: peaks, hill ≈ 2.2 kHz, mode spacing 38 Hz.
 */
export const VIOLA_BODY: Body = {
  peaks: [
    [235, 9, 13],
    [345, 2, 13],
    [395, 9, 16],
    [465, 9, 15],
    [850, 2.5, 2.2],
    [2250, 9, 1.5],
  ],
  low: 225,
  lowSlope: 12,
  top: 3700,
  topSlope: -13,
  ripple: 0,
  rippleFrom: 500,
  seed: 2,
  tilt: [300, 2400, 2.5],
  modes: { from: 500, to: 11000, spacing: 38, q: 40, sd: 4.5, floor: 12 },
};

/**
 * cello. Literature values (secondary citation, to be verified): A0 ≈ 104 Hz (Bynum & Rossing, holographic studies of cello vibrations);
 * B1 = the highest low-range peak below 300 Hz, linked to the C-string wolf (Woodhouse 2014 §2.4: wolves are common in cellos).
 * Design values: B1−/B1+ 185/220 Hz, hill ≈ 1.5 kHz (estimate), mode spacing 14 Hz (area ≈ 4–5× → spacing ≈ 1/3), Q 35.
 */
export const CELLO_BODY: Body = {
  peaks: [
    [102, 8, 10], // A0
    [185, 8, 14], // B1−
    [220, 8, 13], // B1+
    [450, 2, 2.2],
    [1500, 7, 1.4], // bridge hill (estimate)
  ],
  low: 95,
  lowSlope: 12,
  top: 3200,
  topSlope: -13,
  ripple: 0,
  rippleFrom: 260,
  seed: 3,
  tilt: [130, 1600, 2.5],
  modes: { from: 260, to: 9000, spacing: 14, q: 35, sd: 4, floor: 12 },
};

/**
 * contrabass. Estimate: lowest air resonance near the low A string (≈55 Hz; Mottola), B1 near 100 Hz
 * (secondary citation, to be verified). Design values: hill ≈ 900 Hz, little energy above 2 kHz, mode spacing 8 Hz.
 */
export const BASS_BODY: Body = {
  peaks: [
    [58, 8, 8], // A0
    [98, 7, 11], // B1−
    [125, 7, 10], // B1+
    [260, 2, 2],
    [900, 6, 1.3], // bridge hill (estimate)
  ],
  low: 52,
  lowSlope: 12,
  top: 2200,
  topSlope: -13,
  ripple: 0,
  rippleFrom: 150,
  seed: 4,
  tilt: [70, 950, 2.5],
  modes: { from: 150, to: 6500, spacing: 8, q: 30, sd: 3.5, floor: 11 },
};

/**
 * harp: long soundbox, thin tapered soundboard.
 * Literature values (Le Carrou, Gautier & Foltête, JASA 121, 559–567, 2007): low structural modes ≈61.5, 84.5, 124.5 Hz,
 * a T1/A0 pair coupled with the air piston of the soundbox holes ≈154/172 Hz (modes 4·6 of Table II), radiation strongest at 140–230 Hz,
 * A0 lies above T1 so the soundbox barely helps bass radiation, modes are dense above 200 Hz.
 * Peak heights/Q, low-range slope, ripple and high-range corner are design values.
 */
export const HARP_BODY: Body = {
  peaks: [
    [62, 2, 5],
    [85, 2, 5],
    [125, 3, 6],
    [154, 6, 6],
    [172, 5, 7],
    [900, 2, 1.4],
  ],
  low: 140,
  lowSlope: 6,
  top: 6000,
  topSlope: -9,
  ripple: 3,
  rippleFrom: 250,
  seed: 5,
};

/**
 * piano soundboard: large ribbed spruce plate (Conklin, JASA 99/100, 1996; Giordano, JASA 103, 1998):
 * modes dense from the low hundreds of Hz → mild ripple; fundamentals of the lowest notes radiate weakly.
 * The numbers are design values (no numbers taken from the literature).
 */
export const PIANO_BOARD: Body = {
  peaks: [
    [160, 2, 1.5],
    [550, 2, 1.2],
    [2500, 2, 1.0],
  ],
  low: 100,
  lowSlope: 8,
  top: 6000,
  topSlope: -8,
  ripple: 2.5,
  rippleFrom: 180,
  seed: 6,
};

// ripple: a few sinusoids on a log-frequency axis (dense modes above ~1 kHz).
// 6–14 cycles per octave ≈ a mode every 1–2 semitones, so a ±20 cent vibrato moves a partial across slopes.
const RIP_C = [6.1, 9.4, 14.3];
const RIP_A = [0.5, 0.35, 0.3];
const ripPh = (seed: number, i: number) => {
  const x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// dense body modes → a fixed jagged dB curve on a 1-cent log-frequency grid (built once per body).
// Above ~1 kHz a violin body has overlapping modes with random-looking peaks and dips (Woodhouse 2014 §3.1);
// a vibrato of ±15–20 cents then sweeps each partial over peaks and dips, so every partial's level
// flickers by its own amount and phase (Fletcher & Sanders 1967; Gough 2003/2005). Pure + deterministic.
const MODE_F0 = 20;
const MODE_STEP = 1 / 1200; // octaves per table cell (1 cent)
const MODE_N = Math.ceil(log2(20000 / MODE_F0) / MODE_STEP) + 2;
const modeTables = new WeakMap<Body, Float32Array>();

function buildModeTable(b: Body): Float32Array {
  const m = b.modes!;
  const rng = mulberry32(0x5eed0 + b.seed * 7919);
  const fm: number[] = [];
  const am: number[] = [];
  // mode frequencies: mean spacing m.spacing, irregular (0.25–1.75×); random sign and size
  for (let f = m.from * 0.8 + rng() * m.spacing; f < m.to * 1.25; f += m.spacing * (0.25 + 1.5 * rng())) {
    fm.push(f);
    am.push((rng() < 0.5 ? -1 : 1) * (0.4 + 0.6 * rng()));
  }
  const raw = new Float64Array(MODE_N);
  for (let i = 0; i < MODE_N; i++) {
    const f = MODE_F0 * Math.pow(2, i * MODE_STEP);
    if (f < m.from * 0.5 || f > m.to * 1.5) continue;
    let re = 0;
    let im = 0;
    for (let j = 0; j < fm.length; j++) {
      // band-pass mode, unit gain at its own frequency: (j x/Q) / (1 − x² + j x/Q)
      const x = f / fm[j];
      if (x < 0.5 || x > 2) continue;
      const a = 1 - x * x;
      const c = x / m.q;
      const d = a * a + c * c;
      re += (am[j] * c * c) / d;
      im += (am[j] * c * a) / d;
    }
    raw[i] = 10 * Math.log10(re * re + im * im + 1e-6);
  }
  // detrend: subtract the ±1/6-octave running mean, so only the jagged part is left
  const W = Math.round(1 / 6 / MODE_STEP);
  const cum = new Float64Array(MODE_N + 1);
  for (let i = 0; i < MODE_N; i++) cum[i + 1] = cum[i] + raw[i];
  const jag = new Float32Array(MODE_N);
  let s2 = 0;
  let cnt = 0;
  const iLo = Math.ceil(log2(m.from / MODE_F0) / MODE_STEP);
  const iHi = Math.floor(log2(m.to / MODE_F0) / MODE_STEP);
  for (let i = 0; i < MODE_N; i++) {
    const lo = Math.max(0, i - W);
    const hi = Math.min(MODE_N, i + W + 1);
    const v = raw[i] - (cum[hi] - cum[lo]) / (hi - lo);
    jag[i] = v;
    if (i >= iLo && i <= iHi) {
      s2 += v * v;
      cnt++;
    }
  }
  const k = cnt ? m.sd / Math.sqrt(s2 / cnt) : 0;
  for (let i = 0; i < MODE_N; i++) {
    const f = MODE_F0 * Math.pow(2, i * MODE_STEP);
    // fade in over the signature-mode region, out above `to`
    const w = smooth(f, m.from * 0.75, m.from * 2) * (1 - smooth(f, m.to, m.to * 1.4));
    jag[i] = w * Math.max(-m.floor, jag[i] * k);
  }
  return jag;
}

/** The jagged dense-mode part of a body's response at f (dB, mean ≈ 0). */
export function bodyModesDb(b: Body, f: number): number {
  if (!b.modes) return 0;
  let t = modeTables.get(b);
  if (!t) {
    t = buildModeTable(b);
    modeTables.set(b, t);
  }
  const x = log2(Math.max(MODE_F0, f) / MODE_F0) / MODE_STEP;
  const i = Math.floor(x);
  if (i >= MODE_N - 1) return 0;
  const u = x - i;
  return t[i] * (1 - u) + t[i + 1] * u;
}

/** Body response in dB at absolute Hz; `strength` scales peaks and ripple/modes (0 = flat). */
export function bodyDb(b: Body, f: number, strength = 1): number {
  let rip = 0;
  if (b.modes) {
    if (strength) rip = bodyModesDb(b, f);
  } else if (b.ripple && strength) {
    const lf = log2(Math.max(1, f));
    const w = smooth(f, b.rippleFrom * 0.6, b.rippleFrom * 1.6);
    if (w > 0) for (let i = 0; i < 3; i++) rip += RIP_A[i] * Math.sin(2 * Math.PI * (RIP_C[i] * lf + ripPh(b.seed, i)));
    rip *= w * b.ripple;
  }
  const tilt = b.tilt ? b.tilt[2] * log2(clamp(f, b.tilt[0], b.tilt[1]) / b.tilt[0]) : 0;
  return strength * (peaksDb(f, b.peaks) + rip) + tilt + highpassDb(f, b.low, b.lowSlope) + rolloffDb(f, b.top, b.topSlope);
}

// ---------------------------------------------------------------------------
// Sources (stage 2)
// ---------------------------------------------------------------------------

/**
 * Bowed (Helmholtz): 1/n sawtooth; bow-position comb (notches at multiples of 1/β, softened by `comb`);
 * corner rounding = extra roll-off above `knee` Hz.
 */
export function bowedSource(f0: number, h: number, o: { betaP: number; betaF: number; comb: number; kneeP: number; kneeF: number; kneeSlope: number; maxFreq: number }): SourceOut {
  const n = partialsUnder(f0, o.maxFreq, 64);
  const beta = lerp(o.betaP, o.betaF, h);
  const knee = o.kneeP * Math.pow(o.kneeF / o.kneeP, h);
  const ratio: number[] = [];
  const db: number[] = [];
  for (let k = 1; k <= n; k++) {
    const x = k * Math.PI * beta;
    const c = x < Math.PI / 2 ? 1 : Math.abs(Math.sin(x));
    ratio.push(k);
    db.push(-6.02 * log2(k) + o.comb * 20 * Math.log10(Math.max(0.03, c)) + rolloffDb(k * f0, knee, o.kneeSlope));
  }
  return { ratio, db };
}

/** Plucked: bridge force ∝ sin(nπβ)/n, tilted further by the finger (`slope` total dB/oct, −6 = sharp, −12 = soft). */
export function pluckedSource(f0: number, h: number, o: { beta: number; slopeP: number; slopeF: number; comb: number; maxFreq: number; cap?: number }): SourceOut {
  const n = partialsUnder(f0, o.maxFreq, o.cap ?? 64);
  const slope = lerp(o.slopeP, o.slopeF, h);
  const ratio: number[] = [];
  const db: number[] = [];
  for (let k = 1; k <= n; k++) {
    const s = Math.abs(Math.sin(k * Math.PI * o.beta));
    ratio.push(k);
    db.push(slope * log2(k) + o.comb * 20 * Math.log10(Math.max(0.05, s)));
  }
  return { ratio, db };
}

/** Piano inharmonicity coefficient: smallest in the tenor, rising toward the treble (short stiff strings) and a little in the low bass. */
export function pianoB(midi: number, bMid: number, trebleRise: number, bassRise: number): number {
  const ref = 60;
  const minAt = 45;
  if (midi >= minAt) return bMid * Math.pow(2, (trebleRise * (midi - ref)) / 12);
  const bMin = bMid * Math.pow(2, (trebleRise * (minAt - ref)) / 12);
  return bMin * Math.pow(2, (bassRise * (minAt - midi)) / 12);
}

export interface PianoSrc {
  bMid: number;
  trebleRise: number;
  bassRise: number;
  /** hammer roll-off corner at mf, middle C, Hz */
  hammerHz: number;
  /** octaves the corner moves between p and f (contact gets a little shorter with force) */
  hardness: number;
  /** roll-off above the corner, dB/oct, at p and at f: the felt stiffens with force, so a hard blow is a peaked pulse (shallow) and a soft blow a rounded one (steep) */
  slopeP: number;
  slopeF: number;
  /** strike point as a fraction of the string (≈1/8) */
  strike: number;
  /** floor of the strike-point notches, 0..1 (a hammer is 1–2 cm wide, so the notches never go to zero) */
  combFloor: number;
  /** phantom partials (longitudinal forcing at f_m + f_n): level at f, dB re. the transverse product; −60 = off */
  phantom: number;
  /** longitudinal mode / f0: centre of the phantom formant */
  longRatio: number;
  /** phantoms fade out between phantomTop−12 and phantomTop (midi) */
  phantomTop: number;
  /** 0..1: start phases follow the struck-string impulse (sines in phase, sign by strike comb) instead of random */
  coherent: number;
  maxFreq: number;
}

/** deterministic 0..1 hash (pure: sources have no rng) */
const hash01 = (a: number, b: number) => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function pianoSource(midi: number, h: number, o: PianoSrc): SourceOut {
  const f0 = midiHz(midi);
  const B = pianoB(midi, o.bMid, o.trebleRise, o.bassRise);
  // contact time shortens toward the treble (≈4 ms bass → <1 ms top, Askenfelt & Jansson 1990) → corner rises ∝ f0^0.35
  const fc = o.hammerHz * Math.pow(2, o.hardness * (h - 0.5)) * Math.pow(f0 / 261.6, 0.55);
  const slope = lerp(o.slopeP, o.slopeF, h);
  const ratio: number[] = [];
  const db: number[] = [];
  const phase: number[] = [];
  for (let k = 1; k <= 72; k++) {
    const r = k * Math.sqrt(1 + B * k * k);
    if (r * f0 >= o.maxFreq) break;
    const sn = Math.sin(k * Math.PI * o.strike);
    ratio.push(r);
    // velocity impulse at the strike point: flat bridge force, comb by strike position; hammer pulse low-pass
    db.push(-2 * log2(k) + 20 * Math.log10(Math.max(o.combFloor, Math.abs(sn))) + rolloffDb(r * f0, fc, slope));
    const jit = (hash01(midi, k) - 0.5) * (1 - o.coherent);
    phase.push((sn >= 0 ? 0 : 0.5) + jit);
  }
  const K = ratio.length;
  // phantom partials: string stretching couples transverse pairs (a, b) into longitudinal force at f_a + f_b,
  // shaped by the longitudinal resonance; quadratic in amplitude → grows faster than the tone with velocity.
  const fade = smooth(o.phantomTop - midi, 0, 12);
  if (o.phantom > -60 && fade > 0) {
    const fL = o.longRatio * f0;
    const ref = db[0];
    for (let N = 3; N <= Math.min(K, 26); N++) {
      const a = Math.floor(N / 2);
      const b = N - a;
      const r = ratio[a - 1] + ratio[b - 1];
      if (r * f0 >= o.maxFreq) break;
      const formant = -10 + peaksDb(N * f0, [[fL, 10, 1.2]]);
      ratio.push(r);
      db.push(db[a - 1] + db[b - 1] - ref + o.phantom + 24 * (h - 1) + formant + 20 * Math.log10(fade));
      phase.push(hash01(midi + 0.5, N));
    }
  }
  return { ratio, db, phase };
}

// ---------------------------------------------------------------------------
// Spec builders
// ---------------------------------------------------------------------------

/**
 * Solo "vowel" of a bowed string, in violin-scale Hz (design value; the user heard no "ong/ok" (옹/옥) in the solo strings).
 * Source: Dünnwald's violin quality bands — instruments with strong 190–650 Hz (richness), relatively weak 650–1300 Hz (nasality)
 * and less above 4.2 kHz (harshness) were rated better (H. Dünnwald, "Deduction of objective quality parameters on old
 * and new violins", Catgut Acoust. Soc. J. 1991 — bibliographic details to be verified). The sizes (+4.5/−4 dB, −3 dB/oct above 4.5 kHz) are design values.
 */
export function vowelDb(f: number): number {
  return peaksDb(f, [
    [380, 4.5, 0.75],
    [1000, -4, 1.2],
  ]) + rolloffDb(f, 4500, -3);
}

export interface BowedCfg {
  name: string;
  mono: boolean;
  body: Body;
  bodyAmt: number;
  maxFreq: number;
  betaP: number;
  betaF: number;
  comb: number;
  kneeP: number;
  kneeF: number;
  align0: number;
  bow: number;
  scratch: number;
  attack: number;
  release: number;
  vibDepth: number;
  vibRate: number;
  /** stick-slip period jitter, cents (solo only) */
  jitter?: number;
  /** solo "vowel" voicing, frequency scale re. the violin (1 violin, ≈0.45 cello, ≈0.24 bass); absent = none */
  vowel?: number;
  ensemble?: ModelSpec["ensemble"];
  /** plucked twin for `pizzicato` */
  pizz: () => ModelSpec;
  /** struck-with-the-stick twin for `col_legno` */
  colLegno: () => ModelSpec;
}

export function bowedSpec(c: BowedCfg): ModelSpec {
  const src = { betaP: c.betaP, betaF: c.betaF, comb: c.comb, kneeP: c.kneeP, kneeF: c.kneeF, kneeSlope: -6, maxFreq: c.maxFreq };
  const section = !!c.ensemble;
  return {
    name: c.name,
    family: "bowed",
    mono: c.mono,
    maxFreq: c.maxFreq,
    source: (midi, h) => bowedSource(midiHz(midi), h, src),
    resonator: c.vowel && !section ? (f) => bodyDb(c.body, f, c.bodyAmt) + vowelDb(f / c.vowel!) : (f) => bodyDb(c.body, f, c.bodyAmt),
    // the string's bridge force is a coherent sawtooth, but the body's dense modes scramble the phases of the
    // radiated partials (each mode turns phase by π), so the radiated waveform is only loosely saw-like
    phase: { rule: "saw", align: (h) => clamp(c.align0 + 0.15 * h, 0, 1) },
    ensemble: c.ensemble,
    addons: [
      // no high-partial lag: a bow attack starts bright/scratchy (pre-Helmholtz slips), not wind-like dark→bright
      { id: "attack", params: { time: c.attack, curve: 0.45, hiLag: 1, lagTime: 0.8, softer: 0.7 } },
      { id: "bowed.scratch", params: { amount: c.scratch, noise: section ? -24 : -16 } },
      // solo: bow noise pulses with the slip (pitch-synchronous) and stays under the tone; a section keeps the old balance
      { id: "bow", params: { level: c.bow, follow: 7, q: 0.7, onsetDb: 6, onsetTau: 0.05, hiss: -12, hissHz: Math.min(7000, c.maxFreq * 0.6), pulse: 0.5, velScale: 0.3 } },
      // bowed.jitter is available but off by default: the user heard it as extra noise (v5)
      // string vibrato is a pitch vibrato (the body turns it into per-partial level flicker), and it starts early
      { id: "vibrato", params: { depth: c.vibDepth, rate: c.vibRate, delay: section ? 0.15 : 0.12, fade: section ? 0.4 : 0.3, ampDb: section ? 0.3 : 0, jitter: section ? 0.3 : 0.2 } },
      { id: "fluctuation", params: { cents: section ? 2 : 1.5, ampDb: 0.5, specDb: 0.8, rate: 2.5 } },
      { id: "release", params: { time: c.release, hiFaster: 8 } },
    ],
    techniques: {
      pizzicato: { model: c.pizz },
      col_legno: { model: c.colLegno },
      // the stroke changes carry a little scratch each time
      tremolo: { use: [{ id: "tremolo", params: { rate: 13, depth: 0.5, stroke: 5 } }], scale: { vibrato: 0.3 } },
      // spiccato: the bow bounces off, so the note rings briefly instead of stopping dead
      staccato: { use: [{ id: "release", params: { time: Math.max(0.08, c.release * 0.5) } }, { id: "bowed.scratch", params: { amount: c.scratch * 1.2 } }], remove: ["vibrato"] },
    },
  };
}

export interface PluckedCfg {
  name: string;
  family?: Family;
  mono: boolean;
  body: Body;
  bodyAmt: number;
  maxFreq: number;
  beta: number;
  slopeP: number;
  slopeF: number;
  comb: number;
  /** two-stage decay, seconds at middle C */
  t60: number;
  t60b: number;
  mixDb: number;
  pitchExp: number;
  hiExp: number;
  couple: number;
  maxT: number;
  /** finger / nail / stick noise */
  strike: Record<string, number>;
  /** tension modulation: starts sharp by this many cents at f */
  sharp: number;
  attack: number;
  phaseAlign: number;
  ensemble?: ModelSpec["ensemble"];
  /** staccato/choke damping time, s */
  damp: number;
  extra?: AddOnUse[];
  techniques?: Partial<Record<Articulation, TechniqueSpec>>;
  /** pluck point per note (overrides `beta`): a finger at a fixed spot on a stopped string sits relatively nearer the middle as the note rises */
  betaAt?: (midi: number) => number;
  /** custom body response in dB (overrides `body`/`bodyAmt`), e.g. a blend of two bodies */
  bodyFn?: (f: number) => number;
  /** most partials per note (render cost of long rings; default 64) */
  cap?: number;
}

export function pluckedSpec(c: PluckedCfg): ModelSpec {
  const src = { beta: c.beta, slopeP: c.slopeP, slopeF: c.slopeF, comb: c.comb, maxFreq: c.maxFreq, cap: c.cap };
  return {
    name: c.name,
    family: c.family ?? "plucked",
    mono: c.mono,
    maxFreq: c.maxFreq,
    source: (midi, h) => pluckedSource(midiHz(midi), h, c.betaAt ? { ...src, beta: c.betaAt(midi) } : src),
    resonator: c.bodyFn ?? ((f) => bodyDb(c.body, f, c.bodyAmt)),
    phase: { rule: "pulse", align: () => c.phaseAlign },
    ensemble: c.ensemble,
    addons: [
      { id: "attack", params: { time: c.attack, curve: 0.8, softer: 0 } },
      { id: "string.decay", params: { t60: c.t60, t60b: c.t60b, mixDb: c.mixDb, pitchExp: c.pitchExp, hiExp: c.hiExp, couple: c.couple, maxT: c.maxT, free: 1 } },
      { id: "strike", params: c.strike },
      ...(c.sharp ? [{ id: "onset_pitch", params: { cents: c.sharp, tau: 0.09, spread: 0.3, velScale: 1 } }] : []),
      { id: "release", params: { time: c.damp, hold: 1, ring: 0 } },
      ...(c.extra ?? []),
    ],
    techniques: {
      staccato: { use: [{ id: "release", params: { time: c.damp, hold: 0, hiFaster: 6 } }] },
      ...c.techniques,
    },
  };
}
