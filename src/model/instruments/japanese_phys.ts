/**
 * Physical koto (箏): 13 strings of one gauge over movable bridges (ji), plucked with hard fingerpicks (tsume), on a long
 * hollow paulownia body. Voice: physical/zither.ts (the gayageum's string model with koto settings).
 *
 * Design values; sources (no numbers measured from recordings are used):
 *  - Tuning: hirajoshi (平調子) G3 A3 B♭3 D4 E♭4 G4 A4 B♭4 D5 E♭5 G5 A5 (strings 2–13), string 1 tuned to a low D3 as in modern
 *    pieces (estimate; the traditional string 1 is D4, the same note as string 5). Other notes are pressed (oshide 押し手).
 *  - Strings: all one gauge and about one tension, the pitch comes from where the ji stands, so the speaking length goes as
 *    1/f: 0.95 m at G3 (estimate). Synthetic (Tetron) string, d = 1.0 mm (estimate) → T = μ(2Lf)² ≈ 145 N with the density
 *    used in zither.ts: much tighter than the gayageum's, so a hard pluck starts less sharp.
 *  - Tsume: a hard plate (ivory / plastic) lets the string go at once (release 0.12 ms against the fingertip's 0.5 ms) and
 *    clicks on it a little; plucked close to the fixed bridge (ryukaku), 35 mm (estimates).
 *  - Body: the air resonance at 85 Hz and the first plate mode at 100 Hz are published for a professional-grade koto
 *    (K. Coaldrake, "Measurement and modelling of the Japanese koto: Problems and solutions", Proc. ICA 2019, Aachen:
 *    Chladni patterns, laser vibrometer and a CT-scan finite element model). Their Q and all the higher modes are estimates.
 *  - Ring: fundamental T60 4.2 s at 220 Hz, highs 1.5 s (estimates, set by ear).
 *  - Left hand: hiki-iro (引き色) pulls the string toward the ji, so the tension and the pitch drop and come back; tsuki-iro
 *    (突き色) pushes it down for a moment, so the pitch jumps up and back. Times and depths are design values.
 *  - Sukui-zume (すくい爪): the back of the thumb pick scoops the string the other way: opposite polarity, lighter, a little
 *    nearer the bridge, more click (estimates).
 */
import type { InstrumentModel, ModelSpec, ParamMeta } from "../types.js";
import { zitherVoice, type ZString } from "../physical/zither.js";
import { denseModes, type Mode } from "../physical/dsp.js";

const KOTO_OPEN = [50, 55, 57, 58, 62, 63, 67, 69, 70, 74, 75, 79, 81];
const L_G3 = 0.95;
const KOTO_STRINGS: ZString[] = KOTO_OPEN.map((open) => ({ open, L: L_G3 * Math.pow(2, (55 - open) / 12), d: 1.0e-3 }));

const KOTO = { pluckD: 0.035, t60: 4.2, t60Hi: 1.5, fastRatio: 0.6, slip: 0.12, tick: 0.18, sharp: 9, pressLo: 0.06, pressHi: 0.12, yuri: 0, yuriRate: 4.5, yuriDelay: 0.25, body: 1, direct: 0.14, maxT: 6 };
type KP = typeof KOTO & Record<string, number>;

const META: { [K in keyof typeof KOTO]: ParamMeta } = {
  pluckD: { min: 0.015, max: 0.2, step: 0.005, effect: "pluck point from the fixed bridge, m: smaller = thinner, brighter" },
  t60: { min: 0.5, max: 8, step: 0.1, effect: "ring of the fundamental at 220 Hz, s" },
  t60Hi: { min: 0.05, max: 2, step: 0.01, effect: "ring of the highs, s" },
  fastRatio: { min: 0.1, max: 1, step: 0.05, effect: "ring of the second polarisation re. the first (two-stage decay)" },
  slip: { min: 0.03, max: 2, step: 0.01, effect: "release time off the tsume, ms: shorter = brighter" },
  tick: { min: 0, max: 1, step: 0.01, effect: "click of the hard tsume on the string" },
  sharp: { min: 0, max: 60, step: 1, effect: "cents a hard pluck starts sharp" },
  pressLo: { min: 0, max: 0.5, step: 0.01, effect: "pressed notes: fundamental T60 ÷ (1 + k·semitones)" },
  pressHi: { min: 0, max: 1, step: 0.01, effect: "pressed notes: highs' T60 ÷ (1 + k·semitones) (darker)" },
  yuri: { min: 0, max: 1, step: 0.05, effect: "default yuri-iro (left-hand vibrato, upward) depth (× 100 cents); the score's vibrato overrides" },
  yuriRate: { min: 0.5, max: 8, step: 0.1, effect: "yuri-iro rate, Hz" },
  yuriDelay: { min: 0, max: 1.5, step: 0.05, effect: "seconds before yuri-iro starts" },
  body: { min: 0, max: 2, step: 0.05, effect: "body mode strength (woodier, hollower)" },
  direct: { min: 0, max: 1, step: 0.02, effect: "broadband share of the body response (more string)" },
  maxT: { min: 1, max: 10, step: 0.5, effect: "longest ring rendered, s" },
};

function kotoBody(p: KP) {
  const low: [number, number, number][] = [
    [85, 14, 0.8], // air (published frequency)
    [100, 18, 1.0], // first plate mode (published frequency)
    [165, 20, -0.5],
    [235, 24, 0.6],
    [320, 28, 0.5],
    [420, 30, 0.45],
  ];
  const modes: Mode[] = low.map(([f, q, g]) => ({ f, q, g: g * p.body }));
  const dense = denseModes(67, 240, 6000, 40, 22, 50, 0.35 * p.body).map((m) => ({ ...m, g: m.g * Math.pow(m.f / 600, -0.75) }));
  return { modes: modes.concat(dense), direct: p.direct, irSec: 0.35 };
}

const koto: InstrumentModel<KP> = {
  name: "koto",
  family: "plucked",
  params: KOTO as KP,
  meta: META,
  build: (p): ModelSpec => ({
    name: "koto",
    family: "plucked",
    piece: "koto",
    mono: false,
    source: () => ({ ratio: [1], db: [0] }),
    phase: { rule: "random", align: () => 0 },
    physical: zitherVoice(
      {
        strings: KOTO_STRINGS,
        mode: "press",
        pluckD: p.pluckD,
        pluckJit: 0.06,
        t60: p.t60,
        t60Ref: 220,
        pitchExp: 0.5,
        t60Max: 6,
        hiHz: 2500,
        t60Hi: p.t60Hi,
        fastRatio: p.fastRatio,
        splitSlow: 0.5,
        mixSlow: 0.5,
        detune: 0.8,
        slip: p.slip * 1e-3,
        tick: p.tick,
        velExp: 1.3,
        sharp: p.sharp,
        pressLo: p.pressLo,
        pressHi: p.pressHi,
        damp: 0.08,
        tremRate: 13,
        maxT: p.maxT,
        stopDb: 60,
        nong: { w: p.yuri, rate: p.yuriRate, delay: p.yuriDelay },
        koto: { sukuiAmp: 0.75, sukuiBeta: 0.8, sukuiTick: 2, hikiCents: 100, tsukiCents: 200 },
        body: kotoBody(p),
      },
      `kt|${p.body}|${p.direct}`,
    ),
    addons: [],
    techniques: {
      staccato: { remove: ["release"] },
      choke: { remove: ["release"] },
      tremolo: { remove: ["tremolo"] },
      accent: { remove: ["accent"] },
      marcato: { remove: ["accent"] },
      harmonics: { remove: ["harmonics"] },
    },
  }),
};

export const JAPANESE_PHYS_MODELS: Record<string, InstrumentModel<any>> = { koto };
