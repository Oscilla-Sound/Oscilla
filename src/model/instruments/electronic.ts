/**
 * Model instruments: electronic (synths).
 *
 * Design values; sources: the principles of synthesizer design themselves — Fourier series of oscillator waveforms (saw 1/n, square odd 1/n,
 * pulse (2/nπ)·sin(πnw), with sign), band limiting (partialsUnder), resonant low-pass filter and filter/amp envelopes,
 * unison detune, Bessel sidebands of 2-op FM (with sign). Literature: Chowning, "The Synthesis of Complex Audio
 * Spectra by Means of Frequency Modulation", JAES 21(7), 1973; Stilson & Smith, "Analyzing the Moog
 * VCF with Considerations for Digital Implementation" (CCRMA, 1996 — year as given in citing papers, to be verified);
 * Gordon Reid, Sound On Sound "Synth Secrets" — "Synthesizing Brass Instruments" (2001-05),
 * "Synthesizing Strings: String Machines" (2003-02); NESdev Wiki "APU Pulse", "APU Mixer"
 * (duty 12.5/25/50 %, output 1st-order HPF 90 Hz · 1st-order LPF 14 kHz). Each value is a design value set from these principles/literature + by ear;
 * no numbers measured from recordings are used. Detailed sources: docs/research/elec.md
 */
import { besselJ, FM_DEFAULTS, type FmP, fmPartials, fmSpectrum, pulseDb, sawSquareDb } from "../addons/electronic.js";
import { highpassDb, partialsUnder, rolloffDb } from "../lib.js";
import type { InstrumentModel, ModelSpec, SourceOut } from "../types.js";

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/** Band-limited harmonic source from a per-partial dB rule. */
function series(midi: number, maxHz: number, cap: number, dbOf: (n: number) => number): SourceOut {
  const N = partialsUnder(hz(midi), maxHz, cap);
  const ratio: number[] = [];
  const db: number[] = [];
  for (let n = 1; n <= N; n++) {
    ratio.push(n);
    db.push(dbOf(n));
  }
  return { ratio, db };
}

// ---------------------------------------------------------------------------
// bass_synth: saw/square mix + sub sine through a 4-pole lowpass with a snappy envelope
// ---------------------------------------------------------------------------
const bassParams = {
  /** 0 = saw, 1 = square (even partials removed) */
  square: 0.35,
  /** sine one octave below, dB re. the fundamental */
  sub: -6,
  /** closed cutoff at middle C, Hz */
  cutoff: 660,
  /** filter resonance Q */
  res: 2.6,
  /** filter envelope sweep, octaves */
  envOct: 3.6,
  /** filter envelope decay, s */
  fDecay: 0.22,
  /** filter sustain 0..1 of the sweep */
  fSustain: 0.2,
  /** cutoff key tracking 0..1 */
  keyTrack: 0.5,
  /** amp decay to sustain, s */
  ampDecay: 0.3,
  /** amp sustain, dB */
  ampSustain: -3,
  /** release, s */
  release: 0.07,
};

const bassSynth: InstrumentModel<typeof bassParams> = {
  name: "bass_synth",
  family: "electronic",
  params: bassParams,
  meta: {
    square: { min: 0, max: 1, step: 0.05, effect: "higher = hollower (fewer even partials), more square-like" },
    sub: { min: -40, max: 6, step: 1, effect: "more = more weight one octave below" },
    cutoff: { min: 60, max: 2000, step: 10, effect: "higher = brighter sustained tone" },
    res: { min: 0.5, max: 8, step: 0.1, effect: "higher = more resonant 'squelch' as the filter sweeps" },
    envOct: { min: 0, max: 6, step: 0.1, effect: "more = bigger bright 'pluck' at note start" },
    fDecay: { min: 0.02, max: 1.5, step: 0.01, effect: "longer = slower close of the filter after the pluck" },
    fSustain: { min: 0, max: 1, step: 0.02, effect: "higher = filter stays more open while held" },
    keyTrack: { min: 0, max: 1, step: 0.05, effect: "higher = high notes as bright as low ones" },
    ampDecay: { min: 0.02, max: 2, step: 0.01, effect: "longer = slower fall from the attack peak" },
    ampSustain: { min: -24, max: 0, step: 0.5, effect: "higher = held notes stay louder" },
    release: { min: 0.01, max: 0.6, step: 0.01, effect: "longer = notes ring on after key-up" },
  },
  build(p): ModelSpec {
    const maxHz = 9000;
    return {
      name: "bass_synth",
      family: "electronic",
      mono: true,
      maxFreq: maxHz,
      source(midi) {
        const s = series(midi, maxHz, 120, (n) => sawSquareDb(n, p.square));
        if (p.sub > -40) {
          s.ratio.push(0.5);
          s.db.push(p.sub);
        }
        return s;
      },
      // DC blocker / speaker-safe lows
      resonator: (f) => highpassDb(f, 30, 12),
      phase: { rule: "saw", align: () => 1 },
      addons: [
        { id: "synth.adsr", params: { attack: 0.003, curve: 0.7, decay: p.ampDecay, sustain: p.ampSustain } },
        {
          id: "synth.filter",
          params: { cutoff: p.cutoff, res: p.res, poles: 4, envOct: p.envOct, attack: 0.002, decay: p.fDecay, sustain: p.fSustain, release: 0.1, keyTrack: p.keyTrack, velOct: 0.8, velEnv: 0.7 },
        },
        { id: "release", params: { time: p.release } },
      ],
    };
  },
};

// ---------------------------------------------------------------------------
// lead_8bit: band-limited pulse wave, no filter, scoop + delayed vibrato
// ---------------------------------------------------------------------------
const leadParams = {
  /** pulse duty cycle (0.5 = square, 0.25 / 0.125 = classic thin chip pulses) */
  width: 0.25,
  /** partial ceiling, Hz (band limit) */
  maxHz: 15000,
  /** pitch scoop at note start, cents (negative = from below) */
  scoop: 0,
  /** scoop settle time constant, s */
  scoopTau: 0.018,
  /** vibrato depth, cents */
  vibDepth: 10,
  /** vibrato rate, Hz */
  vibRate: 6,
  /** vibrato delay, s */
  vibDelay: 0.22,
  /** amp decay to sustain, s */
  decay: 0.15,
  /** amp sustain, dB */
  sustain: -2.5,
  /** release, s */
  release: 0.03,
};

const lead8bit: InstrumentModel<typeof leadParams> = {
  name: "lead_8bit",
  family: "electronic",
  params: leadParams,
  meta: {
    width: { min: 0.05, max: 0.5, step: 0.005, effect: "NES duties: 0.125 thin/nasal, 0.25 classic lead, 0.5 hollow square" },
    maxHz: { min: 4000, max: 19000, step: 500, effect: "higher = crisper, more 'digital' top" },
    scoop: { min: -100, max: 0, step: 1, effect: "more negative = bigger slide up into each note" },
    scoopTau: { min: 0.003, max: 0.08, step: 0.001, effect: "longer = slower slide into pitch" },
    vibDepth: { min: 0, max: 40, step: 1, effect: "more = wider vibrato" },
    vibRate: { min: 2, max: 12, step: 0.1, effect: "higher = faster vibrato" },
    vibDelay: { min: 0, max: 1, step: 0.01, effect: "longer = vibrato starts later in held notes" },
    decay: { min: 0.01, max: 1, step: 0.01, effect: "longer = slower fall from the attack peak" },
    sustain: { min: -24, max: 0, step: 0.5, effect: "higher = held notes stay louder" },
    release: { min: 0.005, max: 0.5, step: 0.005, effect: "longer = notes ring on after key-up" },
  },
  build(p): ModelSpec {
    return {
      name: "lead_8bit",
      family: "electronic",
      mono: true,
      maxFreq: p.maxHz,
      // a true rectangular pulse: cosine coefficients (2/nπ)·sin(πnw) keep their sign
      // (negative = half a cycle), so the wave is flat-topped (crest ≈ 4.8 dB at 25 %), not a click train
      source(midi) {
        const s = series(midi, p.maxHz, 64, (n) => pulseDb(n, p.width));
        s.phase = s.ratio.map((n) => (Math.sin(Math.PI * n * p.width) >= 0 ? 0.25 : 0.75));
        return s;
      },
      // NES output stage (NESdev "APU Mixer"): 1st-order high-pass 90 Hz, 1st-order low-pass 14 kHz
      resonator: (f) => highpassDb(f, 90, 6) + rolloffDb(f, 14000, -6),
      phase: { rule: "pulse", align: () => 1 },
      addons: [
        { id: "synth.adsr", params: { attack: 0.002, curve: 0.8, decay: p.decay, sustain: p.sustain } },
        { id: "onset_pitch", params: { cents: p.scoop, tau: p.scoopTau, spread: 0, velScale: 0 } },
        { id: "vibrato", params: { depth: p.vibDepth, rate: p.vibRate, delay: p.vibDelay, fade: 0.25, ampDb: 0, jitter: 0 } },
        { id: "release", params: { time: p.release } },
      ],
    };
  },
};

// ---------------------------------------------------------------------------
// fm_ep: 2-op FM electric piano (Bessel sidebands, index decays) + tine
// ---------------------------------------------------------------------------
const epParams = {
  /** FM index at soft / hard notes */
  betaP: 0.9,
  betaF: 2.6,
  /** index the tone settles to */
  betaSus: 0.55,
  /** index fall time constant, s */
  betaTau: 0.45,
  /** index scaling with pitch (higher = high notes mellower) */
  betaKey: 0.35,
  /** tine modulator ratio (bell partials at ratio ± 1) */
  tineRatio: 14,
  /** tine level at full velocity, dB re. the tone */
  tineLevel: -10,
  /** tine decay time constant, s */
  tineTau: 0.1,
  /** first decay (to the slower tail), s at middle C */
  decay: 1.2,
  /** level of the slower tail, dB */
  tailDb: -10,
  /** tail fade to −60 dB, s at middle C */
  fade: 7,
  /** how much decays shorten with pitch */
  keyScale: 0.5,
  /** release, s */
  release: 0.3,
};

/**
 * Signed amplitudes at t = 0 (Chowning 1973): sin(ωt + β sin ωt) = Σ J_n(β) sin((1+n)ωt), so the
 * 1:1 pair gives harmonic m the sum J_{m−1}(β) + (−1)^m J_{m+1}(β); the tine pair sin(ωt + βt sin Rωt)
 * adds +J1 at R±1, +J2 at 2R+1 and −J2 at 2R−1 (negative sidebands fold over with a sign flip).
 * Same β, key scaling and tine level as fmSpectrum, so only the signs are new.
 */
function fmSigns(f0: number, h: number, p: FmP): number[] {
  const N = fmPartials(f0, p);
  const beta = (p.betaP + (p.betaF - p.betaP) * h) * Math.pow(261.6 / f0, p.betaKey);
  const a: number[] = [];
  for (let m = 1; m <= N; m++) a.push(besselJ(m - 1, beta) + (m % 2 === 0 ? 1 : -1) * besselJ(m + 1, beta));
  const tl = Math.pow(10, p.tineLevel / 20) * (0.4 + 0.6 * h);
  const R = Math.max(2, Math.round(p.tineRatio));
  const j1 = besselJ(1, p.tineBeta) * tl;
  const j2 = besselJ(2, p.tineBeta) * tl;
  const add = (m: number, v: number) => {
    if (m >= 1 && m <= N) a[m - 1] += v;
  };
  add(R - 1, j1);
  add(R + 1, j1);
  add(2 * R - 1, -j2);
  add(2 * R + 1, j2);
  return a;
}

const fmEp: InstrumentModel<typeof epParams> = {
  name: "fm_ep",
  family: "electronic",
  params: epParams,
  meta: {
    betaP: { min: 0, max: 4, step: 0.05, effect: "higher = brighter soft notes" },
    betaF: { min: 0, max: 6, step: 0.05, effect: "higher = more 'bark' in hard notes" },
    betaSus: { min: 0, max: 2, step: 0.05, effect: "higher = brighter held tone (less pure sine)" },
    betaTau: { min: 0.02, max: 3, step: 0.01, effect: "longer = brightness lasts longer after the attack" },
    betaKey: { min: 0, max: 1, step: 0.05, effect: "higher = high notes rounder, low notes edgier" },
    tineRatio: { min: 3, max: 20, step: 1, effect: "higher = higher, more glassy bell 'ding'" },
    tineLevel: { min: -50, max: 0, step: 1, effect: "more = louder bell click at note start" },
    tineTau: { min: 0.005, max: 0.4, step: 0.005, effect: "longer = bell click rings longer" },
    decay: { min: 0.1, max: 5, step: 0.05, effect: "longer = slower first fall after the strike" },
    tailDb: { min: -30, max: 0, step: 0.5, effect: "higher = louder sustained tail" },
    fade: { min: 1, max: 20, step: 0.5, effect: "longer = held notes sustain longer" },
    keyScale: { min: 0, max: 1, step: 0.05, effect: "higher = high notes die faster" },
    release: { min: 0.05, max: 1.5, step: 0.01, effect: "longer = notes ring on after key-up (damper)" },
  },
  build(p): ModelSpec {
    const fp: FmP = { ...FM_DEFAULTS, betaP: p.betaP, betaF: p.betaF, betaSus: p.betaSus, betaTau: p.betaTau, betaKey: p.betaKey, tineRatio: p.tineRatio, tineLevel: p.tineLevel, tineTau: p.tineTau, maxHz: 12000 };
    return {
      name: "fm_ep",
      family: "electronic",
      mono: false,
      maxFreq: fp.maxHz,
      source(midi, h) {
        const f0 = hz(midi);
        const a = fmSpectrum(f0, h, fp, 0);
        const sgn = fmSigns(f0, h, fp);
        const ratio: number[] = [];
        const db: number[] = [];
        const phase: number[] = [];
        for (let m = 1; m <= fmPartials(f0, fp); m++) {
          ratio.push(m);
          db.push(20 * Math.log10(Math.max(a[m - 1], 1e-5)));
          // FM partials are sines from one phase origin; a negative Bessel sum = half a cycle
          phase.push(sgn[m - 1] < 0 ? 0.5 : 0);
        }
        return { ratio, db, phase };
      },
      // gentle top and bottom (pickup + amp)
      resonator: (f) => rolloffDb(f, 6000, -6) + highpassDb(f, 60, 6),
      // FM partials are all sines from one phase origin
      phase: { rule: "square", align: () => 1 },
      addons: [
        { id: "synth.fm", params: { ...fp } },
        { id: "synth.adsr", params: { attack: 0.0015, curve: 0.8, decay: p.decay, sustain: p.tailDb, fade: p.fade, keyScale: p.keyScale } },
        { id: "release", params: { time: p.release, hiFaster: 4 } },
      ],
    };
  },
};

// ---------------------------------------------------------------------------
// pad_strings: detuned saw stack, slow attack/release, gentle filter bloom, wide stereo
// ---------------------------------------------------------------------------
const padParams = {
  /** unison oscillators per side */
  voices: 3,
  /** unison spread, ± cents */
  detune: 9,
  /** detune between the left and right stacks, ± cents */
  sideDetune: 5,
  /** stereo width 0..1 */
  width: 0.85,
  /** amp attack, s */
  attack: 0.5,
  /** release, s */
  release: 0.9,
  /** closed cutoff at middle C, Hz */
  cutoff: 2400,
  /** filter resonance Q */
  res: 0.8,
  /** filter bloom, octaves */
  bloom: 0,
  /** filter bloom rise time, s */
  bloomTime: 0.9,
  /** cutoff key tracking */
  keyTrack: 0.5,
  /** low cut, Hz */
  lowCut: 100,
};

const padStrings: InstrumentModel<typeof padParams> = {
  name: "pad_strings",
  family: "electronic",
  params: padParams,
  meta: {
    voices: { min: 1, max: 7, step: 1, effect: "more = thicker, more chorused stack (slower to render)" },
    detune: { min: 0, max: 40, step: 0.5, effect: "more = faster shimmer, more 'supersaw'" },
    sideDetune: { min: 0, max: 20, step: 0.5, effect: "more = left and right drift apart in pitch (wider, more chorus)" },
    width: { min: 0, max: 1, step: 0.05, effect: "higher = wider stereo" },
    attack: { min: 0.01, max: 3, step: 0.01, effect: "longer = slower fade-in" },
    release: { min: 0.05, max: 4, step: 0.05, effect: "longer = chords hang on after key-up" },
    cutoff: { min: 300, max: 8000, step: 50, effect: "higher = brighter pad" },
    res: { min: 0.5, max: 4, step: 0.05, effect: "higher = more nasal, resonant pad" },
    bloom: { min: 0, max: 3, step: 0.05, effect: "more = brightness swells in after the attack" },
    bloomTime: { min: 0.05, max: 4, step: 0.05, effect: "longer = slower swell of brightness" },
    keyTrack: { min: 0, max: 1, step: 0.05, effect: "higher = high notes as bright as low ones" },
    lowCut: { min: 20, max: 400, step: 5, effect: "higher = thinner, leaves room for bass" },
  },
  build(p): ModelSpec {
    const maxHz = 12000;
    return {
      name: "pad_strings",
      family: "electronic",
      mono: false,
      maxFreq: maxHz,
      source: (midi) => series(midi, maxHz, 64, (n) => sawSquareDb(n, 0)),
      resonator: (f) => highpassDb(f, p.lowCut, 12),
      // divide-down saws are phase-locked sawtooths; the ensemble scrambles them only partly
      phase: { rule: "saw", align: () => 0.7 },
      ensemble: { players: 2, detuneCents: p.sideDetune, spreadSec: 0, width: p.width },
      addons: [
        // trapezoid contour (slow rise, full sustain); string machines were not velocity-sensitive (Reid 2003)
        { id: "synth.adsr", params: { attack: p.attack, curve: 0.3, decay: 1.2, sustain: -0.5 } },
        {
          // lowpass "about halfway closed", moderate key-follow, no velocity → brightness (Reid 2003)
          id: "synth.filter",
          params: { cutoff: p.cutoff, res: p.res, poles: 2, envOct: p.bloom, attack: p.bloomTime, decay: 2, sustain: 0.5, release: p.release, keyTrack: p.keyTrack, velOct: 0, velEnv: 0 },
        },
        // ensemble: beating of the detuned stack; floor −14 dB keeps it a shimmer, not deep holes
        { id: "synth.unison", params: { voices: p.voices, detune: p.detune, side: -1.5, spread: 0.3, floor: -14, keep: 400 } },
        { id: "fluctuation", params: { cents: 1.5, ampDb: 0.3, specDb: 0, rate: 0.8 } },
        { id: "release", params: { time: p.release, hiFaster: 3 } },
      ],
    };
  },
};

// ---------------------------------------------------------------------------
// synth_brass: detuned saw stack, filter swell at the attack, small pitch blat
// ---------------------------------------------------------------------------
const brassParams = {
  /** unison oscillators */
  voices: 3,
  /** unison spread, ± cents */
  detune: 6,
  /** closed cutoff at middle C, Hz (tracks the pitch fully) */
  cutoff: 600,
  /** filter resonance Q */
  res: 1.5,
  /** swell size, octaves at full velocity */
  swellOct: 2.8,
  /** swell rise time, s */
  swellTime: 0.07,
  /** filter fall after the swell, s */
  fDecay: 0.5,
  /** filter level held after the swell, 0..1 */
  fSustain: 0.45,
  /** 0..1: how much the swell depends on velocity */
  velEnv: 0.5,
  /** amp attack, s */
  attack: 0.03,
  /** release, s */
  release: 0.18,
  /** pitch blat at the start, cents */
  blat: -20,
};

const synthBrass: InstrumentModel<typeof brassParams> = {
  name: "synth_brass",
  family: "electronic",
  params: brassParams,
  meta: {
    voices: { min: 1, max: 7, step: 1, effect: "more = thicker, more chorused stack" },
    detune: { min: 0, max: 30, step: 0.5, effect: "more = wider, more shimmering section" },
    cutoff: { min: 100, max: 3000, step: 10, effect: "higher = brighter held tone" },
    res: { min: 0.5, max: 5, step: 0.05, effect: "higher = more resonant, 'wah'-like sweep" },
    swellOct: { min: 0, max: 5, step: 0.05, effect: "more = bigger brassy 'blaat' at the start" },
    swellTime: { min: 0.005, max: 0.6, step: 0.005, effect: "longer = slower opening of the filter (softer brass)" },
    fDecay: { min: 0.02, max: 3, step: 0.01, effect: "longer = brightness fades more slowly after the swell" },
    fSustain: { min: 0, max: 1, step: 0.02, effect: "higher = brighter held notes" },
    velEnv: { min: 0, max: 1, step: 0.05, effect: "higher = soft notes much duller than loud ones" },
    attack: { min: 0.002, max: 0.5, step: 0.002, effect: "longer = softer fade-in" },
    release: { min: 0.02, max: 1.5, step: 0.01, effect: "longer = notes ring on after key-up" },
    blat: { min: -80, max: 0, step: 1, effect: "more negative = bigger pitch scoop at the start" },
  },
  build(p): ModelSpec {
    const maxHz = 12000;
    return {
      name: "synth_brass",
      family: "electronic",
      mono: false,
      maxFreq: maxHz,
      source: (midi) => series(midi, maxHz, 64, (n) => sawSquareDb(n, 0)),
      resonator: (f) => highpassDb(f, 70, 12),
      phase: { rule: "saw", align: () => 0.8 },
      addons: [
        { id: "synth.adsr", params: { attack: p.attack, curve: 0.5, decay: 0.35, sustain: -2 } },
        {
          id: "synth.filter",
          // louder = brighter (Reid 2001): velocity moves the held cutoff by 0.9 oct as well as the swell
          params: { cutoff: p.cutoff, res: p.res, poles: 4, envOct: p.swellOct, attack: p.swellTime, decay: p.fDecay, sustain: p.fSustain, release: p.release, keyTrack: 1, velOct: 0.9, velEnv: p.velEnv },
        },
        { id: "synth.unison", params: { voices: p.voices, detune: p.detune, side: -1, spread: 0.25, floor: -14, keep: 500 } },
        { id: "onset_pitch", params: { cents: p.blat, tau: 0.03, spread: 0.2, velScale: 0.5 } },
        { id: "release", params: { time: p.release } },
      ],
    };
  },
};

export const ELECTRONIC_MODELS: Record<string, InstrumentModel<any>> = {
  bass_synth: bassSynth,
  lead_8bit: lead8bit,
  fm_ep: fmEp,
  pad_strings: padStrings,
  synth_brass: synthBrass,
};
