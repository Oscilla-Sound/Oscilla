/**
 * Physical plucked strings: harp and section pizzicato (waveguide string + modal body, physical/plucked.ts).
 * Overrides the additive harp / pizzicato in instruments/strings.ts.
 *
 * Design values; sources: see the physical/plucked.ts header (Jaffe & Smith 1983, CMJ; Karjalainen, Välimäki & Tolonen 1998, CMJ;
 * Le Carrou et al. 2007, JASA 121; Chadefaux et al. 2012, JASA 131). The body blend ranges of section pizzicato (cello→viola
 * midi 44–52, viola→violin 53–61) and β(midi) = 0.21·2^(0.45·(midi−55)/12) reuse the earlier design values of
 * docs/research/plucked.md. No numbers measured from recordings are used.
 */
import type { InstrumentModel, ModelSpec, ParamMeta } from "../types.js";
import { bowedBody, harpBody, harpCfg, physSpec, pizzCfg, pluckVoice, PIZZ_INFO, type PluckBody } from "../physical/plucked.js";

// ---------------------------------------------------------------------------
// harp
// ---------------------------------------------------------------------------
interface HarpParams {
  beta: number;
  t60: number;
  t60Hi: number;
  fastRatio: number;
  mixSlow: number;
  fingerP: number;
  fingerF: number;
  body: number;
  direct: number;
  sharp: number;
  maxT: number;
  [k: string]: number;
}
const HARP: HarpParams = { beta: 0.37, t60: 9, t60Hi: 0.7, fastRatio: 0.3, mixSlow: 0.6, fingerP: 800, fingerF: 7000, body: 1, direct: 0.2, sharp: 6, maxT: 12 };
const HARP_META: { [K in keyof HarpParams]: ParamMeta } = {
  beta: { min: 0.05, max: 0.5, step: 0.01, effect: "pluck point (fraction of the string): small = près de la table, twangy; 0.5 = middle, round" },
  t60: { min: 1, max: 20, step: 0.5, effect: "ring of the long (weakly coupled) polarisation at middle C, s" },
  t60Hi: { min: 0.1, max: 3, step: 0.05, effect: "ring of the highs (~3 kHz), s: lower = more nylon/gut-like, darker tail" },
  fastRatio: { min: 0.05, max: 1, step: 0.05, effect: "ring of the strongly coupled polarisation re. the long one (the first, louder stage)" },
  mixSlow: { min: 0, max: 1.5, step: 0.05, effect: "level of the long tail re. the first stage" },
  fingerP: { min: 300, max: 8000, step: 50, effect: "finger brightness at pp, Hz" },
  fingerF: { min: 500, max: 12000, step: 50, effect: "finger brightness at ff, Hz" },
  body: { min: 0, max: 2, step: 0.05, effect: "soundboard/soundbox resonance strength" },
  direct: { min: 0, max: 1, step: 0.05, effect: "unfiltered string in the output: more = thinner, rawer" },
  sharp: { min: 0, max: 20, step: 0.5, effect: "cents a hard pluck starts sharp (tension modulation)" },
  maxT: { min: 2, max: 20, step: 0.5, effect: "longest ring rendered, s (render time)" },
};
const harp: InstrumentModel<HarpParams> = {
  name: "harp",
  family: "plucked",
  params: HARP,
  meta: HARP_META,
  build: (p) =>
    physSpec(
      "harp",
      pluckVoice(
        harpCfg({
          beta: p.beta,
          t60: p.t60,
          t60Hi: p.t60Hi,
          fastRatio: p.fastRatio,
          mixSlow: p.mixSlow,
          fingerP: p.fingerP,
          fingerF: p.fingerF,
          sharp: p.sharp,
          maxT: p.maxT,
          bodies: [harpBody(p.body, p.direct)],
        }),
      ),
      false,
    ),
};

// ---------------------------------------------------------------------------
// pizzicato (section): cellos low, violas middle, violins high, bodies blended across the seams
// ---------------------------------------------------------------------------
interface PizzParams {
  beta: number;
  betaRise: number;
  t60: number;
  body: number;
  knock: number;
  players: number;
  detune: number;
  width: number;
  [k: string]: number;
}
const PIZZ_P: PizzParams = { beta: 0.21, betaRise: 0.45, t60: 1, body: 1, knock: 0.08, players: 3, detune: 5, width: 0.7 };
const PIZZ_META: { [K in keyof PizzParams]: ParamMeta } = {
  beta: { min: 0.1, max: 0.5, step: 0.01, effect: "pluck point at G3: small = near the bridge, thin; 0.5 = middle, hollow" },
  betaRise: { min: 0, max: 1, step: 0.05, effect: "how much the pluck point moves toward the middle for higher (shorter) stopped notes" },
  t60: { min: 0.3, max: 3, step: 0.05, effect: "ring length × (1 = cello 1.6 s, viola 1.1 s, violin 0.9 s at middle C)" },
  body: { min: 0, max: 2, step: 0.05, effect: "dense body mode strength (woodier, more uneven)" },
  knock: { min: 0, max: 0.4, step: 0.01, effect: "finger knock into the body at the pluck" },
  players: { min: 1, max: 6, step: 1, effect: "players per note" },
  detune: { min: 0, max: 15, step: 0.5, effect: "tuning spread between players, cents" },
  width: { min: 0, max: 1, step: 0.05, effect: "stereo spread" },
};
const smooth = (x: number, a: number, b: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** small extra modes [Hz, Q, gain] for the cello and viola body: G#2, E3 and F3 fell under the main body mode, which stood on their octave */
const PIZZ_PATCH: [number, number, number][][] = [
  [[105.4, 16, 0.435], [101, 16, -0.25], [207.8, 16, -0.08]],
  [[172, 12, 0.435], [160.1, 16, -0.25], [369.9, 16, -0.053]],
  [],
];
const pizzicato: InstrumentModel<PizzParams> = {
  name: "pizzicato",
  family: "plucked",
  params: PIZZ_P,
  meta: PIZZ_META,
  build(p) {
    const ens = Math.round(p.players) > 1 ? { players: Math.round(p.players), detuneCents: p.detune, spreadSec: 0.02, width: p.width } : undefined;
    const infos = [PIZZ_INFO.cello, PIZZ_INFO.viola, PIZZ_INFO.violin];
    const scales = [0.45, 0.85, 1];
    const proto = infos.map((info, i) => {
      const b = bowedBody(scales[i], info.seed, p.body, 3, 0.25, 1.7);
      return { ...b, modes: b.modes.concat(PIZZ_PATCH[i].map(([f, q, g]) => ({ f, q, g }))) };
    });
    const betaAt = (midi: number) => Math.min(0.42, p.beta * Math.pow(2, (p.betaRise * (midi - 55)) / 12));
    const cache = new Map<number, ModelSpec>();
    return (midi: number) => {
      const key = Math.round(midi);
      let s = cache.get(key);
      if (!s) {
        const a = smooth(key, 44, 52);
        const b = smooth(key, 53, 61);
        const w = [1 - a, a * (1 - b), b];
        // equal-power body blend; string properties follow the same weights
        const bodies: PluckBody[] = proto.map((bd, i) => ({ ...bd, w: Math.sqrt(w[i]) }));
        const mix = (f: (i: number) => number) => w.reduce((acc, wi, i) => acc + wi * f(i), 0);
        const info = {
          t60: mix((i) => infos[i].t60) * p.t60,
          pitchExp: 0.5,
          fingerP: mix((i) => infos[i].fingerP),
          fingerF: mix((i) => infos[i].fingerF),
          beta: betaAt(key),
          seed: 0,
        };
        s = physSpec("pizzicato", pluckVoice(pizzCfg(info, bodies, { betaAt, knock: p.knock })), false, ens);
        cache.set(key, s);
      }
      return s;
    };
  },
};

export const PLUCKED_PHYS_MODELS: Record<string, InstrumentModel<any>> = { harp, pizzicato };
