/**
 * Physical piano (hammer → dispersive coupled waveguide strings → commuted soundboard).
 * Overrides the additive piano in instruments/strings.ts.
 *
 * Design values; sources: see physical/piano.ts (Chaigne & Askenfelt, JASA 95, 1994; Askenfelt & Jansson 1990;
 * Van Duyne & Smith, ICMC 1994; Rauhala & Välimäki, IEEE SPL 13, 2006; Weinreich, JASA 62, 1977;
 * Smith & Van Duyne, ICMC 1995; Bank et al., EURASIP JASP 2003; Fletcher, JASA 36, 1964).
 * The size of B (bMid·trebleRise) reuses the values of docs/research/plucked.md K4 and the additive piano.
 * Hammer mass/exponent, string tension, losses, damper times and soundboard values are design values set by ear (to be verified). No numbers measured from recordings are used.
 */
import type { InstrumentModel, ModelSpec, ParamMeta } from "../types.js";
import { pianoVoice, type PianoPhys } from "../physical/piano.js";

interface Params extends PianoPhys {
  [k: string]: number;
}

const META: { [K in keyof Params]: ParamMeta } = {
  bMid: { min: 0, max: 0.002, step: 0.00005, effect: "string stiffness at middle C: more = more stretched, metallic partials" },
  trebleRise: { min: 0, max: 2, step: 0.05, effect: "how fast stiffness grows toward the treble" },
  bassRise: { min: 0, max: 1.5, step: 0.05, effect: "how fast stiffness grows toward the low bass" },
  strike: { min: 0.05, max: 0.25, step: 0.005, effect: "hammer point along the string: lower = brighter, thinner" },
  tension: { min: 300, max: 1200, step: 10, effect: "string tension N: higher = stiffer string under the hammer, shorter contact" },
  vLo: { min: 0.2, max: 2, step: 0.05, effect: "hammer speed at the softest velocity, m/s" },
  vHi: { min: 2, max: 8, step: 0.1, effect: "hammer speed at the hardest velocity, m/s (dynamic range)" },
  tcBass: { min: 1, max: 8, step: 0.1, effect: "mf hammer contact time in the low bass, ms: longer = rounder bass" },
  tcTop: { min: 0.2, max: 2, step: 0.05, effect: "mf hammer contact time at the top, ms" },
  pBass: { min: 1.5, max: 4, step: 0.05, effect: "felt nonlinearity in the bass: more = brightness grows more with force" },
  pTop: { min: 1.5, max: 4, step: 0.05, effect: "felt nonlinearity at the top" },
  mBass: { min: 3, max: 15, step: 0.1, effect: "hammer mass in the bass, g" },
  mTop: { min: 2, max: 10, step: 0.1, effect: "hammer mass at the top, g" },
  mShare: { min: 0, max: 5, step: 0.1, effect: "treble hammer shared by the three strings: lower = longer contact, the fundamentals around B5 vanish" },
  t60: { min: 2, max: 40, step: 0.5, effect: "after-sound T60 of the fundamental at middle C, s" },
  t60Exp: { min: 0.2, max: 1.2, step: 0.05, effect: "how much faster high keys decay" },
  hiLoss: { min: 0, max: 4, step: 0.05, effect: "extra decay of high partials (1/s at 1 kHz, ∝ f²): more = mellows faster" },
  prompt: { min: 0, max: 10, step: 0.1, effect: "prompt-sound (first, fast decay) strength: in-phase unison loss × after-sound rate" },
  unison: { min: 0, max: 6, step: 0.1, effect: "unison mistuning spread, cents: more = more beating / honky-tonk" },
  damperBass: { min: 0.05, max: 2, step: 0.01, effect: "damper T60 in the bass, s" },
  damperTop: { min: 0.03, max: 1, step: 0.01, effect: "damper T60 at the top damped key, s" },
  noDamper: { min: 80, max: 109, step: 1, effect: "first key without a damper (midi)" },
  board: { min: 0, max: 3, step: 0.05, effect: "soundboard ring in the strike: more = woodier, more resonant" },
  boardSpacing: { min: 8, max: 80, step: 1, effect: "soundboard mode spacing Hz: smaller = denser, smoother" },
  knock: { min: 0, max: 1, step: 0.01, effect: "direct hammer knock through the board" },
  phantom: { min: 0, max: 1, step: 0.01, effect: "phantom partials in bass/tenor (longitudinal motion): more = grander, metallic ff bass" },
  longRatio: { min: 6, max: 30, step: 0.5, effect: "longitudinal mode / f0: where the phantoms are strongest" },
  radLow: { min: 20, max: 200, step: 1, effect: "soundboard low radiation corner Hz: higher = thinner bass fundamentals" },
  radTop: { min: 3000, max: 16000, step: 100, effect: "top roll-off Hz" },
  stopDb: { min: 40, max: 100, step: 1, effect: "stop rendering this many dB under the peak (speed)" },
  seed: { min: 1, max: 999, step: 1, effect: "which soundboard (mode layout)" },
};

const PIANO: Params = {
  bMid: 3.5e-4,
  trebleRise: 1.45,
  bassRise: 0.6,
  strike: 0.12,
  tension: 750,
  vLo: 0.8,
  vHi: 4.5,
  tcBass: 3,
  tcTop: 0.35,
  pBass: 2.3,
  pTop: 3.0,
  mBass: 9,
  mTop: 4,
  mShare: 3,
  t60: 20,
  t60Exp: 0.6,
  hiLoss: 0.18,
  prompt: 2.3,
  unison: 1.5,
  damperBass: 0.6,
  damperTop: 0.12,
  noDamper: 90,
  board: 0.8,
  boardSpacing: 22,
  knock: 0.1,
  phantom: 0.06,
  longRatio: 14,
  radLow: 70,
  radTop: 9000,
  stopDb: 70,
  seed: 7,
};

const piano: InstrumentModel<Params> = {
  name: "piano",
  family: "struck_string",
  params: PIANO,
  meta: META,
  build: (p) => {
    const spec: ModelSpec = {
      name: "piano",
      family: "struck_string",
      mono: false,
      source: () => ({ ratio: [1], db: [0] }),
      phase: { rule: "random", align: () => 0 },
      physical: pianoVoice(p),
      addons: [],
      techniques: {
        // the voice plays these itself (damper, hammer, strike point); only pitch add-ons (trill) are kept
        staccato: { remove: ["release", "vibrato"] },
        choke: { remove: ["release"] },
        accent: { remove: ["accent"] },
        marcato: { remove: ["accent"] },
        tremolo: { remove: ["tremolo"] },
        sul_ponticello: { remove: ["sul_ponticello"] },
        harmonics: { remove: ["harmonics"] },
      },
    };
    return spec;
  },
};

export const PIANO_PHYS_MODELS: Record<string, InstrumentModel<any>> = { piano };
