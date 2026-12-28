/**
 * PREVIEW: concert flute as a physically structured model (air jet, embouchure window, cork cavity, tapered head joint,
 * cylindrical bore, open-hole lattice, open foot). Not registered in index.ts: the additive flute in winds.ts stays
 * until the user has listened.
 *
 * Design values; sources: see physical/jet.ts. Within the jet speed range 20–60 m/s (Wolfe/UNSW "Flute acoustics" — literature value),
 * per-pitch and per-dynamic values are design values. Bore radius 9.5 mm, head joint narrowing toward the cork, cork–embouchure ≈17 mm, large tone holes
 * (Fletcher & Rossing ch. 16; Benade 1976 — typical values, estimate). Range C4–C7 (winds.ts / instrument list). Vibrato is mainly
 * breath (pressure) vibrato: vibrato ampDb modulates the blowing pressure, and the pitch wobble is kept small (same idea as the flute in winds.ts,
 * design value). No numbers measured from recordings are used.
 * v2 tuning (design value): when blowing hard, reduce the jet gain headroom (ampF 1.3→0.85) and widen the lip slit (slitF 1.3→1.6 mm) so loudness comes
 * from flow — the jet saturates less at the edge (fewer square-wave-like switches), so odd high harmonics and content above 5 kHz drop. Breath turbulence 0.015→0.012→0.003 (Mulsujebi (물수제비) Clear Tone).
 */
import type { InstrumentModel, ModelSpec, ParamMeta } from "../types.js";
import { fluteVoice, type JetPhys, type JetTuning } from "../physical/jet.js";

interface FlutePhysParams extends JetPhys {
  vibDepth: number;
  vibRate: number;
  vibAmp: number;
  [k: string]: number;
}

const META: { [K in keyof FlutePhysParams]: ParamMeta } = {
  radius: { min: 0.008, max: 0.011, step: 0.0001, effect: "bore radius m" },
  corkR: { min: 0.007, max: 0.0095, step: 0.0001, effect: "head joint radius at the cork m (taper)" },
  headLen: { min: 0.06, max: 0.2, step: 0.005, effect: "tapered head joint length m" },
  corkLen: { min: 0.01, max: 0.03, step: 0.001, effect: "cork to embouchure centre m: longer = flatter upper octaves" },
  embR: { min: 0.003, max: 0.007, step: 0.0001, effect: "embouchure window radius left open by the lip m: smaller = covered, darker, flatter" },
  embT: { min: 0.002, max: 0.01, step: 0.0005, effect: "embouchure height (lip plate riser + wall) m" },
  wall: { min: 0.3, max: 3, step: 0.05, effect: "bore wall losses (× textbook)" },
  holeR: { min: 0.004, max: 0.008, step: 0.0001, effect: "tone-hole radius m" },
  chimney: { min: 0.001, max: 0.006, step: 0.0005, effect: "tone-hole chimney m" },
  holes: { min: 0, max: 8, step: 1, effect: "open holes modelled below the fingering (lattice size)" },
  holes3: { min: 0, max: 8, step: 1, effect: "open holes below the fingering in the third octave (cross-fingerings)" },
  holes4: { min: 0, max: 8, step: 1, effect: "open holes below the fingering on the 4th resonance (above C7)" },
  slitP: { min: 0.0002, max: 0.0015, step: 0.00005, effect: "lip slit height at pp m" },
  slitF: { min: 0.0003, max: 0.002, step: 0.00005, effect: "lip slit height at ff m: bigger = more flow, louder" },
  slitW: { min: 0.004, max: 0.015, step: 0.0005, effect: "lip opening width m" },
  uLoP: { min: 10, max: 40, step: 0.5, effect: "jet speed m/s, lowest note, pp" },
  uLoF: { min: 15, max: 50, step: 0.5, effect: "jet speed m/s, lowest note, ff" },
  uHiP: { min: 20, max: 60, step: 0.5, effect: "jet speed m/s, top note, pp" },
  uHiF: { min: 25, max: 70, step: 0.5, effect: "jet speed m/s, top note, ff" },
  jrP: { min: 0.1, max: 0.6, step: 0.005, effect: "jet transit time × frequency at pp (lip-to-edge): lower = sharper, brighter, overblows" },
  jrF: { min: 0.1, max: 0.6, step: 0.005, effect: "the same at ff" },
  jetFloor: { min: 0.2, max: 1, step: 0.05, effect: "slowest jet (× target) the transit time follows during the attack: lower = more overblown transients" },
  jr2: { min: 0.6, max: 1.2, step: 0.01, effect: "jet transit multiplier in the second octave" },
  jr4: { min: 0.6, max: 1.2, step: 0.01, effect: "jet transit multiplier on the 4th resonance (top notes)" },
  jetFollow: { min: 0, max: 1, step: 0.05, effect: "how far pitch/colour follow unplanned breath changes (accent, tremolo, vibrato)" },
  cp: { min: 0.3, max: 0.7, step: 0.01, effect: "jet wave speed re. jet speed" },
  ampP: { min: 0.5, max: 10, step: 0.05, effect: "jet amplification e^{αW} at pp (low notes): more = speaks more easily, richer" },
  ampF: { min: 0.5, max: 10, step: 0.05, effect: "jet amplification at ff (low notes): more = richer, edgier loud tone" },
  ampReg: { min: 0, max: 1.5, step: 0.05, effect: "extra jet amplification per register step (overblown notes need more)" },
  ampHi: { min: 0.5, max: 4, step: 0.05, effect: "jet amplification multiplier at the top note" },
  offsetP: { min: -1.5, max: 1.5, step: 0.05, effect: "jet offset from the edge at pp (× half-width): away from 0 = more even harmonics" },
  offsetF: { min: -1.5, max: 2, step: 0.05, effect: "jet offset from the edge at ff: more = stronger 2nd harmonic when loud" },
  vortex: { min: 0, max: 1.5, step: 0.05, effect: "vortex-shedding contraction α_v (smaller = more loss at loud), 0 = off" },
  noise: { min: 0, max: 0.2, step: 0.001, effect: "jet turbulence (breathiness inside the jet)" },
  micAngle: { min: 0, max: 90, step: 1, effect: "listener angle from the flute axis (90 = broadside)" },
  reg2: { min: 70, max: 78, step: 1, effect: "midi where the 2nd octave (2nd resonance) starts" },
  reg3: { min: 82, max: 90, step: 1, effect: "midi where the 3rd resonance starts" },
  reg4: { min: 88, max: 99, step: 1, effect: "midi where the 4th resonance starts" },
  amp4: { min: 0.5, max: 3, step: 0.05, effect: "extra jet amplification on the 4th resonance (notes above C7)" },
  attack: { min: 0.005, max: 0.15, step: 0.005, effect: "breath ramp at the note start, s" },
  release: { min: 0.01, max: 0.2, step: 0.005, effect: "breath ramp after key-up, s" },
  tongue: { min: 0, max: 1.5, step: 0.05, effect: "tongue-release pressure push ('tu') at the start" },
  tongueTau: { min: 0.005, max: 0.1, step: 0.005, effect: "how long the push lasts, s" },
  vibDepth: { min: 0, max: 30, step: 1, effect: "pitch vibrato depth, cents" },
  vibRate: { min: 3, max: 7, step: 0.1, effect: "vibrato speed, Hz" },
  vibAmp: { min: 0, max: 4, step: 0.1, effect: "breath (pressure) vibrato, dB of blowing pressure" },
};

const FLUTE: FlutePhysParams = {
  radius: 0.0095,
  corkR: 0.0085,
  headLen: 0.12,
  corkLen: 0.017,
  embR: 0.005,
  embT: 0.005,
  wall: 1,
  holeR: 0.0065,
  chimney: 0.003,
  holes: 4,
  holes3: 5,
  holes4: 4,
  slitP: 0.0006,
  slitF: 0.0016,
  slitW: 0.01,
  uLoP: 22,
  uLoF: 30,
  uHiP: 34,
  uHiF: 60,
  jrP: 0.43,
  jrF: 0.43,
  jr2: 1,
  jr4: 0.8,
  cp: 0.5,
  jetFloor: 0.7,
  jetFollow: 0.3,
  ampP: 0.9,
  ampF: 0.85,
  ampReg: 0.4,
  ampHi: 1.4,
  offsetP: 0.3,
  offsetF: 0.6,
  vortex: 0.6,
  noise: 0.003,
  micAngle: 75,
  reg2: 74,
  reg3: 86,
  reg4: 97,
  amp4: 1.4,
  attack: 0.03,
  release: 0.05,
  tongue: 0.4,
  tongueTau: 0.02,
  vibDepth: 6,
  vibRate: 5,
  vibAmp: 1.5,
};

/**
 * Pitch correction, cents added to the target before the bore is cut (the embouchure, the jet transit and the lattice
 * pull the playing frequency). Measured from this model itself (not a recording) per semitone from midi 60 at
 * h = 0, 0.25, 0.5, 0.75, 1; piecewise linear in h. Made by scratchpad/flute/tune5.mjs.
 */
export const FLUTE_TUNE: JetTuning = {
  from: 60,
  rows: [
    [32.6, 5.6, 6.1, 8, 7.5, 7.1, 7.6, 7.5, 7.2, 6.1, 5.6, 4.2, 2.4, -3.1, 9.1, 8.3, 7.3, 5.8, 4.4, 2.1, 0.5, -3, -5.2, -7.9, -10.4, -20.1, 0.1, -1.2, -2, -2.3, -3.4, -2.9, -2, -3.4, -2, -6.4, -4.2, 0, 0, 0, 0],
    [29.3, -0.8, 1, 2, 2.8, 3.2, 3.6, 3.7, 3.3, 2.7, 1.7, 0.3, -1.4, -7.7, 7.3, 6.6, 5.4, 3.9, 2.3, 0.3, -1.5, -5, -7.4, -10.1, -12.6, -27.7, -1.1, -2.6, -3.4, -3.8, -4.8, -4.3, -3.3, -4.6, -3.1, -7.5, -2.1, -22.9, 2.7, 0, 4.6],
    [27, -4.1, -2.1, -1, 0.3, 1.1, 1.2, 1.3, 0.9, 0.4, -1.9, -2.2, -4.5, -12.2, 4.9, 4.2, 3.1, 1.5, 0, -2.1, -3.8, -7.5, -9.8, -12.6, -15, -29.5, -2.8, -4.3, -4.9, -5.5, -6.3, -5.7, -4.9, -6, -4.3, -8.6, -3, -28.5, 2.5, -17.5, 0],
    [25.6, -6.3, -4.1, -2.5, -0.4, 0.5, 0.4, 0.3, -0.1, -0.7, -5.5, -3, -5.1, -14.5, 2.1, 1.6, 0.5, -1.1, -2.7, -4.9, -6.5, -10.2, -12.5, -15.4, -17.7, -30, -4.7, -6.4, -6.4, -7.5, -7.8, -7, -6.8, -7.3, -5.3, -9.5, -3.7, -31, 0.4, -19.9, 13.7],
    [25.5, -7.1, -4.9, -2.8, -0.7, 0.1, 0, -0.4, -0.9, -1.1, -9.5, -3.5, -4.9, -14, -0.8, -1.4, -2.5, -4.2, -5.7, -8.1, -9.4, -13.4, -15.4, -18.6, -20.7, -32.3, -6.9, -8.7, -7.8, -9.7, -9.2, -8.2, -9.1, -8.4, -6.1, -10.2, -4.3, -32.7, -2.1, -22.6, 15.1],
  ],
};

function build(p: FlutePhysParams): ModelSpec {
  return {
    name: "flute",
    family: "airjet",
    mono: true,
    source: () => ({ ratio: [1], db: [0] }),
    phase: { rule: "random", align: () => 0 },
    physical: fluteVoice(p, FLUTE_TUNE),
    onsetLead: true,
    softest: { 85: 0.25 }, // C#6 is weak and 0.15 s late at the very softest breath
    addons: [
      // vibrato: ampDb drives the blowing pressure (gainAt), the pitch part stays small
      { id: "vibrato", params: { depth: p.vibDepth, rate: p.vibRate, delay: 0.2, fade: 0.5, ampDb: p.vibAmp, jitter: 0.2 } },
      { id: "fluctuation", params: { cents: 1.5, ampDb: 0.4, specDb: 0, rate: 2 } },
    ],
    techniques: {
      // the voice plays these itself (breath pulses, flutter-tongue, natural harmonics)
      tremolo: { remove: ["tremolo"] },
      flutter: { remove: ["flutter"] },
      staccato: { remove: ["vibrato"] },
      sul_ponticello: {},
      harmonics: { scale: { vibrato: 0.5 } },
    },
  };
}

export const FLUTE_PHYS_PREVIEW: InstrumentModel<FlutePhysParams> = {
  name: "flute",
  family: "airjet",
  params: FLUTE,
  meta: META,
  build,
};
