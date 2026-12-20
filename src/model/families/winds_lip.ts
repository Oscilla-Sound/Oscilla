/**
 * Lip-reed (brass) family builder: trumpet, french_horn, trombone.
 *
 * Design values; sources: Benade "Fundamentals of Musical Acoustics" (1976, principles), Wolfe/UNSW "Brass
 * instrument (lip reed) acoustics" (https://newt.phys.unsw.edu.au/jw/brassacoustics.html:
 * trombone crescendo: fundamental +8 dB, 9th harmonic and up +45 dB; the trombone radiates like a megaphone above 700–800 Hz),
 * Hirschberg et al. 1996 "Shock waves in trombones" (JASA 99, 1754–1758: at ff nonlinear propagation in the bore
 * steepens the wavefront into a shock wave), Myers, Pyle, Gilbert, Campbell et al. 2012 JASA
 * (brassiness potential: the longer the cylindrical section = trombone/trumpet > horn; volume/pages to be verified),
 * formant: Backus "The Acoustical Foundations of Music" Ch.6 Table I via HyperPhysics
 * (https://hyperphysics.gsu.edu/hbase/Music/orchins.html: trumpet 1200–1400 / 2500 Hz,
 * trombone 600–800 Hz, horn 400–500 Hz). No numbers measured from recordings are used.
 *
 * - Source (by partial number): the lips let out a pressure pulse once per period.
 *   Soft = rounded pulse → steep slope; loud = nonlinear wave steepening in the long
 *   bore → energy pushed into upper partials, so the slope flattens strongly and late
 *   in the dynamic range (exponent `curve` on h).
 * - Phases (source.phase): soft = a smooth pulse (all cosines, peaks line up); loud = the
 *   pressure front steepens into a shock → a sawtooth-like steep rise (all sines in phase).
 *   `shock` blends cosine → sine phase with the dynamic. Besides being the physical
 *   waveform, the steep-front shape has a much lower crest factor than an aligned pulse,
 *   so ff brass stays loud after normalisation instead of being a thin spike train.
 *   Two more design-value terms smooth the front: `disp` (bell dispersion — high partials radiate
 *   from deeper in the flare, so they lead: φ = −disp·f[kHz]² cycles, ≈1 ms at 5 kHz for
 *   0.1) and `jitter` (fixed per-partial scatter: the real bore is not exactly harmonic, and
 *   for the horn the listener hears mostly room reflections of a backwards bell).
 *   Model-only check (C4 ff, base tone): trumpet crest 16.1 → 9.0 dB, trombone 14.1 → 8.6 dB.
 * - Resonator (absolute Hz, stays in place under vibrato):
 *   · bell radiation: below the bell cutoff most energy is reflected back into the bore
 *     (≈ +6 dB/oct radiation efficiency) → highpass at `bellHz`;
 *   · mouthpiece cup + backbore → main formant `formantHz` and a weaker second `formant2Hz`;
 *   · above `topHz` the spectrum falls by `topSlope`; loud playing raises the corner
 *     (×`topRise`) and flattens the fall (shock waves carry the highs);
 *   · `handHz` (horn): the hand in the bell plus the backwards bell = a fixed lowpass that
 *     does not open with dynamics (0 = none).
 */
import { harmonic, highpassDb, partialsUnder, peakDb, rolloffDb } from "../lib.js";
import type { AddOnUse, InstrumentModel, ModelSpec, ParamMeta } from "../types.js";

export interface LipParams extends Record<string, number> {
  /** slope at p / f, dB per octave of partial number */
  slopeP: number;
  slopeF: number;
  /** exponent on h for the slope change (>1 = brightening only near f) */
  curve: number;
  /** bell radiation cutoff, Hz */
  bellHz: number;
  /** mouthpiece formant centre Hz and level dB */
  formantHz: number;
  formantDb: number;
  /** second (upper) formant Hz and dB */
  formant2Hz: number;
  formant2Db: number;
  /** upper roll-off corner at p (Hz) and how much f raises it (×) */
  topHz: number;
  topRise: number;
  /** fall above the corner at p, dB/oct (f is 5 dB/oct flatter) */
  topSlope: number;
  /** hand-in-bell lowpass, Hz (0 = none) */
  handHz: number;
  /** 0..1: how far the waveform turns into a steep shock front at f (phase) */
  shock: number;
  /** bell dispersion: phase lead of a partial at f kHz = disp · f² cycles */
  disp: number;
  /** fixed per-partial phase scatter, ± cycles (0 = ideal waveform, 0.5 = random phases) */
  jitter: number;
  /** attack bite (brightness dB at f) and roughness dB */
  bite: number;
  rough: number;
  /** onset scoop, cents (negative = from below) */
  scoop: number;
  /** vibrato depth, cents (0 = none) */
  vibrato: number;
  /** breath noise level dB */
  breath: number;
  /** attack time s */
  attack: number;
}

export const LIP_META: { [K in keyof LipParams]: ParamMeta } = {
  slopeP: { min: -24, max: -4, step: 0.5, effect: "higher = brighter soft notes" },
  slopeF: { min: -12, max: 2, step: 0.5, effect: "higher = brassier loud notes" },
  curve: { min: 0.5, max: 3, step: 0.1, effect: "higher = the tone stays round until near forte, then flares" },
  bellHz: { min: 200, max: 2000, step: 25, effect: "higher = thinner low partials (bell lets less bass out)" },
  formantHz: { min: 300, max: 2500, step: 25, effect: "centre of the mouthpiece 'body' bump" },
  formantDb: { min: 0, max: 12, step: 0.5, effect: "more = stronger, more focused core" },
  formant2Hz: { min: 800, max: 5000, step: 50, effect: "centre of the upper 'edge' bump" },
  formant2Db: { min: 0, max: 10, step: 0.5, effect: "more = more edge / ring" },
  topHz: { min: 800, max: 8000, step: 50, effect: "higher = more upper partials at p" },
  topRise: { min: 1, max: 4, step: 0.1, effect: "higher = loud notes open up more" },
  topSlope: { min: -30, max: -6, step: 0.5, effect: "lower = darker, more muffled top" },
  handHz: { min: 0, max: 6000, step: 50, effect: "hand-in-bell lowpass that stays put at f (0 = off); lower = darker horn" },
  shock: { min: 0, max: 1, step: 0.05, effect: "more = steeper, saw-like loud waveform (fuller, less spiky ff)" },
  disp: { min: 0, max: 0.3, step: 0.005, effect: "more = softer-edged wave (highs lead the lows); 0 = razor-sharp front" },
  jitter: { min: 0, max: 0.5, step: 0.01, effect: "more = less ideal, less spiky waveform (0.5 = random phases)" },
  bite: { min: 0, max: 18, step: 0.5, effect: "more = brighter, splashier loud attacks" },
  rough: { min: 0, max: 10, step: 0.5, effect: "more = raspier loud attacks" },
  scoop: { min: -60, max: 0, step: 1, effect: "more negative = notes slide up into pitch more" },
  vibrato: { min: 0, max: 30, step: 1, effect: "vibrato depth in cents (0 = none)" },
  breath: { min: -70, max: -20, step: 1, effect: "more = more air noise" },
  attack: { min: 0.005, max: 0.12, step: 0.005, effect: "longer = softer note starts" },
};

/** deterministic small phase scatter per partial (cycles, −0.5..0.5) — no rng in a pure source */
const scatter = (k: number) => {
  const x = Math.sin(k * 12.9898 + 4.1414) * 43758.5453;
  return x - Math.floor(x) - 0.5;
};

export function lipSpec(name: string, p: LipParams, maxFreq: number, extra: Partial<ModelSpec> = {}): ModelSpec {
  const shape = (h: number) => Math.pow(h, p.curve);
  const addons: AddOnUse[] = [
    { id: "attack", params: { time: p.attack, curve: 0.55, hiLag: 9, hiLagVel: 0.8, lagTime: 1.2, softer: 0.7 } },
    { id: "brass.bite", params: { bright: p.bite, rough: p.rough } },
    { id: "onset_pitch", params: { cents: p.scoop, tau: 0.03, spread: 0.5, velScale: -0.3 } },
    { id: "breath", params: { level: p.breath, hz: 1500, q: 0.7, onsetDb: 8, onsetTau: 0.03, hiss: -12, hissHz: 5000, pulse: 0.4, velScale: 0.4 } },
    { id: "fluctuation", params: { cents: 1.5, ampDb: 0.35, specDb: 0.6, rate: 2.2 } },
    { id: "release", params: { time: 0.14, hiFaster: 8 } },
  ];
  if (p.vibrato > 0) addons.push({ id: "vibrato", params: { depth: p.vibrato, rate: 5.3, delay: 0.35, fade: 0.45, ampDb: 0.4, jitter: 0.15 } });
  return {
    name,
    family: "lip",
    mono: true,
    maxFreq,
    source(midi, h) {
      const f0 = 440 * Math.pow(2, (midi - 69) / 12);
      const n = partialsUnder(f0, maxFreq, 48);
      const s = shape(h);
      const out = harmonic({ n, slope: p.slopeP + (p.slopeF - p.slopeP) * s });
      // smooth pulse (cos, 0.25) at p → shock front (sin, 0) at f; a little scatter, growing
      // with the partial number (the bore is not perfectly harmonic)
      const sh = p.shock * s;
      // + bell dispersion: high partials radiate from deeper inside the flare (shorter
      // effective length) → they lead a little; smears the shock edge like the real bell
      out.phase = out.ratio.map((r, k) => {
        const fk = (r * f0) / 1000;
        return 0.25 * (1 - sh) - p.disp * fk * fk + scatter(k + 1) * 2 * p.jitter * Math.min(1, k / 4);
      });
      return out;
    },
    resonator(f, h) {
      const s = shape(h);
      const top = p.topHz * (1 + (p.topRise - 1) * s);
      return (
        highpassDb(f, p.bellHz, 6) +
        peakDb(f, p.formantHz, p.formantDb, 1.1) +
        peakDb(f, p.formant2Hz, p.formant2Db * (0.5 + 0.5 * s), 1.6) +
        rolloffDb(f, top, p.topSlope + 5 * s) +
        (p.handHz > 0 ? rolloffDb(f, p.handHz, -9) : 0)
      );
    },
    // unused when source() gives phases; kept for tools that read the rule
    phase: { rule: "pulse", align: (h) => 0.2 + 0.4 * h },
    addons,
    techniques: {
      // accents make even soft notes bite; marcato more so
      accent: { use: [{ id: "brass.bite", params: { floor: 0.6 } }] },
      marcato: { use: [{ id: "brass.bite", params: { floor: 0.8, hold: 0.03 } }] },
      staccato: { use: [{ id: "release", params: { time: 0.07, hiFaster: 10 } }], remove: ["vibrato"] },
    },
    ...extra,
  };
}

export function lipModel(name: string, params: LipParams, maxFreq: number, extra: Partial<ModelSpec> = {}): InstrumentModel<LipParams> {
  return {
    name,
    family: "lip",
    params,
    meta: LIP_META,
    build: (p) => lipSpec(name, p, maxFreq, extra),
  };
}
