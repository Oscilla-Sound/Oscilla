/**
 * Model instruments: winds (airjet, single_reed, double_reed, lip).
 *
 * Design values; sources: wind instrument acoustics (resonances of cylindrical/conical bores, tone-hole lattice cutoff frequency,
 * change of spectral slope with dynamics) + tuned by ear. Literature values: Wolfe/UNSW music acoustics
 * (flute, clarinet, cutoff, double reed, brass pages), Backus formant table (HyperPhysics),
 * Fletcher & Douglas 1980, Hirschberg et al. 1996, Guillemain et al. 2020 — see each instrument's comments and
 * docs/research/winds.md. No numbers measured from recordings are used.
 */
import { harmonic, highpassDb, log2, partialsUnder, peakDb, peaksDb, rolloffDb, smooth } from "../lib.js";
import type { InstrumentModel, ModelSpec } from "../types.js";
import { lipModel } from "../families/winds_lip.js";

// ---------------------------------------------------------------------------
// clarinet (single reed, cylindrical bore closed at the reed)
// Sources: Wolfe/UNSW "Clarinet acoustics" (https://newt.phys.unsw.edu.au/jw/clarinetacoustics.html):
// chalumeau = strong odd, weak even harmonics; throat notes (written E4–A#4) = evens more
// important; clarion = "no strong differences between even and odd"; soft = nearly sinusoidal,
// louder = upper harmonics grow much faster than the fundamental.
// Wolfe/UNSW "Cutoff frequencies" (https://newt.phys.unsw.edu.au/jw/cutoff.html): lattice
// cutoff ≈ 1.5 kHz, nearly independent of fingering (Benade) → the odd/even rule only holds
// below ≈1.5 kHz (fixed Hz, not partial number). Guillemain et al. 2020 Acta Acustica ("The link
// between the tonehole lattice cutoff frequency and clarinet sound radiation"): evens grow
// toward the cutoff and the spectrum envelope has a reinforced band near it.
// Backus via HyperPhysics: formants 1500–1700 Hz and 3700–4300 Hz.
// ---------------------------------------------------------------------------
const clarinetParams = {
  /** spectral slope at p / f, dB per octave of partial number */
  slopeP: -11,
  slopeF: -5,
  /** even-partial dip in the chalumeau register (closed cylinder), dB (design value) */
  evenLow: -24,
  /** even dip in the throat register (from `throat` midi), dB (design value) */
  evenThroat: -12,
  /** even dip in the clarion register (above `register` midi), dB (design value) */
  evenHigh: -3,
  /** midi where the throat notes start (written E4 = sounding D4 = 62) */
  throat: 62,
  /** midi where the clarion register starts (written B4 = sounding A4 = 69..71) */
  register: 71,
  /** tone-hole lattice cutoff, Hz (literature value ≈1.5 kHz, Wolfe/Benade) */
  cutoff: 1500,
  /** fall above cutoff, dB/oct (p, f) (design value) */
  cutSlopeP: -16,
  cutSlopeF: -10,
  /** reinforced band at the cutoff, dB (Guillemain 2020 qualitative; level is a design value) */
  cutPeak: 4,
  /** upper formant (Backus 3700–4300 Hz) centre and dB */
  bellHz: 4000,
  bell: 3,
  /** breath noise level, dB re tone */
  breath: -38,
  /** attack time, s */
  attack: 0.035,
  /** reed onset brightness, dB */
  onset: 4,
};

const clarinet: InstrumentModel<typeof clarinetParams> = {
  name: "clarinet",
  family: "single_reed",
  params: clarinetParams,
  meta: {
    slopeP: { min: -20, max: -3, step: 0.5, effect: "higher = brighter soft notes" },
    slopeF: { min: -14, max: 0, step: 0.5, effect: "higher = brighter loud notes" },
    evenLow: { min: -40, max: 0, step: 1, effect: "lower = more hollow low register (odd partials only)" },
    evenThroat: { min: -30, max: 0, step: 1, effect: "lower = more hollow throat notes" },
    evenHigh: { min: -30, max: 0, step: 1, effect: "lower = more hollow high register" },
    throat: { min: 55, max: 70, step: 1, effect: "midi note where the throat notes start" },
    register: { min: 60, max: 80, step: 1, effect: "midi note where the clarion register starts" },
    cutoff: { min: 800, max: 3000, step: 50, effect: "higher = odd-only pattern reaches higher, more upper partials before the fall" },
    cutSlopeP: { min: -30, max: -3, step: 1, effect: "higher = less dark above the cutoff (soft)" },
    cutSlopeF: { min: -30, max: -3, step: 1, effect: "higher = less dark above the cutoff (loud)" },
    cutPeak: { min: 0, max: 10, step: 0.5, effect: "more = stronger 1.5 kHz 'woody' band" },
    bellHz: { min: 2500, max: 6000, step: 50, effect: "centre of the upper formant" },
    bell: { min: -6, max: 9, step: 0.5, effect: "more = more upper edge" },
    breath: { min: -60, max: -15, step: 1, effect: "more = breathier" },
    attack: { min: 0.005, max: 0.15, step: 0.005, effect: "longer = softer note starts" },
    onset: { min: 0, max: 12, step: 0.5, effect: "more = more reed 'bite' at note starts" },
  },
  build(p): ModelSpec {
    return {
      name: "clarinet",
      family: "single_reed",
      mono: true,
      maxFreq: 14000,
      source(midi, h) {
        const f0 = 440 * Math.pow(2, (midi - 69) / 12);
        const n = partialsUnder(f0, 14000, 48);
        const slope = p.slopeP + (p.slopeF - p.slopeP) * h;
        // chalumeau → throat → clarion, smooth over two semitones at each boundary
        const evenDip =
          p.evenLow + (p.evenThroat - p.evenLow) * smooth(midi, p.throat - 1, p.throat + 1) + (p.evenHigh - p.evenThroat) * smooth(midi, p.register - 1, p.register + 1);
        return harmonic({
          n,
          slope,
          // the odd/even pattern only holds below the lattice cutoff (absolute Hz):
          // evens climb back over the octave below the cutoff and are even with odds above it
          extra: (k) => {
            const kk = k + 1;
            if (kk % 2 === 1) return 0;
            const fk = kk * f0;
            const below = 1 - smooth(log2(fk / p.cutoff), -1, 0.15);
            return evenDip * below;
          },
        });
      },
      resonator(f, h) {
        const cs = p.cutSlopeP + (p.cutSlopeF - p.cutSlopeP) * h;
        return (
          rolloffDb(f, p.cutoff * (1.15 + 0.15 * h), cs) +
          peakDb(f, p.cutoff, p.cutPeak, 2) +
          peakDb(f, p.bellHz, p.bell * (0.5 + 0.5 * h), 1.5) +
          highpassDb(f, 120, 6)
        );
      },
      phase: { rule: "square", align: (h) => 0.4 + 0.4 * h },
      addons: [
        { id: "attack", params: { time: p.attack, curve: 0.6, hiLag: 6, lagTime: 1.5 } },
        { id: "onset", params: { amount: p.onset, pivot: 3, span: 3, hold: 0.02, fade: 0.06 } },
        { id: "breath", params: { level: p.breath, hz: 1800, q: 0.6, onsetDb: 6, hiss: -12, hissHz: 5000 } },
        { id: "fluctuation", params: { cents: 1.5, ampDb: 0.4, specDb: 0.6, rate: 2.5 } },
        { id: "release", params: { time: 0.12, hiFaster: 6 } },
      ],
    };
  },
};

// ---------------------------------------------------------------------------
// flute (air jet, cylinder open at both ends → all harmonics)
// Sources: Wolfe/UNSW "Flute acoustics" (https://newt.phys.unsw.edu.au/jw/fluteacoustics.html):
// pianissimo = fundamental dominates, louder = higher harmonics more important; Boehm flute
// tone-hole lattice cutoff "a little above 2 kHz" — above it the bore resonances are much
// weaker, so harmonics above ≈2 kHz are no longer reinforced (fixed Hz: in the third octave
// almost only the fundamental is below it → nearly pure). Backus (via HyperPhysics): one broad
// formant ≈ 800 Hz. Jet speed 20–60 m/s; the noise is jet turbulence — a soft, broad band
// under the tone, not a hiss (design value: band ≈ 2 kHz, hiss kept low; the old -4 dB hiss at 6 kHz
// made it sound airy). Fletcher 1975 JASA 57, 233 (performance technique): players raise jet
// speed and change the lip-to-edge geometry with dynamics → the 2nd harmonic grows in the
// low register at f (level is a design value). Vibrato: mostly level (design value).
// ---------------------------------------------------------------------------
const fluteParams = {
  slopeP: -13,
  slopeF: -6,
  /** extra dB on the 2nd partial in the first octave at f */
  second: 5,
  /** extra slope (dB/oct) in the third octave (nearly sine) */
  highSine: -3,
  /** tone-hole lattice cutoff Hz (literature value ≈2.1 kHz, Wolfe); a loud jet pushes the corner ×1.3 */
  cutoff: 2100,
  /** fall above the cutoff, dB/oct (design value) */
  cutSlope: -15,
  /** broad formant (Backus ≈800 Hz) level, dB */
  formant: 3,
  breath: -32,
  /** high hiss above 7 kHz re the breath band, dB */
  hiss: -16,
  chiff: -12,
  vibDepth: 10,
  vibRate: 5,
  vibAmp: 1.8,
  attack: 0.06,
};

const flute: InstrumentModel<typeof fluteParams> = {
  name: "flute",
  family: "airjet",
  params: fluteParams,
  meta: {
    slopeP: { min: -30, max: -6, step: 0.5, effect: "higher = less sine-like soft notes" },
    slopeF: { min: -16, max: 0, step: 0.5, effect: "higher = brighter loud notes" },
    second: { min: -6, max: 12, step: 0.5, effect: "more = fuller, more 'reedy' low register when loud" },
    highSine: { min: -15, max: 0, step: 0.5, effect: "lower = purer (more whistle-like) top octave" },
    cutoff: { min: 1200, max: 6000, step: 50, effect: "higher = more sparkle above the cutoff" },
    cutSlope: { min: -30, max: -6, step: 0.5, effect: "lower = purer, rounder top" },
    formant: { min: 0, max: 10, step: 0.5, effect: "more = warmer, hollower 800 Hz core" },
    breath: { min: -50, max: -10, step: 1, effect: "more = airier tone" },
    hiss: { min: -40, max: 0, step: 1, effect: "more = more high 'sss' in the breath" },
    chiff: { min: -40, max: 0, step: 1, effect: "more = more pronounced tongued 'tu' at note starts" },
    vibDepth: { min: 0, max: 30, step: 1, effect: "pitch vibrato depth, cents" },
    vibRate: { min: 3, max: 7, step: 0.1, effect: "vibrato speed, Hz" },
    vibAmp: { min: 0, max: 4, step: 0.1, effect: "level vibrato, dB (flute vibrato is mostly level)" },
    attack: { min: 0.01, max: 0.2, step: 0.005, effect: "longer = softer note starts" },
  },
  build(p): ModelSpec {
    const maxF = 12000;
    return {
      name: "flute",
      family: "airjet",
      mono: true,
      maxFreq: maxF,
      source(midi, h) {
        const f0 = 440 * Math.pow(2, (midi - 69) / 12);
        const n = partialsUnder(f0, maxF, 32);
        const slope = p.slopeP + (p.slopeF - p.slopeP) * h + p.highSine * smooth(midi, 79, 91);
        const low = 1 - smooth(midi, 72, 84);
        return harmonic({ n, slope, extra: (k) => (k === 1 ? p.second * (0.3 + 0.7 * h) * low : 0) });
      },
      resonator(f, h) {
        return rolloffDb(f, p.cutoff * (1 + 0.3 * h), p.cutSlope) + peakDb(f, 800, p.formant, 1) + highpassDb(f, 200, 6);
      },
      phase: { rule: "random", align: () => 0 },
      addons: [
        { id: "attack", params: { time: p.attack, curve: 0.4, hiLag: 3, lagTime: 1.5, softer: 0.6 } },
        { id: "airjet.chiff", params: { level: p.chiff, harm: 3, q: 1.2, rise: 0.004, tau: 0.02, lift: 6, lowDb: -8, velScale: 0.6 } },
        { id: "breath", params: { level: p.breath, hz: 2200, q: 0.5, onsetDb: 6, onsetTau: 0.06, hiss: p.hiss, hissHz: 7000, pulse: 0.35, velScale: -0.6 } },
        { id: "vibrato", params: { depth: p.vibDepth, rate: p.vibRate, delay: 0.2, fade: 0.5, ampDb: p.vibAmp, jitter: 0.2 } },
        { id: "fluctuation", params: { cents: 2, ampDb: 0.5, specDb: 0.8, rate: 2 } },
        { id: "release", params: { time: 0.12, hiFaster: 4 } },
      ],
    };
  },
};

// ---------------------------------------------------------------------------
// organ (flue pipes: principal chorus)
// Sources: Fletcher & Douglas 1980 "Harmonic generation in organ pipes, recorders, and flutes"
// (JASA 68, 1980, pages to be verified; https://newt.phys.unsw.edu.au/music/people/publications/Fletcheretal1980.pdf):
// for most flue pipes the fundamental is the strongest radiated component; the jet's
// nonlinear drive gives all harmonics, falling with number. Acoustics Today 2017 (Spring)
// organ article: principals = medium scale, "the characteristic organ sound". The identity is
// the chorus (8' + 4' + 2' principals, pure octaves, regulated wind = no dynamic timbre, no
// vibrato, chiff at speech). Level of each rank = design value (a soft 2' adds the plenum "ring").
// Design values; sources: each stop is a rank of open flue pipes (air jet → all harmonics, a
// principal falls ~9 dB/oct and steeper above the 6th). Stops are summed by footage:
// 16' = ×0.5, 8' = ×1, 4' = ×2, 2' = ×4; pure octaves, so coincident partials are
// added by power into one partial. Wind pressure is regulated → no dynamic timbre,
// no vibrato, very small fluctuation; the speech has a chiff (edge tone first) and the
// fundamental builds last. Treble pipes are small: highs above ~5 kHz roll off.
// ---------------------------------------------------------------------------
const organParams = {
  r16: -60,
  r8: 0,
  r4: -6,
  r2: -14,
  pipeSlope: -9,
  knee: 6,
  kneeSlope: -8,
  trebleHz: 5000,
  chiff: -16,
  chiffQ: 4,
  wind: -50,
  attack: 0.035,
  release: 0.12,
};

const OFF = -59;

const organ: InstrumentModel<typeof organParams> = {
  name: "organ",
  family: "airjet",
  params: organParams,
  meta: {
    r16: { min: -60, max: 0, step: 1, effect: "16' rank (octave below) level, dB; -60 = off" },
    r8: { min: -60, max: 0, step: 1, effect: "8' principal (unison) level, dB; -60 = off" },
    r4: { min: -60, max: 0, step: 1, effect: "4' octave rank level, dB; -60 = off" },
    r2: { min: -60, max: 0, step: 1, effect: "2' fifteenth rank level, dB; -60 = off" },
    pipeSlope: { min: -18, max: -3, step: 0.5, effect: "higher = brighter (stringier) pipes, lower = flute-like pipes" },
    knee: { min: 2, max: 16, step: 1, effect: "partial number where pipes start to fall faster" },
    kneeSlope: { min: -20, max: 0, step: 1, effect: "extra fall above the knee, dB/oct" },
    trebleHz: { min: 2000, max: 10000, step: 100, effect: "higher = more sparkle in the top" },
    chiff: { min: -40, max: 0, step: 1, effect: "more = more 'chiff' as each pipe speaks" },
    chiffQ: { min: 0.5, max: 10, step: 0.5, effect: "higher = more pitched chiff" },
    wind: { min: -70, max: -25, step: 1, effect: "more = audible wind noise" },
    attack: { min: 0.005, max: 0.2, step: 0.005, effect: "pipe speech time, s" },
    release: { min: 0.03, max: 0.5, step: 0.01, effect: "how long a pipe takes to stop after key-up" },
  },
  build(p): ModelSpec {
    const maxF = 12000;
    const ranks = ([
      [0.5, p.r16],
      [1, p.r8],
      [2, p.r4],
      [4, p.r2],
    ] as [number, number][]).filter(([, lv]) => lv > OFF);
    if (!ranks.length) ranks.push([1, 0]);
    const grid = Math.min(...ranks.map(([m]) => m));
    const pipe = (j: number) => p.pipeSlope * log2(j) + (j > p.knee ? p.kneeSlope * log2(j / p.knee) : 0);
    // all on the grid, and anchored so that partial index 0 is the lowest rank's fundamental
    return {
      name: "organ",
      family: "airjet",
      mono: false,
      fixedLevel: true,
      maxFreq: maxF,
      source(midi) {
        const f0 = 440 * Math.pow(2, (midi - 69) / 12);
        const nMax = partialsUnder(f0 * grid, maxF, 96);
        const pow = new Array<number>(nMax).fill(0);
        for (const [m, lv] of ranks) {
          for (let j = 1; ; j++) {
            const idx = Math.round((j * m) / grid);
            if (idx > nMax) break;
            pow[idx - 1] += Math.pow(10, (lv + pipe(j)) / 10);
          }
        }
        const ratio: number[] = [];
        const db: number[] = [];
        for (let i = 0; i < nMax; i++) {
          if (pow[i] <= 0) continue;
          ratio.push((i + 1) * grid);
          db.push(10 * Math.log10(pow[i]));
        }
        return { ratio, db };
      },
      resonator(f) {
        return rolloffDb(f, p.trebleHz, -12) + highpassDb(f, 40, 6);
      },
      phase: { rule: "random", align: () => 0 },
      addons: [
        { id: "attack", params: { time: p.attack, curve: 0.5, hiLag: 0, softer: 0 } },
        { id: "airjet.chiff", params: { level: p.chiff, harm: 3, q: p.chiffQ, rise: 0.003, tau: 0.03, lift: 4, lowDb: -8, velScale: 0 } },
        { id: "breath", params: { level: p.wind, hz: 1200, q: 0.5, onsetDb: 6, onsetTau: 0.04, hiss: -12, hissHz: 6000, pulse: 0, velScale: 0 } },
        { id: "fluctuation", params: { cents: 0.4, ampDb: 0.12, specDb: 0.3, rate: 1.5 } },
        { id: "beating", params: { rate: 0.2, depthDb: 0.6, spread: 0.6 } },
        { id: "release", params: { time: p.release, hiFaster: 3 } },
      ],
      techniques: {
        // tremulant: the wind supply is shaken → mostly level, a little pitch
        tremolo: { remove: ["tremolo"], use: [{ id: "vibrato", params: { depth: 5, rate: 6.2, delay: 0, fade: 0.05, ampDb: 2.5, jitter: 0.03 } }] },
        // a pipe cannot be "accented": the attack gets a little crisper only
        accent: { remove: ["accent"], use: [{ id: "airjet.chiff", params: { level: p.chiff + 4 } }] },
        marcato: { remove: ["accent"], use: [{ id: "airjet.chiff", params: { level: p.chiff + 6 } }] },
      },
    };
  },
};

// ---------------------------------------------------------------------------
// oboe (double reed, conical bore → all harmonics)
// Sources: Wolfe/UNSW "Double reed acoustics" (https://newt.phys.unsw.edu.au/jw/double-reed-acoustics.html):
// conical bore → every harmonic; in the low range the fundamental is often weaker than some
// higher harmonics (they radiate better) → highpass `lowCut`. Backus (via HyperPhysics
// https://hyperphysics.gsu.edu/hbase/Music/orchins.html): formants ≈1400 Hz and ≈3000 Hz
// (Meyer gives a main formant nearer 1.1 kHz: to be verified) → f1 1300 Hz is a design value between them.
// The beating reed closes for part of every period → a pulse-like pressure wave rich in
// harmonics with a gentle slope. "Nasal" = strong fixed band 1–1.5 kHz with a dip before the
// 3 kHz edge (dipHz, design value: two formants with a valley read as a vowel-like, nasal colour).
// ---------------------------------------------------------------------------
const oboeParams = {
  slopeP: -8,
  slopeF: -3,
  f1Hz: 1300,
  f1Db: 10,
  f2Hz: 3000,
  f2Db: 6,
  /** valley between the formants (design value) */
  dipHz: 2000,
  dipDb: -4,
  lowCut: 450,
  top: 5000,
  vibDepth: 14,
  vibRate: 5.2,
  breath: -40,
  attack: 0.03,
  onset: 5,
};

const oboe: InstrumentModel<typeof oboeParams> = {
  name: "oboe",
  family: "double_reed",
  params: oboeParams,
  meta: {
    slopeP: { min: -18, max: 0, step: 0.5, effect: "higher = brighter soft notes" },
    slopeF: { min: -12, max: 3, step: 0.5, effect: "higher = brighter loud notes" },
    f1Hz: { min: 700, max: 2000, step: 25, effect: "centre of the main nasal formant" },
    f1Db: { min: 0, max: 20, step: 0.5, effect: "more = more nasal" },
    f2Hz: { min: 2000, max: 4500, step: 50, effect: "centre of the upper 'edge' formant" },
    f2Db: { min: 0, max: 15, step: 0.5, effect: "more = more edge / reediness" },
    dipHz: { min: 1500, max: 3000, step: 50, effect: "centre of the valley between the formants" },
    dipDb: { min: -12, max: 0, step: 0.5, effect: "lower = deeper valley, more vowel-like / nasal" },
    lowCut: { min: 100, max: 1000, step: 10, effect: "higher = thinner low register (weaker fundamental)" },
    top: { min: 2500, max: 9000, step: 100, effect: "higher = more upper partials above the formants" },
    vibDepth: { min: 0, max: 30, step: 1, effect: "vibrato depth, cents" },
    vibRate: { min: 3, max: 7, step: 0.1, effect: "vibrato speed, Hz" },
    breath: { min: -60, max: -20, step: 1, effect: "more = buzzier / airier" },
    attack: { min: 0.005, max: 0.12, step: 0.005, effect: "longer = softer note starts" },
    onset: { min: 0, max: 12, step: 0.5, effect: "more = more reed 'bite' at note starts" },
  },
  build(p): ModelSpec {
    const maxF = 12000;
    return {
      name: "oboe",
      family: "double_reed",
      mono: true,
      maxFreq: maxF,
      source(midi, h) {
        const f0 = 440 * Math.pow(2, (midi - 69) / 12);
        return harmonic({ n: partialsUnder(f0, maxF, 40), slope: p.slopeP + (p.slopeF - p.slopeP) * h });
      },
      resonator(f, h) {
        return (
          peaksDb(f, [
            [p.f1Hz, p.f1Db, 1.6],
            [p.f2Hz, p.f2Db * (0.7 + 0.3 * h), 2.2],
            [p.dipHz, p.dipDb, 3],
          ]) +
          highpassDb(f, p.lowCut, 6) +
          rolloffDb(f, p.top * (1 + 0.25 * h), -14)
        );
      },
      // a pulse-like wave, but only partly aligned: lower crest so f stays full after normalising
      phase: { rule: "pulse", align: (h) => 0.15 + 0.2 * h },
      addons: [
        { id: "attack", params: { time: p.attack, curve: 0.6, hiLag: 4, lagTime: 1.5, softer: 0.5 } },
        { id: "onset", params: { amount: p.onset, pivot: 3, span: 2.5, hold: 0.015, fade: 0.05 } },
        { id: "breath", params: { level: p.breath, hz: 2500, q: 0.8, onsetDb: 6, onsetTau: 0.03, hiss: -10, hissHz: 6000, pulse: 0.5, velScale: 0.3 } },
        { id: "vibrato", params: { depth: p.vibDepth, rate: p.vibRate, delay: 0.25, fade: 0.4, ampDb: 0.7, jitter: 0.15 } },
        { id: "fluctuation", params: { cents: 2, ampDb: 0.4, specDb: 0.8, rate: 2.5 } },
        { id: "release", params: { time: 0.1, hiFaster: 6 } },
      ],
    };
  },
};

// ---------------------------------------------------------------------------
// brass (lip reed): see ../families/winds_lip.ts for the principles
// ---------------------------------------------------------------------------
// trumpet: small bell (bell cutoff ≈ twice the trombone's, Wolfe: "one-half scale model of
// the trombone"), cup mouthpiece → formant 1200–1400 Hz and 2500 Hz (Backus via HyperPhysics);
// long cylindrical section → strong nonlinear brightening and a shock front at ff.
const trumpet = lipModel(
  "trumpet",
  { slopeP: -11, slopeF: -4, curve: 1.4, bellHz: 1000, formantHz: 1300, formantDb: 4, formant2Hz: 2500, formant2Db: 3, topHz: 3000, topRise: 1.8, topSlope: -16, handHz: 0, shock: 1, disp: 0.1, jitter: 0.2, bite: 11, rough: 4, scoop: -20, vibrato: 8, breath: -46, attack: 0.03 },
  14000,
);
// horn: long narrow bore that flares early (more conical → less brassiness potential,
// Myers et al. 2012), deep funnel mouthpiece → low, weak formant (400–500 Hz, Backus);
// the bell points backwards and the hand sits in it → a fixed lowpass (handHz) that does not
// open at f: dark and round even when loud; at ff it gets brassy (shock) but stays covered.
const french_horn = lipModel(
  "french_horn",
  { slopeP: -15, slopeF: -5, curve: 1.7, bellHz: 400, formantHz: 450, formantDb: 3, formant2Hz: 1100, formant2Db: 1.5, topHz: 1100, topRise: 2.0, topSlope: -16, handHz: 2200, shock: 0.5, disp: 0.1, jitter: 0.3, bite: 7, rough: 3, scoop: -15, vibrato: 0, breath: -52, attack: 0.045 },
  10000,
);
// trombone: about twice the trumpet's length; megaphone above ≈ 700–800 Hz (Wolfe), formant
// 600–800 Hz (Backus); the long cylindrical slide gives the strongest steepening (Hirschberg
// 1996 measured shock waves in a trombone): darkest at p, very brassy at ff (Wolfe: fundamental
// +8 dB, 9th and up +45 dB over a crescendo).
const trombone = lipModel(
  "trombone",
  { slopeP: -14, slopeF: -4, curve: 1.6, bellHz: 600, formantHz: 700, formantDb: 4, formant2Hz: 1400, formant2Db: 2, topHz: 1500, topRise: 2.4, topSlope: -15, handHz: 0, shock: 1, disp: 0.1, jitter: 0.22, bite: 9, rough: 5, scoop: -15, vibrato: 4, breath: -46, attack: 0.035 },
  12000,
);

export const WIND_MODELS: Record<string, InstrumentModel<any>> = { clarinet, flute, organ, oboe, trumpet, french_horn, trombone };

