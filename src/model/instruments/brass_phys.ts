/**
 * PREVIEW: trumpet, French horn and trombone as physically structured models (lips, mouthpiece cup, throat,
 * backbore, leadpipe, valve/slide tube, taper, Bessel bell). Not registered in index.ts: the additive brass in
 * winds.ts stays until the user has listened.
 *
 * Design values; sources: see physical/brass.ts. Dimensions are typical instrument values (estimate, to be verified):
 *  - Trumpet (B♭): total tube ≈ 1.4 m, main bore radius ≈ 5.8 mm, bell mouth radius ≈ 6 cm (Fletcher & Rossing 1998, ch. 14;
 *    Benade 1976). Open-tube harmonic series pedal B♭2, valves = 0–6 semitones.
 *  - Horn (F/B♭ double): F side ≈ 3.7 m, B♭ side ≈ 2.8 m, a narrow bore flaring in a long cone, bell radius ≈ 15 cm, hand in the bell
 *    (same book). B♭ side from sounding C#4 (61) (design value following playing practice).
 *  - Trombone (B♭ tenor): tube ≈ 2.9 m, slide radius ≈ 7 mm, bell radius ≈ 10.8 cm, 7 slide positions = 0–6 semitones.
 *  - Harmonics used: 2–6, 8–10, 12 (the 7th and 11th are out of tune and avoided in fingering by convention; the horn F side
 *    does not go up to 16 but switches to the B♭ side — design value).
 *  - Ranges match the instrument list (engine/instruments): trumpet F#3–D6, horn F2–F5, trombone E2–F5.
 *  - Shared design values (found by rendering, estimate): lip resonance = note × 0.7, Q 10, rest gap 0.06 mm (reference note), contact stiffness ×6,
 *    contact damping 1.6 (v2: 1 → 1.6; softer and lossier when the lips close, so the high harmonics of f are reduced).
 *    Blowing pressure = per-note measured threshold × (p 1.3 … f 5, horn 6; trombone p 1.15 … f 4), soft ceiling pMax·tanh(P/pMax)
 *    (trumpet 20, trombone 14, horn 16 kPa; design value — only the trend that pressure rises steeply for higher and louder notes
 *    comes from Fletcher & Tarnopolsky 1999). The player's pressure limit keeps shock waves from growing too large at high ff notes.
 *  - v2 mouthpiece cup (deeper cup = darker sound, estimate): trumpet 0.8 → 1.2 cm³, horn 2 → 2.6 cm³, trombone 3 → 4 cm³.
 *  - Horn: funnel mouthpiece (cup 2 cm³, long throat), hand = blocks 80% of the area 12 cm inside the bell mouth (estimate) → dark.
 *  - Trumpet attack bite: tongue-release pressure push ×2.5, τ 20 ms (design value; chosen to keep the old trumpet's 'biting' attack).
 *  - Vibrato: trumpet 8, trombone 4 cents (same as winds.ts), none on horn. tremolo = breath pulsing, flutter = tongue roll
 *    (24 Hz mouth-pressure modulation), harmonics = softly covered tone (narrower pressure range), accent/marcato = tongue push +0.9/+0.6 ×P,
 *    breath ×1.1/×1.15 (design value; the generic accent add-on's gain is not used because it multiplies breath pressure and overshoots).
 *  - biteFrom/biteHiExp (reducing the tongue push on high notes) are off by default (0): reducing it removes the first 'popping' start
 *    of high notes, but the threshold pressure rises and, once the table is re-measured, high notes get bright again (v2.1 test).
 *  No numbers measured from recordings are used. The pitch correction table was measured by rendering this model.
 */
import type { InstrumentModel, ModelSpec, ParamMeta, AddOnUse } from "../types.js";
import { brassVoice, harmonicFingering, type BrassPhys, type Threshold, type Tuning } from "../physical/brass.js";

interface BrassParams extends BrassPhys {
  [k: string]: number;
  /** vibrato depth cents (0 = none) */
  vibrato: number;
}

const META: { [K in keyof BrassParams]: ParamMeta } = {
  lipW: { min: 0.004, max: 0.02, step: 0.0005, effect: "vibrating lip width m: more = louder, fuller" },
  lipH0: { min: 0, max: 0.001, step: 0.00002, effect: "lip rest opening m at the reference note: more = airier, easier, less buzz" },
  lipMu: { min: 0.3, max: 8, step: 0.1, effect: "lip mass per area kg/m²: more = stiffer response, darker, harder to start" },
  lipMuExp: { min: 0, max: 2, step: 0.05, effect: "how fast the lip mass falls with pitch" },
  lipH0Exp: { min: 0, max: 2, step: 0.05, effect: "how fast the rest opening closes with pitch" },
  lipQ: { min: 0.5, max: 10, step: 0.1, effect: "lip resonance sharpness: more = surer slotting, buzzier" },
  lipRatio: { min: 0.6, max: 1.2, step: 0.01, effect: "lip resonance re. the note (outward-striking lips sound above it)" },
  lipDepth: { min: 0, max: 0.008, step: 0.0005, effect: "lip channel depth m: more = rounder soft notes (air inertia in the lip opening)" },
  contact: { min: 0, max: 50, step: 0.5, effect: "lip contact stiffness when closed (× lip stiffness): more = shorter closed phase" },
  contactDamp: { min: 0, max: 10, step: 0.1, effect: "lip contact damping (soft lips): more = smaller, rounder buzz" },
  refMidi: { min: 40, max: 80, step: 1, effect: "reference note for the lip and pressure scalings" },
  pP: { min: 1, max: 3, step: 0.05, effect: "blowing pressure at pp (× the note's threshold)" },
  pF: { min: 1.5, max: 15, step: 0.1, effect: "blowing pressure at ff (× threshold): shock waves grow with it" },
  pRef: { min: 300, max: 8000, step: 50, effect: "threshold estimate at the reference note, Pa (used without a table)" },
  pExp: { min: 0, max: 2, step: 0.05, effect: "threshold rise with pitch (used without a table)" },
  pMax: { min: 4000, max: 30000, step: 500, effect: "highest blowing pressure, Pa" },
  cupVol: { min: 2e-7, max: 8e-6, step: 1e-7, effect: "mouthpiece cup volume m³: more = darker, rounder" },
  throatR: { min: 0.001, max: 0.004, step: 0.0001, effect: "throat radius m: smaller = brighter, more resistance" },
  throatLen: { min: 0.003, max: 0.03, step: 0.001, effect: "throat length m" },
  backLen: { min: 0.02, max: 0.12, step: 0.005, effect: "backbore length m" },
  leadR: { min: 0.003, max: 0.007, step: 0.0001, effect: "leadpipe entry radius m" },
  leadLen: { min: 0.05, max: 1, step: 0.01, effect: "leadpipe length m" },
  boreR: { min: 0.004, max: 0.009, step: 0.0001, effect: "main bore radius m" },
  taperLen: { min: 0, max: 2, step: 0.05, effect: "conical bell-section length m (0 = none)" },
  taperR: { min: 0, max: 0.03, step: 0.0005, effect: "radius at the end of the taper m" },
  bellLen: { min: 0.2, max: 1, step: 0.01, effect: "bell flare length m" },
  bellR: { min: 0.04, max: 0.2, step: 0.002, effect: "bell mouth radius m" },
  bellEps: { min: 0.3, max: 1.2, step: 0.02, effect: "Bessel flare exponent: more = flare later and faster" },
  hand: { min: 0, max: 0.95, step: 0.01, effect: "hand in the bell (closed area fraction): more = darker, flatter" },
  handPos: { min: 0.03, max: 0.3, step: 0.01, effect: "hand distance from the mouth m" },
  handSpread: { min: 0.02, max: 0.2, step: 0.01, effect: "hand extent m" },
  lossFitHz: { min: 2000, max: 16000, step: 500, effect: "wall-loss fit frequency: higher = the bore damps the shock-wave highs as physics says" },
  wall: { min: 0.3, max: 3, step: 0.05, effect: "wall losses (× textbook)" },
  shock: { min: 0, max: 3, step: 0.05, effect: "nonlinear steepening (× physical): ff blare" },
  noise: { min: 0, max: 0.1, step: 0.005, effect: "turbulence on the lip flow" },
  attack: { min: 0.002, max: 0.08, step: 0.001, effect: "pressure ramp at the start s" },
  release: { min: 0.01, max: 0.3, step: 0.005, effect: "pressure ramp after key-up s" },
  bite: { min: 0, max: 2, step: 0.05, effect: "tongue-release pressure push (× P)" },
  biteTau: { min: 0.003, max: 0.08, step: 0.001, effect: "how long the push lasts s" },
  biteFrom: { min: 40, max: 90, step: 1, effect: "midi above which the tongue push shrinks" },
  biteHiExp: { min: 0, max: 4, step: 0.1, effect: "tongue push shrinks above the reference note (0 = same everywhere)" },
  accPush: { min: 0, max: 2, step: 0.05, effect: "accent: extra tongue push (added to bite)" },
  accBreath: { min: 1, max: 1.5, step: 0.01, effect: "accent: breath pressure factor" },
  marPush: { min: 0, max: 3, step: 0.05, effect: "marcato: extra tongue push (added to bite)" },
  marBreath: { min: 1, max: 1.6, step: 0.01, effect: "marcato: breath pressure factor" },
  vibrato: { min: 0, max: 30, step: 1, effect: "vibrato depth cents (0 = none)" },
};

const TRUMPET: BrassParams = {
  lipW: 0.008, lipH0: 0.00006, lipMu: 1.5, lipMuExp: 0.5, lipH0Exp: 1, lipQ: 10, lipRatio: 0.7, lipDepth: 0.003, contact: 6, contactDamp: 1.6, refMidi: 65,
  pP: 1.3, pF: 5, pRef: 1800, pExp: 0.9, pMax: 20000,
  cupVol: 1.2e-6, throatR: 0.0018, throatLen: 0.008, backLen: 0.06, leadR: 0.0045, leadLen: 0.25,
  boreR: 0.0058, taperLen: 0, taperR: 0, bellLen: 0.5, bellR: 0.061, bellEps: 0.7,
  hand: 0, handPos: 0.12, handSpread: 0.06,
  wall: 1, lossFitHz: 4000, shock: 1, noise: 0.01, attack: 0.0015, release: 0.05, bite: 2.5, biteTau: 0.02, biteFrom: 74, biteHiExp: 0, accPush: 0.9, accBreath: 1.1, marPush: 0.6, marBreath: 1.15, vibrato: 8,
};

const FRENCH_HORN: BrassParams = {
  lipW: 0.009, lipH0: 0.00006, lipMu: 2, lipMuExp: 0.5, lipH0Exp: 1, lipQ: 10, lipRatio: 0.7, lipDepth: 0.003, contact: 6, contactDamp: 1.6, refMidi: 60,
  pP: 1.3, pF: 6, pRef: 1200, pExp: 1, pMax: 16000,
  cupVol: 2.6e-6, throatR: 0.0021, throatLen: 0.015, backLen: 0.06, leadR: 0.0045, leadLen: 0.6,
  boreR: 0.006, taperLen: 1.2, taperR: 0.016, bellLen: 0.55, bellR: 0.155, bellEps: 0.8,
  hand: 0.8, handPos: 0.12, handSpread: 0.06,
  wall: 1, lossFitHz: 4000, shock: 1, noise: 0.01, attack: 0.002, release: 0.08, bite: 1.5, biteTau: 0.03, biteFrom: 67, biteHiExp: 0, accPush: 0.9, accBreath: 1.1, marPush: 0.6, marBreath: 1.15, vibrato: 0,
};

const TROMBONE: BrassParams = {
  lipW: 0.012, lipH0: 0.00006, lipMu: 2.5, lipMuExp: 1, lipH0Exp: 1, lipQ: 10, lipRatio: 0.7, lipDepth: 0.003, contact: 6, contactDamp: 1.6, refMidi: 53,
  pP: 1.15, pF: 4, pRef: 800, pExp: 1, pMax: 14000,
  cupVol: 4e-6, throatR: 0.0032, throatLen: 0.008, backLen: 0.07, leadR: 0.005, leadLen: 0.25,
  boreR: 0.0069, taperLen: 0.8, taperR: 0.013, bellLen: 0.55, bellR: 0.108, bellEps: 0.75,
  hand: 0, handPos: 0.12, handSpread: 0.06,
  wall: 1, lossFitHz: 4000, shock: 1, noise: 0.01, attack: 0.0015, release: 0.07, bite: 2.0, biteTau: 0.025, biteFrom: 62, biteHiExp: 0, accPush: 0.9, accBreath: 1.1, marPush: 0.6, marBreath: 1.15, vibrato: 4,
};

const SERIES = [2, 3, 4, 5, 6, 8, 9, 10, 12];
export const BRASS_FINGERING = {
  trumpet: harmonicFingering(46, SERIES),
  french_horn: harmonicFingering(29, SERIES, 6, 34, 61),
  trombone: harmonicFingering(34, SERIES),
};

/**
 * Pitch correction, cents (applied to the tube length and the lip tuning), per semitone at h = 0 / 0.5 / 1.
 * Measured from this model itself by rendering it (not a recording): scratchpad brass/mktune.mjs.
 */
export const BRASS_TUNE: Record<string, Tuning | undefined> = {
  trumpet: {
    from: 54,
    p: [36.3, 31.4, 26.8, 23.1, 18.5, 5, 2.7, 1.5, 1.9, 4.3, 11.3, 18.6, 18.7, 26.8, 33.7, 37.7, 40.6, 35.7, 33.7, 32.1, 32.2, 28.3, 35.6, 43.4, 39.6, 42.2, 41.4, 48.8, 53.6, 58.8, 56.3, 65.1, 55.9],
    m: [15.6, 9.5, 4.6, 0, -4.9, -12.5, -15.2, -16.6, -16.7, -13.9, -9.2, -2.6, 1.1, 8, 13.3, 15.7, 17.6, 15.1, 14.3, 11.9, 8.6, 7.2, 9.8, 13.7, 14.8, 20.2, 22.6, 31.4, 35.6, 41.1, 39.1, 42.7, 38.6],
    f: [-1.6, -7.1, -11.7, -17.6, -23.6, -26.5, -29, -30.4, -29.9, -27.5, -23.5, -18.3, -10.8, -4.3, 0, 1.2, 2.6, 1.2, 0, -2.6, -5.6, -5.4, -3.3, 0, 1.9, 3.6, 6.7, 12, 22.9, 25.8, 24.6, 27.8, 29.3],
  },
  french_horn: {
    from: 41,
    p: [-10, 10.4, 34.3, 47.6, 49.7, 48, 45.6, 41.9, 31.2, 34.5, 18.3, 14.3, 16.1, 10.7, 22.1, 31.3, 34.7, 29.9, 28.2, 27.7, 58.1, 61.2, 51.5, 47, 45.8, 30.8, 36.6, 30.9, 21.4, 25.4, 39.6, 36.7, 34.6, 39.7, 29.2, 29.4, 27.8],
    m: [-56.1, -18.1, 8.3, 24, 29.9, 28.2, 21, 13.3, 6.2, 3.3, -5.2, -12.1, -15, -14.2, 2.4, 15.7, 18.6, 14.1, 13, 12.8, 35.1, 44.2, 37, 31.2, 29, 18.3, 22.5, 16.2, 6.4, 5.4, 6.4, 2, -2.5, 8.5, 5.8, 9.6, 11.4],
    f: [-77.1, -36.6, -8.7, 6.9, 12.7, 10.6, 3.2, -4.6, -10.9, -30.3, -47.4, -57.2, -57.1, -39.9, -48.8, 2.8, 5.8, 2.1, 1.1, 1.8, 22, 30.5, 25.5, 20.2, 17.1, 8.2, 12.5, 6.3, -3.6, -4.2, -2.6, -7.2, -12.6, -9.9, -8.2, -4.4, -1.3],
  },
  trombone: {
    from: 40,
    p: [30.8, 26.7, 20.2, 17.3, 20.8, 20.5, 28, 25.9, 35.6, 42.7, 45.1, 43.7, 39.2, 33.1, 23.4, 20, 14.1, 6.5, 5.9, -3.9, 4.7, 12.1, 18.9, 15.5, 16.3, 16.6, 11.7, 21.8, 27.5, 26.2, 21.6, 12.7, 19, 19.5, 18.8, 22, 28.1, 29.8],
    m: [10.7, 6.1, -0.9, -4.2, -3.1, 0, 6.4, 9.4, 19.6, 27.3, 29.7, 27.9, 21.6, 15.1, 6.3, 0, -6.9, -14.1, -16.7, -19.2, -10.3, -1.7, 3, 0, 0, 1.1, -1.2, 9, 14.1, 12, 7.8, 0, 6, 7.1, 6, 8.6, 16.6, 17.2],
    f: [-7.5, -11.9, -19.7, -22.9, -21.4, -17.9, -10.4, -3.7, 5.4, 13.5, 16.7, 13.8, 8.3, 1, -6.2, -12.2, -21.3, -29, -30.9, -31.5, -22.5, -14.5, -9.7, -10.3, -12.1, -11.7, -12.7, -2.3, 2, 0, -5.7, -10.9, -4.2, -2.4, -3.7, 0, 7.8, 5.3],
  },
};
/**
 * Lowest blowing pressure (Pa) at which each note starts and holds with the tongued attack, per semitone.
 * Measured from this model itself (not a recording): scratchpad brass/mkthr.mjs. Regenerate both tables after
 * changing the lip, mouthpiece or bore values.
 */
export const BRASS_THR: Record<string, Threshold | undefined> = {
  trumpet: { from: 54, pa: [246, 261, 278, 296, 320, 518, 529, 537, 529, 507, 483, 456, 568, 514, 490, 511, 525, 659, 733, 851, 987, 1310, 1358, 1457, 1777, 1691, 1703, 1510, 1468, 1703, 2479, 3361, 6008] },
  french_horn: { from: 41, pa: [209, 272, 236, 229, 217, 203, 195, 195, 268, 284, 302, 316, 351, 518, 490, 425, 379, 446, 473, 584, 390, 641, 749, 614, 525, 1090, 987, 1001, 1121, 1153, 1397, 1632, 1935, 1976, 2959, 3131, 3660] },
  trombone: { from: 40, pa: [206, 201, 214, 212, 198, 202, 203, 307, 288, 268, 253, 243, 238, 234, 294, 311, 358, 401, 401, 673, 593, 525, 431, 529, 544, 552, 939, 809, 759, 875, 1212, 2309, 2342, 2623, 3001, 4012, 3583, 3532] },
};

/** notes that build slowly (horn, 0.15–0.4 s) or slip a semitone down (trombone) at the very softest breath */
const SOFTEST: Record<string, Record<number, number> | undefined> = {
  french_horn: { 49: 0.06, 50: 0.12, 52: 0.1 },
  trombone: { 75: 0.06, 77: 0.06 },
};

function make(name: "trumpet" | "french_horn" | "trombone", params: BrassParams): InstrumentModel<BrassParams> {
  const build = (p: BrassParams): ModelSpec => {
    const addons: AddOnUse[] = [
      // the player's breath and embouchure are never perfectly steady: small drift (ampDb drives the pressure)
      { id: "fluctuation", params: { cents: 1.2, ampDb: 0.3, specDb: 0, rate: 2.2 } },
    ];
    if (p.vibrato > 0) addons.push({ id: "vibrato", params: { depth: p.vibrato, rate: 5.3, delay: 0.35, fade: 0.45, ampDb: 0.4, jitter: 0.15 } });
    return {
      name,
      family: "lip",
      mono: true,
      source: () => ({ ratio: [1], db: [0] }),
      phase: { rule: "random", align: () => 0 },
      physical: brassVoice(p, BRASS_FINGERING[name], BRASS_TUNE[name], BRASS_THR[name]),
      onsetLead: true,
      softest: SOFTEST[name],
      addons,
      // the horn's low notes take ~0.3 s to build (measured at F2: −34 dB in the first 0.1 s, −13 dB steady), so the
      // calibration skips the onset; the faster trumpet and trombone keep the default
      ...(name === "french_horn" ? { levelSkip: 0.3 } : {}),
      techniques: {
        // the voice plays these itself (breath pulses, rolled tongue, tongue push)
        tremolo: { remove: ["tremolo"] },
        flutter: { remove: ["flutter"] },
        staccato: { remove: ["vibrato"] },
        // the voice plays accents itself (harder tongue push, a little more breath): the generic "accent" add-on's
        // gain would multiply the breath pressure (gainAt) and blow the note far past the accent it means
        accent: { remove: ["accent"] },
        marcato: { remove: ["accent"] },
        harmonics: {},
      },
    };
  };
  return { name, family: "lip", params, meta: META, build };
}

export const TRUMPET_PHYS_PREVIEW = make("trumpet", TRUMPET);
export const FRENCH_HORN_PHYS_PREVIEW = make("french_horn", FRENCH_HORN);
export const TROMBONE_PHYS_PREVIEW = make("trombone", TROMBONE);
