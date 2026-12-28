/**
 * Bowed strings as physical models: violin, cello, contrabass, string_section.
 * Replaces the additive versions in instruments/strings.ts (kept there for pizzicato / col legno twins).
 *
 * 설계값, 근거: physical/bowed.ts 참고. 활 위치 β는 연주 관행 범위(브리지에서 현 길이의 약 1/12–1/8,
 * Schelleng 1973 "The bowed string and the player", JASA 53), 몸통 크기 비율은 docs/research/bowed.md.
 * 나머지(속도·힘·손실·울림)는 귀로 맞추는 설계값. 녹음에서 잰 숫자는 쓰지 않는다.
 */
import type { InstrumentModel, ModelSpec, ParamMeta } from "../types.js";
import { bowedVoice, type BowedPhys } from "../physical/bowed.js";
import { STRING_MODELS } from "./strings.js";
import { pizzSpec } from "../physical/plucked.js";

interface BowedParams extends BowedPhys {
  vibDepth: number;
  vibRate: number;
  /** player variation (0 = solo instrument) */
  vary: number;
  hairNoise: number;
  armHz: number;
  hillAt: number;
  patch: number;
  follow: number;
  [k: string]: number;
}

const META: { [K in keyof BowedParams]: ParamMeta } = {
  scale: { min: 0.2, max: 1.2, step: 0.01, effect: "body size: lower = bigger, darker instrument" },
  beta: { min: 0.03, max: 0.3, step: 0.005, effect: "bow position from the bridge: lower = brighter, glassier" },
  loss: { min: 0.98, max: 0.9995, step: 0.0005, effect: "string loss per round trip: lower = duller, quicker to settle" },
  lp: { min: 0, max: 0.85, step: 0.01, effect: "bridge damping of highs: higher = darker" },
  speed0: { min: 0.01, max: 0.3, step: 0.005, effect: "bow speed at pp" },
  speed1: { min: 0, max: 0.5, step: 0.005, effect: "extra bow speed at ff (louder)" },
  force0: { min: 0.1, max: 0.9, step: 0.01, effect: "bow force at pp" },
  force1: { min: 0, max: 0.6, step: 0.01, effect: "extra bow force at ff (grittier)" },
  bite: { min: 0, max: 1.5, step: 0.05, effect: "extra force at the stroke start: more = harder 'ok' consonant" },
  biteTau: { min: 0.005, max: 0.15, step: 0.005, effect: "how long the bite lasts, s" },
  attack: { min: 0.005, max: 0.2, step: 0.005, effect: "bow speed ramp at the stroke start, s" },
  ring: { min: 0.05, max: 1.5, step: 0.01, effect: "ring after the bow leaves, s" },
  body: { min: 0, max: 2, step: 0.05, effect: "dense body modes: more = woodier, more uneven from note to note" },
  hill: { min: -6, max: 12, step: 0.5, effect: "bridge hill height dB (around 2–3 kHz on a violin): higher = the sound projects more, too high = sharp" },
  hillAt: { min: 0, max: 1.3, step: 0.05, effect: "bridge hill position (1 = 2.6 kHz): the body modes form the hill (0 = older flat modes + fixed peaks, boxier)" },
  patch: { min: 0, max: 1, step: 0.1, effect: "a few small body modes that fill gaps of this body (0 = some notes sound an octave up, e.g. E6 on the violin)" },
  direct: { min: 0, max: 1, step: 0.05, effect: "unfiltered string in the output: more = thinner, rawer" },
  seed: { min: 1, max: 999, step: 1, effect: "which body (mode layout)" },
  hairNoise: { min: 0, max: 0.4, step: 0.01, effect: "horsehair/rosin friction noise level (added outside the string: reads as breath on a solo violin)" },
  armHz: { min: 0, max: 12, step: 0.5, effect: "speed of the arm's bow wobble, Hz (0 = the older fast jitter, noisier)" },
  follow: { min: 0, max: 1, step: 0.1, effect: "how much the bow force follows the dynamics inside a note: 0 = a swell only gets louder, 1 = soft is darker, loud is brighter" },
  vary: { min: 0, max: 1, step: 0.05, effect: "section: how different the players' instruments and bows are (0 = identical copies)" },
  vibDepth: { min: 0, max: 40, step: 1, effect: "vibrato depth, cents" },
  vibRate: { min: 3, max: 8, step: 0.1, effect: "vibrato speed, Hz" },
};

const VIOLIN: BowedParams = { vary: 0, follow: 1, scale: 1, beta: 0.118, loss: 0.9958, lp: 0.24, speed0: 0.075, speed1: 0.23, force0: 0.50, force1: 0.34, bite: 0.65, biteTau: 0.032, attack: 0.012, ring: 0.35, body: 1, hill: 5, hillAt: 1, patch: 1, direct: 0.09, hairNoise: 0, armHz: 6, seed: 11, vibDepth: 16, vibRate: 5.7 };
const CELLO: BowedParams = { ...VIOLIN, scale: 0.45, beta: 0.11, loss: 0.9968, lp: 0.34, attack: 0.025, bite: 0.45, ring: 0.5, hillAt: 0.8, hairNoise: 0.08, armHz: 6, seed: 23, vibDepth: 16, vibRate: 5.4 };
const BASS: BowedParams = { ...VIOLIN, scale: 0.24, beta: 0.10, loss: 0.997, lp: 0.44, attack: 0.04, bite: 0.35, ring: 0.6, hillAt: 0.35, follow: 0, hairNoise: 0.06, armHz: 0, seed: 37, vibDepth: 14, vibRate: 5.0 };
// section players blend rather than project: slower, lighter strokes, less grit at ff, less raw string (설계값)
const SECTION: BowedParams = { ...VIOLIN, attack: 0.045, bite: 0.12, force1: 0.22, speed1: 0.18, direct: 0.08, hairNoise: 0.05, armHz: 6, seed: 11, vibDepth: 12, vibRate: 5.6, vary: 1, follow: 0 };

/** the additive model's twin techniques (pizzicato, col legno) for the same instrument */
function additiveTwin(name: string): ModelSpec | null {
  const m = STRING_MODELS[name];
  if (!m) return null;
  const b = m.build(m.params);
  return typeof b === "function" ? b(60) : b;
}

function spec(name: string, p: BowedParams, extra: Partial<ModelSpec> = {}): ModelSpec {
  const twin = additiveTwin(name);
  const section = !!extra.ensemble;
  return {
    name,
    family: "bowed",
    piece: name, // bow.flick and bow.lift are limited to the violin and cello through `pieces`
    mono: !section,
    source: () => ({ ratio: [1], db: [0] }),
    phase: { rule: "random", align: () => 0 },
    physical: bowedVoice(p),
    addons: [
      { id: "vibrato", params: { depth: p.vibDepth, rate: p.vibRate, delay: section ? 0.15 : 0.10, fade: section ? 0.3 : 0.26, ampDb: 0, jitter: section ? 0.3 : 0.22 } },
      { id: "fluctuation", params: { cents: section ? 2 : 1.4, ampDb: 0, specDb: 0, rate: 2.5 } },
    ],
    techniques: {
      pizzicato: { model: () => pizzSpec(name, p.scale, p.seed) },
      ...(twin?.techniques?.col_legno ? { col_legno: twin.techniques.col_legno } : {}),
      // the voice plays these itself (bow position, strokes); keep the pitch add-ons
      tremolo: { remove: ["tremolo"], scale: { vibrato: 0.3 } },
      staccato: { remove: ["vibrato"] },
      sul_ponticello: {},
      harmonics: { scale: { vibrato: 0.5 } },
    },
    ...extra,
  };
}

function model(name: string, p: BowedParams, ensemble?: ModelSpec["ensemble"]): InstrumentModel<BowedParams> {
  return {
    name,
    family: "bowed",
    params: p,
    meta: META,
    build: (q) => {
      if (!ensemble) return spec(name, q);
      // section: violins, and violas (body ≈ 0.85× violin, 추정) below the violin's G string
      const vln = spec(name, q, { ensemble });
      const vla = spec(name, { ...q, scale: q.scale * 0.85, hillAt: q.hillAt * 0.85, seed: q.seed + 1 }, { ensemble });
      return (midi: number) => (midi < 55 ? vla : vln);
    },
  };
}

export const BOWED_MODELS: Record<string, InstrumentModel<any>> = {
  violin: model("violin", VIOLIN),
  cello: model("cello", CELLO),
  contrabass: model("contrabass", BASS),
  string_section: model("string_section", SECTION, { players: 6, detuneCents: 6, spreadSec: 0.04, width: 0.9, copies: 1, copyCents: 4, copyMs: 22, copyDb: -2 }),
};
