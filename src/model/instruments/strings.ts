/**
 * Model instruments: strings (bowed, plucked, struck_string).
 *
 * Design values; sources: string acoustics — Helmholtz stick-slip (1/n sawtooth + bow-position comb + corner shaped by bow force),
 * body resonances fixed in absolute Hz (air mode, wood modes, bridge hill; lower for larger instruments),
 * plucked strings (pluck-position comb, slope from the rounding by the finger, per-partial decay),
 * piano (inharmonicity B, hammer hardness, two-stage decay, unison beating, hammer noise, dampers) + tuned by ear.
 * Bowed sources and citations (Woodhouse 2014, Fletcher & Sanders 1967, Gough 2003, Dünnwald bands etc.): docs/research/bowed.md.
 * Harp/pizzicato/piano sources and citations (Chadefaux 2012, Le Carrou 2007, Askenfelt & Jansson 1990, Fletcher 1964,
 * Conklin 1999, Bank & Sujbert 2005, Weinreich 1977): docs/research/plucked.md.
 * No numbers measured from recordings are used. Body curves are in src/model/families/strings.ts.
 */
import {
  BASS_BODY,
  CELLO_BODY,
  HARP_BODY,
  PIANO_BOARD,
  VIOLA_BODY,
  VIOLIN_BODY,
  bodyDb,
  bowedSpec,
  pianoSource,
  pluckedSpec,
  type Body,
} from "../families/strings.js";
import { lerp, smooth } from "../lib.js";
import type { InstrumentModel, ModelSpec, ParamMeta } from "../types.js";

// ---------------------------------------------------------------------------
// bowed: shared parameter set
// ---------------------------------------------------------------------------
interface BowedP extends Record<string, number> {
  betaP: number;
  betaF: number;
  comb: number;
  kneeP: number;
  kneeF: number;
  body: number;
  bow: number;
  scratch: number;
  attack: number;
  release: number;
  vibDepth: number;
  vibRate: number;
  pizzT60: number;
}

const bowedMeta = (maxKnee: number): { [K in keyof BowedP]: ParamMeta } => ({
  betaP: { min: 0.04, max: 0.25, step: 0.005, effect: "bow distance from the bridge (fraction of the string) when soft: larger = rounder, sul tasto-like" },
  betaF: { min: 0.04, max: 0.25, step: 0.005, effect: "bow distance from the bridge when loud: smaller = brighter, more edge" },
  comb: { min: 0, max: 1, step: 0.05, effect: "depth of the bow-position notches (missing partials at multiples of 1/β)" },
  kneeP: { min: 300, max: maxKnee, step: 50, effect: "Hz where soft notes start losing highs (light bow = rounded saw corner)" },
  kneeF: { min: 500, max: maxKnee * 2, step: 50, effect: "Hz where loud notes start losing highs (heavy bow = sharp corner)" },
  body: { min: 0, max: 2, step: 0.05, effect: "strength of the body resonances and their shimmer under vibrato" },
  bow: { min: -60, max: -15, step: 1, effect: "bow friction noise level (dB re tone): more = breathier, rosin-y" },
  scratch: { min: 0, max: 15, step: 0.5, effect: "brightness/roughness of the note start before the string settles" },
  attack: { min: 0.01, max: 0.4, step: 0.005, effect: "longer = slower, softer bow starts" },
  release: { min: 0.05, max: 1.2, step: 0.01, effect: "how long the string rings after the bow stops" },
  vibDepth: { min: 0, max: 50, step: 1, effect: "vibrato depth, cents" },
  vibRate: { min: 3, max: 8, step: 0.1, effect: "vibrato speed, Hz" },
  pizzT60: { min: 0.2, max: 6, step: 0.05, effect: "pizzicato ring length at middle C (s)" },
});

interface BowedInfo {
  name: string;
  body: Body;
  maxFreq: number;
  mono: boolean;
  align0: number;
  /** pizz: pluck point and decay shape */
  pizzBeta: number;
  pizzPitchExp: number;
  /** solo vowel voicing scale (see vowelDb) */
  vowel?: number;
  ensemble?: ModelSpec["ensemble"];
}

function pizzFor(i: BowedInfo, p: BowedP, bodyAmt = p.body): ModelSpec {
  return pluckedSpec({
    name: `${i.name} (pizz.)`,
    mono: false,
    body: i.body,
    bodyAmt,
    maxFreq: Math.min(i.maxFreq, 9000),
    beta: i.pizzBeta,
    slopeP: -11,
    slopeF: -8,
    comb: 0.8,
    t60: p.pizzT60,
    t60b: p.pizzT60 * 2.5,
    mixDb: -14,
    pitchExp: i.pizzPitchExp,
    hiExp: 0.8,
    couple: 0.6,
    maxT: 6,
    // fleshy fingertip leaving the string, a little snap against the fingerboard
    strike: { level: -24, hz: 1100, q: 0.7, tau: 0.005, click: -40, velHz: 0.6, pink: 0.3 },
    sharp: 4,
    attack: 0.003,
    phaseAlign: 0.5,
    damp: 0.1,
    ensemble: i.ensemble ? { ...i.ensemble, spreadSec: Math.min(0.025, i.ensemble.spreadSec) } : undefined,
  });
}

function colLegnoFor(i: BowedInfo, p: BowedP): ModelSpec {
  // the stick bounces off the string near the bow point: a hard, narrow strike → bright, very short
  return pluckedSpec({
    name: `${i.name} (col legno)`,
    mono: false,
    body: i.body,
    bodyAmt: p.body,
    maxFreq: Math.min(i.maxFreq, 10000),
    beta: lerpBeta(p),
    slopeP: -7,
    slopeF: -5,
    comb: 0.7,
    t60: 0.35,
    t60b: 1.0,
    mixDb: -18,
    pitchExp: 0.4,
    hiExp: 1,
    couple: 0.8,
    maxT: 1.5,
    // wooden click of the bow stick
    strike: { level: -6, hz: 2600, q: 1.1, tau: 0.006, click: -12, velHz: 0.4, pink: 0.25 },
    sharp: 0,
    attack: 0.001,
    phaseAlign: 0.7,
    damp: 0.06,
    ensemble: i.ensemble,
  });
}
const lerpBeta = (p: BowedP) => (p.betaP + p.betaF) / 2;

function bowedModel(i: BowedInfo, params: BowedP, maxKnee: number): InstrumentModel<BowedP> {
  return {
    name: i.name,
    family: "bowed",
    params,
    meta: bowedMeta(maxKnee),
    build(p) {
      return bowedSpec({
        name: i.name,
        mono: i.mono,
        body: i.body,
        bodyAmt: p.body,
        maxFreq: i.maxFreq,
        betaP: p.betaP,
        betaF: p.betaF,
        comb: p.comb,
        kneeP: p.kneeP,
        kneeF: p.kneeF,
        align0: i.align0,
        bow: p.bow,
        scratch: p.scratch,
        attack: p.attack,
        release: p.release,
        vibDepth: p.vibDepth,
        vibRate: p.vibRate,
        ensemble: i.ensemble,
        vowel: i.vowel,
        pizz: () => pizzFor(i, p),
        colLegno: () => colLegnoFor(i, p),
      });
    },
  };
}

// ---------------------------------------------------------------------------
// violin, cello, contrabass
// ---------------------------------------------------------------------------
const VIOLIN: BowedInfo = { name: "violin", body: VIOLIN_BODY, maxFreq: 12000, mono: true, vowel: 1, align0: 0.15, pizzBeta: 0.3, pizzPitchExp: 0.5 };
const violin = bowedModel(
  VIOLIN,
  { betaP: 0.13, betaF: 0.085, comb: 0.5, kneeP: 1800, kneeF: 9000, body: 1, bow: -24, scratch: 7, attack: 0.03, release: 0.3, vibDepth: 18, vibRate: 5.8, pizzT60: 1.0 },
  6000,
);

const CELLO: BowedInfo = { name: "cello", body: CELLO_BODY, maxFreq: 9000, mono: true, vowel: 0.45, align0: 0.2, pizzBeta: 0.28, pizzPitchExp: 0.5 };
const cello = bowedModel(
  CELLO,
  { betaP: 0.13, betaF: 0.085, comb: 0.5, kneeP: 1100, kneeF: 5500, body: 1, bow: -26, scratch: 6, attack: 0.045, release: 0.4, vibDepth: 16, vibRate: 5.4, pizzT60: 1.6 },
  4000,
);

const BASS: BowedInfo = { name: "contrabass", body: BASS_BODY, maxFreq: 6000, mono: true, vowel: 0.24, align0: 0.25, pizzBeta: 0.25, pizzPitchExp: 0.4 };
const contrabass = bowedModel(
  BASS,
  { betaP: 0.12, betaF: 0.08, comb: 0.45, kneeP: 650, kneeF: 3200, body: 1, bow: -26, scratch: 5, attack: 0.065, release: 0.5, vibDepth: 14, vibRate: 5, pizzT60: 2.0 },
  2500,
);

// ---------------------------------------------------------------------------
// string_section: violins (and violas below G3), several players in stereo
// ---------------------------------------------------------------------------
interface SectionP extends BowedP {
  players: number;
  detune: number;
  spread: number;
  width: number;
}
const sectionParams: SectionP = {
  betaP: 0.14,
  betaF: 0.1,
  comb: 0.4,
  kneeP: 1500,
  kneeF: 7000,
  body: 0.9,
  bow: -30,
  scratch: 3,
  attack: 0.12,
  release: 0.45,
  vibDepth: 14,
  vibRate: 5.6,
  pizzT60: 0.8,
  players: 4,
  detune: 7,
  spread: 0.035,
  width: 0.85,
};
const string_section: InstrumentModel<SectionP> = {
  name: "string_section",
  family: "bowed",
  params: sectionParams,
  meta: {
    ...bowedMeta(6000),
    players: { min: 1, max: 8, step: 1, effect: "players per note (render cost grows with it)" },
    detune: { min: 0, max: 20, step: 0.5, effect: "random tuning spread between players, cents: more = lusher, less focused" },
    spread: { min: 0, max: 0.1, step: 0.005, effect: "random start-time spread between players, s: more = softer section attacks" },
    width: { min: 0, max: 1, step: 0.05, effect: "stereo spread of the players" },
  },
  build(p) {
    const ensemble = { players: Math.round(p.players), detuneCents: p.detune, spreadSec: p.spread, width: p.width };
    const vln: BowedInfo = { name: "string_section", body: VIOLIN_BODY, maxFreq: 11000, mono: false, align0: 0.1, pizzBeta: 0.3, pizzPitchExp: 0.5, ensemble };
    const vla: BowedInfo = { ...vln, body: VIOLA_BODY };
    const mk = (i: BowedInfo) => bowedModel(i, p, 6000).build(p) as ModelSpec;
    const specs = { vln: mk(vln), vla: mk(vla) };
    // violas take the notes below the violin's G string
    return (midi: number) => (midi < 55 ? specs.vla : specs.vln);
  },
};

// ---------------------------------------------------------------------------
// pizzicato: section pizz (cellos low, violas middle, violins high)
//
// Design values; sources: plucked string + bowed-string bodies (the violin/viola/cello body curves used as they are).
//  - Body: swapping bodies at a range boundary makes the timbre jump → blend the two bodies smoothly per semitone as a power sum
//    (this also matches a section, where two instrument groups really do play the overlapping range together).
//  - Pluck point: a nearly fixed spot near the end of the fingerboard → as the note rises (string shortens) the relative position β moves toward the middle.
//  - Decay: partials above the body resonances lose energy fast (couple); higher partials die faster, giving the "thung" sound.
// ---------------------------------------------------------------------------
const pizzParams = {
  /** pluck point at G3 (fraction of the string) */
  beta: 0.21,
  /** how fast the pluck point moves toward the middle as notes rise (octaves of β per octave) */
  betaRise: 0.45,
  slopeP: -10,
  slopeF: -7,
  /** ring at middle C, s (fast stage, slow stage) */
  t60: 1.3,
  t60b: 3,
  /** lower notes ring longer: × (C4/f0)^pitchExp */
  pitchExp: 0.6,
  hiExp: 0.5,
  /** extra loss of partials sitting on body resonances */
  couple: 0.3,
  body: 1.1,
  snap: -22,
  players: 3,
  detune: 5,
  width: 0.7,
};
/** body blend points (midi): cello → viola across 44..52, viola → violin across 53..61 */
const PIZZ_XFADE: [number, number][] = [
  [44, 52],
  [53, 61],
];
const pizzicato: InstrumentModel<typeof pizzParams> = {
  name: "pizzicato",
  family: "plucked",
  params: pizzParams,
  meta: {
    beta: { min: 0.1, max: 0.5, step: 0.01, effect: "pluck point at G3: small = near the bridge, thin and twangy; 0.5 = middle, round and hollow" },
    betaRise: { min: 0, max: 1, step: 0.05, effect: "how much the pluck point moves toward the string middle for higher notes (shorter stopped string)" },
    slopeP: { min: -16, max: -4, step: 0.5, effect: "brightness of soft plucks (dB/oct; −6 sharp, −12 soft fingertip)" },
    slopeF: { min: -16, max: -4, step: 0.5, effect: "brightness of hard plucks" },
    t60: { min: 0.1, max: 4, step: 0.05, effect: "ring of the first, fast stage at middle C (s)" },
    t60b: { min: 0.2, max: 10, step: 0.1, effect: "ring of the quiet second stage (s)" },
    pitchExp: { min: 0, max: 1, step: 0.05, effect: "how much longer low notes ring" },
    hiExp: { min: 0, max: 2, step: 0.05, effect: "how much faster upper partials die (more = duller quickly)" },
    couple: { min: 0, max: 2, step: 0.05, effect: "extra damping of partials on body resonances (more = shorter, woodier 'plunk')" },
    body: { min: 0, max: 2, step: 0.05, effect: "strength of the body resonances" },
    snap: { min: -50, max: -5, step: 1, effect: "finger/fingerboard snap noise at the start, dB" },
    players: { min: 1, max: 6, step: 1, effect: "players per note" },
    detune: { min: 0, max: 15, step: 0.5, effect: "tuning spread between players, cents" },
    width: { min: 0, max: 1, step: 0.05, effect: "stereo spread" },
  },
  build(p) {
    const ensemble = { players: Math.round(p.players), detuneCents: p.detune, spreadSec: 0.02, width: p.width };
    const bodies = [CELLO_BODY, VIOLA_BODY, VIOLIN_BODY];
    // weights of the three bodies for a note: smooth crossfades, never a hard switch
    const weights = (midi: number) => {
      const a = smooth(midi, PIZZ_XFADE[0][0], PIZZ_XFADE[0][1]);
      const b = smooth(midi, PIZZ_XFADE[1][0], PIZZ_XFADE[1][1]);
      return [1 - a, a * (1 - b), b];
    };
    const blend = (w: number[]) => (f: number) => {
      let pw = 0;
      for (let i = 0; i < 3; i++) if (w[i] > 1e-4) pw += w[i] * Math.pow(10, bodyDb(bodies[i], f, p.body) / 10);
      return 10 * Math.log10(Math.max(1e-12, pw));
    };
    const betaAt = (midi: number) => Math.min(0.42, p.beta * Math.pow(2, (p.betaRise * (midi - 55)) / 12));
    const cache = new Map<number, ModelSpec>();
    return (midi: number) => {
      const key = Math.round(midi);
      let s = cache.get(key);
      if (!s) {
        const w = weights(key);
        s = pluckedSpec({
          name: "pizzicato",
          mono: false,
          body: VIOLIN_BODY,
          bodyAmt: p.body,
          bodyFn: blend(w),
          betaAt,
          maxFreq: lerp(6000, 7000, 1 - w[0]),
          cap: 40,
          beta: p.beta,
          slopeP: p.slopeP,
          slopeF: p.slopeF,
          comb: 0.6,
          t60: p.t60,
          t60b: p.t60b,
          mixDb: -14,
          pitchExp: p.pitchExp,
          hiExp: p.hiExp,
          couple: p.couple,
          maxT: 6,
          strike: { level: p.snap, hz: 1100, q: 0.7, tau: 0.005, click: -40, velHz: 0.6, pink: 0.3 },
          sharp: 4,
          attack: 0.003,
          phaseAlign: 0.5,
          damp: 0.1,
          ensemble: ensemble.players > 1 ? ensemble : undefined,
        });
        cache.set(key, s);
      }
      return s;
    };
  },
};

// ---------------------------------------------------------------------------
// harp
//
// Design values; sources: harpists pluck at about 1/3–2/5 of the string (from the soundboard toward the neck) (Chadefaux et al., JASA 131, 2012)
// → a comb that weakens partials near the 3rd and 5th. The high cut from finger width (≈2 cm) is high at 7–10 kHz, so effectively a point excitation (same paper).
// At the end of the pluck the string also has velocity (kinetic energy 15–37%) → less dark than a displacement-only pluck (−6 dB/oct).
// The body is HARP_BODY in families/strings.ts (Le Carrou et al. 2007). Gut/nylon strings ring long (long aftersound).
// ---------------------------------------------------------------------------
const harpParams = {
  /** pluck point, fraction of the string (Chadefaux 2012: ≈1/3–2/5) */
  beta: 0.37,
  /** depth of the pluck-point notches (pluck point wanders from note to note, so not full) */
  comb: 0.6,
  slopeP: -9,
  slopeF: -5.5,
  t60: 4.5,
  t60b: 12,
  mixDb: -10,
  pitchExp: 0.75,
  hiExp: 0.6,
  body: 1,
  pluck: -28,
  /** tension modulation: hard plucks start sharp, cents */
  sharp: 5,
  maxT: 12,
};
const harp: InstrumentModel<typeof harpParams> = {
  name: "harp",
  family: "plucked",
  params: harpParams,
  meta: {
    beta: { min: 0.1, max: 0.5, step: 0.01, effect: "pluck point: small = près de la table (twangy, guitar-like), 0.5 = middle (round, hollow)" },
    comb: { min: 0, max: 1, step: 0.05, effect: "depth of the pluck-point notches (missing partials near multiples of 1/beta)" },
    slopeP: { min: -18, max: -3, step: 0.5, effect: "brightness of soft plucks (dB/oct)" },
    slopeF: { min: -18, max: -3, step: 0.5, effect: "brightness of hard plucks" },
    t60: { min: 0.5, max: 10, step: 0.1, effect: "ring of the fast stage at middle C, s" },
    t60b: { min: 1, max: 25, step: 0.5, effect: "ring of the slow stage at middle C, s" },
    mixDb: { min: -30, max: -3, step: 1, effect: "level where the slow stage takes over: higher = longer audible ring" },
    pitchExp: { min: 0, max: 1.2, step: 0.05, effect: "how much longer the bass strings ring" },
    hiExp: { min: 0, max: 2, step: 0.05, effect: "how much faster upper partials die" },
    body: { min: 0, max: 2, step: 0.05, effect: "soundbox resonance strength" },
    pluck: { min: -50, max: -10, step: 1, effect: "finger noise at the start, dB" },
    sharp: { min: 0, max: 20, step: 0.5, effect: "cents a hard pluck starts sharp (tension) before settling" },
    maxT: { min: 2, max: 25, step: 0.5, effect: "longest ring rendered, s (render time)" },
  },
  build(p) {
    return pluckedSpec({
      name: "harp",
      mono: false,
      body: HARP_BODY,
      bodyAmt: p.body,
      maxFreq: 8000,
      cap: 40,
      beta: p.beta,
      slopeP: p.slopeP,
      slopeF: p.slopeF,
      comb: p.comb,
      t60: p.t60,
      t60b: p.t60b,
      mixDb: p.mixDb,
      pitchExp: p.pitchExp,
      hiExp: p.hiExp,
      couple: 0.3,
      maxT: p.maxT,
      strike: { level: p.pluck, hz: 1600, q: 0.7, tau: 0.004, click: -42, velHz: 0.6, pink: 0.2 },
      sharp: p.sharp,
      attack: 0.004,
      phaseAlign: 0.4,
      damp: 0.12,
    });
  },
};

// ---------------------------------------------------------------------------
// piano
//
// Design values; sources: hammer–string contact time is ≈4 ms in the bass, <1 ms at the top, and changes only by about ±20 % from p to ff at C4
// (Askenfelt & Jansson 1990) → most of the dynamic brightness change comes from the felt's nonlinear stiffness (harder blow = sharper force pulse)
// → the corner frequency changes a little, the slope above it a lot. Inharmonicity B grows toward the treble (top ≈0.024,
// Fletcher 1964). Bass phantom partials (longitudinal vibration, Conklin 1999; Bank & Sujbert 2005): at f_m+f_n, proportional to the square of level.
// ---------------------------------------------------------------------------
const pianoParams = {
  /** inharmonicity at middle C */
  bMid: 3.5e-4,
  /** octaves-of-B per octave going up (treble strings get short and stiff) */
  trebleRise: 1.45,
  /** hammer roll-off corner at mf, middle C, Hz */
  hammerHz: 1400,
  /** octaves the corner moves between p and f (contact time changes only ~±20 %) */
  hardness: 1.5,
  /** roll-off above the corner at p and at f, dB/oct (felt nonlinearity) */
  slopeP: -18,
  slopeF: -8,
  /** strike point, fraction of the string */
  strike: 0.12,
  /** phantom partials at f, dB re. the transverse product (−60 = off) */
  phantom: -8,
  /** longitudinal mode / f0 (formant of the phantom series) */
  longRatio: 14,
  /** 0..1: hammer-impulse phase coherence (sharper attack) vs random phases */
  coherent: 0.6,
  /** prompt / after-sound decay at middle C, s, and the after-sound level */
  t60: 6,
  t60b: 20,
  mixDb: -10,
  hiExp: 0.45,
  /** unison mistuning, cents */
  unison: 0.8,
  hammer: -25,
  damper: 0.22,
  /** soundboard low corner, Hz */
  board: 100,
};
const piano: InstrumentModel<typeof pianoParams> = {
  name: "piano",
  family: "struck_string",
  params: pianoParams,
  meta: {
    bMid: { min: 0, max: 0.002, step: 0.00005, effect: "string stiffness at middle C: more = more stretched, metallic partials" },
    trebleRise: { min: 0, max: 2, step: 0.05, effect: "how fast stiffness grows toward the treble" },
    hammerHz: { min: 400, max: 4000, step: 50, effect: "brightness at mf (hammer felt corner frequency)" },
    hardness: { min: 0, max: 4, step: 0.1, effect: "how far the corner moves from soft to loud (shorter contact when loud)" },
    slopeP: { min: -30, max: -4, step: 0.5, effect: "roll-off above the corner for soft notes, dB/oct (steeper = rounder, more muffled pp)" },
    slopeF: { min: -30, max: -4, step: 0.5, effect: "roll-off above the corner for loud notes, dB/oct (shallower = harder, more clangy ff)" },
    strike: { min: 0.05, max: 0.25, step: 0.005, effect: "hammer point: partial number 1/strike is suppressed" },
    phantom: { min: -60, max: 6, step: 1, effect: "phantom partials in bass/tenor (longitudinal string motion): more = metallic, 'grand' ff bass; −60 = off" },
    longRatio: { min: 6, max: 30, step: 0.5, effect: "longitudinal mode as a multiple of f0: where the phantom partials are strongest" },
    coherent: { min: 0, max: 1, step: 0.05, effect: "phase coherence of the hammer blow: more = sharper, more percussive attack" },
    t60: { min: 0.5, max: 12, step: 0.1, effect: "prompt-sound decay at middle C, s" },
    t60b: { min: 2, max: 40, step: 0.5, effect: "after-sound decay at middle C, s" },
    mixDb: { min: -30, max: -3, step: 1, effect: "after-sound level: higher = longer singing sustain" },
    hiExp: { min: 0, max: 1.5, step: 0.05, effect: "how much faster upper partials die (more = mellows quickly)" },
    unison: { min: 0, max: 4, step: 0.1, effect: "mistuning of the 2–3 strings per note, cents: more = more beating / honky-tonk" },
    hammer: { min: -50, max: -6, step: 1, effect: "hammer knock and key thump level, dB" },
    damper: { min: 0.05, max: 1, step: 0.01, effect: "damper time at key-up, s" },
    board: { min: 40, max: 250, step: 5, effect: "soundboard low corner, Hz: higher = thinner bass fundamentals" },
  },
  build(p) {
    const src = {
      bMid: p.bMid,
      trebleRise: p.trebleRise,
      bassRise: 0.6,
      hammerHz: p.hammerHz,
      hardness: p.hardness,
      slopeP: p.slopeP,
      slopeF: p.slopeF,
      strike: p.strike,
      combFloor: 0.15,
      phantom: p.phantom,
      longRatio: p.longRatio,
      phantomTop: 64,
      coherent: p.coherent,
      maxFreq: 10000,
    };
    const board: Body = { ...PIANO_BOARD, low: p.board };
    const spec: ModelSpec = {
      name: "piano",
      family: "struck_string",
      mono: false,
      maxFreq: 10000,
      source: (midi, h) => pianoSource(midi, h, src),
      resonator: (f) => bodyDb(board, f),
      phase: { rule: "random", align: () => 0 },
      addons: [
        { id: "attack", params: { time: 0.002, curve: 0.8, softer: 0 } },
        { id: "string.decay", params: { t60: p.t60, t60b: p.t60b, mixDb: p.mixDb, pitchExp: 0.6, hiExp: p.hiExp, couple: 0, maxT: 30, free: 0 } },
        { id: "piano.unison", params: { cents: p.unison } },
        { id: "piano.hammer", params: { knock: p.hammer, thump: p.hammer + 2 } },
        { id: "piano.damper", params: { time: p.damper } },
      ],
      techniques: {
        staccato: { use: [{ id: "piano.damper", params: { time: Math.min(p.damper, 0.12) } }] },
      },
    };
    return spec;
  },
};

export const STRING_MODELS: Record<string, InstrumentModel<any>> = { violin, cello, contrabass, string_section, harp, pizzicato, piano };
