/**
 * Taepyeongso (태평소): Korean conical double-reed shawm, on the oboe's double-reed voice (physical/doublereed.ts) with
 * its own reed, bore, finger holes and flared metal bell.
 *
 * Design values; sources (no literature measuring this instrument's acoustics could be found — playing practice is a general description, all numbers are estimates):
 *  - Seo (서, double reed): a small double reed is fitted on the end of a metal tube (staple) and held deep in the mouth → the lips barely press the reed, so the reed
 *    resonance has little damping (high Q: reedQP 6, reedQF 4 — oboe 2.5/1.2) and the reed opens wide (large ζ). Hence a bright, loud,
 *    brass-like sound. Pitch is held mainly by breath and lip pressure (reed opening ζ × breath γ, using the dimensionless notation of
 *    Dalmont, Gilbert & Ollivier, JASA 114, 2003 as is).
 *  - Bore: wooden cone, flaring wider than the oboe (bell start radius 11 mm, staple 1.3 mm), lowest note C4 (estimate, to be verified).
 *  - Finger holes: 7 front + 1 back (thumb). Large holes (radius 3–3.5 mm) and thin walls (chimney 4 mm) — estimate. The second register is
 *    overblown with the breath (no octave key). The model's octave side hole (vent) is taken as half-opening the thumb hole (common practice for double-reed
 *    pipes; to be verified for the taepyeongso).
 *  - Dongpallang (동팔랑, metal bell): 5 steps, radius flaring as (k/5)^2.2 to a 50 mm mouth radius (a stepped approximation of a brass-bell-like flare;
 *    length and mouth are estimates). The large mouth radiates high notes well, so the sound is loud and bright (open-end reflection |R| ≈ 1 − (ka)²/2,
 *    Levine & Schwinger 1948).
 *  - Tuning: not an equal-tempered instrument, but a correction table (TPS_TUNE) measured by rendering this model keeps notes on the score pitch (not a recording).
 *  - Playing: a wide, late-starting vibrato (default 22 cents, 4.6 Hz, after 0.45 s); bent notes and sigimsae (시김새) via glide/pitch_bend.
 *    Turbulence follows dynamics via dsp.ts turbulence() (soft = smooth, loud = rough). No numbers measured from recordings are used.
 */
import type { InstrumentModel, ModelSpec, ParamMeta } from "../types.js";
import { oboeVoice, type OboePhys, type OboeTuning, type ReedShape } from "../physical/doublereed.js";

interface TpsParams extends OboePhys {
  vibDepth: number;
  vibRate: number;
  vibDelay: number;
  vibAmp: number;
  bellN: number;
  bellPow: number;
  boreLow: number;
  [k: string]: number;
}

/** pitch correction (cents) per semitone from C4 at h = 0, 0.5, 1; measured from this model itself */
export const TPS_TUNE: OboeTuning = {
  from: 60,
  p: [100.1, 127.9, 91.9, 83.2, 86.4, 78.6, 75.1, 85.2, 65.1, 72.1, 74.2, 80.2, 79.8, 71.7, 70.4, 78.2, 83.2, 61.7, 58.9, 70.2, 66.8, 74.4, 74.3, 84.5, 69.2, 83.1, 72.1],
  m: [109.4, 128.8, 98.5, 79.8, 90, 84.7, 92.9, 95.8, 68.7, 72.8, 80.1, 90.3, 87.4, 79.6, 75, 83.8, 89.1, 64, 61.2, 72.3, 70.1, 79.4, 80.1, 89.6, 74.3, 87.7, 76.4],
  f: [123.4, 141, 105.9, 84.4, 92.3, 90.8, 106, 106.7, 74.7, 75.8, 84.9, 98.2, 93.1, 86, 80.2, 114.2, 117.2, 66.8, 58.8, 74.8, 76.2, 85.2, 86, 94.7, 79.2, 104.4, 81],
};

/**
 * Fingering and blowing chart (sounding midi →): how many holes stay open below the note, and how the lips (× ζ) and the
 * breath (× γ) are set for it, as a player learns note by note. Design values. Without it the reed jumped to the octave on
 * F4–A4, F5 and F#5, went up to a semitone sharp on E5, and wavered between modes on C4–D4. Each entry was chosen among
 * settings whose neighbours also hold the note, at every dynamic.
 */
const CHART: ReedShape["chart"] = {
  60: { holes: 6, lip: 1.6, breath: 0.8 },
  61: { holes: 6, lip: 1.4, breath: 0.75 },
  62: { holes: 6, lip: 1.2, breath: 0.72 },
  63: { holes: 3, lip: 1.7, breath: 0.68 },
  64: { holes: 6, lip: 1, breath: 0.92 },
  65: { holes: 8, lip: 1.2, breath: 0.75 },
  66: { holes: 8, lip: 1.6, breath: 0.85 },
  67: { holes: 3, lip: 1.6, breath: 0.85 },
  68: { holes: 6, lip: 1.68, breath: 0.78 },
  69: { holes: 5, lip: 0.85, breath: 0.8 },
  71: { holes: 6, lip: 1, breath: 0.92 },
  72: { holes: 5, lip: 1.15, breath: 0.92 },
  75: { holes: 4, lip: 1, breath: 1 },
  76: { holes: 4, lip: 0.85, breath: 0.9 },
  77: { holes: 6, lip: 1, breath: 0.75 },
  78: { holes: 3, lip: 1.2, breath: 1 },
  80: { holes: 3, lip: 1.25, breath: 1.12 },
};

const META: { [K in keyof TpsParams]: ParamMeta } = {
  zetaP: { min: 0.1, max: 3, step: 0.01, effect: "reed opening at pp (the reed sits free in the mouth: large)" },
  zetaF: { min: 0.1, max: 3, step: 0.01, effect: "reed opening at ff" },
  zetaLow: { min: 1, max: 4, step: 0.05, effect: "embouchure for the bottom notes (× ζ at the lowest note)" },
  zetaLowTo: { min: 60, max: 75, step: 1, effect: "midi where the low-register embouchure is back to normal" },
  gammaP: { min: 0.2, max: 0.9, step: 0.01, effect: "breath pressure at pp" },
  gammaF: { min: 0.3, max: 1.2, step: 0.01, effect: "breath pressure at ff (blown hard: brash)" },
  zetaUp: { min: 0.2, max: 1.5, step: 0.01, effect: "reed opening in the overblown register (× ζ)" },
  gammaUpF: { min: 0.3, max: 1.2, step: 0.01, effect: "breath pressure at ff in the overblown register" },
  gammaOct: { min: 0, max: 0.8, step: 0.01, effect: "breath pressure rise per octave up" },
  reedHz: { min: 1000, max: 6000, step: 50, effect: "reed resonance" },
  reedQP: { min: 0.5, max: 12, step: 0.1, effect: "reed resonance sharpness at pp (little lip damping: high)" },
  reedQF: { min: 0.5, max: 12, step: 0.1, effect: "reed resonance sharpness at ff" },
  layStart: { min: 0.3, max: 0.95, step: 0.01, effect: "where the blades start to meet: lower = rounder ff" },
  psi: { min: 0, max: 40, step: 0.5, effect: "staple head loss" },
  staple: { min: 0.0006, max: 0.003, step: 0.00005, effect: "staple narrow-end radius m" },
  coneEnd: { min: 0.005, max: 0.02, step: 0.0002, effect: "bore radius where the bell starts m (wide cone)" },
  reedVol: { min: 0.3, max: 3, step: 0.05, effect: "reed + staple volume re. the missing cone apex" },
  step: { min: 1.05, max: 1.4, step: 0.01, effect: "radius ratio between bore steps" },
  wall: { min: 0.3, max: 3, step: 0.05, effect: "bore wall losses (× textbook)" },
  holeR: { min: 0.001, max: 0.006, step: 0.0001, effect: "finger-hole radius near the bell m" },
  chimney: { min: 0.002, max: 0.01, step: 0.0005, effect: "finger-hole chimney (wall) near the bell m" },
  holeRTop: { min: 0.001, max: 0.006, step: 0.0001, effect: "finger-hole radius at the top m" },
  chimneyTop: { min: 0.002, max: 0.01, step: 0.0005, effect: "finger-hole chimney at the top m" },
  holes: { min: 0, max: 8, step: 1, effect: "open holes modelled below the fingering" },
  topHoles: { min: 0, max: 8, step: 1, effect: "(unused: no third register)" },
  bellStep: { min: 0.01, max: 0.05, step: 0.002, effect: "length of each bell step m" },
  bellMouth: { min: 0.02, max: 0.08, step: 0.002, effect: "metal bell mouth radius m (bigger = louder, brighter)" },
  boreLow: { min: 52, max: 62, step: 1, effect: "the note whose half-wavelength the whole bore (to the bell mouth) is: the flared bell plays sharper than its length, so this sits below the lowest written note" },
  bellN: { min: 3, max: 8, step: 1, effect: "number of steps in the metal bell" },
  bellPow: { min: 1, max: 4, step: 0.1, effect: "how late the bell flares (higher = more trumpet-like)" },
  vent: { min: 0, max: 3, step: 0.05, effect: "half-open thumb hole in the overblown register (× 1st resonance)" },
  ventLoss: { min: 0, max: 5, step: 0.05, effect: "thumb-hole loss" },
  octave: { min: 68, max: 80, step: 1, effect: "midi where the overblown register starts" },
  third: { min: 90, max: 110, step: 1, effect: "(no third register)" },
  lift: { min: 0, max: 0.2, step: 0.005, effect: "extra breath in the overblown register" },
  noise: { min: 0, max: 0.2, step: 0.005, effect: "turbulence on the air flow (follows the dynamic)" },
  attack: { min: 0.005, max: 0.15, step: 0.005, effect: "breath ramp at the note start, s" },
  release: { min: 0.01, max: 0.2, step: 0.005, effect: "breath ramp after key-up, s" },
  bite: { min: 0, max: 1.5, step: 0.05, effect: "tongue-release push at the start" },
  biteTau: { min: 0.005, max: 0.1, step: 0.005, effect: "how long the push lasts, s" },
  vibDepth: { min: 0, max: 60, step: 1, effect: "default vibrato pitch depth, cents" },
  vibRate: { min: 2, max: 8, step: 0.1, effect: "default vibrato speed, Hz" },
  vibDelay: { min: 0, max: 1.5, step: 0.05, effect: "seconds before the default vibrato starts" },
  vibAmp: { min: 0, max: 4, step: 0.1, effect: "vibrato breath-pressure depth, dB" },
};

const TPS: TpsParams = {
  zetaP: 1.2,
  zetaF: 1.9,
  zetaLow: 1.6,
  zetaLowTo: 66,
  gammaP: 0.5,
  gammaF: 0.62,
  gammaOct: 0.35,
  zetaUp: 0.5,
  gammaUpF: 0.66,
  reedHz: 3200,
  reedQP: 6,
  reedQF: 4,
  layStart: 0.55,
  psi: 0,
  staple: 0.0013,
  coneEnd: 0.011,
  reedVol: 1,
  step: 1.15,
  wall: 1,
  holeR: 0.0035,
  chimney: 0.004,
  holeRTop: 0.003,
  chimneyTop: 0.004,
  holes: 6,
  topHoles: 6,
  bellStep: 0.022,
  bellMouth: 0.05,
  bellN: 5,
  bellPow: 2.2,
  boreLow: 57,
  vent: 2,
  ventLoss: 3,
  octave: 77,
  third: 99,
  lift: 0.06,
  noise: 0.05,
  attack: 0.012,
  release: 0.05,
  bite: 0.7,
  biteTau: 0.025,
  vibDepth: 22,
  vibRate: 4.6,
  vibDelay: 0.45,
  vibAmp: 1.2,
};

export function taepyeongsoSpec(p: TpsParams, tune: OboeTuning = TPS_TUNE): ModelSpec {
  return {
    name: "taepyeongso",
    family: "double_reed",
    mono: true,
    source: () => ({ ratio: [1], db: [0] }),
    phase: { rule: "random", align: () => 0 },
    physical: oboeVoice(p, tune, { lowest: p.boreLow, bellN: p.bellN, bellPow: p.bellPow, chart: CHART }),
    onsetLead: true,
    levelStep: 1, // the chart sets lips and breath note by note
    addons: [
      // a wide breath-and-lip vibrato that starts late on held notes (playing practice, estimate)
      { id: "vibrato", params: { depth: p.vibDepth, rate: p.vibRate, delay: p.vibDelay, fade: 0.5, ampDb: p.vibAmp, jitter: 0.2 } },
      { id: "fluctuation", params: { cents: 3, ampDb: 0.4, specDb: 0, rate: 2 } },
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

export const TAEPYEONGSO_PHYS: InstrumentModel<TpsParams> = {
  name: "taepyeongso",
  family: "double_reed",
  params: TPS,
  meta: META,
  build: (p) => taepyeongsoSpec(p),
};
