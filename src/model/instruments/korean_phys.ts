/**
 * Physical Korean zithers: gayageum (가야금; sanjo gayageum (산조 가야금), 12 silk strings on movable bridges, fingertip) and geomungo (거문고; 6 silk strings,
 * 16 frets, bamboo stick suldae (술대)). Voice: physical/zither.ts.
 *
 * Design values; sources (details in the physical/zither.ts header):
 *  - Tuning: for both instruments a design tuning that approximates a common pentatonic tuning with Western note names (estimate, to be verified — real tunings
 *    differ by piece, school and player).
 *    Gayageum A2 D3 E3 G3 A3 B3 D4 E4 G4 A4 B4 D5 (G–A–B–D–E pentatonic, string 1 → 12).
 *    Geomungo 1 munhyeon (문현) E♭3 (open), 2 yuhyeon (유현) A♭2 (fretted, melody), 3 daehyeon (대현) E♭2 (fretted, thickest), 4 gwaesangcheong (괘상청) B♭2 (on the frets, not used for melody
 *    here), 5 gwaehacheong (괘하청) B♭2 (open), 6 muhyeon (무현) B♭2 (open, to be verified).
 *  - Strings: silk diameter gayageum 1.3 → 0.55 mm, geomungo 1.2–2.2 mm; speaking length gayageum 0.75 → 0.45 m (the anjok bridges sit
 *    at a slant), geomungo ≈ 1.0–1.05 m (all estimates). Tension T = μ(2Lf)²: gayageum ≈ 45–90 N, geomungo ≈ 60–150 N.
 *  - Ring: fundamental T60 gayageum 2.5 s (at 220 Hz), geomungo 3 s (at 110 Hz), high T60 0.25 / 0.15 s — the large
 *    internal loss of silk (design value set by ear).
 *  - Pluck point: gayageum ≈ 100 mm from the hyeonchim (현침) (right-hand finger), geomungo ≈ 90 mm (suldae) — estimate.
 *  - Body modes [Hz, Q, size]: low plate/air modes of the long paulownia body plus dense modes (all estimates, to be verified). Paulownia is
 *    light and lossy, so the high modes are made to fall off fast.
 *  - Geomungo suldae (physical/zither.ts header): release time 0.15 ms / u² (max 2.5 ms), strike impulse 3 × u (contact 0.2 ms),
 *    velocity loss at the daemo (대모) 0.2, tteul (뜰) 30 % smaller + slow polarisation +0.2, jachul (자출) 80 mm · 1.5 ms · (0.35 + 0.35w), string spacing 20 mm,
 *    sweep speed 0.25–4 m/s — all design values / estimates.
 *  - No numbers measured from recordings are used.
 */
import type { InstrumentModel, ModelSpec, ParamMeta } from "../types.js";
import { zitherVoice, type ZString, type ZitherCfg } from "../physical/zither.js";
import { denseModes, type Mode } from "../physical/dsp.js";

const GAYAGEUM_OPEN = [45, 50, 52, 55, 57, 59, 62, 64, 67, 69, 71, 74];
const GAYAGEUM_STRINGS: ZString[] = GAYAGEUM_OPEN.map((open, i) => {
  const u = i / (GAYAGEUM_OPEN.length - 1);
  return { open, L: 0.75 - 0.3 * u, d: (1.3 - 0.75 * u) * 1e-3 };
});
const GEOMUNGO_STRINGS: ZString[] = [
  { open: 51, L: 1.0, d: 1.6e-3, openOnly: true }, // 1 munhyeon (문현)
  { open: 44, L: 1.05, d: 1.2e-3, fretted: true }, // 2 yuhyeon (유현)
  { open: 39, L: 1.05, d: 2.2e-3, fretted: true }, // 3 daehyeon (대현)
  { open: 46, L: 1.05, d: 1.4e-3 }, // 4 gwaesangcheong (괘상청) (drone, not used for the line here)
  { open: 46, L: 1.0, d: 1.4e-3, openOnly: true }, // 5 gwaehacheong (괘하청)
  { open: 46, L: 1.0, d: 1.5e-3, openOnly: true }, // 6 muhyeon (무현) (to be verified)
];

function longBox(low: [number, number, number][], body: number, direct: number, seed: number, from: number, to: number, spacing: number, fRef: number, slope: number): ZitherCfg["body"] {
  const modes: Mode[] = low.map(([f, q, g]) => ({ f, q, g: g * body }));
  const dense = denseModes(seed, from, to, spacing, 20, 45, 0.35 * body).map((m) => ({ ...m, g: m.g * Math.pow(m.f / fRef, -slope) }));
  return { modes: modes.concat(dense), direct, irSec: 0.35 };
}

const META = {
  pluckD: { min: 0.03, max: 0.3, step: 0.005, effect: "pluck / strike point from the fixed end, m: smaller = thinner, twangier" },
  t60: { min: 0.5, max: 8, step: 0.1, effect: "ring of the fundamental at the reference pitch, s" },
  t60Hi: { min: 0.05, max: 1, step: 0.01, effect: "ring of the highs, s (silk: short)" },
  fastRatio: { min: 0.1, max: 1, step: 0.05, effect: "ring of the second polarisation re. the first (two-stage decay)" },
  slip: { min: 0.05, max: 3, step: 0.05, effect: "release time of the finger / stick, ms: shorter = brighter" },
  tick: { min: 0, max: 1, step: 0.01, effect: "strike impulse re. the pluck (the stick's hit; small for a fingertip)" },
  sharp: { min: 0, max: 60, step: 1, effect: "cents a hard pluck starts sharp (tension modulation; silk is slack, so large)" },
  pressLo: { min: 0, max: 0.5, step: 0.01, effect: "pressed / fretted notes: fundamental T60 ÷ (1 + k·semitones)" },
  pressHi: { min: 0, max: 1, step: 0.01, effect: "pressed notes: highs' T60 ÷ (1 + k·semitones) (darker)" },
  nong: { min: 0, max: 1, step: 0.05, effect: "default nonghyeon (농현) depth (× 100 cents upward); korean.nonghyeon overrides" },
  nongRate: { min: 0.5, max: 8, step: 0.1, effect: "nonghyeon (농현) rate, Hz" },
  nongDelay: { min: 0, max: 1.5, step: 0.05, effect: "seconds before nonghyeon (농현) starts" },
  body: { min: 0, max: 2, step: 0.05, effect: "body mode strength (woodier, hollower)" },
  direct: { min: 0, max: 1, step: 0.05, effect: "broadband share of the body response (more string)" },
  maxT: { min: 1, max: 10, step: 0.5, effect: "longest ring rendered, s" },
} satisfies Record<string, ParamMeta>;

function spec(name: string, voice: ModelSpec["physical"]): ModelSpec {
  return {
    name,
    family: "plucked",
    piece: name, // korean.* add-ons are limited to these two through `pieces`
    mono: false,
    source: () => ({ ratio: [1], db: [0] }),
    phase: { rule: "random", align: () => 0 },
    physical: voice,
    addons: [], // the voice plays its own (upward) nonghyeon; the score's vibrato is turned into nonghyeon there
    techniques: {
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
  t60: p.t60,
  t60Hi: p.t60Hi,
  fastRatio: p.fastRatio,
  slip: p.slip * 1e-3,
  tick: p.tick,
  sharp: p.sharp,
  pressLo: p.pressLo,
  pressHi: p.pressHi,
  maxT: p.maxT,
  pitchExp: 0.5,
  t60Max: 5,
  splitSlow: 0.5,
  mixSlow: 0.5,
  detune: 0.8,
  velExp: 1.3,
  damp: 0.08,
  stopDb: 60,
  nong: { w: p.nong, rate: p.nongRate, delay: p.nongDelay },
});

// ---------------------------------------------------------------------------
// gayageum (가야금)
// ---------------------------------------------------------------------------
const GAYAGEUM = { pluckD: 0.1, t60: 2.5, t60Hi: 0.7, fastRatio: 0.45, slip: 0.5, tick: 0.04, sharp: 22, pressLo: 0.1, pressHi: 0.2, nong: 0.35, nongRate: 2.8, nongDelay: 0.3, body: 1, direct: 0.1, maxT: 5 };
type GaP = typeof GAYAGEUM & Record<string, number>;
const gayageum: InstrumentModel<GaP> = {
  name: "gayageum",
  family: "plucked",
  params: GAYAGEUM as GaP,
  meta: META,
  build: (p) =>
    spec(
      "gayageum",
      zitherVoice(
        {
          ...common(p),
          strings: GAYAGEUM_STRINGS,
          mode: "press",
          t60Ref: 220,
          hiHz: 2000,
          tremRate: 12,
          body: longBox(
            [
              [95, 14, 1.0],
              [150, 18, 0.8],
              [210, 20, -0.5],
              [290, 25, 0.6],
              [360, 28, 0.45],
              [430, 30, 0.4],
            ],
            p.body,
            p.direct,
            41,
            220,
            4500,
            35,
            500,
            0.9,
          ),
        },
        `gy|${p.body}|${p.direct}`,
      ),
    ),
};

// ---------------------------------------------------------------------------
// geomungo (거문고)
// ---------------------------------------------------------------------------
const GEOMUNGO = { pluckD: 0.09, t60: 3, t60Hi: 0.4, fastRatio: 0.45, slip: 0.15, tick: 3, sharp: 35, pressLo: 0.05, pressHi: 0.1, nong: 0.4, nongRate: 2.2, nongDelay: 0.35, body: 1, direct: 0.08, maxT: 5, knock: 0.4, knockMs: 1.2, padLoss: 0.2, contactMs: 0.2, hookSplit: 0.2, jachulMm: 80, spacingMm: 20 };
type GeP = typeof GEOMUNGO & Record<string, number>;
const geomungo: InstrumentModel<GeP> = {
  name: "geomungo",
  family: "plucked",
  params: GEOMUNGO as GeP,
  meta: {
    ...META,
    knock: { min: 0, max: 2, step: 0.05, effect: "how hard the stick lands on the leather pad (daemo, 대모): the woody knock through the body modes" },
    knockMs: { min: 0.3, max: 4, step: 0.1, effect: "stick–pad contact time at a full stroke, ms (shorter = sharper knock; softer strokes a little longer)" },
    slip: { min: 0.05, max: 3, step: 0.05, effect: "release time of the string off the stick tip at a full-speed stroke, ms (÷ stick speed: soft strokes are darker)" },
    tick: { min: 0, max: 6, step: 0.1, effect: "the stick's strike on the string at a full-speed stroke (× stick speed: hard strokes are brighter)" },
    padLoss: { min: 0, max: 0.8, step: 0.05, effect: "stick speed (re. a full stroke) lost before the pad: soft strokes below it don't knock" },
    contactMs: { min: 0.05, max: 1, step: 0.05, effect: "stick–string impact contact time, ms (shorter = brighter strike)" },
    hookSplit: { min: 0, max: 0.5, step: 0.05, effect: "tteul (뜰): share moved into the slow, long-ringing polarisation" },
    jachulMm: { min: 10, max: 200, step: 5, effect: "jachul (자출): where the left-hand finger plucks, mm from the fret" },
    spacingMm: { min: 10, max: 40, step: 1, effect: "string spacing, mm (sweep: time between strings = spacing / stick speed)" },
  },
  build: (p) =>
    spec(
      "geomungo",
      zitherVoice(
        {
          ...common(p),
          strings: GEOMUNGO_STRINGS,
          mode: "fret",
          t60Ref: 110,
          hiHz: 1500,
          tremRate: 10,
          knock: { T: p.knockMs * 1e-3, g: p.knock },
          stick: {
            slipMax: 2.5e-3,
            padLoss: p.padLoss,
            contact: p.contactMs * 1e-3,
            accent: 1.25,
            marcato: 1.6,
            hookAmp: 0.3,
            hookSplit: p.hookSplit,
            jachulD: p.jachulMm * 1e-3,
            jachulSlip: 1.5e-3,
            jachulAmp: [0.35, 0.35],
            fingerTick: 0.04,
            spacing: p.spacingMm * 1e-3,
            sweepV: [0.25, 3.75],
          },
          body: longBox(
            [
              [80, 12, 1.0],
              [125, 16, 0.85],
              [175, 20, -0.5],
              [240, 24, 0.6],
              [300, 26, 0.45],
              [360, 28, 0.4],
            ],
            p.body,
            p.direct,
            53,
            180,
            3500,
            30,
            400,
            1.0,
          ),
        },
        `gm|${p.body}|${p.direct}`,
      ),
    ),
};

export const KOREAN_PHYS_MODELS: Record<string, InstrumentModel<any>> = { gayageum, geomungo };
