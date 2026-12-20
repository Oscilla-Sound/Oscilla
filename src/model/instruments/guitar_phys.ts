/**
 * Physical guitars: acoustic (steel-string flat-top, pick), electric (solid body, magnetic pickups, tube amp,
 * 12" speaker) and bass (4-string, fingers, pickups → DI). Voice: physical/guitar.ts.
 *
 * Design values; sources (detailed citations in the physical/guitar.ts header):
 *  - String sets (diameter inches → m, tension N; rough values of common sets, all estimates):
 *    acoustic 012–053 (E4 .012 104 N, B3 .016 99 N, G3 .024w 130 N, D3 .032w 132 N, A2 .042w 131 N, E2 .053w 100 N),
 *    electric 010–046 (E4 .010 72 N, B3 .013 68 N, G3 .017 74 N, D3 .026w 82 N, A2 .036w 87 N, E2 .046w 78 N),
 *    bass 045–105 (G2 .045 178 N, D2 .065 205 N, A1 .085 209 N, E1 .105 182 N).
 *    The core diameter of a wound string is about 0.4× the outer diameter (estimate) — stiffness B is computed from the core. For bass, that B is multiplied by 0.5
 *    (the thick-core ratio is uncertain, and at 0.42× the 10th harmonic of E1 is +90 cents, too piano-like — estimate).
 *  - Scale: acoustic 645 mm, electric 648 mm, bass 864 mm (34"). Steel E = 200 GPa.
 *  - Pluck point (from the bridge): acoustic 120 mm (toward the soundhole edge), electric 100 mm (between the two pickups), bass 110 mm
 *    (between the two pickups, finger) — estimate.
 *  - Ring: fundamental T60 acoustic 6 s, electric 9 s, bass 8 s (at the reference frequency; a solid body drains less energy into the body
 *    and rings longer), high T60 is longer on plain strings than on wound ones — design values set by ear.
 *  - Acoustic body modes [Hz, Q, size]: A0 102 (air Helmholtz), T(1,1) 196 (top), back (1,1) 235 (opposite sign),
 *    T(2,1) 385, T(1,2) 460, T(3,1) 560 — rough positions for a dreadnought-class steel-string guitar (Fletcher & Rossing ch. 9;
 *    two-oscillator picture of Christensen & Vistisen 1980; values are estimates, to be verified). 260 Hz–5 kHz are dense modes from a fixed seed,
 *    sizes falling as (f/600)^−0.7 (at high frequency the top's mass sets the bridge mobility; slope is an estimate).
 *  - Electric pickups: neck 160 mm, bridge 40 mm, default is half of each (middle switch). Coil 3 H, 7.5 kΩ, 650 pF, load
 *    110 kΩ (two 250 kΩ volume/tone pots ∥ amp 1 MΩ) → resonance ≈ 3.6 kHz. Bass neck 150 mm, bridge 45 mm, 3.5 H, 8 kΩ, 600 pF.
 *  - Amp: at drive 0 the first tube stage input is small, so even at the first peak of velocity 0.8 the 2nd harmonic ≈ 1% → clean (computed from the static curve).
 *    drive 1 is +64 dB over both stages (electric) / +46 dB (bass). Speaker: sealed 12", 100 Hz Qtc 1.0, cone 4.5 kHz.
 *  - Slap/pop (bass): strike point 250 mm from the bridge (end of the neck, over the last frets), thumb effective mass 25 g, thumb speed at velocity 1
 *    4 m/s, Hunt–Crossley flesh contact K = 6.3·10⁵ N/m^1.5 (≈ 20 N at 1 mm), α 1.5, λ 0.6 s/m; pop pulls 8 mm at velocity 1
 *    and releases in 0.08 ms; the setup then is guitar.buzz 0.8 (low action). All estimates.
 *  - No numbers measured from recordings are used.
 */
import type { InstrumentModel, ModelSpec, ParamMeta } from "../types.js";
import { guitarVoice, type GString, type GuitarCfg } from "../physical/guitar.js";
import { denseModes, type Mode } from "../physical/dsp.js";

const IN = 0.0254;
const str = (open: number, outerIn: number, T: number, wound: boolean): GString => ({
  open,
  outer: outerIn * IN,
  core: (wound ? 0.42 * outerIn : outerIn) * IN,
  T,
  wound,
});

const ACOUSTIC_STRINGS = [str(40, 0.053, 100, true), str(45, 0.042, 131, true), str(50, 0.032, 132, true), str(55, 0.024, 130, true), str(59, 0.016, 99, false), str(64, 0.012, 104, false)];
const ELECTRIC_STRINGS = [str(40, 0.046, 78, true), str(45, 0.036, 87, true), str(50, 0.026, 82, true), str(55, 0.017, 74, false), str(59, 0.013, 68, false), str(64, 0.01, 72, false)];
const BASS_STRINGS = [str(28, 0.105, 182, true), str(33, 0.085, 209, true), str(38, 0.065, 205, true), str(43, 0.045, 178, true)];

/**
 * dreadnought-like steel-string body: low modes (estimate) + dense modes from a fixed seed. The dense modes' sizes fall as
 * (f/600)^−0.7 (the top's mass takes over the bridge mobility at high frequency; slope is an estimate) — part of the body,
 * not an output filter.
 */
function acousticBody(body: number, direct: number): NonNullable<GuitarCfg["body"]> {
  const low: [number, number, number][] = [
    [102, 18, 1.0], // A0: air (Helmholtz)
    [196, 16, 0.85], // T(1,1): top
    [235, 30, -0.2], // back (1,1)
    [385, 35, 0.5], // T(2,1): cross dipole
    [460, 35, 0.4], // T(1,2): long dipole
    [560, 40, 0.4], // T(3,1)
  ];
  const modes: Mode[] = low.map(([f, q, g]) => ({ f, q, g: g * body }));
  const dense = denseModes(29, 260, 5000, 40, 25, 50, 0.35 * body).map((m) => ({ ...m, g: m.g * Math.pow(m.f / 600, -0.7) }));
  return { modes: modes.concat(dense), direct, irSec: 0.3 };
}

const META_COMMON = {
  pluckD: { min: 0.02, max: 0.3, step: 0.005, effect: "pluck point from the bridge, m: smaller = thinner, twangier; larger = rounder (β = d/L also grows up the neck)" },
  t60: { min: 1, max: 20, step: 0.5, effect: "ring of the fundamental at the reference pitch, s" },
  t60Hi: { min: 0.1, max: 3, step: 0.05, effect: "ring of the highs on plain strings, s (wound strings get t60Hi × woundHi)" },
  woundHi: { min: 0.1, max: 1, step: 0.05, effect: "wound strings' highs ring re. plain strings (lower = duller wound strings)" },
  fastRatio: { min: 0.1, max: 1, step: 0.05, effect: "ring of the vertical polarisation re. the horizontal (first stage of the two-stage decay)" },
  pick: { min: 0, max: 1, step: 0.05, effect: "default guitar.pick: 0 finger (soft, round) … 1 hard pick (bright edge, tick)" },
  slipPick: { min: 0.03, max: 0.5, step: 0.01, effect: "release time off the pick edge, ms: shorter = brighter" },
  slipFinger: { min: 0.3, max: 3, step: 0.05, effect: "release time off a fingertip, ms: longer = darker, rounder" },
  tick: { min: 0, max: 1, step: 0.01, effect: "strike tick of a hard pick re. the pluck (attack click from the contact itself)" },
  sharp: { min: 0, max: 30, step: 0.5, effect: "cents a hard pluck starts sharp (tension modulation)" },
  stiff: { min: 0, max: 3, step: 0.05, effect: "× string stiffness B (inharmonicity: metallic, piano-like upper partials)" },
  maxT: { min: 1, max: 15, step: 0.5, effect: "longest ring rendered, s (render time)" },
  action: { min: 0.3, max: 3, step: 0.05, effect: "× string height over the frets (action, nut slot, relief): lower = buzzes against the frets sooner when played hard" },
  swing: { min: 0.3, max: 3, step: 0.05, effect: "× how far the string swings toward the frets at velocity 1 (more = buzzes sooner)" },
} satisfies Record<string, ParamMeta>;

function spec(name: string, voice: ModelSpec["physical"]): ModelSpec {
  return {
    name,
    family: "plucked",
    piece: name, // guitar add-ons are limited to the guitars through `pieces`
    mono: false,
    source: () => ({ ratio: [1], db: [0] }),
    phase: { rule: "random", align: () => 0 },
    physical: voice,
    addons: [], // fretted strings: no vibrato unless the score asks for one
    techniques: {
      // the voice plays these itself (fretting-hand damping, strokes, harder pick, the touched node)
      staccato: { remove: ["release"] },
      choke: { remove: ["release"] },
      tremolo: { remove: ["tremolo"] },
      accent: { remove: ["accent"] },
      marcato: { remove: ["accent"] },
      harmonics: { remove: ["harmonics"] },
    },
  };
}

const common = (p: Record<string, number>) => ({
  pluckD: p.pluckD,
  pluckJit: 0.06,
  E: 2e11,
  stiff: p.stiff,
  t60: p.t60,
  t60HiPlain: p.t60Hi,
  t60HiWound: p.t60Hi * p.woundHi,
  fastRatio: p.fastRatio,
  pick: p.pick,
  slipPick: p.slipPick * 1e-3,
  slipFinger: p.slipFinger * 1e-3,
  tick: p.tick,
  sharp: p.sharp,
  maxT: p.maxT,
  velExp: 1.3,
  damp: 0.06,
  palmLo: 18,
  palmHi: 60,
  tremRate: 14,
  stopDb: 70,
  detune: 0.5,
});

// ---------------------------------------------------------------------------
// acoustic
// ---------------------------------------------------------------------------
const ACOUSTIC = { action: 1, swing: 1, pluckD: 0.12, t60: 6, t60Hi: 1.0, woundHi: 0.45, fastRatio: 0.35, pick: 0.7, slipPick: 0.18, slipFinger: 1.4, tick: 0.25, sharp: 6, stiff: 1, maxT: 7, body: 1, direct: 0.12, mixSlow: 0.45 };
type AcP = typeof ACOUSTIC & Record<string, number>;
const acoustic: InstrumentModel<AcP> = {
  name: "acoustic_guitar",
  family: "plucked",
  params: ACOUSTIC as AcP,
  meta: {
    ...META_COMMON,
    body: { min: 0, max: 2, step: 0.05, effect: "body mode strength (A0, top, back, plate modes; woodier)" },
    direct: { min: 0, max: 1, step: 0.05, effect: "broadband share of the body response (thinner, more string)" },
    mixSlow: { min: 0, max: 1.5, step: 0.05, effect: "horizontal polarisation's share at the bridge (the long tail)" },
  },
  build: (p) =>
    spec(
      "acoustic_guitar",
      guitarVoice(
        {
          ...common(p),
          scale: 0.645,
          strings: ACOUSTIC_STRINGS,
          t60Ref: 110,
          pitchExp: 0.55,
          t60Max: 9,
          hiHz: 3000,
          splitSlow: 0.6,
          mixSlow: p.mixSlow,
          body: acousticBody(p.body, p.direct),
          frets: { action: [2.4e-3 * p.action, 1.8e-3 * p.action], nut: 0.35e-3 * p.action, relief: 0.25e-3 * p.action, yMax: 2.5e-3 * p.swing, e: 1, contact: 0.07e-3, count: 20 },
        },
        `ac|${p.body}|${p.direct}`,
      ),
    ),
};

// ---------------------------------------------------------------------------
// electric
// ---------------------------------------------------------------------------
const ELECTRIC = { action: 1, swing: 1, pluckD: 0.1, t60: 9, t60Hi: 1.4, woundHi: 0.5, fastRatio: 0.65, pick: 0.8, slipPick: 0.15, slipFinger: 1.3, tick: 0.25, sharp: 5, stiff: 1, maxT: 9, neck: 0.16, bridge: 0.04, senseH: 0.5, coilL: 3, coilC: 650, gain0: 0.15, driveDb: 64, cabHz: 100, coneHz: 4500 };
type ElP = typeof ELECTRIC & Record<string, number>;
const electric: InstrumentModel<ElP> = {
  name: "electric_guitar",
  family: "plucked",
  params: ELECTRIC as ElP,
  meta: {
    ...META_COMMON,
    neck: { min: 0.08, max: 0.3, step: 0.005, effect: "neck pickup distance from the bridge, m (further = rounder, fuller)" },
    bridge: { min: 0.02, max: 0.08, step: 0.002, effect: "bridge pickup distance from the bridge, m (closer = thinner, brighter, quieter lows)" },
    senseH: { min: 0, max: 1, step: 0.05, effect: "how much the pickup reads the polarisation parallel to the body" },
    coilL: { min: 1, max: 6, step: 0.1, effect: "pickup coil inductance, H: more = lower, stronger resonance (darker, hotter)" },
    coilC: { min: 100, max: 2000, step: 10, effect: "load capacitance (coil + cable), pF: more = lower resonance (longer cable = darker)" },
    gain0: { min: 0.05, max: 1, step: 0.01, effect: "first tube stage input at drive 0 (higher = a warmer, slightly breaking clean)" },
    driveDb: { min: 10, max: 70, step: 1, effect: "extra gain of the two tube stages at guitar.drive 1, dB" },
    cabHz: { min: 50, max: 200, step: 1, effect: "speaker low resonance in the closed cab, Hz" },
    coneHz: { min: 2000, max: 8000, step: 50, effect: "speaker cone roll-off, Hz" },
  },
  build: (p) =>
    spec(
      "electric_guitar",
      guitarVoice(
        {
          ...common(p),
          scale: 0.648,
          strings: ELECTRIC_STRINGS,
          t60Ref: 110,
          pitchExp: 0.5,
          t60Max: 12,
          hiHz: 3000,
          splitSlow: 0.5,
          mixSlow: 0.5,
          pickups: { neck: p.neck, bridge: p.bridge, blend: 0.5, senseH: p.senseH },
          coil: { L: p.coilL, R: 7500, C: p.coilC * 1e-12, Rl: 110e3 },
          amp: { drive: 0, kIn: 0.5, gain0: p.gain0, db1: 0.62 * p.driveDb, db2: 0.38 * p.driveDb, bias1: 0.3, bias2: 0.2, uRef: 0.08 },
          cab: { fs: p.cabHz, qs: 1.0, fc: p.coneHz, qc: 0.7 },
          frets: { action: [1.7e-3 * p.action, 1.4e-3 * p.action], nut: 0.3e-3 * p.action, relief: 0.2e-3 * p.action, yMax: 2.2e-3 * p.swing, e: 1, contact: 0.07e-3, count: 22 },
        },
        "el",
      ),
    ),
};

// ---------------------------------------------------------------------------
// bass
// ---------------------------------------------------------------------------
const BASS = { slapX: 0.25, thumbG: 25, thumbV: 4, popMm: 8, action: 1, swing: 1, pluckD: 0.11, t60: 8, t60Hi: 0.8, woundHi: 0.45, fastRatio: 0.6, pick: 0, slipPick: 0.2, slipFinger: 1.6, tick: 0.2, sharp: 8, stiff: 0.5, maxT: 8, neck: 0.15, bridge: 0.045, senseH: 0.5, coilL: 3.5, coilC: 600, gain0: 0.12, driveDb: 46 };
type BaP = typeof BASS & Record<string, number>;
const bass: InstrumentModel<BaP> = {
  name: "bass_guitar",
  family: "plucked",
  params: BASS as BaP,
  meta: {
    ...META_COMMON,
    neck: electric.meta.neck,
    bridge: electric.meta.bridge,
    senseH: electric.meta.senseH,
    coilL: electric.meta.coilL,
    coilC: electric.meta.coilC,
    gain0: { min: 0.05, max: 1, step: 0.01, effect: "DI preamp input at drive 0" },
    driveDb: { min: 10, max: 60, step: 1, effect: "extra preamp gain at guitar.drive 1, dB" },
    slapX: { min: 0.1, max: 0.4, step: 0.005, effect: "where the thumb slaps / the finger pops, m from the bridge (≈ end of the neck)" },
    thumbG: { min: 3, max: 40, step: 1, effect: "effective thumb mass in a slap, g (heavier = more thump, longer contact)" },
    thumbV: { min: 0.5, max: 6, step: 0.1, effect: "thumb speed of a velocity-1 slap, m/s (faster = deeper into the frets)" },
    popMm: { min: 1, max: 12, step: 0.5, effect: "how far a velocity-1 pop pulls the string off the fretboard, mm" },
  },
  build: (p) =>
    spec(
      "bass_guitar",
      guitarVoice(
        {
          ...common(p),
          scale: 0.864,
          strings: BASS_STRINGS,
          t60Ref: 55,
          pitchExp: 0.4,
          t60Max: 10,
          hiHz: 2000,
          splitSlow: 0.5,
          mixSlow: 0.5,
          pickups: { neck: p.neck, bridge: p.bridge, blend: 0.5, senseH: p.senseH },
          coil: { L: p.coilL, R: 8000, C: p.coilC * 1e-12, Rl: 110e3 },
          amp: { drive: 0, kIn: 0.5, gain0: p.gain0, db1: 0.6 * p.driveDb, db2: 0.4 * p.driveDb, bias1: 0.25, bias2: 0.15, uRef: 0.06 },
          frets: { action: [2.4e-3 * p.action, 2.0e-3 * p.action], nut: 0.5e-3 * p.action, relief: 0.35e-3 * p.action, yMax: 5e-3 * p.swing, e: 1, contact: 0.07e-3, count: 21 },
          slap: { x: p.slapX, thumbM: p.thumbG * 1e-3, thumbV: p.thumbV, K: 6.3e5, alpha: 1.5, lambda: 0.6, hold: 0.012, popY: p.popMm * 1e-3, popSlip: 0.08e-3, split: 0.15, buzz: 0.8 },
        },
        "ba",
      ),
    ),
};

export const GUITAR_PHYS_MODELS: Record<string, InstrumentModel<any>> = { acoustic_guitar: acoustic, electric_guitar: electric, bass_guitar: bass };
