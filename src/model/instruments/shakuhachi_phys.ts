/**
 * Physical shakuhachi (尺八): standard 1.8-shaku instrument in D, end-blown, five holes. Voice: physical/shakuhachi.ts
 * (its header has the physics and most sources).
 *
 * Design values; sources (no numbers measured from recordings are used):
 *  - Length 54.5 cm, lowest note D4, open-hole notes D F G A C D, range two octaves and a part of a third; strong 2nd and
 *    3rd harmonics and audible blowing noise (Wikipedia, "Shakuhachi").
 *  - No chimney, no resonator behind the jet, nearly cylindrical bore, opening baffled by the face (J. Wolfe, UNSW, "Some
 *    shakuhachi acoustics").
 *  - Cross-fingerings often sharpen the second register (S. Yoshikawa & K. Kajiwara, "Cross fingerings and associated
 *    intonation anomaly in the shakuhachi", Acoust. Sci. & Tech. 36(4) 314, 2015): why D5 and the notes above A5 have
 *    their own fingerings here. The table SHAKU_HIGH was found by calculation and rendering with this model (every pattern of open holes × resonance;
 *    the most stable one near this bore's length was kept). They are not the fingerings of a playing chart.
 *  - Bore radius, taper, holes, wall, jet speeds (within the 20–60 m/s range given for flutes in jet.ts, softer at pp), jet
 *    growth, offset and turbulence: estimates. They were chosen by a parameter search on this model for a strong 2nd and
 *    3rd harmonic that grow with the breath, even open notes, dimmer in-between notes, and a sure start at pp. The taper
 *    (foot 0.76 × the top) is stronger than "slightly reverse-conical" suggests: it keeps the closed bore's 4th and 5th
 *    harmonics from sticking out.
 */
import type { InstrumentModel, ModelSpec, ParamMeta } from "../types.js";
import type { JetTuning } from "../physical/jet.js";
import { shakuhachiVoice, type HighFingering, type ShakuPhys } from "../physical/shakuhachi.js";

type P = ShakuPhys & Record<string, number>;

export const SHAKUHACHI: P = {
  radius: 0.01,
  taper: 0.76,
  embR: 0.0065,
  embT: 0.0034,
  wall: 1.8,
  gap: 0.006,
  holeR: 0.0055,
  chimney: 0.0058,
  slitP: 0.0007,
  slitF: 0.0014,
  slitW: 0.012,
  uLoP: 16,
  uLoF: 22,
  uHiP: 30.5,
  uHiF: 43,
  jrP: 0.413,
  jrF: 0.42,
  jr2: 1,
  jr3: 1,
  cp: 0.5,
  jetFloor: 0.7,
  jetFollow: 0.4,
  ampP: 3.6,
  ampF: 2.8,
  amp2: 1.4,
  amp3: 2.2,
  growSt: 0.13,
  offsetP: 0.17,
  offsetF: 0.7,
  vortex: 0.49,
  noise: 0.012,
  micAngle: 65,
  headShare: 0.5,
  shadeH: 0.3,
  meriU: 0.1,
  growW: 2.9,
  growK: 5,
  attack: 0.05,
  release: 0.09,
  push: 0.15,
  pushTau: 0.03,
  yuriCents: 80,
  yuriRate: 4.6,
  yuriDelay: 0.35,
  level: 0.1,
  levelOct: 10.5,
};
/** fingerings of D5 and above A5: open holes (lowest first) and the resonance they sound */
export const SHAKU_HIGH: Record<number, HighFingering> = {
  74: { open: [0, 0, 0, 0.15, 0], mode: 2 }, // D5 with hole 4 a little open as a vent: closed, an accented start could lock onto the next resonance
  82: { open: [0, 1, 1, 0, 0], mode: 3 },
  83: { open: [0, 1, 0, 1, 0], mode: 3 },
  84: { open: [0, 1, 1, 1, 0], mode: 3 },
  85: { open: [0, 1, 1, 0, 1], mode: 3 },
  86: { open: [0, 0, 0, 1, 0], mode: 4 },
  87: { open: [1, 1, 0, 0, 1], mode: 4 },
  88: { open: [0, 1, 1, 0, 0], mode: 4 },
  89: { open: [1, 1, 1, 0, 1], mode: 4 },
  90: { open: [0, 0, 1, 0, 0], mode: 5 },
};
/** cents added to the target before the bore is set: measured from this model itself, per semitone at h = 0, ¼, ½, ¾, 1 */
// TUNE-BEGIN
export const SHAKU_TUNE: JetTuning = {
  from: 57,
  rows: [
    [-25.4, -24.2, -23.1, -22.1, -21.2, -20.4, -41.8, -31.2, -22.3, -28.3, -20.3, -26.3, -19.7, -32, -24.5, -19.1, -23, -5.4, -17.5, -11.7, -7.2, -10.7, -6.6, -9.6, -6.4, -4.5, -6.9, -6, -6, -0.3, -1.4, -1.7, 0.3, 0.1],
    [-24.7, -23.7, -22.8, -21.9, -21.1, -20.4, -44.7, -32.6, -22.1, -29.8, -20.3, -28, -20.2, -35.2, -26.3, -19.5, -24.8, -5.7, -20.4, -13.1, -7.3, -12.2, -6.9, -11.1, -6.8, -4.8, -7, -6.3, -6, -0.3, -1.7, -1.8, 0.3, 0.1],
    [-24, -23.2, -22.5, -21.8, -21.1, -20.5, -48, -33.8, -22.3, -31.1, -20.5, -29.5, -21, -38.5, -27.8, -20.1, -26.3, -5.9, -22.9, -14.2, -7.5, -13.5, -7.3, -12.4, -7.2, -5.3, -7.1, -6.8, -6.1, -0.4, -2, -1.9, 0.2, 0.1],
    [-23.3, -22.8, -22.3, -21.8, -21.3, -20.8, -51.3, -35, -22.6, -32.4, -20.9, -30.7, -21.9, -41.7, -29.3, -20.9, -27.1, -6.1, -24.5, -15.2, -7.9, -15, -7.8, -13.4, -7.6, -5.9, -7.2, -7.3, -6.3, -0.6, -2.4, -2.1, 0.1, 0],
    [-22.7, -22.5, -22.2, -21.9, -21.5, -21.1, -54.3, -42.1, -23.1, -39.7, -21.4, -37, -22.8, -44.7, -35.7, -21.9, -33.5, -6.3, -24.9, -18.4, -8.3, -18.3, -8.3, -17, -7.9, -6.6, -7.3, -7.9, -6.5, -0.8, -2.9, -2.4, -0.1, -0.1],
  ],
};
// TUNE-END

const META: { [K in keyof ShakuPhys]: ParamMeta } = {
  radius: { min: 0.008, max: 0.012, step: 0.0001, effect: "bore radius at the window, m" },
  taper: { min: 0.7, max: 1, step: 0.01, effect: "foot radius re. the window end: smaller = upper harmonics less aligned, softer tone" },
  embR: { min: 0.004, max: 0.009, step: 0.0001, effect: "window left open by lip and chin, radius m: smaller = covered, darker" },
  embT: { min: 0.001, max: 0.008, step: 0.0002, effect: "wall at the blowing edge, m" },
  wall: { min: 0.3, max: 3, step: 0.05, effect: "bore wall losses (× textbook)" },
  gap: { min: 0, max: 0.05, step: 0.001, effect: "loss under a finger shading a hole: more = in-between notes dimmer, less sure" },
  holeR: { min: 0.004, max: 0.007, step: 0.0001, effect: "finger-hole radius m" },
  chimney: { min: 0.002, max: 0.01, step: 0.0002, effect: "finger-hole depth (bamboo wall) m" },
  slitP: { min: 0.0003, max: 0.002, step: 0.00005, effect: "lip slit height at pp m" },
  slitF: { min: 0.0005, max: 0.003, step: 0.00005, effect: "lip slit height at ff m: bigger = more flow, louder" },
  slitW: { min: 0.006, max: 0.018, step: 0.0005, effect: "lip opening width m" },
  uLoP: { min: 10, max: 40, step: 0.5, effect: "jet speed m/s, D4, pp" },
  uLoF: { min: 15, max: 50, step: 0.5, effect: "jet speed m/s, D4, ff" },
  uHiP: { min: 15, max: 60, step: 0.5, effect: "jet speed m/s, F6, pp" },
  uHiF: { min: 20, max: 70, step: 0.5, effect: "jet speed m/s, F6, ff" },
  jrP: { min: 0.3, max: 0.55, step: 0.005, effect: "jet travel time × frequency at pp" },
  jrF: { min: 0.3, max: 0.55, step: 0.005, effect: "the same at ff" },
  jetFloor: { min: 0.2, max: 1, step: 0.05, effect: "slowest jet (× target) the travel time follows in the attack" },
  jetFollow: { min: 0, max: 1, step: 0.05, effect: "how far pitch and colour follow breath pulses" },
  jr2: { min: 0.6, max: 1.2, step: 0.01, effect: "jet travel multiplier in the second register" },
  jr3: { min: 0.6, max: 1.2, step: 0.01, effect: "jet travel multiplier above A5" },
  cp: { min: 0.3, max: 0.7, step: 0.01, effect: "jet wave speed re. jet speed" },
  ampP: { min: 0.5, max: 6, step: 0.05, effect: "jet growth at pp: more = speaks more easily, richer" },
  ampF: { min: 0.5, max: 6, step: 0.05, effect: "jet growth at ff: more = richer, edgier" },
  amp2: { min: 0.5, max: 4, step: 0.05, effect: "jet growth multiplier in the second register" },
  amp3: { min: 0.5, max: 5, step: 0.05, effect: "jet growth multiplier above A5" },
  growSt: { min: 0.02, max: 0.5, step: 0.01, effect: "how fast a disturbance the jet still amplifies (Strouhal number)" },
  offsetP: { min: -1.5, max: 1.5, step: 0.05, effect: "jet offset from the edge at pp: away from 0 = more 2nd harmonic" },
  offsetF: { min: -1.5, max: 2, step: 0.05, effect: "the same at ff" },
  vortex: { min: 0, max: 1.5, step: 0.01, effect: "vortex-shedding contraction (smaller = more loss when loud), 0 = off" },
  noise: { min: 0, max: 0.1, step: 0.001, effect: "jet turbulence (breath inside the tone)" },
  micAngle: { min: 0, max: 90, step: 1, effect: "listener angle from the flute axis" },
  headShare: { min: 0, max: 1, step: 0.05, effect: "in-between notes: share of the drop made with the head (rest: half-hole)" },
  shadeH: { min: 0, max: 0.6, step: 0.05, effect: "in-between notes: share of the dynamic given up (dimmer)" },
  meriU: { min: 0, max: 0.2, step: 0.01, effect: "jet speed given up per semitone of meri" },
  growW: { min: 0, max: 5, step: 0.1, effect: "how much a covered window weakens the jet (dimmer meri)" },
  growK: { min: 0, max: 8, step: 0.1, effect: "how much kari (an opened window) strengthens the jet" },
  attack: { min: 0.005, max: 0.2, step: 0.005, effect: "breath ramp at the note start, s" },
  release: { min: 0.01, max: 0.3, step: 0.005, effect: "breath ramp at the end, s" },
  push: { min: 0, max: 1, step: 0.05, effect: "extra breath at the start" },
  pushTau: { min: 0.005, max: 0.1, step: 0.005, effect: "how long the push lasts, s" },
  yuriCents: { min: 0, max: 150, step: 5, effect: "yuri depth at weight 1, cents each way" },
  yuriRate: { min: 2, max: 7, step: 0.1, effect: "yuri rate once it is up to speed, Hz" },
  yuriDelay: { min: 0, max: 1.5, step: 0.05, effect: "still time before the yuri, s" },
  level: { min: 0.01, max: 1, step: 0.01, effect: "output scale" },
  levelOct: { min: 0, max: 15, step: 0.5, effect: "high notes held back, dB per octave" },
};

export const SHAKUHACHI_PHYS: InstrumentModel<P> = {
  name: "shakuhachi",
  family: "airjet",
  params: SHAKUHACHI,
  meta: META,
  build: (p): ModelSpec => ({
    name: "shakuhachi",
    family: "airjet",
    piece: "shakuhachi",
    mono: true,
    source: () => ({ ratio: [1], db: [0] }),
    phase: { rule: "random", align: () => 0 },
    physical: shakuhachiVoice(p, SHAKU_TUNE, SHAKU_HIGH),
    ownLevel: true, // calibrating each register would lift the dim meri notes back up
    onsetLead: true,
    addons: [
      { id: "shaku.yuri", weight: 0.5 },
      { id: "fluctuation", params: { cents: 2.5, ampDb: 0.6, specDb: 0, rate: 1.6 } },
    ],
    techniques: {
      // the voice plays these itself
      tremolo: { remove: ["tremolo", "shaku.yuri"] },
      flutter: { remove: ["flutter", "shaku.yuri"] },
      staccato: { remove: ["shaku.yuri"] },
      trill: { remove: ["shaku.yuri"] },
    },
  }),
};
