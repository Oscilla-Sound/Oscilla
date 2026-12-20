/**
 * Plucked string as a physical model (extended Karplus–Strong / digital waveguide + modal body):
 * harp, section pizzicato, and the solo pizzicato of violin / cello / contrabass.
 *
 * Design values; sources:
 *  - Structure: one round-trip delay line (the string's round trip) + loss filter + fractional-delay tuning, pluck-position
 *    comb, dynamics lowpass
 *    (Jaffe & Smith, "Extensions of the Karplus-Strong plucked-string algorithm", Computer Music Journal 7(2), 1983;
 *    Karjalainen, Välimäki & Tolonen, "Plucked-string models: from the Karplus-Strong algorithm to digital
 *    waveguides and beyond", Computer Music Journal 22(3), 1998).
 *  - Loss filter: one-pole lowpass × gain, designed from two values: the T60 of the fundamental and the T60 at high frequency
 *    (Välimäki, Huopaniemi, Karjalainen & Jánosy, "Physical modeling of plucked string instruments with
 *    application to real-time sound synthesis", JAES 44(5), 1996 — only the design method is followed; the numbers are design values).
 *  - Pluck: the bridge force of an ideal plucked string is a square wave of width β·period → excite the loop with a rectangular
 *    pulse of length βN (corrected to zero mean) = partial amplitudes ∝ sin(kπβ)/k (the same result as Jaffe & Smith's
 *    pluck-position comb). Finger flesh / nail = one- or two-pole lowpass.
 *  - Two polarizations: two loops, perpendicular to the soundboard (strong coupling, fast decay) and parallel (weak coupling,
 *    long ring), slightly different tuning → two-stage decay and beating
 *    (coupling principle from Weinreich, "Coupled piano strings", JASA 62, 1977; dual-polarization model of Karjalainen et al. 1998).
 *  - Tension modulation: a hard pluck starts slightly sharp and then falls (Tolonen, Välimäki & Karjalainen, "Modeling of tension
 *    modulation nonlinearity in plucked strings", IEEE Trans. Speech and Audio Processing 8(3), 2000 — citation to be verified).
 *    Simplified here to cents proportional to the decay envelope (design value).
 *  - Harp body: soundboard/soundbox modes ≈61.5, 84.5, 124.5, 154(T1), 172(A0) Hz (Le Carrou, Gautier & Foltête,
 *    "Experimental study of A0 and T1 modes of the concert harp", JASA 121, 2007; docs/research/plucked.md H4).
 *    Pluck point 1/3–2/5 (Chadefaux, Le Carrou, Fabre & Daudet, "Experimentally based description of harp plucking",
 *    JASA 131(1), 2012). Q, gains and the dense modes are design values.
 *  - Pizzicato body: copies the violin body modes (A0, CBR, B1−, B1+, the 1 kHz cluster) and their gain ratios (scale) from
 *    physical/bowed.ts (docs/research/bowed.md). Plucked with finger flesh near the end of the fingerboard → dark lowpass, short ring.
 *  - No numbers measured from recordings are used. T60, finger corner and coupling ratios are all design values tuned by ear.
 */
import type { ModelSpec, NoteInfo, PhysIO, PhysicalVoice } from "../types.js";
import { Biquad, Control, Delay, ModalBank, OnePole, denseModes, type Mode } from "./dsp.js";

// ---------------------------------------------------------------------------
// bodies
// ---------------------------------------------------------------------------

/** One radiating body: modes + direct path + output shaping; `w` = its share (for register blends). */
export interface PluckBody {
  modes: Mode[];
  direct: number;
  /** low cut Hz */
  hp: number;
  /** presence peak (bridge hill) [Hz, Q, dB], or none */
  hill?: [number, number, number];
  /** top lowpass Hz */
  top: number;
  w: number;
}

/** violin-scale signature modes [Hz, Q, gain] (A0, CBR, B1−, B1+, ~1 kHz cluster) — copied from physical/bowed.ts */
const BOWED_SIGNATURE: [number, number, number][] = [
  [275, 14, 1.0],
  [405, 14, 0.3],
  [460, 18, 1.0],
  [540, 16, 1.0],
  [1000, 6, 0.4],
];

/** bowed-instrument body at size `scale` re. the violin (1 violin, 0.85 viola, 0.45 cello, 0.24 bass); as in bowed.ts */
/** `sparse` > 1 thins the dense modes (cheaper; sections smear them anyway) */
export function bowedBody(scale: number, seed: number, body = 1, hill = 4, direct = 0.25, sparse = 1): PluckBody {
  const s = scale;
  const modes: Mode[] = BOWED_SIGNATURE.map(([f, q, g]) => ({ f: f * s, q, g }));
  return {
    modes: modes.concat(denseModes(seed, 650 * s, 7000 * Math.max(0.5, s), 70 * s * sparse, 25, 45, 0.35 * body * Math.sqrt(sparse))),
    direct,
    hp: 0.8 * 275 * s,
    hill: [2600 * Math.max(0.55, s), 1.1, hill],
    top: 7500 * Math.max(0.5, s),
    w: 1,
  };
}

/** concert-harp soundboard + soundbox: Le Carrou et al. 2007 low modes (Hz), Q/gains and the dense part = design values */
export function harpBody(body = 1, direct = 0.2): PluckBody {
  const low: [number, number, number][] = [
    [61.5, 12, 0.5],
    [84.5, 12, 0.55],
    [124.5, 14, 0.7],
    [154, 16, 1.0],
    [172, 16, 0.9],
  ];
  const modes: Mode[] = low.map(([f, q, g]) => ({ f, q, g: g * body }));
  return {
    modes: modes.concat(denseModes(5, 210, 3600, 48, 16, 32, 0.32 * body)),
    direct,
    hp: 45,
    top: 7000,
    w: 1,
  };
}

// ---------------------------------------------------------------------------
// the plucked-string voice
// ---------------------------------------------------------------------------

export interface PluckCfg {
  /** pluck point, fraction of the string, and its random spread per note (fraction of beta) */
  beta: number;
  betaJit: number;
  /** pluck point as a function of midi (overrides beta; section pizz) */
  betaAt?: (midi: number) => number;
  /** T60 of the fundamental at middle C, s (weakly coupled polarisation), and × (C4/f0)^pitchExp, capped at t60Max */
  t60: number;
  pitchExp: number;
  t60Max: number;
  /** T60 at hiHz, s (string internal + air losses; nylon/gut lose highs fast) */
  t60Hi: number;
  hiHz: number;
  /** strongly coupled polarisation: T60 × fastRatio, excitation share, output share of the slow one */
  fastRatio: number;
  splitSlow: number;
  mixSlow: number;
  /** tuning offset of the slow polarisation, cents */
  detune: number;
  /** finger lowpass corner at velocity 0 and 1, Hz; poles 1 (nail / firm) or 2 (fleshy pad) */
  fingerP: number;
  fingerF: number;
  poles: 1 | 2;
  /** tension modulation: cents sharp at the start of a velocity-1 pluck */
  sharp: number;
  /** finger knock into the body (fingerboard/soundboard thump), re. the string */
  knock: number;
  /** T60 when damped by the hand (staccato / choke), s */
  damp: number;
  /** repeated plucks for tremolo, per second */
  tremRate: number;
  /** trill on one string: re-pluck share at each new pitch (harp ≈ 0.7: another string; pizz ≈ 0.25: left hand) */
  trillPluck: number;
  /** longest render, s */
  maxT: number;
  bodies: PluckBody[];
}

interface Pulse {
  s: number;
  M: number;
  N: number;
  a: number;
}

/** loss filter g·(1−p)/(1−p z⁻¹) so that a loop at F Hz has T60 `t1` at F and `th` at fh */
export function designLoss(F: number, t1: number, fh: number, th: number, sr: number): { g: number; p: number } {
  const a1 = Math.pow(10, -3 / (F * t1));
  const ah = Math.pow(10, -3 / (F * th));
  const mag = (p: number, f: number) => {
    const w = (2 * Math.PI * Math.min(f, 0.49 * sr)) / sr;
    return (1 - p) / Math.sqrt(1 - 2 * p * Math.cos(w) + p * p);
  };
  const target = ah / a1;
  let p = 0;
  if (fh > F * 1.01 && target < 1) {
    let lo = 0;
    let hi = 0.95;
    for (let it = 0; it < 40; it++) {
      const m = (lo + hi) / 2;
      if (mag(m, fh) / mag(m, F) > target) lo = m;
      else hi = m;
    }
    p = (lo + hi) / 2;
  }
  return { g: Math.min(0.99999, a1 / mag(p, F)), p };
}

const C4 = 261.63;

export function pluckVoice(c: PluckCfg): PhysicalVoice {
  return (n: NoteInfo, io: PhysIO): Float32Array => {
    const sr = io.sr;
    const art = n.articulation;
    const rng = io.rng;
    const vel = Math.max(0.02, Math.min(1, n.vel));
    const harm = art === "harmonics";
    const mult = harm ? 2 : 1; // touched at the half-length node: the string sounds as two halves
    const fs = n.f0; // the string's own fundamental

    // --- technique → pluck
    let beta = (c.betaAt ? c.betaAt(n.midi) : c.beta) * (1 + c.betaJit * (2 * rng() - 1));
    let amp = Math.pow(vel, 1.1);
    let fc = c.fingerP + (c.fingerF - c.fingerP) * Math.pow(vel, 1.5);
    let tScale = 1;
    if (art === "sul_ponticello") {
      beta = 0.06 + 0.02 * rng(); // près de la table / near the bridge: thin, twangy
      fc *= 1.8;
    }
    if (art === "accent") {
      amp *= 1.35;
      fc *= 1.4;
    }
    if (art === "marcato") {
      amp *= 1.6;
      fc *= 1.8;
    }
    if (art === "col_legno") {
      fc *= 2.5;
      tScale = 0.3;
    }
    if (harm) {
      beta = 0.25 + 0.04 * rng(); // on the half string, plucked in its upper part
      amp *= 0.5;
      fc *= 0.6;
    }
    if (io.slurred) {
      amp *= 0.7;
      fc *= 0.8;
    }
    beta = Math.max(0.03, Math.min(0.5, beta));
    fc = Math.min(0.4 * sr, fc);

    // --- losses (the string's T60 curve, evaluated at the loop frequency)
    const t1 = Math.min(c.t60Max, c.t60 * Math.pow(C4 / fs, c.pitchExp)) * tScale;
    const fh = Math.max(c.hiHz, 2.5 * fs * mult);
    const th = Math.min(t1 * 0.9, c.t60Hi * tScale);
    const tAt = (f: number) => 1 / (1 / t1 + ((1 / th - 1 / t1) * Math.max(0, f - fs)) / Math.max(1, c.hiHz - fs));
    const F = fs * mult;
    const tl = harm ? tAt(F) : t1;
    const detS = Math.pow(2, c.detune / 1200);
    const lossS = designLoss(F * detS, tl, fh, th, sr);
    const lossF = designLoss(F, tl * c.fastRatio, fh, th * c.fastRatio, sr);
    const lpS = new OnePole(lossS.p);
    const lpF = new OnePole(lossF.p);
    let gS = lossS.g;
    let gF = lossF.g;

    // --- length: ring on after the written value (plucked) unless damped
    const durS = Math.round(n.dur * sr);
    const damped = art === "staccato" || art === "choke";
    const tDamp = art === "choke" ? c.damp * 0.6 : c.damp;
    const tremolo = art === "tremolo";
    const ringS = damped ? tDamp * 1.3 : Math.max(tl, 0.15);
    const len = Math.max(256, Math.ceil(Math.min(c.maxT, (tremolo || damped ? n.dur : 0) + ringS) * sr));
    const out = new Float32Array(len);

    const minF = Math.max(15, (F / 4) * 0.5);
    const maxD = Math.ceil(sr / minF) + 8;
    const dS = new Delay(maxD);
    const dF = new Delay(maxD);
    const f0c = new Control(io.f0At, sr);

    // finger lowpass (1 or 2 poles)
    const fp = Math.exp((-2 * Math.PI * fc) / sr);
    const fing1 = new OnePole(fp);
    const fing2 = new OnePole(fp);
    // DC block on the bridge force, then the bodies
    const dcR = Math.exp((-2 * Math.PI * 12) / sr);
    let dcX = 0;
    let dcY = 0;
    const bodies = c.bodies
      .filter((b) => b.w > 1e-3)
      .map((b) => ({
        w: b.w,
        bank: new ModalBank(b.modes, sr, b.direct),
        hp: new Biquad("hp", sr, b.hp, 0.7),
        hill: b.hill ? new Biquad("peak", sr, b.hill[0], b.hill[1], b.hill[2]) : null,
        top: new Biquad("lp", sr, b.top, 0.6),
      }));

    // --- plucks
    const pulses: Pulse[] = [];
    const pluck = (i: number, a: number, f: number) => {
      const N = sr / f;
      pulses.push({ s: i, M: Math.max(1, Math.round(beta * N)), N: Math.max(2, Math.round(N)), a });
    };
    pluck(0, amp, io.f0At(0) * mult);
    const tremStep = Math.round(sr / c.tremRate);
    let nextTrem = tremolo ? tremStep : Infinity;
    let tremK = 1;
    let lastF = io.f0At(0);
    const sharpK = c.sharp * vel * vel * (art === "marcato" ? 1.5 : 1) * (harm ? 0.3 : 1);
    const tauSharp = Math.min(0.25, (t1 * c.fastRatio) / 5);
    const knockN = Math.round(0.012 * sr);
    const knockA = c.knock * amp;

    const dampFrom = damped ? durS : Infinity;
    const gSd = Math.pow(10, -3 / (F * tDamp));
    const gFd = gSd;

    let DS = 0;
    let DF = 0;
    let peak = 0;
    let blockMax = 0;
    let end = len;
    for (let i = 0; i < len; i++) {
      if ((i & 31) === 0) {
        const t = i / sr;
        const fNow = f0c.at(i);
        // re-pluck: tremolo strokes, and a new pitch on a trill
        if (i >= nextTrem && i < durS) {
          tremK = tremK === 1 ? 0.8 : 1;
          pluck(i, amp * tremK * (0.9 + 0.2 * rng()), fNow * mult);
          nextTrem = i + Math.round(tremStep * (0.92 + 0.16 * rng()));
        }
        if (c.trillPluck > 0 && i < durS && Math.abs(1200 * Math.log2(fNow / lastF)) > 50) {
          pluck(i, amp * c.trillPluck, fNow * mult);
          lastF = fNow;
        }
        const f = fNow * mult * Math.pow(2, (sharpK * Math.exp(-t / tauSharp)) / 1200);
        DS = sr / (f * detS) - lpS.delayAt(f * detS, sr);
        DF = sr / f - lpF.delayAt(f, sr);
        // early stop: the ring has fallen 80 dB below its peak (after the last stroke)
        if ((i & 4095) === 0 && i > 0) {
          if (i > durS && i > 0.1 * sr && blockMax < peak * 1e-4) {
            end = i;
            break;
          }
          blockMax = 0;
        }
      }
      if (i >= dampFrom) {
        gS += (gSd - gS) * 0.004;
        gF += (gFd - gF) * 0.004;
      }
      // excitation: sum of active (zero-mean) rectangular bridge-force pulses
      let e = 0;
      for (let k = pulses.length - 1; k >= 0; k--) {
        const p = pulses[k];
        const j = i - p.s;
        if (j >= p.N) {
          pulses.splice(k, 1);
          continue;
        }
        e += p.a * ((j < p.M ? 1 : 0) - p.M / p.N);
      }
      e = fing1.tick(e);
      if (c.poles === 2) e = fing2.tick(e);
      // two polarisations
      const yS = dS.read(DS);
      const yF = dF.read(DF);
      dS.write(gS * lpS.tick(yS) + c.splitSlow * e);
      dF.write(gF * lpF.tick(yF) + (1 - c.splitSlow) * e);
      let x = c.mixSlow * yS + yF;
      // DC block
      dcY = x - dcX + dcR * dcY;
      dcX = x;
      x = dcY;
      if (i < knockN && knockA > 0) x += knockA * (2 * rng() - 1) * Math.exp(-i / (0.002 * sr));
      let y = 0;
      for (const b of bodies) {
        let v = b.bank.tick(x);
        v = b.hp.tick(v);
        if (b.hill) v = b.hill.tick(v);
        y += b.w * b.top.tick(v);
      }
      out[i] = y;
      const a = y < 0 ? -y : y;
      if (a > blockMax) blockMax = a;
      if (a > peak) peak = a;
    }
    return end < len ? out.slice(0, end) : out;
  };
}

// ---------------------------------------------------------------------------
// ModelSpecs
// ---------------------------------------------------------------------------

/** a physical ModelSpec around a voice (source/phase are unused dummies, as in bowed.ts) */
export function physSpec(name: string, voice: PhysicalVoice, mono: boolean, ensemble?: ModelSpec["ensemble"]): ModelSpec {
  return {
    name,
    family: "plucked",
    mono,
    source: () => ({ ratio: [1], db: [0] }),
    phase: { rule: "random", align: () => 0 },
    physical: voice,
    addons: [],
    techniques: {
      // the voice plays these itself (damping, strokes, pluck point); pitch add-ons (trill…) stay
      staccato: { remove: ["release"] },
      choke: { remove: ["release"] },
      tremolo: { remove: ["tremolo"] },
      accent: { remove: ["accent"] },
      marcato: { remove: ["accent"] },
      pizzicato: {},
      col_legno: {},
    },
    ...(ensemble ? { ensemble } : {}),
  };
}

/** harp voice config (design values; see header) */
export function harpCfg(p: Partial<PluckCfg> = {}): PluckCfg {
  return {
    beta: 0.37,
    betaJit: 0.08,
    t60: 9,
    pitchExp: 0.6,
    t60Max: 16,
    t60Hi: 0.7,
    hiHz: 3000,
    fastRatio: 0.3,
    splitSlow: 0.45,
    mixSlow: 0.6,
    detune: 0.4,
    fingerP: 800,
    fingerF: 7000,
    poles: 1,
    sharp: 6,
    knock: 0.04,
    damp: 0.08,
    tremRate: 10,
    trillPluck: 0.75,
    maxT: 12,
    bodies: [harpBody()],
    ...p,
  };
}

/** per-instrument pizzicato design values (ring at C4, finger, pluck point) */
interface PizzInfo {
  t60: number;
  pitchExp: number;
  fingerP: number;
  fingerF: number;
  beta: number;
  seed: number;
  ensemble?: ModelSpec["ensemble"];
}
const PIZZ: Record<string, PizzInfo> = {
  violin: { t60: 0.9, pitchExp: 0.5, fingerP: 1100, fingerF: 3400, beta: 0.28, seed: 11 },
  viola: { t60: 1.1, pitchExp: 0.5, fingerP: 950, fingerF: 2900, beta: 0.27, seed: 12 },
  cello: { t60: 1.6, pitchExp: 0.5, fingerP: 750, fingerF: 2300, beta: 0.25, seed: 23 },
  contrabass: { t60: 2.0, pitchExp: 0.4, fingerP: 450, fingerF: 1500, beta: 0.22, seed: 37 },
  string_section: { t60: 0.9, pitchExp: 0.5, fingerP: 1100, fingerF: 3400, beta: 0.28, seed: 11, ensemble: { players: 3, detuneCents: 5, spreadSec: 0.02, width: 0.7 } },
};

/** pizzicato voice config for one body or a blend of bodies */
export function pizzCfg(info: PizzInfo, bodies: PluckBody[], p: Partial<PluckCfg> = {}): PluckCfg {
  return {
    beta: info.beta,
    betaJit: 0.1,
    t60: info.t60,
    pitchExp: info.pitchExp,
    t60Max: 5,
    t60Hi: 0.12,
    hiHz: 2000,
    fastRatio: 0.35,
    splitSlow: 0.4,
    mixSlow: 0.7,
    detune: 0.3,
    fingerP: info.fingerP,
    fingerF: info.fingerF,
    poles: 2,
    sharp: 4,
    knock: 0.08,
    damp: 0.07,
    tremRate: 8,
    trillPluck: 0.25,
    maxT: 6,
    bodies,
    ...p,
  };
}

const pizzCache = new Map<string, ModelSpec>();
/**
 * Solo (or section) pizzicato for a bowed instrument: the same scaled body as its arco, a fleshy finger, a short ring.
 * Memoised: the engine calibrates level per spec object.
 */
export function pizzSpec(name: string, scale: number, seed?: number): ModelSpec {
  const key = `${name}|${scale}|${seed ?? ""}`;
  let s = pizzCache.get(key);
  if (!s) {
    const info = PIZZ[name] ?? PIZZ.violin;
    const body = bowedBody(scale, seed ?? info.seed, 1, 3, 0.25, info.ensemble ? 1.7 : 1);
    s = physSpec(`${name} (pizz.)`, pluckVoice(pizzCfg(info, [body])), !info.ensemble, info.ensemble);
    pizzCache.set(key, s);
  }
  return s;
}

export const PIZZ_INFO = PIZZ;
