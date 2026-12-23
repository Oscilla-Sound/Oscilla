/**
 * Physical shamisen (三味線). Voice: physical/shamisen.ts (modal strings, skin body, energy-conserving sawari contact).
 *
 * Sources (no numbers measured from recordings are used in the code; the published peaks place the body modes):
 *  - Build and playing: three strings, fretless neck, karin wood body with skin on both sides, a large plectrum (bachi)
 *    that often hits string and skin together; tunings honchoshi C-F-C, niagari C-G-C, sansagari C-F-B♭ (Wikipedia,
 *    "Shamisen").
 *  - Kokubun, Oe, Iwahara & Minorikawa (Hosei Univ.), "Sound and Vibrational of SHAMISEN", JSME Kanto Branch 2012.18, 479:
 *    sawari makes the decay longer and louder and 3000–5000 Hz stronger; peaks at about 600–1000 Hz with or without it; around
 *    1000 Hz louder than the fundamental on all strings; bare body modes 573 and 630.8 Hz, body cavity about 1000 Hz (more at
 *    1500, 2000), skin mode about 152 Hz.
 *  - K. Oe, master's thesis, Hosei Univ. 2010/2011 (三味線のさわり機構による音響・振動特性): a correctly set sawari decays smoothly
 *    with a slight swell, too much gives beating or no buzz, without it the decay is smooth and shorter.
 *
 * Design values (estimates): string 1 = C3 (honchoshi C3 F3 C4), speaking length 0.63 m, silk density 1300 kg/m³ (as in
 * zither.ts), string diameters, effective bending modulus 0.3 GPa (twisted silk bends much more easily than it stretches),
 * all losses, all Q values and modal masses of the body, every body mode not listed above, pluck point, pull, contact times,
 * landing force, ridge position and stiffness, and all technique numbers.
 */
import type { InstrumentModel, ModelSpec, ParamMeta } from "../types.js";
import { denseModes } from "../physical/dsp.js";
import { shamisenVoice, type SkinMode } from "../physical/shamisen.js";

const SHAMI = {
  t60: 3.3, t60Hi: 2.8, hiExp: 2, finger: 1.5, pluckD: 50, pull: 3, slip: 0.16, velExp: 1.2,
  skinF: 7, skinT: 0.35, sharp: 6, sawari: 0.85, sawX: 5, sawC: 2, sawK: 0.02, sawR: 0.01, symp: 1.8, bend: 0.3, mass: 19, lowMass: 0.7, bright: 1.2, tilt: 0.2, maxT: 4, os: 2,
};
type SP = typeof SHAMI & Record<string, number>;

const META: { [K in keyof typeof SHAMI]: ParamMeta } = {
  t60: { min: 0.5, max: 6, step: 0.1, effect: "the string's own ring at low frequency, s (the skin takes more on top)" },
  t60Hi: { min: 0.1, max: 2, step: 0.05, effect: "the string's own ring at 4 kHz, s" },
  hiExp: { min: 0.5, max: 4, step: 0.1, effect: "how steeply the string's own loss rises with frequency (higher = the top dies sooner)" },
  finger: { min: 0, max: 15, step: 0.5, effect: "extra loss of a finger-stopped string, 1/s" },
  pluckD: { min: 20, max: 200, step: 5, effect: "bachi's distance from the bridge, mm: smaller = thinner, brighter" },
  pull: { min: 0.5, max: 6, step: 0.1, effect: "how far a velocity-1 stroke pulls the string, mm (more = reaches the ridge harder)" },
  slip: { min: 0.03, max: 1, step: 0.01, effect: "release time off the bachi, ms: shorter = brighter" },
  velExp: { min: 0.5, max: 2, step: 0.1, effect: "loudness law of the stroke" },
  skinF: { min: 0, max: 30, step: 0.5, effect: "force of the bachi landing on the skin at velocity 1, N" },
  skinT: { min: 0.2, max: 4, step: 0.1, effect: "contact time on the skin, ms: longer = duller thump" },
  sharp: { min: 0, max: 40, step: 1, effect: "cents a hard stroke starts sharp" },
  sawari: { min: 0, max: 1, step: 0.05, effect: "default sawari (string 1 against its ridge); 0 = none" },
  sawX: { min: 1, max: 15, step: 0.5, effect: "ridge distance from the nut, mm" },
  sawC: { min: 0, max: 20, step: 0.1, effect: "clearance over the ridge at sawari 1, µm (larger = the buzz stops earlier)" },
  sawK: { min: 0.002, max: 5, step: 0.002, effect: "stiffness of the ridge contact, MN/m (softer = rounder buzz)" },
  sawR: { min: 0, max: 2, step: 0.01, effect: "loss of the ridge contact, N·s/m (more = smoother, less gritty)" },
  symp: { min: 0, max: 2, step: 0.1, effect: "bridge motion reaching string 1 (1 = the plain one-way formula; the default is higher so the buzz is heard, estimate)" },
  bend: { min: 0, max: 10, step: 0.1, effect: "effective bending modulus of the strings, GPa (more = partials stretched, a sweeping, metallic buzz)" },
  mass: { min: 3, max: 60, step: 1, effect: "modal mass of the skin and bridge, g: lighter = louder, shorter" },
  bright: { min: 0, max: 2, step: 0.05, effect: "radiation of the body modes above 1 kHz" },
  lowMass: { min: 0.2, max: 2, step: 0.05, effect: "mass factor of the skin modes below 500 Hz: lighter = the lows are louder and die sooner" },
  tilt: { min: -1, max: 1, step: 0.1, effect: "radiation of the high skin modes grows as f^tilt" },
  maxT: { min: 1, max: 8, step: 0.5, effect: "longest ring rendered, s" },
  os: { min: 1, max: 8, step: 1, effect: "oversampling of the string with the ridge contact" },
};

function skinBody(p: SP): SkinMode[] {
  // [Hz, Q, mass factor, bachi coupling, radiation]; frequencies marked * are published (see above), the rest are estimates
  const low: [number, number, number, number, number][] = [
    [152, 7, 1.6, 0.3, 0.25], // * skin
    [265, 8, 1.8, 0.35, 0.3],
    [390, 9, 1.6, -0.4, 0.45],
    [573, 12, 1.2, 0.8, 1.0], // * body
    [630.8, 13, 1.2, -0.8, 1.0], // * body
    [800, 12, 1.2, 0.8, 1.3],
    [1000, 9, 0.9, 0.9, 2.2], // * cavity
    [1230, 13, 1.4, -0.7, 0.9],
    [1500, 13, 1.2, 0.7, 1.0], // *
    [2000, 14, 1.2, -0.6, 1.0], // *
  ];
  const m0 = p.mass * 1e-3;
  const modes: SkinMode[] = low.map(([f, q, m, hit, rad]) => ({ f, q, m: m * m0 * (f < 500 ? p.lowMass : 1), hit, rad: rad * (f > 1000 ? p.bright : 1) }));
  // the skin's many higher modes; the bridge's own mass (on the springy skin) makes them hard to move above about 4 kHz
  for (const d of denseModes(33, 1700, 9500, 190, 14, 24, 1)) {
    const x = Math.pow(d.f / 3800, 4);
    modes.push({ f: d.f, q: d.q, m: 1.5 * m0 * (1 + x), hit: 0.5 * d.g, rad: 0.8 * p.bright * d.g * Math.pow(d.f / 1700, p.tilt) });
  }
  return modes;
}

const shamisen: InstrumentModel<SP> = {
  name: "shamisen",
  family: "plucked",
  params: SHAMI as SP,
  meta: META,
  build: (p): ModelSpec => ({
    name: "shamisen",
    family: "plucked",
    piece: "shamisen",
    mono: false,
    source: () => ({ ratio: [1], db: [0] }),
    phase: { rule: "random", align: () => 0 },
    physical: shamisenVoice({
      strings: [
        { open: 48, d: 1.0e-3 },
        { open: 53, d: 0.82e-3 },
        { open: 60, d: 0.6e-3 },
      ],
      L: 0.63,
      rho: 1300,
      E: p.bend * 1e9,
      t60: p.t60,
      t60Hi: p.t60Hi,
      hiHz: 4000,
      hiExp: p.hiExp,
      finger: p.finger,
      side: 0.3,
      sideBridge: 0.25,
      body: skinBody(p),
      pluckD: p.pluckD * 1e-3,
      pull: p.pull * 1e-3,
      load: 5e-3,
      slip: p.slip * 1e-3,
      velExp: p.velExp,
      skinF: p.skinF,
      skinT: p.skinT * 1e-3,
      skinDelay: 0.5e-3,
      sharp: p.sharp,
      sawX: p.sawX * 1e-3,
      sawK: p.sawK * 1e6,
      sawC: p.sawC * 1e-6,
      sawR: p.sawR,
      sawari: p.sawari,
      symp: p.symp,
      yuriRate: 5.5,
      damp: 0.07,
      tremRate: 11,
      maxT: p.maxT,
      stopDb: 60,
      os: p.os,
    }),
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

export const SHAMISEN_PHYS_MODELS: Record<string, InstrumentModel<any>> = { shamisen };
