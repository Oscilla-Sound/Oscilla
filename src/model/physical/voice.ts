/**
 * The singing voice. Lungs → windpipe → vocal folds → throat, mouth and nose, all as tubes with travelling waves
 * (physical/tract.ts), sung one phrase at a time in one breath; mouth and pitch move from note to note.
 *  - Folds: an opening that swings with the pulse shape of a kinematic glottis (opening share, skewing, closing speed follow the
 *    dynamic), flow from the pressure across it with viscous, kinetic and inertial terms (Titze; Birkholz), so throat and folds
 *    act on each other. Hiss appears where the flow itself is fast enough (Stevens 1971).
 *  - Mouth: jaw, tongue, lips and soft palate are critically damped masses moving to the targets of physical/syllable.ts.
 *  - Phrases: the breath rises before the first consonant; stops at the start of a phrase are voiceless, as in Korean.
 * The singer's body (sizes, pressures) comes from instruments/voice_phys.ts. Design values from the literature and by ear; no
 * numbers measured from recordings, and nothing filters the result.
 */
import type { BreathIn } from "../../engine/types.js";
import { mulberry32 } from "../../engine/oscillators.js";
import { CONSONANTS, parseSyllable, syllableLead, type Coda, type Consonant, type Organ, type VowelTarget } from "./syllable.js";
import { Articulator, buildTractAreas, C, type Closures, MU, placeIn, OPEN_JET, RHO, SubglottalTube, type TractBody, VocalTract } from "./tract.js";

const TAU = 2 * Math.PI;
const SR = 44100;
const OS = 2;
const FS = SR * OS;

/** 95-tap Kaiser half-band FIR for clean 2:1 decimation (flat to 20 kHz, -90 dB stopband) */
const HB = (() => {
  const n = 95;
  const beta = 9;
  const i0 = (x: number) => {
    let s = 1, t = 1;
    for (let k = 1; k < 40; k++) {
      t *= (x / (2 * k)) ** 2;
      s += t;
    }
    return s;
  };
  const h = new Float64Array(n);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const t = i - (n - 1) / 2;
    const sinc = t === 0 ? 0.5 : Math.sin((Math.PI * t) / 2) / (Math.PI * t);
    const r = (2 * i) / (n - 1) - 1;
    h[i] = sinc * (i0(beta * Math.sqrt(Math.max(0, 1 - r * r))) / i0(beta));
    sum += h[i];
  }
  for (let i = 0; i < n; i++) h[i] /= sum;
  return h;
})();
const HB_NZ = Array.from(HB.keys()).filter((k) => Math.abs(HB[k]) > 1e-12);

const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x);
const smooth = (x: number, a: number, b: number): number => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
/** 5th-order Minimum-Jerk S-curve (Hogan 1984): zero velocity AND zero acceleration at u=0 and u=1 */
const minJerk = (u: number): number => {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return u * u * u * (10 + u * (-15 + 6 * u));
};
/**
 * How fast each organ opens its closure (cm² per s; Stevens 1998: lips fastest, tongue tip, tongue back slowest)
 * and the time it takes to be out of the way of the vowel.
 */
const OPEN_RATE = { lip: 100, tip: 50, dors: 25 };
const OPEN_TIME = { lip: 0.044, tip: 0.062, dors: 0.088 };
const apertureAt = (organ: Organ, tau: number, peel: number): number => {
  if (tau <= 0) return 0;
  const u = (tau * tau) / (tau + peel); // skin and tongue peel apart, they do not jump
  return OPEN_RATE[organ] * u * (1 + 50 * u);
};
/** Where the tongue body goes for a tongue-tip consonant: [front, high, weight] (lips leave it on the vowel) */
const BODY: Record<string, [number, number, number]> = { alveolar: [0.66, 0.74, 0.75], palatal: [0.88, 0.9, 0.85] };
export const K = {
  /** the tongue back leaves for the next vowel this long before its closure is complete, s */
  swDors: 0.03,
  /** without a consonant the mouth starts for the next vowel this early, s */
  lead: 0.03,
  /** while a consonant closes, tongue and jaw are already on the way to the vowel behind it (share of the way, by organ) */
  anticLip: 0.8,
  anticTip: 0.6,
  anticDors: 0.4,
  anticJaw: 0.6,
  anticLead: 0.04,
  /** the soft palate is slow: it opens this long before m, n, ng and closes over this time after them (s), and stays this far open early in a Korean syllable */
  velLead: 0.06,
  velLag: 0.08,
  velHang: 0.5,
  velOral: 0.16,
  /** level drop on l and r */
  dip: 0.2,
  dipTap: 0.15,
  /** burst corner (Hz) and place of k and g before front vowels */
  gHz: 2300,
  gFront: 0.7,
  /** plain stops at the start of a phrase: time until the folds sound (s), how far they stand apart */
  laxVot: 0.055,
  laxSpread: 0.8,
  /** after a tense consonant the folds stay pressed: smaller open share of the cycle at the start of the vowel */
  tensePress: 0.1,
  /** ya, wa …: length of the first vowel, s and share of the note */
  gl: 0.13,
  glFrac: 0.42,
  /** how far the jaw helps to close the mouth */
  jawAssist: 0.35,
  /** noise of the open larynx (in the units of the pressure there): breathing in; before and after a tone */
  inhale: 300,
  sigh: 90,
  /** s over which an organ peels off or settles: consonants before a vowel let go at once, finals without a click */
  peel: 0.006,
  peelSoft: 0.045,
  /** how far the length of a consonant follows the length of the notes (power of their length against 0.4 s) */
  /** ms a tense or aspirated consonant gets after a final */
  afterCoda: 95,
  holdLong: 0.35,
  holdShort: 0.12,
};
const bodyOf = (c: Consonant): [number, number, number] | null => (c.body ?? (c.organ !== "tip" ? null : (c.place ?? 0) < 0.85 ? BODY.palatal : BODY.alveolar));
/** The tongue back meets the palate further forward before front vowels */
const dorsPlaceOf = (vt: { tongueFront: number }): number => lerp(0.61, K.gFront, vt.tongueFront);
const lerp3 = (v: number[], h: number): number => (h < 0.5 ? v[0] + (v[1] - v[0]) * (h / 0.5) : v[1] + (v[2] - v[1]) * ((h - 0.5) / 0.5));

/** seconds the pitch takes to the next note: glide 0 = 10 ms, 0.3 = 64 ms, 1 = 300 ms (design values, chosen by ear) */
export const stepTime = (glide: number): number => 0.01 + 0.29 * Math.pow(clamp(glide, 0, 1), 1.4);

/** a tone that starts with breath: air flows this long before it, s */
export const AIR_FIRST = 0.09;

/** A singer's body, worked out from the settings (voiceParams in instruments/voice_phys.ts). SI units unless named. */
export interface VoiceParams {
  /** tract sections; epilarynx and piriform cavities; junction and size of the nose */
  N: number;
  epiN: number;
  epiAreaCm2: number;
  pfN: number;
  pfAreaCm2: number;
  velumJ: number;
  nostrilCm2: number;
  velumRestCm2: number;
  loss0: number;
  loss1: number;
  lossHf: number;
  subAreasCm2: number[];
  /** folds: length, thickness, natural pitch, pitch the pressure is set for, swing at 800 Pa, length of the gap that never closes */
  L0: number;
  T0: number;
  fNat: number;
  fRef: number;
  xmax800: number;
  chinkLen: number;
  /** at soft / medium / loud: lung pressure, open share of a cycle, skewing, softness of the closing, resting gap */
  ps: number[];
  psExp: number;
  oq: number[];
  skew: number[];
  returnSmooth: number[];
  chinkRest: number[];
  breath: number;
  headF: number;
  headOqAdd: number;
  headSkewDrop: number;
  /** hiss: Reynolds number it starts at, strength, corner */
  reC: number;
  noiseGain: number;
  noiseHz: number;
  vibratoDepthCents: number;
  vibratoRate: number;
  vibratoDelay: number;
  /** start of a phrase: 0 = breath first, 1 = folds shut first; cents below the first note; loudness of the breath in */
  onset: number;
  scoopCents: number;
  inhale: number;
  /** seconds one breath lasts, how much is felt when it runs out; end of a phrase: 0 = cut, 0.65 = fades, 1 = into breath */
  breathSec: number;
  tires: number;
  ending: number;
  /** unsteadiness of pitch, cycles, level, pressure and mouth */
  flutter: number;
  jitter: number;
  shimmer: number;
  tremor: number;
  missCents: number;
  psDrift: number;
  psDriftHz: number;
  tractDrift: number;
  glide: number;
  artSpeedScale: number;
  /** proportions of throat and mouth */
  body: TractBody;
  /** where jaw, tongue and lips go for each vowel in this mouth */
  vowels: Record<string, VowelTarget>;
  /** the same on a note of this pitch: above the lowest resonance of a vowel the mouth opens with the pitch */
  vowelAt: (vowel: string, f0: number) => VowelTarget;
}

/** Between two ways of singing of the same body (u = 0 … 1): every number and list of numbers moves. */
function between(a: VoiceParams, b: VoiceParams, u: number): VoiceParams {
  const mix = (x: unknown, y: unknown): unknown => {
    if (x === y) return x;
    if (typeof x === "number") return x + ((y as number) - x) * u;
    if (Array.isArray(x)) return x.map((v, i) => mix(v, (y as unknown[])[i]));
    return Object.fromEntries(Object.entries(x as object).map(([k, v]) => [k, mix(v, (y as Record<string, unknown>)[k])]));
  };
  return u <= 0 ? a : u >= 1 ? b : (mix(a, b) as VoiceParams);
}
/** a change of settings inside a breath: begins this long before the note's beat, and lasts, s */
const TURN = { lead: 0.03, time: 0.09 };

export interface SungInput {
  midi: number;
  dur: number;
  vel?: number;
  syl?: string;
  /** silence of this length */
  rest?: boolean;
  /** × the time the pitch takes into this note, and its own glide setting (0..1) instead of the singer's */
  glide?: number;
  slide?: number;
  /** the score's pitch bend or glide: frequency multiplier at t s into the note; held = it starts from the note before */
  bend?: (t: number) => number;
  held?: boolean;
  /** this note is sung with other settings (same body as the singer), and with its own vibrato */
  own?: VoiceParams;
  vibrato?: Vib;
}
interface Vib {
  depth: number;
  rate: number;
  delay: number;
}

export interface PhraseOpts {
  seed?: number;
  pitchOffsetCents?: number;
  /** seconds before the first note's beat (default: what its consonant needs) */
  leadIn?: number;
  /** the breath before it, inside leadIn */
  breath?: BreathIn;
  /** < 1 = firmer start */
  attackScale?: number;
  vibrato?: Vib;
  /** over time from the start of the phrase: dynamic 0..1, × lung pressure, extra cents */
  velAt?: (t: number) => number;
  gainAt?: (t: number) => number;
  centsAt?: (t: number) => number;
}

interface Seg {
  on: number;
  end: number;
  dur: number;
  midi: number;
  f0: number;
  vel: number;
  vowel: string;
  consonant: Consonant | null;
  glideVowel: string | null;
  coda: Coda | null;
  korean: boolean;
  glide: number;
  missCents: number;
  rest: boolean;
  slide: number;
  bend?: (t: number) => number;
  held: boolean;
  /** settings and vibrato of the note */
  as: VoiceParams;
  vib: Vib;
}
interface ConsEvent {
  segIdx: number;
  c: Consonant;
  on: number;
  t0: number;
  t1: number;
  t2: number;
  t3: number;
  pace: number;
  tVot: number;
  place: number;
  first?: boolean;
  lax?: boolean;
  /** opening left by the organ now, cm² */
  ap?: number;
}
interface PitchStep {
  held: boolean;
  isGap: boolean;
  tStart: number;
  tDur: number;
  tEnd: number;
  prev: Seg;
  curr: Seg;
  prepDur: number;
  prepCents: number;
  overDur: number;
  overCents: number;
}

/**
 * C²-smooth kinematic glottal area pulse on phase u ∈ [0, 1).
 */
function glottalPulse(u: number, oq: number, skew: number, smoothW: number): number {
  if (u >= oq) return 0;
  const x = u / oq;
  const p = 0.5 + 0.25 * clamp(skew, 0, 0.9);
  if (x < p) {
    const r = x / p;
    return 0.5 * (1 - Math.cos(Math.PI * Math.pow(r, 1.08)));
  }
  const r = (x - p) / (1 - p);
  const c = Math.cos(0.5 * Math.PI * r);
  const pow = 2.05 + 5.5 * clamp(smoothW, 0.02, 0.30);
  return Math.pow(Math.max(0, c), pow);
}

/** One phrase of one singer, mono at 44.1 kHz, in the model's own units (the caller sets the level). */
export function renderPhrase(preset: VoiceParams, notes: SungInput[], opts: PhraseOpts = {}): Float32Array {
  const rng = mulberry32(opts.seed ?? 42);
  const gauss = () => (rng() + rng() + rng() + rng() - 2) * Math.sqrt(3);

  const vibOf = (p: VoiceParams): Vib => ({ depth: p.vibratoDepthCents, rate: p.vibratoRate, delay: p.vibratoDelay });
  /** the settings of this moment */
  let live = preset;
  const pitchOffsetCents = opts.pitchOffsetCents ?? 0;
  const { velAt, gainAt, centsAt } = opts;
  const attack = opts.attackScale ?? 1;

  /** the vowels as this singer's mouth makes them */
  const VOWELS = preset.vowels;

  // Give the first note a consonant lead-in so phrase-initial consonants aren't clipped at t=0
  const segs: Seg[] = [];
  let cursor = opts.leadIn ?? syllableLead(notes[0].syl);
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    const parsed = parseSyllable(n.syl);
    const dur = Math.max(0.05, n.dur);
    const vel = clamp(n.vel ?? 0.72, 0.1, 1.0);
    const f0 = 440 * Math.pow(2, (n.midi - 69) / 12) * Math.pow(2, pitchOffsetCents / 1200);
    // Per-note random pitch miss (음이탈), scaled by preset.missCents
    const as = n.own ?? preset;
    const missCents = as.missCents > 0 ? clamp(as.missCents * gauss(), -60, 60) : 0;
    segs.push({
      on: cursor,
      end: cursor + dur,
      dur,
      midi: n.midi,
      f0,
      vel,
      vowel: parsed.vowel,
      consonant: n.rest ? null : parsed.consonant,
      glideVowel: n.rest ? null : (parsed.glide ?? null),
      coda: n.rest ? null : (parsed.coda ?? null),
      korean: !!parsed.korean,
      glide: n.glide ?? 1.0,
      missCents,
      rest: !!n.rest,
      slide: n.slide ?? preset.glide,
      bend: n.bend,
      held: !!n.held,
      as,
      vib: n.vibrato ?? (n.own ? vibOf(n.own) : opts.vibrato ?? vibOf(preset)),
    });
    // A rest has no pitch of its own: the note before it dies away where it was sung (no slide to the next note)
    if (n.rest && i > 0) {
      const p = segs[i - 1], r = segs[i];
      r.midi = p.midi;
      r.f0 = p.f0;
      r.missCents = p.missCents;
      r.vowel = p.vowel;
      r.as = p.as;
      r.vib = p.vib;
    }
    cursor += dur;
  }
  const totalDur = cursor;
  // the end of the phrase: cut off, let go, fading away, dissolving into breath
  const endSeg = segs[segs.length - 1];
  const endWay = endSeg.as.ending;
  const airs = smooth(endWay, 0.6, 1);
  const fades = smooth(endWay, 0.3, 0.65) * (1 - 0.4 * airs);
  const fadeFrom = totalDur - fades * Math.min(0.5 * endSeg.dur, 0.8);
  const airFrom = totalDur - airs * Math.min(0.35 * endSeg.dur, 0.35);
  const relDur = Math.min(Math.max(0.05, opts.breath?.room ?? 9), endWay < 0.3 ? lerp(0.035, 0.1, endWay / 0.3) : 0.1 + 0.05 * fades + 0.12 * airs);
  const inhale = opts.breath?.inhale ?? 0;
  const inhaleFlow = opts.breath?.flow ?? 0;
  const outLen = Math.ceil((totalDur + relDur + 0.04) * SR);
  const out = new Float32Array(outLen);

  // The tract keeps its length; high notes open the jaw and mouth instead of shrinking the singer
  const Np = preset.N;
  const epiNp = preset.epiN;

  // Build vocal tract & subglottal tube
  const tract = new VocalTract({ ...preset, fs: FS, pfJ: preset.epiN - 1 });
  const sub = new SubglottalTube(preset.subAreasCm2, preset.loss0, preset.loss1, -0.8);
  const Zs = sub.Zs;
  const areas = new Float64Array(Np);

  const aSpd = preset.artSpeedScale;
  const v0 = preset.vowelAt(segs[0].vowel, segs[0].f0);
  const artJaw = new Articulator(v0.jaw, 11.5 * aSpd);
  const artFront = new Articulator(v0.tongueFront, 13.5 * aSpd);
  const artHigh = new Articulator(v0.tongueHigh, 13.5 * aSpd);
  const artLip = new Articulator(v0.lipRound, 14.0 * aSpd);
  let velRest = clamp(preset.velumRestCm2, 0, 1);
  const artVelum = new Articulator(Math.max(v0.velum, velRest), 14.5 * aSpd);
  /** the breath follows the vowel as the mouth does */
  const artEffort = new Articulator(v0.effort, 11.5 * aSpd);
  const organs: [Articulator, number][] = [[artJaw, 11.5], [artFront, 13.5], [artHigh, 13.5], [artLip, 14.0], [artVelum, 14.5], [artEffort, 11.5]];

  buildTractAreas(areas, Np, epiNp, preset.epiAreaCm2, artJaw.x, artFront.x, artHigh.x, artLip.x, null, 0, preset.body);
  tract.shape(areas, artVelum.x * 1.0e-4);

  const ph = [rng(), rng(), rng(), rng(), rng()].map((v) => v * TAU);

  const blockN = 32;
  const dt = 1 / FS;
  const dtBlock = blockN * dt;

  const makeWander = (hz: number, rms: number) => {
    const a = 1 - Math.exp((-TAU * hz * blockN) / FS);
    const k = rms * Math.sqrt((2 - a) / a);
    let y = rms * gauss();
    return () => (y += a * (k * gauss() - y));
  };
  const psWander = makeWander(preset.psDriftHz, preset.psDrift);
  const vibRateWander = makeWander(0.6, 0.25);
  const vibDepthWander = makeWander(0.5, 0.18);
  const tractWanderJaw = makeWander(0.75, preset.tractDrift);
  const tractWanderHigh = makeWander(1.05, preset.tractDrift * 0.8);

  const consEvents: ConsEvent[] = [];
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (!s.consonant) continue;
    const before = i > 0 && !segs[i - 1].rest ? segs[i - 1] : null;
    // what the sound before it makes of it: r after a final l is a second l, plain stops and h are voiced between voiced sounds
    if (before?.coda?.isLateral && s.consonant === CONSONANTS.r) s.consonant = CONSONANTS.l;
    else if (before && s.consonant.between && !before.coda?.isUnreleasedStop) s.consonant = s.consonant.between;
    const c = s.consonant;
    // in slow singing the consonants that can be held are longer, in fast singing shorter; a tap and a plain stop hardly change
    const pace = before ? Math.sqrt(before.dur * s.dur) / 0.4 : 1;
    const len = clamp(Math.pow(pace, c.isNasal || c.isLateral || c.isTense || (!c.isStop && c.floorCm2 && c !== CONSONANTS.r) ? K.holdLong : K.holdShort), 0.6, 1.45);
    const [t0, t1, t2, t3] = c.closeMs.map((x, k) => (k < 2 ? c.closeMs[2] + (x - c.closeMs[2]) * len : x));
    const roomMs = i > 0 ? Math.max(40, (s.on - segs[i - 1].on) * 1000) : 200;
    let q = Math.min(1.0, (0.62 * roomMs) / Math.max(40, -t0));
    // Let the previous syllable's coda (받침) complete cleanly before this onset starts
    if (i > 0 && segs[i - 1].coda && !segs[i - 1].rest && (s.on - segs[i - 1].end) < 0.04) {
      // (tense and aspirated ones live from their long closure: the final makes room for them)
      q = Math.min(q, (c.isTense || (c.isStop && c.voicing === 0) ? K.afterCoda : 45) / Math.max(45, -t0));
    }
    consEvents.push({
      segIdx: i,
      c,
      on: s.on,
      t0: s.on + (t0 * q) / 1000,
      t1: s.on + (t1 * q) / 1000,
      t2: s.on + (t2 * q) / 1000,
      t3: s.on + (t3 * q) / 1000,
      pace: clamp(s.dur / 0.2, 0.5, 1), // very short notes: quicker mouth
      tVot: c.votMs ? s.on + c.votMs / 1000 : 0,
      place: placeIn(preset.body, c.organ === "dors" ? dorsPlaceOf(VOWELS[s.glideVowel ?? s.vowel] ?? VOWELS.a) : c.place ?? 0),
    });
  }

  // Notes that start from silence: breath is up before the consonant, and the mouth already waits in its place
  const starts: { i: number; from: number; on: number; end: number; hard: boolean; bare: boolean; way: number; airy: number; firm: number; scoop: number; lasts: number; tires: number }[] = [];
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (s.rest || (i > 0 && !segs[i - 1].rest)) continue;
    const e = consEvents.find((x) => x.segIdx === i);
    let from = s.on;
    if (e) e.first = true;
    if (e && e.c.isStop && e.c.voicing > 0) { e.lax = true; e.tVot = s.on + K.laxVot; }
    if (e && e.c.organ) {
      from = e.c.isStop ? e.t2 - 0.045 : Math.max(e.t0, e.t2 - 0.085);
      e.t0 = e.t1 = -1; // shut from the beginning, nothing leaks out before it
      if (i > 0 || inhale > 0) { e.t1 = from - 0.02; e.t0 = e.t1 - 0.06; }
    } else if (e) from = e.t0;
    // a loud note begins firmer; before a consonant only the way the folds meet is left of it
    const way = clamp(s.as.onset + 0.35 * (s.vel - 0.65), 0, 1);
    const airy = clamp(1 - 2 * way, 0, 1), firm = clamp(2 * way - 1, 0, 1);
    if (!e) from = Math.max(0, s.on - AIR_FIRST * airy);
    let end = i;
    while (end + 1 < segs.length && !segs[end + 1].rest) end++;
    starts.push({ i, from, on: s.on, end: segs[end].end, hard: !!(e && e.c.isStop), bare: !e, way, airy, firm, scoop: s.as.scoopCents * (0.7 + 0.6 * rng()), lasts: s.as.breathSec / (0.65 + 0.55 * s.vel), tires: s.as.tires });
  }

  // Precompute coda (받침) closure events at the end of each syllable
  const codaEvents: { segIdx: number; c: Coda; t0: number; t1: number; t2: number; t3: number; velEnd: number; pace: number; place: number }[] = [];
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (!s.coda) continue;
    const c = s.coda;
    const next = i + 1 < segs.length ? segs[i + 1] : null;
    const cDur = Math.min(c.durMs / 1000, s.dur * 0.35);
    const hasTightNextCons = !!(next && !next.rest && next.consonant && (next.on - s.end) < 0.04);
    // before a rest or the end the mouth stays shut until the sound is gone (no release)
    // the organ of the final lets go just after the next consonant has shut the mouth
    const e = hasTightNextCons ? consEvents.find((x) => x.segIdx === i + 1) : undefined;
    // the same organ stays put until the next closure has it (a moment of opening between them ticks)
    const t2 = hasTightNextCons ? (e?.c.organ ? Math.max(Math.min(s.end - 0.032, e.t1 + 0.008), e.c.organ === c.organ ? e.t1 + 0.002 : 0) : s.end - 0.032) : next && !next.rest ? s.end : s.end + 0.11;
    const t3 = hasTightNextCons ? t2 + 0.017 : t2 + 0.015;
    // before a stop or a hiss the nose is shut again when it opens ("bom-ba", not "bom-ma")
    const velEnd = e?.c.organ && !e.c.isNasal && !e.c.isLateral ? Math.min(t2, e.t1 - 0.015, e.t2 - 0.05) : t3;
    const t0 = Math.min(t2, s.end) - cDur;
    const t1 = t0 + cDur * 0.35;
    codaEvents.push({ segIdx: i, c, t0: Math.min(t0, velEnd - 0.6 * cDur), t1: Math.min(t1, velEnd - 0.3 * cDur), t2, t3, velEnd, pace: hasTightNextCons ? 0.6 : 1, place: placeIn(preset.body, c.organ === "dors" ? dorsPlaceOf(VOWELS[s.vowel] ?? VOWELS.a) - 0.06 : c.place) }); // finals close a little further back
  }

  // Steps between notes: a minimum-jerk move (Hogan 1984), a small dip before it and a swing past the new note
  // (Saitou, Unoki & Akagi 2005). How long it takes is the glide setting (stepTime).
  const pitchTrans: PitchStep[] = [];
  for (let k = 1; k < segs.length; k++) {
    const prev = segs[k - 1];
    const curr = segs[k];
    const semis = Math.abs(curr.midi - prev.midi);
    const dir = Math.sign(curr.midi - prev.midi);
    if (curr.held) {
      // the score glides into this note: the pitch stays until the beat, then follows the score
      pitchTrans.push({ held: true, isGap: false, tStart: curr.on, tDur: 0, tEnd: curr.on, prev, curr, prepDur: 0, prepCents: 0, overDur: 0, overCents: 0 });
    } else if (!prev.rest && semis >= 0.5) {
      const gAmt = curr.slide;
      // a far note takes longer than a near one, and up a little longer than down
      const far = clamp((semis - 2) / 10, 0, 1);
      const tDur = Math.min(stepTime(gAmt) * curr.glide * lerp(0.9, 1.3, far) * (dir < 0 ? 0.9 : 1), 0.5 * Math.min(prev.dur, curr.dur));
      // behind a voiceless consonant the move is over when the vowel starts, l m n carry most of it, a bare vowel is heard moving
      const c = curr.consonant;
      const tStart = curr.on - (!c?.organ ? 0.45 : c.voicing < 0.3 ? 0.9 : 0.65) * tDur;
      const tEnd = tStart + tDur;
      const prepDur = Math.min(tDur * 0.95, 0.45 * prev.dur);
      const prepCents = -dir * Math.min(18, 4.2 * semis) * lerp(0.45, 1.0, gAmt) * (dir < 0 ? 0.5 : 1);
      const overDur = Math.min(tDur * 0.65, 0.45 * curr.dur);
      const overCents = dir * Math.min(36, 9.0 * semis) * lerp(0.55, 1.0, gAmt) * (dir < 0 ? 0.6 : 1);
      pitchTrans.push({ held: false, isGap: false, tStart, tDur, tEnd, prev, curr, prepDur, prepCents, overDur, overCents });
    } else {
      pitchTrans.push({ held: false, isGap: true, tStart: curr.on, tDur: 0.028, tEnd: curr.on + 0.028, prev, curr, prepDur: 0, prepCents: 0, overDur: 0, overCents: 0 });
    }
  }

  /** log of a note's pitch at time t, with the score's own bend or glide on it */
  const pitchOf = (s: Seg, t: number): number => (s.bend ? Math.log(s.f0) + Math.log(s.bend(clamp(t - s.on, 0, s.dur))) : Math.log(s.f0));

  const cosStep = (t: number, a: number, b: number): number => {
    if (t <= a) return 0;
    if (t >= b) return 1;
    return 0.5 - 0.5 * Math.cos(Math.PI * ((t - a) / Math.max(1e-5, b - a)));
  };

  let f0c = segs[0].f0;
  /** the pitch without vibrato */
  let f0Sung = f0c;
  let Ps = 0;
  let oq = 0.69;
  let skew = 0.35;
  let smoothW = 0.132;
  let chinkW = 0.20e-3;
  let xrel = 1.0;
  let L = preset.L0;
  let T = preset.T0;
  let aspGain = 1.0;
  let airNoise = 0;
  let fricStrength = 0.0;
  let fricAlpha = 0.2;

  const g0 = new Float64Array(9);
  const g1 = new Float64Array(9);
  const pack = (g: Float64Array) => {
    g[0] = f0c; g[1] = Ps; g[2] = oq; g[3] = skew; g[4] = smoothW;
    g[5] = chinkW; g[6] = xrel; g[7] = L; g[8] = T;
  };

  const areasFrom = new Float64Array(areas);
  const areasTo = new Float64Array(areas);
  const areasNow = new Float64Array(areas);
  let velFrom = artVelum.x * 1.0e-4;
  let velTo = velFrom;
  let valveFrom = Infinity;
  let valveTo = Infinity;

  let curSegIdx = 0;
  const ownSettings = segs.some((s) => s.as !== preset);
  let vibPhase = ph[3];
  let prevTargetMidi = segs[0].midi;
  let noteStepSize = 0;

  let noiseA = 1 - Math.exp((-TAU * preset.noiseHz) / FS);
  let nz1 = 0, nz2 = 0;
  let fz1 = 0, fz2 = 0, fzHp = 0;
  let vnEnv = 0;
  const aVnEnv = 1 - Math.exp((-1) / (0.003 * FS)); // 3 ms smoother prevents burst ticks

  let phase = rng();
  let prevCyc = -1;
  let jit0 = 1.0, jit1 = 1.0;
  let shim0 = 1.0, shim1 = 1.0;
  let pTrans = 0;
  const aPtrans = 1 - Math.exp((-TAU * 35) / FS);
  let U = 0;

  const hist = new Float64Array(HB.length);
  let hp = 0;
  const dcR = Math.exp((-TAU * 20) / SR);
  let dcX = 0, dcY = 0;

  const updateControl = (t: number) => {
    while (curSegIdx + 1 < segs.length && t >= segs[curSegIdx + 1].on) {
      curSegIdx++;
      const s = segs[curSegIdx];
      noteStepSize = s.midi - prevTargetMidi;
      prevTargetMidi = s.midi;
    }
    const seg = segs[curSegIdx];
    const nextSeg = curSegIdx + 1 < segs.length ? segs[curSegIdx + 1] : null;
    const tInNote = Math.max(0, t - seg.on);
    if (ownSettings) {
      // the voice turns from one way of singing to the next around the beat, never at once
      const coming = nextSeg && t >= nextSeg.on - TURN.lead;
      const k = coming ? curSegIdx + 1 : curSegIdx;
      live = k ? between(segs[k - 1].as, segs[k].as, minJerk((t - segs[k].on + TURN.lead) / TURN.time)) : seg.as;
      noiseA = 1 - Math.exp((-TAU * live.noiseHz) / FS);
      velRest = clamp(live.velumRestCm2, 0, 1);
      for (const [a, hz] of organs) a.omega = TAU * hz * live.artSpeedScale;
    }
    const vib = seg.vib;

    let ev: ConsEvent | null = null;
    for (const e of consEvents) {
      if (t >= e.t0 && t < e.t3) {
        ev = e;
        break;
      }
    }

    let codaEv = null;
    for (const ce of codaEvents) {
      if (t >= ce.t0 && t < ce.t3) {
        codaEv = ce;
        break;
      }
    }

    let targetVowelKey: string = seg.vowel;
    if (seg.rest && nextSeg && !nextSeg.rest) {
      // Pre-position the vocal tract during silent rests toward the upcoming vowel
      // (once the last note has faded out)
      if (curSegIdx === 0 || tInNote > 0.075) targetVowelKey = nextSeg.vowel;
    } else if (ev && ev.segIdx > curSegIdx) {
      // hold this vowel until the consonant has shut the mouth, then move to the next one behind it
      // (moving earlier adds a vowel nobody sang: "go-ma" became "go-eo-ma")
      if (!ev.c.organ || t >= ev.t1 - (ev.c.organ === "dors" ? K.swDors : 0)) targetVowelKey = segs[ev.segIdx].glideVowel ?? segs[ev.segIdx].vowel;
    } else if (!codaEv && nextSeg && !nextSeg.consonant?.organ && t >= nextSeg.on - K.lead) {
      targetVowelKey = nextSeg.glideVowel ?? nextSeg.vowel;
    }
    if (ev && ev.segIdx === curSegIdx) targetVowelKey = seg.vowel;
    const vt = preset.vowelAt(targetVowelKey, f0Sung);

    let tgtJaw = vt.jaw;
    let tgtFront = vt.tongueFront;
    let tgtHigh = vt.tongueHigh;
    let tgtLip = vt.lipRound;
    let tgtVelum = Math.max(vt.velum, velRest);
    const toward = (s: Seg, w: number, jaw: number) => {
      const n = preset.vowelAt(s.glideVowel ?? s.vowel, f0Sung);
      tgtFront = lerp(tgtFront, n.tongueFront, w);
      tgtHigh = lerp(tgtHigh, n.tongueHigh, w);
      tgtJaw = lerp(tgtJaw, n.jaw, w * jaw);
    };
    const coming = nextSeg && !nextSeg.rest && !seg.rest ? consEvents.find((e) => e.segIdx === curSegIdx + 1) : undefined;
    if (coming?.c.organ && !codaEv && targetVowelKey === seg.vowel && t < coming.t1) {
      const w = coming.c.organ === "lip" ? K.anticLip : coming.c.organ === "tip" ? K.anticTip : K.anticDors;
      toward(nextSeg!, w * minJerk((t - coming.t0 + K.anticLead) / (coming.t1 - coming.t0 + K.anticLead)), K.anticJaw);
    }

    // Lips have nothing to do in a consonant of the tongue: they are already round (or spread) for the vowel behind it
    if (ev && ev.segIdx > curSegIdx && ev.c.organ && ev.c.organ !== "lip" && t < ev.t1) {
      const s = segs[ev.segIdx];
      tgtLip = lerp(tgtLip, preset.vowelAt(s.glideVowel ?? s.vowel, f0Sung).lipRound, 0.7 * minJerk((t - ev.t0) / Math.max(1e-5, ev.t1 - ev.t0)));
    }

    // Diphthong on-glide (e.g. ㅑ, ㅕ, ㅛ, ㅠ, ㅘ, ㅝ, ㅟ, ㅢ)
    if (seg.glideVowel && !seg.rest) {
      const glideDur = Math.min(K.gl, seg.dur * K.glFrac);
      if (tInNote < glideDur) {
        const gt = preset.vowelAt(seg.glideVowel, f0Sung);
        const uG = minJerk(tInNote / glideDur);
        tgtJaw = lerp(gt.jaw, tgtJaw, uG);
        tgtFront = lerp(gt.tongueFront, tgtFront, uG);
        tgtHigh = lerp(gt.tongueHigh, tgtHigh, uG);
        tgtLip = lerp(gt.lipRound, tgtLip, uG);
      }
    }

    // Anticipatory velum opening: soft palate lowers ~35 ms before lips/tongue seal the mouth for m/n
    for (const e of consEvents) {
      if (e.c.nasal > 0 && t >= e.t0 - K.velLead && t < e.t3 + K.velLag) {
        tgtVelum = Math.max(tgtVelum, e.c.nasal * cosStep(t, e.t0 - K.velLead, e.t1) * (t > e.t2 && K.velLag > 0 ? K.velHang * (1 - cosStep(t, e.t2, e.t3 + K.velLag)) : 1));
      }
    }
    // Anticipatory velum opening ~30 ms before nasal codas (ㄴ, ㅁ, ㅇ)
    for (const ce of codaEvents) {
      if (ce.c.isNasal && t >= ce.t0 - K.velLead && t < ce.velEnd) {
        tgtVelum = Math.max(tgtVelum, ce.c.nasal * cosStep(t, ce.t0 - K.velLead, ce.t1));
      }
    }

    if (seg.korean && !seg.rest) tgtVelum = Math.max(tgtVelum, K.velOral * (1 - cosStep(tInNote, 0.12, 0.4)));

    let spreadAmt = 0;
    let voicingAmt = 1;
    let consCloseAmt = 0;
    let fricNow = 0;
    let fricHz = 4000;
    let valvePlace = -1;
    let valveAreaM2 = Infinity;

    // Three organs at once (lips / tongue tip / tongue back): each leaves an opening in cm²
    const gestures: Closures = { lipAp: 99, tipAp: 99, tipPlace: 0.87, tipWidth: 0.07, dorsAp: 99, dorsPlace: 0.58, dorsWidth: 0.13 };
    let bodyW = 0, maxClose = 0, jawHelp = 0;
    let bodyT: [number, number, number] | null = null;
    // one tongue: between two sounds it slides from place to place (a jump clicks); the tighter one pulls more
    const tipAt = [0, 0, 0], dorsAt = [0, 0, 0];
    const at = (sum: number[], ap: number, place: number, width: number) => {
      const w = 1 / (ap + 0.05) ** 2;
      sum[0] += w; sum[1] += w * place; sum[2] += w * width;
    };
    const scan = (e: { c: Consonant | Coda; t1: number; t2: number; pace: number; place: number }): number | undefined => {
      const c: Partial<Consonant> & Partial<Coda> = e.c;
      if (!c.organ) return undefined;
      const pace = e.pace * (c.swing ?? 1);
      const room = OPEN_TIME[c.organ] * pace * (c.isAffricate ? 2.2 : 1);
      if (t < e.t1 - room - 0.03 || t > e.t2 + room + 0.03) return undefined;
      // an affricate lets go slowly, so the air keeps hissing for a moment
      const tau = t < e.t1 ? e.t1 - t : t > e.t2 ? (c.isAffricate ? 0.45 : 1) * (t - e.t2) : 0;
      const floor = c.isLateral ? (c.lateralAreaCm2 ?? 0.22) : (c.floorCm2 ?? 0);
      const ap = floor + apertureAt(c.organ, tau / pace, c.durMs ? K.peelSoft : K.peel);
      if (c.organ === "lip") gestures.lipAp = Math.min(gestures.lipAp, ap);
      else if (c.organ === "tip") {
        gestures.tipAp = Math.min(gestures.tipAp, ap);
        at(tipAt, ap, e.place, c.width ?? 0.07);
      } else {
        gestures.dorsAp = Math.min(gestures.dorsAp, ap);
        at(dorsAt, ap, e.place, c.width ?? 0.08);
      }
      const w = 1 - minJerk((t < e.t1 ? e.t1 - t : t > e.t2 ? t - e.t2 : 0) / (OPEN_TIME[c.organ] * pace + 0.03 * (c.swing ?? 1)));
      maxClose = Math.max(maxClose, w);
      // the teeth come together for a hiss, the tongue back hardly needs the jaw, a tap not at all
      jawHelp = Math.max(jawHelp, w * K.jawAssist * (c.swing && !c.isStop ? 0.3 : c.organ === "dors" ? 0.6 : c.organ === "tip" && ((c.noise ?? 0) > 0 && (!c.isStop || c.isAffricate)) ? 1.7 : 1));
      const b = bodyOf(c as Consonant);
      const pull = b ? w * b[2] * (c.pull ?? 1) : 0;
      if (pull > bodyW) { bodyW = pull; bodyT = b; }
      return ap;
    };
    for (const e of consEvents) e.ap = scan(e);
    for (const e of codaEvents) scan(e);
    if (tipAt[0] > 0) { gestures.tipPlace = tipAt[1] / tipAt[0]; gestures.tipWidth = tipAt[2] / tipAt[0]; }
    if (dorsAt[0] > 0) { gestures.dorsPlace = dorsAt[1] / dorsAt[0]; gestures.dorsWidth = dorsAt[2] / dorsAt[0]; }

    if (ev) {
      const c = ev.c;
      // smooth closing, faster opening that settles into the vowel
      const up = minJerk((t - ev.t0) / Math.max(1e-5, ev.t1 - ev.t0));
      const uOpen = clamp((t - ev.t2) / Math.max(1e-5, ev.t3 - ev.t2), 0, 1);
      const dn = 1 - minJerk(Math.pow(uOpen, c.isStop ? 0.85 : 0.72));
      const env = Math.min(up, dn);

      if (c.glide) {
        const gt = preset.vowelAt(c.glide, f0Sung);
        const g = env * 0.92;
        tgtJaw = lerp(tgtJaw, gt.jaw, g);
        tgtFront = lerp(tgtFront, gt.tongueFront, g);
        tgtHigh = lerp(tgtHigh, gt.tongueHigh, g);
        tgtLip = lerp(tgtLip, gt.lipRound, g);
      } else {
        consCloseAmt = env;
        if (c.nasal > 0) tgtVelum = Math.max(tgtVelum, env * c.nasal);
        // stops: the folds part only once the mouth is shut (no breath before the closure)
        spreadAmt = env * (c.spread ?? 0) * (c.isStop ? cosStep(t, ev.t1 - 0.012, ev.t1 + 0.02) : 1);
        voicingAmt = lerp(1.0, c.voicing ?? 1.0, env);
        if (ev.lax) {
          // plain stops at the start of a word are voiceless and a little breathy (g, d, b, j)
          voicingAmt = Math.min(voicingAmt, 1 - env);
          spreadAmt = Math.max(spreadAmt, 0.55 * env);
        }
        if (ev.first && !c.organ) spreadAmt = 0.9 * env; // h

        if (c.noise > 0) {
          if (c.isAffricate) {
            const releaseBurst = Math.exp(-0.5 * ((t - ev.t2 - 0.016) / 0.018) ** 2);
            fricNow = c.noise * (0.05 * env + 0.72 * releaseBurst);
          } else if (c.isStop) {
            const releaseBurst = Math.exp(-0.5 * ((t - ev.t2 - 0.008) / 0.009) ** 2);
            // the back of the mouth makes a duller, longer burst before a, o, u; give it its real share
            const back = c.organ === "dors" ? 1 + 0.8 * (1 - (VOWELS[segs[ev.segIdx].vowel]?.tongueFront ?? 0.3)) : 1;
            fricNow = c.noise * back * (0.05 * env + 0.65 * releaseBurst);
          } else {
            fricNow = c.noise * env;
          }
          fricHz = c.organ === "dors" ? lerp(1300, K.gHz, VOWELS[segs[ev.segIdx].glideVowel ?? segs[ev.segIdx].vowel]?.tongueFront ?? 0.3) : (c.noiseHz ?? 4000);
        }

      }
    }

    // The jet through the opening (only where a consonant makes noise; m, n, l, r stay linear)
    for (const e of consEvents) {
      const c = e.c;
      if (e.ap === undefined || c.isLateral || c.isNasal || !(c.noise > 0) || e.ap >= 3) continue;
      if (valvePlace >= 0 && t < e.t1) continue;
      valvePlace = Math.min(Np - 2, Math.max(epiNp + 1, Math.round(e.place * (Np - 1)) - 1));
      if (valvePlace === tract.velumJ - 1) valvePlace++;
      valveAreaM2 = Math.max(c.slitCm2 ?? 0.004, e.ap) * 1e-4;
    }

    // Simultaneous coda (받침) closure on its own independent organ (can overlap with onset!)
    if (codaEv) {
      const c = codaEv.c;
      const up = minJerk((t - codaEv.t0) / Math.max(1e-5, codaEv.t1 - codaEv.t0));
      const dn = t > codaEv.t2 ? 1 - minJerk((t - codaEv.t2) / Math.max(1e-5, codaEv.t3 - codaEv.t2)) : 1;
      const cEnv = Math.min(up, dn);
      if (c.isNasal && t < codaEv.velEnd) tgtVelum = Math.max(tgtVelum, cEnv * c.nasal);
    }

    // Subtle anatomically real jaw & velar assist without corrupting vowel lipRound
    if (maxClose > 0) tgtJaw = lerp(tgtJaw, 0.20, jawHelp);
    if (bodyT) {
      tgtFront = lerp(tgtFront, bodyT[0], bodyW);
      tgtHigh = lerp(tgtHigh, bodyT[1], bodyW);
    }

    // True positive-VOT aspiration lingering after oral release for p, t, k, ch
    for (const e of consEvents) {
      if (e.tVot > 0 && t >= e.t2 && t < e.tVot) {
        const uVot = minJerk((t - e.t2) / Math.max(1e-5, e.tVot - e.t2));
        spreadAmt = Math.max(spreadAmt, (e.lax ? K.laxSpread : e.c.isTense ? 0.3 : 0.92) * (1 - uVot));
        voicingAmt = Math.min(voicingAmt, uVot * uVot);
        break;
      }
    }

    const driftScale = seg.vowel === "m" ? 0.2 : 1.0;
    // Soprano high-note jaw / formant tuning (Joliveau et al. 2004):
    // above ~680 Hz (F5–F6) open jaw wide so F1 tracks f0 naturally
    const hiTune = smooth(f0c, 680, 1250);
    if (hiTune > 0) {
      tgtJaw = lerp(tgtJaw, 1.0, hiTune);
      tgtLip = lerp(tgtLip, 0.0, hiTune * 0.85);
      tgtHigh = lerp(tgtHigh, 0.55, hiTune * 0.70);
    }
    if (t < inhale) {
      // the mouth stands a little open, on its way to the first syllable; some of the air comes through the nose
      const w = 0.6 * (1 - minJerk((t - 0.6 * inhale) / (0.4 * inhale)));
      tgtJaw = lerp(tgtJaw, 0.45, w);
      tgtLip = lerp(tgtLip, 0.35, w);
      tgtVelum = Math.max(tgtVelum, 0.5 * w);
    }
    artJaw.target = clamp(tgtJaw + tractWanderJaw() * driftScale, 0.02, 1.0);
    artFront.target = clamp(tgtFront, 0.02, 1.0);
    artHigh.target = clamp(tgtHigh + tractWanderHigh() * driftScale, 0.05, 1.0);
    artLip.target = clamp(tgtLip, 0.0, 1.0);
    artVelum.target = clamp(tgtVelum, 0.0, 1.0);

    artJaw.step(dtBlock);
    artFront.step(dtBlock);
    artHigh.step(dtBlock);
    artLip.step(dtBlock);
    artEffort.target = vt.effort;
    artEffort.step(dtBlock);
    artVelum.step(dtBlock);

    // Soprano high-note wide mouth horn flare & consistent epilarynx (Joliveau 2004):
    // Keep adult vocal-tract length intact; ZERO effect below 680 Hz.
    const hiHorn = smooth(f0c, 680, 1380) * 0.65;
    const hiRing = smooth(f0c, 750, 1380);
    const epiEff = live.epiAreaCm2 * (1 - 0.04 * hiRing);

    buildTractAreas(areasTo, Np, epiNp, epiEff, artJaw.x, artFront.x, artHigh.x, artLip.x, gestures, hiHorn, live.body);
    velTo = artVelum.x * 1.0e-4;
    if (valvePlace >= 0 && valveAreaM2 < Infinity) {
      tract.vk = valvePlace;
      valveTo = valveAreaM2;
    } else {
      valveTo = Infinity;
    }

    let logF0Base = pitchOf(segs[0], t);
    let transCents = 0;
    for (const tr of pitchTrans) {
      if (t >= tr.tStart) {
        if (tr.held) logF0Base = pitchOf(tr.curr, t);
        else if (tr.isGap) {
          // after a rest, or the same note again: straight on the pitch, with a tiny settle
          logF0Base = pitchOf(tr.curr, t);
          if (t < tr.tEnd) {
            transCents += -16 * (1 - minJerk((t - tr.tStart) / tr.tDur));
          }
        } else {
          const u = clamp((t - tr.tStart) / tr.tDur, 0, 1);
          logF0Base = lerp(pitchOf(tr.prev, t), pitchOf(tr.curr, t), minJerk(u));
          // Overshoot bell immediately after reaching target
          if (t >= tr.tEnd && t < tr.tEnd + tr.overDur) {
            const uo = (t - tr.tEnd) / tr.overDur;
            transCents += tr.overCents * Math.sin(Math.PI * Math.pow(uo, 0.75));
          }
        }
      } else if (tr.prepDur > 0 && t >= tr.tStart - tr.prepDur) {
        // Preparation bell just before departing the previous note
        const up = (t - (tr.tStart - tr.prepDur)) / tr.prepDur;
        transCents += tr.prepCents * Math.sin(Math.PI * up);
      }
    }

    f0Sung = Math.exp(logF0Base);

    // Per-note self-corrected intonation miss (음이탈)
    const correctedMiss = seg.missCents * (0.65 + 0.35 * Math.exp(-tInNote / 0.35));
    logF0Base += (correctedMiss * Math.LN2) / 1200;

    let st = starts[0];
    for (const x of starts) if (t >= x.from) st = x;
    const sOn = st ? t - st.on : 1;
    // from below into the first note
    if (st && sOn < 0.4) transCents -= st.scoop * (1 - minJerk((sOn + 0.03) / (0.09 + 0.0007 * st.scoop)));

    // consonants pull the pitch of the vowel they lead into (microprosody)
    let microCents = 0;
    if (seg.consonant && !seg.rest && tInNote < 0.060) {
      const c = seg.consonant;
      if (c.isTense) {
        // Korean tense stops/affricates/fricatives (ㄲ, ㄸ, ㅃ, ㅆ, ㅉ): sharp high F0 onset
        microCents = 42 * (1 - minJerk(tInNote / 0.050));
      } else if (c.voicing === 0) {
        // Voiceless / aspirated (p, t, k, s, sh, f, h, ch): starts higher, relaxes down
        microCents = 28 * (1 - minJerk(tInNote / 0.055));
      } else if (c.voicing > 0 && c.voicing < 0.9 && !c.isLateral && !c.isNasal && !c.glide) {
        // Voiced obstruent (b, d, g, z, v, j): starts lower, rises into vowel
        microCents = -22 * (1 - minJerk(tInNote / 0.055));
      } else if (c.isNasal || c.isLateral || c === CONSONANTS.r) {
        // Nasals / liquids (m, n, l, r): gentle settle
        microCents = -7 * (1 - minJerk(tInNote / 0.045));
      }
    }

    // Delayed, gently wandering vibrato — engages earlier on high operatic notes (> 650 Hz)
    const hiVib = smooth(f0c, 650, 1100);
    const vibDelayEff = vib.delay * (1 - 0.80 * hiVib);
    const vibRampEff = lerp(0.35, 0.12, hiVib);
    const vibOn = cosStep(tInNote, vibDelayEff, vibDelayEff + vibRampEff);
    const vibRate = vib.rate + vibRateWander();
    vibPhase += TAU * vibRate * dtBlock;
    const vibSin = Math.sin(vibPhase);
    const vibCents = vib.depth * (1 + vibDepthWander()) * vibOn * vibSin;

    // Gentle flutter + elder vocal tremor (~4.6 Hz)
    const flutK = (live.flutter / 50) / 100;
    const flut = 1 + flutK * (Math.sin(TAU * 0.45 * t + ph[0]) + 0.65 * Math.sin(TAU * 1.05 * t + ph[1]) + 0.35 * Math.sin(TAU * 1.85 * t + ph[2]));
    const tremor = live.tremor > 0 ? live.tremor * Math.sin(TAU * 4.6 * t + ph[4] + 0.7 * Math.sin(TAU * 0.8 * t + ph[1])) : 0;

    f0c = Math.exp(logF0Base) * Math.pow(2, (vibCents + transCents + microCents + (centsAt ? centsAt(t) : 0)) / 1200) * flut * (1 + tremor);

    // the breath runs out: weaker, less tight; a far note up takes a push, a far one down lets go
    const tired = st ? st.tires * smooth((t - st.on) / st.lasts, 0.35, 1.3) : 0;
    const leapUp = clamp(noteStepSize / 12, -1, 1) * (1 - minJerk((tInNote - 0.05) / 0.2));
    const leapDip = 0.16 + 0.1 * clamp((Math.abs(nextSeg && t > nextSeg.on - 0.03 ? nextSeg.midi - seg.midi : noteStepSize) - 3) / 9, 0, 1);
    const fading = fades * cosStep(t, fadeFrom, totalDur);
    const airing = airs * cosStep(t, airFrom, totalDur + 0.06);

    const noteU = clamp(tInNote / Math.max(0.05, seg.dur), 0, 1);
    const arcScale = clamp((seg.dur - 0.25) / 0.6, 0, 1);
    const arc = arcScale * (0.28 * Math.sin(Math.PI * Math.pow(noteU, 0.85)) - 0.12);
    const h = clamp((velAt ? velAt(t) : seg.vel) + arc * 0.35 + 0.04 * vibOn * vibSin + 0.05 * leapUp - 0.06 * tired - 0.25 * fading, 0.05, 1.0);

    const hu = clamp(0.5 + Math.log2(f0c / (live.headF * Math.pow(2, (h - 0.5) / 3))) / 0.75, 0, 1);
    const head = hu * hu * (3 - 2 * hu);

    const tStart = st ? t - st.from : t;
    const rise = !st ? 0 : st.hard ? 0.012 : st.bare ? lerp(lerp(0.1, 0.05, Math.min(1, 2 * st.way)), 0.014, st.firm) : 0.022 * lerp(1.8, 0.7, st.way);
    let env = st ? cosStep(tStart, 0, rise * attack) : 0;
    if (st) env *= 1 + 0.16 * st.firm * (1 - minJerk(sOn / 0.14)); // the pressure that waited behind the folds
    if (st && t > st.end && st.end < totalDur - 1e-6) env *= 1 - cosStep(t, st.end, st.end + 0.07);
    if (seg.rest) {
      // the breath above already fades out after the last note and rises for the next one
    } else if (!seg.consonant && seg.dur < 0.34 && Math.abs(noteStepSize) >= 1 && tInNote < 0.038) {
      // Fast legato run diaphragm pulse (martellato): subtle 24% dip recovering over 38 ms
      const dip = 1 - 0.24 * (1 - cosStep(tInNote, 0, 0.038));
      env *= dip;
    } else {
      // Subtle inter-syllable breath dip (±28 ms around note boundaries) so connected notes breathe organically
      let dBound = 1;
      if (curSegIdx > 0 && !segs[curSegIdx - 1].rest) {
        dBound = Math.min(dBound, Math.abs(t - seg.on) / 0.028);
      }
      if (nextSeg && !nextSeg.rest) {
        dBound = Math.min(dBound, Math.abs(t - nextSeg.on) / 0.028);
      }
      if (dBound < 1) {
        env *= 1 - leapDip * (0.5 + 0.5 * Math.cos(Math.PI * dBound));
      }
    }
    // Natural amplitude dip during lateral /l/ and tap /r/ for clearer human consonant contrast
    if (ev && (ev.c.isLateral || ev.c === CONSONANTS.r)) {
      env *= 1 - (ev.c.isLateral ? K.dip : K.dipTap) * consCloseAmt;
    }
    // Smooth coda envelope for lateral /l/ and unreleased Korean stops (ㄱ, ㄷ, ㅂ)
    if (codaEv) {
      const c = codaEv.c;
      const up = minJerk((t - codaEv.t0) / Math.max(1e-5, codaEv.t1 - codaEv.t0));
      const dn = t > codaEv.t2 ? 1 - minJerk((t - codaEv.t2) / Math.max(1e-5, codaEv.t3 - codaEv.t2)) : 1;
      const cEnv = Math.min(up, dn);
      if (c.isLateral) {
        env *= 1 - 0.28 * cEnv;
      } else if (c.isUnreleasedStop) {
        env *= 1 - cosStep(t, codaEv.t1 - 0.006, codaEv.t1 + 0.022) * (t > codaEv.t2 ? dn : 1);
      }
    }
    if (t > totalDur) {
      env *= 1 - clamp((t - totalDur) / relDur, 0, 1);
    }

    const psBase = (1 - 0.14 * head) * lerp3(live.ps, h) * Math.pow(f0c / live.fRef, live.psExp) * artEffort.x;
    env *= (1 - 0.09 * tired) * (1 - 0.72 * fading) * (1 + 0.06 * leapUp);
    if (gainAt) env *= gainAt(t);
    Ps = psBase * env * (1 + psWander() + 0.03 * vibOn * vibSin + 3.0 * tremor);

    oq = clamp(lerp3(live.oq, h) + head * live.headOqAdd, 0.42, 0.94);
    skew = clamp(lerp3(live.skew, h) * (1 - head * live.headSkewDrop) + 0.04 * hiRing + 0.08 * vibOn * vibSin, 0.05, 0.82);
    smoothW = clamp(lerp3(live.returnSmooth, h) * (1 - 0.10 * hiRing), 0.03, 0.28);

    if (seg.consonant && !seg.rest && tInNote < 0.09) {
      const c = seg.consonant;
      const q = (1 - minJerk(tInNote / 0.09)) * (c.isTense ? -K.tensePress : c.spread > 0.8 ? 0.06 : 0);
      oq = clamp(oq + q, 0.42, 0.94);
      smoothW = clamp(smoothW + 0.35 * q, 0.03, 0.28);
    }

    if (st && st.firm > 0) oq = clamp(oq - 0.09 * st.firm * (1 - minJerk(sOn / 0.11)), 0.42, 0.94);

    // Pre-phonatory fold adduction: folds close over the first 40 ms so natural air leads the vowel
    const preOpen = tStart < 0.022 ? (st.bare ? 0 : 0.5) * (1 - minJerk(tStart / 0.022)) : 0;
    const preAbd = 0.55e-3 * preOpen;
    const endAbd = t > totalDur ? 0.8e-3 * clamp((t - totalDur) / relDur, 0, 1) : 0;
    chinkW = lerp3(live.chinkRest, h) + 0.40e-3 * live.breath + 2.2e-3 * spreadAmt + preAbd + endAbd + 0.3e-3 * tired + 1.5e-3 * airing;

    L = live.L0 * clamp(Math.pow(f0c / live.fNat, 0.45), 0.88, 1.42);
    // Gentle vocal fold thinning at high pitch (warm H2 ring without squeaky H3)
    const thinK = 1 / (1 + 0.35 * smooth(f0c, 680, 1400));
    T = ((live.T0 * live.L0) / L) * thinK;

    const hiScale = f0c > live.fRef ? Math.pow(live.fRef / f0c, 0.28) : 1.0;
    // a tone that begins with breath: the folds come together while the air already flows
    const early = st && st.bare && st.airy > 0 ? st.airy * (1 - minJerk((t - st.from) / (AIR_FIRST * st.airy + 0.05))) : 0;
    if (early > 0) { voicingAmt *= 1 - early; spreadAmt = Math.max(spreadAmt, 0.8 * early); chinkW += 1.7e-3 * early; }
    xrel = hiScale * voicingAmt * (1 - 0.92 * airing);

    aspGain = (0.50 + 1.60 * live.breath) + (2.4 * spreadAmt + 1.15 * preOpen + 1.2 * airing + 0.35 * tired) * (3.2 / Math.max(1.1, live.noiseGain));
    if (inhale > 0 && t < inhale + 0.03) {
      // breathing in: the folds wide apart, the lungs pull, the noise is made where the air squeezes past the larynx
      const pull = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(clamp(t / inhale, 0, 1), 1.25))), 0.8);
      Ps = -240 * inhaleFlow * pull;
      chinkW = 2.6e-3;
      xrel = 0;
      aspGain = 0;
      airNoise = K.inhale * Math.pow(preset.inhale, 1.3) * inhaleFlow * pull;
      noiseA = 1 - Math.exp((-TAU * 3600) / FS);
    } else {
      noiseA = 1 - Math.exp((-TAU * live.noiseHz) / FS);
      const left = t > totalDur ? 1 - minJerk((t - totalDur) / relDur) : 1;
      airNoise = K.sigh * (early * cosStep(t, st.from, st.from + 0.04) + airing * left) * (0.5 + h);
    }
    // tense stops: the folds are pressed shut, so all the pressure goes into one short, hard burst
    // (a bigger mouth holds more air behind it)
    fricStrength = fricNow * (ev && ev.c.isTense && ev.c.isStop ? 3 * Math.pow(live.N / 37, 5) : 1);
    fricAlpha = 1 - Math.exp((-TAU * fricHz) / FS);
  };

  updateControl(0);
  pack(g1);
  areasFrom.set(areasTo);
  velFrom = velTo;
  valveFrom = valveTo;
  tract.shape(areasTo, velTo);

  const totalInternal = outLen * OS;

  for (let i = 0; i < totalInternal; i++) {
    const t = i * dt;
    const bi = i % blockN;

    if (bi === 0) {
      g0.set(g1);
      areasFrom.set(areasTo);
      velFrom = velTo;
      valveFrom = valveTo;
      updateControl(t + dtBlock);
      pack(g1);
    }

    if ((bi & 1) === 0) {
      const u = (bi + 2) / blockN;
      for (let k = 0; k < Np; k++) {
        areasNow[k] = areasFrom[k] + u * (areasTo[k] - areasFrom[k]);
      }
      tract.shape(areasNow, velFrom + u * (velTo - velFrom));
    }

    const u = bi / blockN;
    const f0Now = g0[0] + u * (g1[0] - g0[0]);
    const psNow = g0[1] + u * (g1[1] - g0[1]);
    const oqNow = g0[2] + u * (g1[2] - g0[2]);
    const skewNow = g0[3] + u * (g1[3] - g0[3]);
    const smoothNow = g0[4] + u * (g1[4] - g0[4]);
    const chinkNow = g0[5] + u * (g1[5] - g0[5]);
    const xrelNow = g0[6] + u * (g1[6] - g0[6]);
    const LNow = g0[7] + u * (g1[7] - g0[7]);
    const TNow = g0[8] + u * (g1[8] - g0[8]);

    // Smoothly interpolated cycle-to-cycle jitter (eliminates abrupt phase jumps in e/i 2–3 kHz band)
    const jit = jit0 + (jit1 - jit0) * phase;
    phase += f0Now * jit * dt;
    if (phase >= 1.0) {
      phase -= 1.0;
      jit0 = jit1;
      jit1 = 1 + live.jitter * gauss();
      shim0 = shim1;
      shim1 = 1 + live.shimmer * gauss();
    }

    const shim = shim0 + (shim1 - shim0) * phase;
    const xmax = preset.xmax800 * xrelNow * Math.sqrt(Math.max(0, pTrans) / 800) * (preset.L0 / LNow) * shim;
    const chinkArea = 2 * Math.max(0, chinkNow) * preset.chinkLen;
    const pulse = glottalPulse(phase, oqNow, skewNow, smoothNow);
    const area = (2 / Math.PI) * LNow * xmax * pulse * 2.0 + chinkArea;

    const Z1 = (RHO * C) / tract.A[0];
    const bIn = tract.bIn;
    const fSub = sub.fIn;
    const dP = 2 * fSub - 2 * bIn;
    if (area > 1e-11) {
      const kq = RHO / (2 * area * area);
      const Rv = (12 * MU * TNow * LNow * LNow) / (area * area * area);
      const In = (RHO * TNow) / (area * dt);
      const lin = Zs + Z1 + Rv + In;
      const R = dP + In * U;
      const disc = Math.sqrt(lin * lin + 4 * kq * Math.abs(R));
      U = (Math.sign(R) * (disc - lin)) / (2 * kq);
    } else {
      U = 0;
    }
    const pSup = 2 * bIn + Z1 * U;
    const pSub = 2 * fSub - Zs * U;
    pTrans += aPtrans * (pSub - pSup - pTrans);

    const Re = (2 * RHO * Math.abs(U)) / (MU * LNow);
    let w = 2 * rng() - 1;
    nz1 += noiseA * (w - nz1);
    nz2 += noiseA * (nz1 - nz2);
    const pn = Re > live.reC ? aspGain * live.noiseGain * (Re * Re - live.reC * live.reC) * 1e-6 * nz2 : 0;
    const air = airNoise > 0 ? airNoise * nz2 : 0;

    if (valveFrom < Infinity || valveTo < Infinity) {
      const openA = OPEN_JET;
      const a0 = Math.min(valveFrom, openA);
      const a1 = Math.min(valveTo, openA);
      tract.va = a0 + ((bi + 1) / blockN) * (a1 - a0);
      fz1 += fricAlpha * (2 * rng() - 1 - fz1);
      fz2 += fricAlpha * (fz1 - fz2);
      fzHp += 0.065 * (fz2 - fzHp);
      const dpv = Math.abs(tract.vP);
      const reV = tract.va > 1e-8 ? (2 * RHO * Math.abs(tract.vU)) / (MU * Math.sqrt(Math.PI * tract.va)) : 0;
      const on = clamp((reV - 1400) / 1400, 0, 1);
      const targetVnEnv = fricStrength * on * Math.pow(Math.min(1.4, dpv / 800), 1.5) * Math.sqrt(Math.min(tract.va, 3e-5) / 1e-5) * 1200;
      vnEnv += aVnEnv * (targetVnEnv - vnEnv);
      tract.vn = vnEnv * (fz2 - fzHp);
    } else {
      vnEnv += aVnEnv * (0 - vnEnv);
      tract.va = Infinity;
      tract.vn = 0;
    }

    sub.step(psNow, fSub - Zs * U);
    const y = tract.step(bIn + Z1 * U, pn + air, 1);

    hist[hp] = y;
    hp = (hp + 1) % hist.length;
    if ((i & 1) === 1) {
      let s = 0;
      const H = hist.length;
      for (const k of HB_NZ) {
        const q = hp + k;
        s += HB[k] * hist[q >= H ? q - H : q];
      }
      const z = s - dcX + dcR * dcY;
      dcX = s;
      dcY = z;
      const o = (i - 1) >> 1;
      if (o < outLen) {
        out[o] = z;
      }
    }
  }

  return out;
}
