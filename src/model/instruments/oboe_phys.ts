/**
 * PREVIEW: oboe as a physically structured model (double reed + staple, conical bore, octave vents, tone-hole
 * lattice, bell). Not registered: the additive oboe in winds.ts stays until the user has listened.
 *
 * Design values; sources: see physical/doublereed.ts. The γ·ζ ranges are design values chosen from the dimensionless analysis of the quasi-static reed model
 * (Dalmont, Gilbert & Ollivier, JASA 114, 2003). Bore/hole/bell sizes are typical values (estimate). Vibrato is a design value following oboe
 * playing practice (breath pressure + a little pitch wobble). No numbers measured from recordings are used.
 */
import type { InstrumentModel, ModelSpec, ParamMeta } from "../types.js";
import { oboeVoice, type OboePhys } from "../physical/doublereed.js";

interface OboePhysParams extends OboePhys {
  vibDepth: number;
  vibRate: number;
  vibAmp: number;
  [k: string]: number;
}

const META: { [K in keyof OboePhysParams]: ParamMeta } = {
  zetaP: { min: 0.05, max: 0.6, step: 0.01, effect: "reed opening/embouchure at pp: more = louder, brighter" },
  zetaF: { min: 0.05, max: 0.8, step: 0.01, effect: "reed opening/embouchure at ff" },
  zetaLow: { min: 1, max: 4, step: 0.05, effect: "embouchure for the bottom notes (× ζ at the lowest note)" },
  zetaLowTo: { min: 58, max: 70, step: 1, effect: "midi where the low-register embouchure is back to normal" },
  gammaP: { min: 0.2, max: 0.8, step: 0.01, effect: "breath pressure at pp (near the blowing threshold)" },
  gammaF: { min: 0.3, max: 1.2, step: 0.01, effect: "breath pressure at ff (the blades beat above ≈0.5)" },
  zetaUp: { min: 0.2, max: 1.5, step: 0.01, effect: "embouchure in the octave/top registers (× ζ): firmer = smaller" },
  gammaUpF: { min: 0.4, max: 1.2, step: 0.01, effect: "breath pressure at ff in the octave/top registers" },
  gammaOct: { min: 0, max: 0.6, step: 0.01, effect: "breath pressure rise per octave up (re. midi 70)" },
  reedHz: { min: 1000, max: 6000, step: 50, effect: "reed resonance: lower = darker" },
  reedQP: { min: 0.5, max: 8, step: 0.1, effect: "reed resonance sharpness at pp" },
  reedQF: { min: 0.5, max: 8, step: 0.1, effect: "reed resonance sharpness at ff (firmer lip = lower)" },
  layStart: { min: 0.3, max: 0.95, step: 0.01, effect: "where the blades start to meet: lower = softer closing, rounder ff" },
  psi: { min: 0, max: 40, step: 0.5, effect: "staple head loss: more = gentler flow, less buzz" },
  staple: { min: 0.0006, max: 0.002, step: 0.00005, effect: "staple narrow-end radius m" },
  coneEnd: { min: 0.005, max: 0.01, step: 0.0001, effect: "bore radius at the bell m" },
  reedVol: { min: 0.3, max: 3, step: 0.05, effect: "reed + staple volume re. the missing cone apex" },
  step: { min: 1.05, max: 1.4, step: 0.01, effect: "radius ratio between bore steps (smaller = smoother cone, slower)" },
  wall: { min: 0.3, max: 3, step: 0.05, effect: "bore wall losses (× textbook)" },
  holeR: { min: 0.001, max: 0.005, step: 0.0001, effect: "tone-hole radius near the bell m" },
  chimney: { min: 0.002, max: 0.01, step: 0.0005, effect: "tone-hole chimney near the bell m" },
  holeRTop: { min: 0.001, max: 0.004, step: 0.0001, effect: "tone-hole radius on the upper joint m" },
  chimneyTop: { min: 0.002, max: 0.01, step: 0.0005, effect: "tone-hole chimney on the upper joint m" },
  holes: { min: 0, max: 8, step: 1, effect: "open holes modelled below the fingering" },
  topHoles: { min: 0, max: 8, step: 1, effect: "open holes below the fingering in the top register" },
  bellStep: { min: 0.01, max: 0.05, step: 0.002, effect: "length of each of the bell's 3 steps m" },
  bellMouth: { min: 0.01, max: 0.03, step: 0.001, effect: "bell mouth radius m" },
  vent: { min: 0.3, max: 3, step: 0.05, effect: "octave vent size (× 1st resonance)" },
  ventLoss: { min: 0, max: 5, step: 0.05, effect: "octave vent loss" },
  octave: { min: 70, max: 78, step: 1, effect: "midi where the octave keys start" },
  third: { min: 84, max: 92, step: 1, effect: "midi where the top (3rd mode) fingerings start" },
  lift: { min: 0, max: 0.15, step: 0.005, effect: "extra breath per register step" },
  noise: { min: 0, max: 0.2, step: 0.005, effect: "turbulence riding on the air flow" },
  attack: { min: 0.005, max: 0.15, step: 0.005, effect: "breath ramp at the note start, s" },
  release: { min: 0.01, max: 0.2, step: 0.005, effect: "breath ramp after key-up, s" },
  bite: { min: 0, max: 1, step: 0.05, effect: "tongue-release push at the start" },
  biteTau: { min: 0.005, max: 0.1, step: 0.005, effect: "how long the push lasts, s" },
  vibDepth: { min: 0, max: 30, step: 1, effect: "vibrato pitch depth, cents" },
  vibRate: { min: 3, max: 7, step: 0.1, effect: "vibrato speed, Hz" },
  vibAmp: { min: 0, max: 3, step: 0.1, effect: "vibrato breath-pressure depth, dB" },
};

const OBOE: OboePhysParams = {
  zetaP: 0.9,
  zetaF: 1.5,
  zetaLow: 2.2,
  zetaLowTo: 62,
  gammaP: 0.5,
  gammaF: 0.52,
  gammaOct: 0.4,
  zetaUp: 0.55,
  gammaUpF: 0.55,
  reedHz: 3000,
  reedQP: 2.5,
  reedQF: 1.2,
  layStart: 0.5,
  psi: 0,
  staple: 0.0012,
  coneEnd: 0.0075,
  reedVol: 1,
  step: 1.15,
  wall: 1,
  holeR: 0.0028,
  chimney: 0.006,
  holeRTop: 0.002,
  chimneyTop: 0.006,
  holes: 6,
  topHoles: 6,
  bellStep: 0.032,
  bellMouth: 0.019,
  vent: 1,
  ventLoss: 3,
  octave: 74,
  third: 92,
  lift: 0.04,
  noise: 0.03,
  attack: 0.015,
  release: 0.04,
  bite: 0.5,
  biteTau: 0.03,
  vibDepth: 6,
  vibRate: 5.2,
  vibAmp: 0.7,
};

function build(p: OboePhysParams): ModelSpec {
  return {
    name: "oboe",
    family: "double_reed",
    mono: true,
    source: () => ({ ratio: [1], db: [0] }),
    phase: { rule: "random", align: () => 0 },
    physical: oboeVoice(p),
    onsetLead: true,
    softest: { 62: 0.1 }, // D4 does not speak at the very softest breath
    addons: [
      // oboists play with vibrato (breath pulsing with a little pitch): the gain drives the breath pressure
      { id: "vibrato", params: { depth: p.vibDepth, rate: p.vibRate, delay: 0.25, fade: 0.4, ampDb: p.vibAmp, jitter: 0.15 } },
      { id: "fluctuation", params: { cents: 1.5, ampDb: 0.3, specDb: 0, rate: 2.5 } },
    ],
    techniques: {
      tremolo: { remove: ["tremolo"] },
      staccato: {},
      sul_ponticello: {},
      harmonics: {},
      // the voice plays accents itself (breath swell in h, harder tongue push): the generic "accent" add-on's gain
      // would multiply the breath pressure (gainAt) and shut the reed, so accented high notes started late
      accent: { remove: ["accent"] },
      marcato: { remove: ["accent"] },
    },
  };
}

export const OBOE_PHYS_PREVIEW: InstrumentModel<OboePhysParams> = {
  name: "oboe",
  family: "double_reed",
  params: OBOE,
  meta: META,
  build,
};
