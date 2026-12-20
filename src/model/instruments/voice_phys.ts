/**
 * Physical singing voice: female_voice (soprano / alto, vowels only, no words). Voice: physical/voice.ts — a later
 * male_voice reuses it with its own numbers (longer, heavier folds; a longer tract and trachea).
 *
 * Design values; sources:
 *  - Glottis (geometric model): female vocal folds L0 = 12 mm, thickness T0 = 4 mm, f_nat = 200 Hz (Birkholz, Drechsel & Stone,
 *    Interspeech 2019, female setting). Length grows as (f0/200)^0.5 but within 0.9–1.5 × L0 (design value; Birkholz 2019 is proportional to f0).
 *    Upper-edge phase lag 50°, amplitude 1 mm at 800 Pa (same paper). Above 330 Hz the amplitude shrinks as (330/f0)^0.35
 *    (folds get thinner and tighter on high notes, design value). Posterior chink length 4 mm (A_chink = 2·x_rest·4 mm, same paper).
 *  - Dynamics (h = 0 / 0.5 / 1): lung pressure 350 / 750 / 1500 Pa × (f0/330)^0.6 (within the common range for singing, design value); fold rest
 *    position x_rest and pulse skew s are set so that Rd (Fant 1995) measured in renders is ≈ 1.6–2.0 soft, ≈ 1.0–1.3 normal, ≈ 0.5–0.7 loud
 *    (the Rd assignment is an estimate): x_rest 0.55 / 0.35 / 0.15 mm, s 0 / 0.2 / 0.4 (v3–v6; changed in v7 as below). Double pulse d is 0: trying 0.05
 *    gave a −35 dB component at subharmonic positions (half the f0 spacing). In Birkholz 2019 too, d = 0 and 0.05 were
 *    preferred over 0.1 (the top-rated female setting is d = 0.05).
 *  - Breath add-on 1: opens both edges 0.6 mm wider (the posterior chink grows with it, design value).
 *  - Contact width of the fold cover 0.15 mm (design value; v4 0.15, v5–v6 0.25, back to 0.15 in v7 — to reduce the 'megaphone' sound).
 *    v7: rest position 0.70 / 0.50 / 0.30 mm, skew 0 / 0.1 / 0.25 (less pressed, source H1–H2 ≈ 9–10 dB at C4 normal): rounds the closure to reduce the highs of loud high notes.
 *  - Aspiration: Re_c 1200, gain 7 and low-pass (v5: 3-pole 2 kHz; v4 3-pole 2.5 kHz, v3 2-pole 3 kHz) are design values set so that voiced ÷ aspiration
 *    at 2–4 kHz above the glottis is roughly 10–20 dB at normal level (Klatt & Klatt 1990: aspiration is common in the F3 band of female voices — the numeric
 *    target is an estimate).
 *  - Vocal tract: 37 sections × 3.97 mm = 14.7 cm (female tract ≈ 14–15 cm, Fitch & Giedd 1999 — to be verified). Loss constants and wall values are
 *    in the physical/voice.ts header (female measurements of Hanna, Smith & Wolfe 2016). Velum junction after section 16 (estimate).
 *  - Below the glottis: trachea 1.8 cm² × 11 cm, bronchi widening toward the lungs 2.4 cm, lung-end reflection −0.8 (all estimates; female subglottal
 *    resonance values to be verified). The first subglottal resonance lands near 600–700 Hz.
 *  - Vowel area functions: not MRI data, but fitted so this tube (with walls and losses) gives published female mean F1/F2/F3 (7-term cosine
 *    of log area, 0.15–9 cm²). a = /ɑ/ 850/1220/2810, i = /i/ 310/2790/3310, u = /u/ 370/950/2670 Hz
 *    (Peterson & Barney, JASA 24(2), 1952). e·o are Korean ㅔ·ㅗ: mean F1/F2 of 5 Seoul women 575/2520, 494/811 Hz
 *    (Seong Cheoljae (성철재), "Acoustic analysis of eight Korean monophthongs" (한국어 단모음 8개에 대한 음향분석), Journal of the Acoustical Society of Korea (한국음향학회지) 23(6), 2004, 454–461, Table 3; speech, citation form).
 *    F3 is not in that paper, so e 3000, o 2700 Hz are estimates. (In v2, e·o were English /ɛ/·/ɔ/.)
 *  - Humming "m": an even 2.5 cm² tube with closed lips (0.005 cm²), velum open 1 cm². Nasal tract: 28 sections (11 cm, estimate), 0.6 →
 *    2.8 → 0.5 cm², nostrils 0.7 cm² (all estimates, to be verified).
 *  - Formant tuning on high notes: blend log areas toward an "open" jaw-dropped shape (the front of the a shape widened, mouth area up to 15 cm²)
 *    to keep F1 ≥ 1.08·f0; if still short, raise the larynx and pull the lips back to shorten the tube by up to 6 sections (2.4 cm, estimate).
 *    FEMALE_JAW_F1 was measured by rendering this tube (not a recording).
 *  - Wobble: Klatt flutter FL 25 % (Klatt & Klatt 1990: 25 % is "fairly realistic"; by formula rms ≈ 10.6 cents; slow wobble measured
 *    low-passed in renders ≈ 6 cents rms), per-period pitch 0.5 % and amplitude 5 % standard deviation (design value; measured jitter
 *    0.4–0.6 %, shimmer 0.1–0.5 dB), lung pressure rms 2 % (below 2 Hz).
 *  - Vibrato: 60 cents, 5.8 Hz, starts after 0.35 s over 0.4 s, rate and depth wobble slightly (trained singers 5.5–6.7 Hz,
 *    extent ±34–123 cents, mean ±71 — Prame, JASA 96(4), 1994 / JASA 102(1), 1997, checked via secondary sources, original to be verified;
 *    the values themselves are design values).
 *  - No numbers measured from recordings are used.
 */
import type { InstrumentModel, ModelSpec, ParamMeta } from "../types.js";
import { voiceVoice, type VoiceCfg, type VoiceProbe } from "../physical/voice.js";

const N = 37;

export const FEMALE_VOWELS: Record<string, number[]> = {
  a: [2.693, 2.375, 1.882, 1.388, 0.995, 0.728, 0.565, 0.481, 0.457, 0.482, 0.559, 0.695, 0.901, 1.188, 1.556, 1.998, 2.499, 3.049, 3.642, 4.286, 4.988, 5.748, 6.546, 7.332, 8.038, 8.593, 8.947, 9, 9, 8.963, 8.818, 8.7, 8.639, 8.638, 8.679, 8.733, 8.769],
  e: [0.786, 0.773, 0.757, 0.761, 0.808, 0.929, 1.17, 1.601, 2.321, 3.423, 4.901, 6.519, 7.801, 8.287, 7.869, 6.848, 5.661, 4.621, 3.846, 3.327, 3.002, 2.795, 2.637, 2.469, 2.265, 2.035, 1.816, 1.653, 1.582, 1.64, 1.872, 2.352, 3.18, 4.448, 6.112, 7.834, 8.976],
  i: [3.213, 3.212, 3.252, 3.406, 3.772, 4.482, 5.715, 7.672, 9, 9, 9, 9, 9, 9, 9, 5.964, 3.7, 2.337, 1.565, 1.137, 0.899, 0.762, 0.673, 0.605, 0.544, 0.486, 0.44, 0.414, 0.421, 0.475, 0.607, 0.871, 1.36, 2.193, 3.413, 4.801, 5.78],
  o: [7.85, 6.987, 5.549, 3.963, 2.584, 1.581, 0.944, 0.579, 0.386, 0.295, 0.271, 0.303, 0.413, 0.663, 1.179, 2.164, 3.801, 5.986, 8.105, 9, 9, 8.222, 6.951, 5.895, 5.239, 4.99, 5.084, 5.409, 5.781, 5.956, 5.723, 5.055, 4.139, 3.236, 2.526, 2.068, 1.849],
  u: [4.577, 5.384, 7.084, 9, 9, 9, 9, 6.899, 3.819, 1.94, 1.018, 0.619, 0.475, 0.478, 0.621, 0.969, 1.647, 2.724, 3.995, 4.902, 4.981, 4.338, 3.466, 2.752, 2.33, 2.195, 2.306, 2.613, 2.998, 3.25, 3.139, 2.625, 1.921, 1.291, 0.859, 0.616, 0.511],
  m: Array.from({ length: N }, (_, k) => (k >= N - 2 ? 0.005 : 2.5)),
};

/** open-jaw shape for formant tuning (the 'a' shape with the jaw dropped further) and F1 along the blend toward it */
export const FEMALE_OPEN = [1.676, 1.572, 1.389, 1.166, 0.943, 0.75, 0.6, 0.498, 0.44, 0.423, 0.447, 0.519, 0.656, 0.879, 1.215, 1.679, 2.261, 3.058, 4.17, 5.537, 7.146, 9.022, 11.245, 13.928, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15];
export const FEMALE_JAW_B = [0, 0.2, 0.4, 0.6, 0.8, 1];
export const FEMALE_JAW_F1: Record<string, number[]> = {
  a: [850, 870, 889, 906, 923, 937],
  e: [575, 713, 840, 929, 962, 937],
  i: [310, 448, 622, 799, 914, 937],
  o: [493, 572, 657, 748, 842, 937],
  u: [370, 473, 588, 709, 828, 937],
  m: [0, 0, 0, 0, 0, 0],
};

/** subglottal areas, cm², lungs → glottis: bronchi widening toward the lungs, then the trachea (estimates) */
export const FEMALE_SUB = [5, 4, 3.2, 2.6, 2.2, 2.0, ...Array.from({ length: 28 }, () => 1.8)];

export function femaleCfg(p: Record<string, number>, vowels = FEMALE_VOWELS, jawF1 = FEMALE_JAW_F1): VoiceCfg {
  const mm = 1e-3;
  return {
    glottis: { L0: p.foldLen * mm, T0: p.foldThick * mm, fNat: 200, lenExp: 0.5, lenMin: 0.9, lenMax: 1.5, phase: p.phaseLag, xmax800: 1e-3, fHigh: 330, relExp: 0.35, chinkLen: 4 * mm, contact: p.contact * mm, softMin: 8 },
    effort: {
      ps: [p.psSoft, p.psMid, p.psLoud],
      xRest1: [p.restSoft * mm, p.restMid * mm, p.restLoud * mm],
      xRest2: [p.restSoft * mm, p.restMid * mm, p.restLoud * mm],
      skew: [p.skewSoft, p.skewMid, p.skewLoud],
      xRel: [1, 1, 1],
      dPulse: [p.dPulse, p.dPulse, 0],
    },
    psExp: p.psExp,
    fRef: 330,
    breathRest: 0.6 * mm,
    reC: 1200,
    noise: p.noise,
    noiseHz: p.noiseHz,
    noisePoles: p.noisePoles,
    noiseAt: 1,
    tractN: N,
    velum: 16,
    loss0: p.loss0,
    loss1: p.loss1,
    walls: { m: 15, k: 2.1e5, r: 1e4 },
    nasal: Array.from({ length: 28 }, (_, k) => { const x = k / 27; return 0.6 + 2.2 * Math.sin(Math.PI * Math.min(1, x * 1.15)) + (x > 0.9 ? -0.3 : 0); }),
    nostril: 0.7,
    velumOpen: 1.0e-4,
    sub: FEMALE_SUB,
    lungRefl: -0.8,
    vowels,
    open: FEMALE_OPEN,
    jawJ: FEMALE_JAW_B,
    jawF1,
    tuneRatio: p.tuneRatio,
    jawMax: 1,
    raiseMax: 6,
    shorten: p.tractShorten,
    wobble: { flutter: p.flutter, jitter: p.jitter, shimmer: p.shimmer, psDrift: p.psDrift, psDriftHz: 2 },
    rise: [0.06, 0.012],
    release: 0.07,
    vowelGlide: 0.08,
    slurGlide: 0.05,
  };
}

const FEMALE = {
  foldLen: 11, foldThick: 3.4, phaseLag: 50,
  psSoft: 350, psMid: 750, psLoud: 1500, psExp: 0.6,
  restSoft: 0.7, restMid: 0.55, restLoud: 0.35, skewSoft: 0, skewMid: 0.05, skewLoud: 0.15, dPulse: 0,
  noise: 7, noiseHz: 2000, noisePoles: 3, contact: 0.2, loss0: 0.0022, loss1: 0.0008,
  flutter: 25, jitter: 0.004, shimmer: 0.04, psDrift: 0.035,
  vibDepth: 40, vibRate: 5.8, vibDelay: 0.45, tuneRatio: 1.08, tractShorten: 2, scoopCents: 35, scoopTau: 0.05,
};
type FP = typeof FEMALE & Record<string, number>;

const META = {
  foldLen: { min: 8, max: 20, step: 0.5, effect: "vocal-fold length at the natural pitch, mm (a male voice ≈ 16): longer = more flow, a bigger, darker voice" },
  foldThick: { min: 2, max: 8, step: 0.1, effect: "fold thickness, mm: more air mass in the glottis, a more skewed flow pulse" },
  phaseLag: { min: 0, max: 120, step: 1, effect: "how far (degrees) the upper fold edge lags the lower one (the wave travelling up the folds)" },
  psSoft: { min: 150, max: 1500, step: 10, effect: "lung pressure for the softest notes, Pa" },
  psMid: { min: 300, max: 2500, step: 10, effect: "lung pressure for medium notes, Pa" },
  psLoud: { min: 500, max: 4000, step: 10, effect: "lung pressure for the loudest notes, Pa" },
  psExp: { min: 0, max: 1.5, step: 0.05, effect: "how much the pressure rises with pitch: × (f0 / 330 Hz)^psExp" },
  restSoft: { min: -0.3, max: 2, step: 0.05, effect: "rest opening of the folds when soft, mm (larger = breathier, longer open phase)" },
  restMid: { min: -0.3, max: 2, step: 0.05, effect: "rest opening at medium loudness, mm" },
  restLoud: { min: -0.5, max: 2, step: 0.05, effect: "rest opening when loud, mm (below 0 = pressed together: short open phase, bright)" },
  skewSoft: { min: -0.5, max: 0.6, step: 0.05, effect: "flow-pulse skew when soft (slow opening, quick closing = brighter)" },
  skewMid: { min: -0.5, max: 0.6, step: 0.05, effect: "flow-pulse skew at medium loudness" },
  skewLoud: { min: -0.5, max: 0.6, step: 0.05, effect: "flow-pulse skew when loud" },
  dPulse: { min: 0, max: 0.3, step: 0.01, effect: "double pulsing (every 2nd cycle slightly weaker): a touch of roughness" },
  noise: { min: 0, max: 20, step: 0.1, effect: "turbulence strength of the glottal jet (aspiration; made by the flow, nothing mixed in)" },
  noiseHz: { min: 1000, max: 12000, step: 100, effect: "upper corner of the turbulence spectrum, Hz" },
  noisePoles: { min: 1, max: 4, step: 1, effect: "order of the turbulence spectrum's fall above noiseHz (each pole −6 dB/oct; the lips add +6)" },
  contact: { min: 0, max: 0.3, step: 0.005, effect: "soft contact of the fold covers, mm: the folds meet gradually instead of slapping shut (rounder, less fizzy highs)" },
  loss0: { min: 0, max: 0.01, step: 0.0001, effect: "tract wall/viscous loss per section (wider formant bandwidths)" },
  loss1: { min: 0, max: 0.01, step: 0.0001, effect: "extra loss in narrow parts of the tract (÷ √area)" },
  flutter: { min: 0, max: 60, step: 1, effect: "slow pitch flutter, Klatt FL percent (25 ≈ natural sustained vowel)" },
  jitter: { min: 0, max: 0.02, step: 0.0005, effect: "cycle-to-cycle pitch variation (rms share)" },
  shimmer: { min: 0, max: 0.2, step: 0.005, effect: "cycle-to-cycle fold-amplitude variation (rms share)" },
  psDrift: { min: 0, max: 0.1, step: 0.005, effect: "slow lung-pressure wander, rms share (below ≈ 2 Hz)" },
  vibDepth: { min: 0, max: 150, step: 1, effect: "default vibrato depth, cents" },
  vibRate: { min: 3, max: 8, step: 0.1, effect: "default vibrato rate, Hz" },
  vibDelay: { min: 0, max: 1.5, step: 0.05, effect: "seconds before the vibrato starts" },
  tuneRatio: { min: 0, max: 1.5, step: 0.01, effect: "formant tuning: keep F1 above f0 × this on high notes (0 = off)" },
  scoopCents: { min: 0, max: 100, step: 1, effect: "a phrase starts this many cents below the note and slides up (0 = straight onto the pitch)" },
  scoopTau: { min: 0.01, max: 0.2, step: 0.005, effect: "time constant of that slide up, s" },
  tractShorten: { min: 0, max: 4, step: 1, effect: "vocal tract shorter by this many sections (3.97 mm each) at every pitch: all formants up by 37/(37 − n) — a smaller, younger-sounding singer" },
} satisfies Record<string, ParamMeta>;

export function femaleSpec(p: FP, probe?: VoiceProbe): ModelSpec {
  return {
    name: "female_voice",
    family: "voice",
    mono: true,
    source: () => ({ ratio: [1], db: [0] }),
    phase: { rule: "random", align: () => 0 },
    physical: voiceVoice(femaleCfg(p), probe),
    addons: [
      { id: "vibrato", params: { depth: p.vibDepth, rate: p.vibRate, delay: p.vibDelay, fade: 0.4, ampDb: 0.3, jitter: 0.2 } },
      // a phrase starts from a little below the note and settles (a singer finding the pitch)
      ...(p.scoopCents ? [{ id: "onset_pitch", params: { cents: -p.scoopCents, tau: p.scoopTau, spread: 0.4, velScale: 0.3 } }] : []),
    ],
    techniques: {},
  };
}

export const FEMALE_VOICE_PHYS: InstrumentModel<FP> = {
  name: "female_voice",
  family: "voice",
  params: FEMALE as FP,
  meta: META,
  build: (p) => femaleSpec(p),
};
