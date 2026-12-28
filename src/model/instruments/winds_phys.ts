/**
 * PREVIEW: clarinet as a physically structured model (reed, mouthpiece, bore, register hole, tone-hole lattice, bell). Not registered in index.ts:
 * the additive clarinet in winds.ts stays until the user has listened.
 *
 * Design values; sources: see physical/reed.ts. The ranges of blowing pressure γ and ζ are design values chosen from the
 * dimensionless analysis of the reed model (oscillation threshold ≈ γ 1/3, reed starts closing ≈ 1/2, extinction ≈ 1;
 * Dalmont, Gilbert & Ollivier, JASA 114, 2003; Kergomard-style notation). Bore/hole/bell sizes are typical values (estimate); the lattice cutoff arises from the tone-hole lattice
 * (Benade 1976; Keefe 1982).
 * Register boundaries: clarion uses the fingering a twelfth below (e.g. sounding A4 = D3 fingering + register key), altissimo from about sounding B5
 * (instrument practice; the exact boundary differs per fingering → design value). The rest are design values set by ear. No numbers measured from recordings are used.
 */
import type { InstrumentModel, ModelSpec, ParamMeta } from "../types.js";
import { FLUTE_PHYS_PREVIEW } from "./flute_phys.js";
import { OBOE_PHYS_PREVIEW } from "./oboe_phys.js";
import { TRUMPET_PHYS_PREVIEW, FRENCH_HORN_PHYS_PREVIEW, TROMBONE_PHYS_PREVIEW } from "./brass_phys.js";
import { clarinetVoice, type ReedPhys } from "../physical/reed.js";

interface ClarinetPhysParams extends ReedPhys {
  [k: string]: number;
}

const META: { [K in keyof ClarinetPhysParams]: ParamMeta } = {
  zetaP: { min: 0.1, max: 0.6, step: 0.01, effect: "reed opening/embouchure at pp: more = louder, brighter, easier to squeak" },
  zetaF: { min: 0.1, max: 0.7, step: 0.01, effect: "reed opening/embouchure at ff (relaxed lip)" },
  gammaP: { min: 0.3, max: 0.7, step: 0.01, effect: "breath pressure at pp (near the blowing threshold)" },
  gammaF: { min: 0.4, max: 1.0, step: 0.01, effect: "breath pressure at ff (above ≈0.5 the reed beats)" },
  reedHz: { min: 1200, max: 5000, step: 50, effect: "reed resonance: lower = darker, flatter" },
  reedQP: { min: 0.7, max: 8, step: 0.1, effect: "reed resonance sharpness at pp (light lip)" },
  reedQF: { min: 0.5, max: 8, step: 0.1, effect: "reed resonance sharpness at ff (firm lip damps it: lower = softer closing)" },
  layStart: { min: 0.3, max: 0.95, step: 0.01, effect: "where the reed starts rolling onto the lay: lower = softer closing, rounder ff" },
  mpLen: { min: 0.03, max: 0.09, step: 0.002, effect: "mouthpiece cavity length m" },
  mpTip: { min: 0.3, max: 1, step: 0.05, effect: "tip/baffle cross-section re. the bore: smaller = brighter, edgier" },
  mpChamber: { min: 1, max: 2, step: 0.05, effect: "chamber cross-section re. the bore: bigger = darker, rounder" },
  mpVol: { min: 0, max: 2e-5, step: 2e-7, effect: "reed swept volume m³ (compliance at the reed): more = rounder highs" },
  radius: { min: 0.006, max: 0.009, step: 0.0001, effect: "bore radius m" },
  wall: { min: 0.3, max: 3, step: 0.05, effect: "bore wall losses (× textbook)" },
  holeR: { min: 0.003, max: 0.007, step: 0.0001, effect: "tone-hole radius near the bell m" },
  chimney: { min: 0.002, max: 0.01, step: 0.0005, effect: "tone-hole chimney near the bell m" },
  holeRTop: { min: 0.002, max: 0.006, step: 0.0001, effect: "tone-hole radius on the upper joint m" },
  chimneyTop: { min: 0.002, max: 0.01, step: 0.0005, effect: "tone-hole chimney on the upper joint m" },
  holes: { min: 0, max: 8, step: 1, effect: "open holes modelled below the fingering (lattice size)" },
  altHoles: { min: 0, max: 8, step: 1, effect: "open holes below the vents in altissimo fingerings" },
  bellStep: { min: 0.02, max: 0.08, step: 0.002, effect: "length of each of the bell's 3 steps m" },
  bellMouth: { min: 0.015, max: 0.04, step: 0.001, effect: "bell mouth radius m" },
  vent: { min: 0.3, max: 2.8, step: 0.05, effect: "register vent size (× 1st resonance)" },
  ventLoss: { min: 0, max: 5, step: 0.05, effect: "register vent loss" },
  clarion: { min: 64, max: 74, step: 1, effect: "midi where the twelfth (clarion) register starts" },
  altissimo: { min: 80, max: 90, step: 1, effect: "midi where the altissimo (5th resonance) starts" },
  top: { min: 86, max: 97, step: 1, effect: "midi where the top notes (7th resonance) start" },
  vt: { min: 0, max: 120, step: 1, effect: "vocal-tract resonance strength in the altissimo: more = top notes speak more surely" },
  vtQ: { min: 2, max: 30, step: 0.5, effect: "vocal-tract resonance sharpness" },
  vtFrom: { min: 80, max: 97, step: 1, effect: "midi where the player starts tuning the vocal tract" },
  lift: { min: 0, max: 0.15, step: 0.005, effect: "extra breath per register step" },
  noise: { min: 0, max: 0.2, step: 0.005, effect: "turbulence riding on the air flow" },
  attack: { min: 0.005, max: 0.15, step: 0.005, effect: "breath ramp at the note start, s" },
  release: { min: 0.01, max: 0.2, step: 0.005, effect: "breath ramp after key-up, s" },
  bite: { min: 0, max: 1, step: 0.05, effect: "tongue-release push at the start" },
  biteTau: { min: 0.005, max: 0.1, step: 0.005, effect: "how long the push lasts, s" },
};

const CLARINET: ClarinetPhysParams = {
  zetaP: 0.25,
  zetaF: 0.45,
  gammaP: 0.44,
  gammaF: 0.9,
  reedHz: 2500,
  reedQP: 2.5,
  reedQF: 1.2,
  layStart: 0.6,
  mpLen: 0.012,
  mpTip: 1,
  mpChamber: 1,
  mpVol: 6e-6,
  radius: 0.0075,
  wall: 1,
  holeR: 0.004,
  chimney: 0.005,
  holeRTop: 0.004,
  chimneyTop: 0.005,
  holes: 5,
  altHoles: 5,
  bellStep: 0.04,
  bellMouth: 0.03,
  vent: 1,
  ventLoss: 3,
  clarion: 70,
  altissimo: 85,
  top: 92,
  vt: 60,
  vtQ: 25,
  vtFrom: 85,
  lift: 0.06,
  noise: 0.04,
  attack: 0.012,
  release: 0.04,
  bite: 0.6,
  biteTau: 0.04,
};

function build(p: ClarinetPhysParams): ModelSpec {
  return {
    name: "clarinet",
    family: "single_reed",
    mono: true,
    source: () => ({ ratio: [1], db: [0] }),
    phase: { rule: "random", align: () => 0 },
    physical: clarinetVoice(p),
    onsetLead: true,
    // the throat and break notes, and B5–C6, take 0.2–0.4 s to speak (C6 hardly speaks) at the very softest breath
    softest: { 70: 0.13, 71: 0.13, 72: 0.13, 73: 0.08, 74: 0.13, 75: 0.08, 76: 0.1, 83: 0.1, 84: 0.2 },
    addons: [
      // classical clarinet: no vibrato by default; a slow small drift only
      // ampDb drives the breath pressure (gainAt): a player's breath is never perfectly steady
      { id: "fluctuation", params: { cents: 1.2, ampDb: 0.3, specDb: 0, rate: 2.5 } },
    ],
    techniques: {
      // the voice plays these itself (breath pulses, bite, embouchure)
      tremolo: { remove: ["tremolo"] },
      staccato: {},
      sul_ponticello: {},
      harmonics: {},
      // the voice plays accents itself (breath swell in h, harder tongue push): the generic "accent" add-on's gain would
      // multiply the breath pressure (gainAt) by 1.6–2× and press the reed shut, so accented notes started 0.1–0.5 s late
      accent: { remove: ["accent"] },
      marcato: { remove: ["accent"] },
    },
  };
}

export const CLARINET_PHYS_PREVIEW: InstrumentModel<ClarinetPhysParams> = {
  name: "clarinet",
  family: "single_reed",
  params: CLARINET,
  meta: META,
  build,
};

/** physical winds registered in the model style (replace the additive ones as they are finished) */
export const WIND_PHYS_MODELS: Record<string, InstrumentModel<any>> = { clarinet: CLARINET_PHYS_PREVIEW, flute: FLUTE_PHYS_PREVIEW, oboe: OBOE_PHYS_PREVIEW, trumpet: TRUMPET_PHYS_PREVIEW, french_horn: FRENCH_HORN_PHYS_PREVIEW, trombone: TROMBONE_PHYS_PREVIEW };
