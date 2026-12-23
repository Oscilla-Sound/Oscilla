/**
 * Korean long zithers as physical models: silk strings over movable bridges (gayageum) or over frets (geomungo),
 * plucked with the fingertip or struck with a bamboo stick, heard through a long hollow paulownia box.
 *
 * Design values; sources:
 *  - String: same skeleton as the guitar — one round-trip delay line + first-order loss filter (designLoss from plucked.ts)
 *    + Lagrange fractional delay, two polarizations
 *    (Jaffe & Smith, CMJ 7(2), 1983; Karjalainen, Välimäki & Tolonen, CMJ 22(3), 1998). Silk has almost no bending
 *    stiffness, so no dispersion filter is used (estimate). Silk has high internal loss, so the treble dies fast (treble
 *    T60 a fraction of a steel string's, design value / estimate).
 *  - One string: speaking length L, diameter d, silk density ρ ≈ 1300 kg/m³ (estimate) → μ = ρπd²/4, tension T = μ(2Lf)².
 *    Because the tension is low
 *    (gayageum (가야금) ≈ 45–90 N, geomungo (거문고) ≈ 60–150 N, design values), a hard pluck starts much sharper than on a
 *    steel string through tension modulation and then falls
 *    (cents ∝ strength² × T0/T; Tolonen, Välimäki & Karjalainen, IEEE Trans. SAP 8(3), 2000 — to be verified).
 *  - Gayageum pressing: pressing left of the anjok (안족, movable bridge) raises only the tension (speaking length and
 *    pluck point unchanged). The nearest string not higher than the written note is chosen and the remaining semitones
 *    are pressed: T' = T·(f'/f)². A pressed note is a little shorter and darker because the finger touches the string
 *    left of the anjok and energy leaks there (fundamental T60 ÷ (1 + 0.1·semitones), treble ÷ (1 + 0.2·semitones),
 *    design value). Pitch changes through the delay-line length
 *    (= wave speed √(T/μ)); there is no resampling.
 *  - Geomungo: strings 2·3·4 (yuhyeon (유현), daehyeon (대현), gwaesangcheong (괘상청)) run over the 16 gwae (괘, frets);
 *    strings 1·5·6 (munhyeon (문현), gwaehacheong (괘하청), muhyeon (무현)) are open strings over anjok. Stopping at a gwae
 *    shortens the speaking length L = L0·2^(−gwae/12) (gwae spacing approximated as equal-tempered semitones — real gwae
 *    sit at scale positions and the notes in between are made by pressing, estimate).
 *  - Nonghyeon (농현): the pressing hand can only raise the tension, so the wobble is asymmetric — main pitch → up → main
 *    pitch, (1 − cos)/2 shape. Depth tens of
 *    cents to a semitone, slow (gayageum 2.8 Hz, geomungo 2.2 Hz), starting late after the note sounds (design value /
 *    estimate; general description of performance practice).
 *    A vibrato in the score is heard as the same upward nonghyeon (2 × depth upward).
 *  - Excitation: on the gayageum the finger flesh pushes the string and lets go (same formula as the guitar's sliding
 *    contact, release time ≈ 0.3–2 ms: harder = faster = brighter). The geomungo is struck downward with the suldae
 *    (술대, bamboo stick): a very short contact (hard) and a large velocity impulse. The stick, after striking, hits the
 *    daemo (대모, leather on the top plate) — that contact force (half-sine pulse, 1.2 ms, estimate) excites the body
 *    modes directly and becomes a "knock" wood
 *    sound (not a noise burst). Daejeom (대점, marcato) strikes harder, so this sound is louder.
 *  - Stick speed (geomungo): everything comes from the stick speed u = vel^velExp (same exponent as the loudness law).
 *    The time for the string to slip off the stick tip = slip / u² (the striking stick is slowed by the string; 1/u² is
 *    an estimate), max 2.5 ms → soft strokes are dark. Strike
 *    impulse ∝ u, contact time 0.2 ms × u^−0.2 (Hertz contact). The stick hits the daemo with the remaining speed
 *    u − 0.2 (braking by string and hand, estimate), so
 *    force ∝ (remaining speed)^1.2, contact time ∝ (remaining speed)^−0.2 (Hertz) → soft strokes have almost no daemo
 *    sound. Accent ×1.25, daejeom ×1.6 speed (design values).
 *  - Tteul (뜰, geomungo.stroke 1): the stick tip is hooked under the string and plucks upward — no strike or daemo,
 *    opposite polarity, release time ∝ 1/u
 *    (the speed at which the tip lifts), 30 % quieter, 20 % toward the slow polarization (slides off sideways, estimate).
 *    Values in between are glancing strokes.
 *  - Jachul (자출, geomungo.jachul): a left-hand finger plucks 80 mm (estimate) from the stopped gwae — finger flesh
 *    (release time 1.5 ms × (1 + 2(1 − w))), quieter (0.35 + 0.35w), no strike or daemo.
 *  - Multi-string sweep (geomungo.sweep, chords): in string-number order (down-stroke 1 → 6, tteul 6 → 1; direction to
 *    be verified), each string sounds later by the string spacing
 *    20 mm (estimate) ÷ sweep speed (0.25 + 3.75w m/s). The daemo once after the last string. Which stroke each gueum
 *    (구음, mnemonic syllable) name means is to be verified, so it is not put in the code.
 *  - Body: a long paulownia box. Low modes (gayageum ≈ 95–430 Hz, geomungo ≈ 80–360 Hz) and dense modes; high modes fall
 *    off quickly because of paulownia's
 *    high internal loss ((f/500)^−0.9 etc., all estimates — no body-measurement literature for these instruments was
 *    found, to be verified). Commuted: the body impulse response is pre-multiplied into the excitation. No hill/top filter.
 *  - Output processing: DC blocker only. No numbers measured from recordings are used.
 */
import type { NoteInfo, PhysIO, PhysicalVoice } from "../types.js";
import { Control, Delay, OnePole, type Mode } from "./dsp.js";
import { designLoss } from "./plucked.js";
import { bodyIR, excitation, slipKernel } from "./guitar.js";
import { lpDelay } from "./piano.js";

const TAU = 2 * Math.PI;
const SILK = 1300; // kg/m³ (estimate)

/** one silk string: open pitch (midi), speaking length (m), diameter (m), on frets (geomungo) or not */
export interface ZString {
  open: number;
  L: number;
  d: number;
  fretted?: boolean;
  /** played open only (geomungo 1, 5, 6) */
  openOnly?: boolean;
}

export interface ZitherCfg {
  strings: ZString[];
  /** press = raise tension left of the bridge (gayageum); fret = stop on frets (geomungo) */
  mode: "press" | "fret";
  /** pluck / strike point from the fixed end, m, and its spread */
  pluckD: number;
  pluckJit: number;
  /** fundamental T60 (s) at t60Ref, × (t60Ref/f)^pitchExp, capped; highs' T60 at hiHz */
  t60: number;
  t60Ref: number;
  pitchExp: number;
  t60Max: number;
  hiHz: number;
  t60Hi: number;
  fastRatio: number;
  splitSlow: number;
  mixSlow: number;
  detune: number;
  /** release time of the finger / stick, s (× (0.3 + 2.4(1 − vel)^1.5)); strike velocity impulse re. the pluck */
  slip: number;
  tick: number;
  velExp: number;
  /** cents sharp at the start of a velocity-1 pluck on an unpressed string */
  sharp: number;
  /** pressing: fundamental and highs' T60 ÷ (1 + k·semitones) */
  pressLo: number;
  pressHi: number;
  damp: number;
  tremRate: number;
  maxT: number;
  stopDb: number;
  body: { modes: Mode[]; direct: number; irSec: number };
  /** stick–board knock (geomungo): contact time (s), level re. the pluck at velocity 1 */
  knock?: { T: number; g: number };
  /**
   * suldae (geomungo): the stroke follows the stick's speed u = vel^velExp (re. velocity 1). `slip` is the release
   * time at u = 1 (÷ u), `tick` the strike's strength at u = 1 (× u), the knock comes from the speed left at the pad.
   */
  stick?: StickCfg;
  /** koto techniques (omitted = none) */
  koto?: KotoCfg;
  /** default nonghyeon: depth (cents up at weight 1 = 100), default weight, rate Hz, delay s */
  nong: { w: number; rate: number; delay: number };
}

/** koto: sukui-zume (up-scoop) loudness, pluck-point and click factors; depth of hiki-iro / tsuki-iro at weight 1, cents */
export interface KotoCfg {
  sukuiAmp: number;
  sukuiBeta: number;
  sukuiTick: number;
  hikiCents: number;
  tsukiCents: number;
}

export interface StickCfg {
  /** longest release off the stick tip (slowest strokes), s */
  slipMax: number;
  /** speed (re. u) the string and the player's braking take from the stick before it reaches the pad */
  padLoss: number;
  /** stick–string impact contact time at u = 1, s (Hertz: × u^−0.2) */
  contact: number;
  /** stick speed factor for accent and marcato (daejeom: a big stroke from high up) */
  accent: number;
  marcato: number;
  /** tteul: loudness lost at stroke 1, share moved into the slow polarisation */
  hookAmp: number;
  hookSplit: number;
  /** jachul: left-hand finger pluck point from the fret (m), release time at weight 1 (s, × (1 + 2(1 − w))), loudness a + b·w, fingertip tick */
  jachulD: number;
  jachulSlip: number;
  jachulAmp: [number, number];
  fingerTick: number;
  /** sweep: string spacing (m) and the stick's speed across the strings (m/s) at sweep 0 and 1 */
  spacing: number;
  sweepV: [number, number];
}

/** the strike of the stick (+δ at 0, −δ at M, as the pick tick of excitation()) through a half-sine contact and the body */
function strikeWave(M: number, contactS: number, ir: Float64Array): Float64Array {
  const K = Math.max(1, contactS);
  const kern = new Float64Array(K);
  let sum = 0;
  for (let i = 0; i < K; i++) sum += (kern[i] = Math.sin((Math.PI * (i + 0.5)) / K));
  const L = ir.length;
  const y = new Float64Array(L + M + K);
  for (let k = 0; k < K; k++) {
    const g = kern[k] / sum;
    for (let j = 0; j < L; j++) {
      y[j + k] += g * ir[j];
      y[j + k + M] -= g * ir[j];
    }
  }
  return y;
}

/** the string a player uses for a score note */
export function zitherString(c: ZitherCfg, midi: number): { s: ZString; semis: number } {
  if (c.mode === "press") {
    // nearest string tuned at or below the note; the rest is pressed
    let s = c.strings[0];
    for (const x of c.strings) if (x.open <= midi + 1e-6 && x.open >= s.open) s = x;
    return { s, semis: midi - s.open };
  }
  // geomungo: an open string if one is tuned to the note, else the highest fretted string at or below it
  for (const x of c.strings) if (x.openOnly && Math.abs(x.open - midi) < 1e-6) return { s: x, semis: 0 };
  const fr = c.strings.filter((x) => x.fretted);
  let s = fr.reduce((a, b) => (b.open < a.open ? b : a));
  for (const x of fr) if (x.open <= midi + 1e-6 && x.open >= s.open) s = x;
  return { s, semis: midi - s.open };
}

/** tension of a string at its open pitch, N */
export const tensionOf = (s: ZString) => {
  const mu = (SILK * Math.PI * s.d * s.d) / 4;
  const f = 440 * Math.pow(2, (s.open - 69) / 12);
  return mu * Math.pow(2 * s.L * f, 2);
};

/** stick–board contact force (half-sine) through the body, cached */
const knockCache = new Map<string, Float64Array>();
function knockWave(T: number, ir: Float64Array, sr: number, key: string): Float64Array {
  const k = `${key}|${T}|${sr}`;
  let w = knockCache.get(k);
  if (!w) {
    const n = Math.max(2, Math.round(T * sr));
    const p = new Float64Array(n);
    // force pulse of peak 1 (the string excitation is a displacement-like pulse of height 1; same scale)
    for (let i = 0; i < n; i++) p[i] = Math.sin((Math.PI * (i + 0.5)) / n);
    w = new Float64Array(ir.length + n);
    for (let i = 0; i < n; i++) for (let j = 0; j < ir.length; j++) w[i + j] += p[i] * ir[j];
    knockCache.set(k, w);
  }
  return w;
}

class DcBlock {
  private x1 = 0;
  private y1 = 0;
  private r: number;
  constructor(sr: number, fc: number) {
    this.r = Math.exp((-TAU * fc) / sr);
  }
  tick(x: number): number {
    const y = x - this.x1 + this.r * this.y1;
    this.x1 = x;
    this.y1 = y;
    return y;
  }
}

export function zitherVoice(c: ZitherCfg, key: string): PhysicalVoice {
  const cache = new Map<string, { lossS: { g: number; p: number }; lossF: { g: number; p: number }; t1: number }>();
  return (n: NoteInfo, io: PhysIO): Float32Array => {
    const sr = io.sr;
    const art = n.articulation;
    const rng = io.rng;
    const ad = n.addons ?? {};
    const vel = Math.max(0.02, Math.min(1, n.vel));
    const harm = art === "harmonics";
    const mult = harm ? 2 : 1;
    const F = n.f0;

    // --- string, pressed / fretted part, tension, losses
    const { s: str, semis } = zitherString(c, n.midi - (harm ? 12 : 0));
    const pressed = c.mode === "press" ? Math.max(0, semis) : 0;
    const fret = c.mode === "fret" ? Math.max(0, semis) : 0;
    const L = str.L * Math.pow(2, -fret / 12) / mult;
    const T0 = tensionOf(str);
    const T = T0 * Math.pow(2, (2 * (c.mode === "press" || semis < 0 ? semis : 0)) / 12); // pressed up (or tuned down)
    const dkey = `${n.midi}|${harm ? 1 : 0}|${sr}`;
    let des = cache.get(dkey);
    if (!des) {
      let t1 = Math.min(c.t60Max, c.t60 * Math.pow(c.t60Ref / F, c.pitchExp)) / (1 + c.pressLo * pressed);
      const th = Math.min(0.9 * t1, c.t60Hi / (1 + c.pressHi * pressed));
      const fh = Math.max(c.hiHz, 2.5 * F);
      const detS = Math.pow(2, c.detune / 1200);
      des = { lossS: designLoss(F * detS, t1, fh, th, sr), lossF: designLoss(F, t1 * c.fastRatio, fh, th * c.fastRatio, sr), t1 };
      cache.set(dkey, des);
    }

    // --- how the string is set going
    const f00 = io.f0At(0);
    // a note that starts away from its written pitch (toeseong (퇴성): pressed up, then let go) is still plucked: the left hand
    // presses before the stroke. Only a slur (legato) skips the stroke.
    const slid = false;
    const hammer = io.slurred;
    let beta = (c.pluckD / L) * (1 + c.pluckJit * (2 * rng() - 1));
    let amp = Math.pow(vel, c.velExp);
    let slipT = c.slip * (0.3 + 2.4 * Math.pow(1 - vel, 1.5));
    let tick = c.tick * vel * vel;
    let knockG = c.knock ? c.knock.g * Math.pow(vel, 1.5) : 0;
    // suldae (geomungo) state: strike strength and contact (samples), knock contact time, polarisation split, polarity,
    // start offset inside a chord stroke
    const st = c.stick;
    let strikeA = 0;
    let strikeN = 1;
    let knockT = c.knock ? c.knock.T : 0;
    let split = c.splitSlow;
    let pol = 1;
    let offS = 0;
    let sharpF = 1;
    const jw = st ? ad["geomungo.jachul"] : undefined;
    const sw = st && jw === undefined ? Math.max(0, Math.min(1, ad["geomungo.stroke"] ?? 0)) : 0;
    if (st && jw !== undefined) {
      // jachul: a left-hand finger plucks near the fret it stops; fingertip release, small, no stick, no pad
      beta *= st.jachulD / c.pluckD;
      amp *= st.jachulAmp[0] + st.jachulAmp[1] * jw;
      slipT = st.jachulSlip * (1 + 2 * (1 - jw)); // fingertip flesh: slow release, a firmer pluck lets go faster
      tick = st.fingerTick * vel * vel;
      knockG = 0;
      sharpF = Math.pow(st.jachulAmp[0] + st.jachulAmp[1] * jw, 2);
    } else if (st) {
      // the stick's speed sets the stroke: a slow stroke lets the string roll off the tip slowly (dark, release ∝ 1/u),
      // hits it gently (strike ∝ u) and has no speed left for the pad; a fast one is sharp and lands hard
      const u = Math.pow(vel, c.velExp) * (art === "marcato" ? st.marcato : art === "accent" ? st.accent : 1);
      // release: a down-stroke passes through the string and slows on it, so its release goes as 1/u² (estimate); the hooked
      // tteul lets go at the speed the tip lifts (1/u)
      // tteul lets go at the speed the tip lifts (1/u); even the slowest stroke rolls off the tip within slipMax (estimate)
      slipT = Math.min(st.slipMax * (1 + sw), (c.slip * (1 + sw)) / Math.pow(Math.max(0.05, u), 2 - sw));
      tick = 0;
      strikeA = c.tick * u * (1 - sw);
      strikeN = Math.max(1, Math.round(st.contact * Math.pow(Math.max(0.05, u), -0.2) * sr));
      // tteul (sw → 1): the stick hooks under the string and pulls it up, away from the board — no strike, no pad
      const uPad = (1 - sw) * u - st.padLoss;
      const pad1 = 1 - st.padLoss;
      knockG = c.knock && uPad > 0 ? c.knock.g * Math.pow(uPad / pad1, 1.2) : 0;
      if (c.knock && uPad > 0) knockT = Math.round(c.knock.T * Math.pow(uPad / pad1, -0.2) * 2e4) / 2e4; // Hertz contact, 0.05 ms steps
      amp *= 1 - st.hookAmp * sw;
      split = c.splitSlow + st.hookSplit * sw;
      pol = sw < 0.5 ? 1 : -1;
      sharpF = Math.pow(1 - st.hookAmp * sw, 2);
    }
    if (st && n.chord && n.chord.length > 1) {
      // one stroke across the chord's strings, in string order (down: 1 → 6, tteul: 6 → 1); a string's turn comes when
      // the stick reaches it (spacing / sweep speed); the stick lands on the pad once, after the last string
      const hm = harm ? 12 : 0;
      const idxOf = (m: number) => c.strings.indexOf(zitherString(c, m - hm).s);
      const mine = idxOf(n.midi);
      const idx = n.chord.map(idxOf);
      const rev = jw === undefined && sw >= 0.5;
      const first = rev ? Math.max(...idx) : Math.min(...idx);
      const last = rev ? Math.min(...idx) : Math.max(...idx);
      const swW = ad["geomungo.sweep"];
      if (swW !== undefined && jw === undefined) offS = Math.round((Math.abs(mine - first) * st.spacing * sr) / (st.sweepV[0] + st.sweepV[1] * Math.max(0, Math.min(1, swW))));
      const lastTop = Math.max(...n.chord.filter((_, k) => idx[k] === last));
      if (mine !== last || n.midi !== lastTop) knockG = 0;
    }
    if (st) {
      // handled by the stick's speed above
    } else if (art === "accent") {
      slipT *= 0.7;
      tick *= 1.5;
      knockG *= 1.8;
    }
    if (!st && art === "marcato") {
      // a big stroke (the geomungo's daejeom is handled by the stick's speed above)
      slipT *= 0.5;
      tick *= 2;
      knockG *= 3;
    }
    if (harm) {
      amp *= 0.6;
      tick *= 0.5;
      knockG *= 0.5;
      strikeA *= 0.5;
    }
    const kt = c.koto;
    const scoop = kt ? Math.max(0, Math.min(1, ad["koto.sukui"] ?? 0)) : 0;
    if (kt && scoop > 0) {
      // sukui-zume: the back of the pick scoops the string the other way
      amp *= 1 + (kt.sukuiAmp - 1) * scoop;
      beta *= 1 + (kt.sukuiBeta - 1) * scoop;
      tick *= 1 + (kt.sukuiTick - 1) * scoop;
      if (scoop >= 0.5) pol = -1;
    }
    if (hammer || slid) {
      // no new stroke: the left hand re-presses / slides the ringing string
      amp *= hammer ? 0.35 : 0.5;
      slipT = Math.max(slipT, 1e-3);
      tick = 0;
      knockG = 0;
      strikeA = 0;
    }
    beta = Math.max(0.02, Math.min(0.5, beta));

    // --- nonghyeon: upward-only tension wobble (pressing can only raise tension)
    const sv = n.scoreVibrato;
    const nw = ad["korean.nonghyeon"];
    const noNong = art === "staccato" || art === "choke" || art === "tremolo" || harm;
    let nDepth = noNong ? 0 : nw !== undefined ? 100 * nw : sv ? 2 * sv.depth : 100 * c.nong.w;
    const nRate = sv ? sv.rate : c.nong.rate;
    const nDelay = sv ? sv.delay : c.nong.delay;
    if (nw === undefined && !sv && n.dur < nDelay + 0.15) nDepth = 0; // short notes: no default nonghyeon
    const nongAt = (t: number) => {
      if (nDepth <= 0 || t < nDelay) return 0;
      const fin = Math.min(1, (t - nDelay) / 0.25);
      const fout = t < n.dur ? 1 : Math.max(0, 1 - (t - n.dur) / 0.15);
      return nDepth * fin * fout * 0.5 * (1 - Math.cos(TAU * nRate * (t - nDelay)));
    };

    // --- pressed nonghyeon (gayageum.press): plucked, then pressed up, held there and shaken. The hand already holds extra
    // tension, so it can ease off as well as press: the pitch swings to both sides of the pressed note.
    const pressW = c.mode === "press" ? Math.max(0, ad["gayageum.press"] ?? 0) : 0;
    const pressC = 200 * pressW; // cents at weight 1 = a whole tone (design value)
    // a silk string is 20 dB down after about half a second, so the hand presses at once and shakes wide from the start
    const pT0 = Math.min(0.04, 0.1 * n.dur);
    const pRise = Math.min(0.09, 0.2 * n.dur);
    const shakeC = pressW > 0 && !noNong ? Math.min(0.6 * pressC, sv ? 2 * sv.depth : 100 * (nw ?? 0.7)) : 0;
    const shakeRate = sv ? sv.rate : 5.8; // Hz (design value: livelier than the open nonghyeon)
    const shakeT0 = Math.max(pT0 + pRise, sv ? sv.delay : 0);
    const pressAt = (t: number) => {
      const u = Math.max(0, Math.min(1, (t - pT0) / pRise));
      const up = pressC * u * u * (3 - 2 * u);
      if (t <= shakeT0) return up;
      const fin = Math.min(1, (t - shakeT0) / 0.05);
      const fout = t < n.dur ? 1 : Math.max(0, 1 - (t - n.dur) / 0.15);
      return up + shakeC * fin * fout * Math.sin(TAU * shakeRate * (t - shakeT0));
    };

    // --- hiki-iro (pulled toward the bridge: tension down and back) / tsuki-iro (pushed and let go: up and back)
    const hiki = kt ? kt.hikiCents * (ad["koto.hikiiro"] ?? 0) : 0;
    const tsuki = kt ? kt.tsukiCents * (ad["koto.tsukiiro"] ?? 0) : 0;
    const iroT0 = Math.min(0.18, 0.25 * n.dur);
    const iroLen = tsuki > 0 ? 0.16 : Math.min(0.55, Math.max(0.2, 0.6 * n.dur));
    const iroAt = (t: number) => {
      const u = (t - iroT0) / iroLen;
      return u <= 0 || u >= 1 ? 0 : (tsuki - hiki) * 0.5 * (1 - Math.cos(TAU * u));
    };

    // --- damping, length
    const durS = Math.round(n.dur * sr);
    const damped = art === "staccato" || art === "choke";
    const tDamp = art === "choke" ? c.damp * 0.5 : c.damp;
    const tremolo = art === "tremolo";
    const ringS = damped ? tDamp * 1.5 : Math.max(des.t1, 0.2);
    const len = Math.max(256, Math.ceil(Math.min(c.maxT, (tremolo || damped ? n.dur : 0) + ringS) * sr));
    const out = new Float32Array(len);

    // --- loops
    const detS = Math.pow(2, c.detune / 1200);
    const lpS = new OnePole(des.lossS.p);
    const lpF = new OnePole(des.lossF.p);
    const gS = des.lossS.g;
    const gF = des.lossF.g;
    const fMin = Math.max(15, Math.min(F, f00) / 4);
    const maxD = Math.ceil((1.6 * sr) / fMin) + 8;
    const dS = new Delay(maxD);
    const dF = new Delay(maxD);
    const f0c = new Control((t) => io.f0At(t) * Math.pow(2, (pressW > 0 ? pressAt(t) : kt ? nongAt(t) + iroAt(t) : nongAt(t)) / 1200), sr);
    const ir = bodyIR(c.body, sr, key);
    const knock = c.knock && knockG > 0 ? knockWave(knockT, ir, sr, key) : null;
    const dc = new DcBlock(sr, 10);

    // --- plucks / strokes
    const plucks: { s: number; e: Float64Array; a: number }[] = [];
    const knocks: { s: number; a: number }[] = [];
    const slipWin = slipKernel(slipT * sr);
    const pluck = (i: number, ampl: number, f: number, tk: number, kn: number, sa = 0) => {
      const N = Math.max(2, Math.round(sr / f));
      const Mp = Math.max(1, Math.min(N - 1, Math.round(beta * N)));
      let e = excitation(Mp, N, tk, slipWin, ir);
      if (sa > 0) {
        // the stick's strike adds to the released shape (its own, shorter contact)
        const sw2 = strikeWave(Mp, strikeN, ir);
        const y = new Float64Array(Math.max(e.length, sw2.length));
        y.set(e);
        for (let j = 0; j < sw2.length; j++) y[j] += sa * sw2[j];
        e = y;
      }
      plucks.push({ s: i, e, a: ampl });
      if (knock && kn > 0) knocks.push({ s: i, a: kn });
    };
    pluck(0, pol * amp, f00 * mult, tick, knockG, strikeA);
    const tremStep = Math.round(sr / c.tremRate);
    let nextTrem = tremolo ? tremStep : Infinity;
    let up = false;
    let contactAt = -1;
    let contactLen = 1;
    // tension modulation: lower tension (silk) → larger; a pressed string is tighter → less
    const sharpK = c.sharp * (T0 / T) * vel * vel * (art === "marcato" ? 1.4 : 1) * (harm ? 0.3 : 1) * (hammer || slid ? 0.3 : 1) * sharpF;
    const tauSharp = Math.min(0.25, (des.t1 * c.fastRatio) / 5);
    const dampFrom = damped ? durS : Infinity;
    let gDamp = 1;
    const gDampEnd = Math.pow(10, -3 / (F * tDamp));

    let DS = 0;
    let DF = 0;
    let peak = 0;
    let blockMax = 0;
    let end = len;
    const stopLin = Math.pow(10, -c.stopDb / 20);
    for (let i = 0; i < len; i++) {
      if ((i & 31) === 0) {
        const t = i / sr;
        const fNow = f0c.at(i);
        if (i >= nextTrem && i < durS) {
          // tremolo: repeated strokes (fingers / stick down-up) on the ringing string, which is caught briefly first
          up = !up;
          pluck(i, (up ? -0.85 : 1) * amp * (0.9 + 0.2 * rng()), fNow * mult, tick, up ? 0 : knockG * 0.6, up ? 0 : strikeA);
          contactAt = i;
          contactLen = Math.round((2 * sr) / fNow);
          nextTrem = i + Math.round(tremStep * (0.94 + 0.12 * rng()));
        }
        const f = fNow * mult * Math.pow(2, (sharpK * Math.exp(-t / tauSharp)) / 1200);
        const wS = (TAU * f * detS) / sr;
        const wF = (TAU * f) / sr;
        DS = sr / (f * detS) - lpDelay(des.lossS.p, wS);
        DF = sr / f - lpDelay(des.lossF.p, wF);
        if ((i & 4095) === 0 && i > 0) {
          if (i > durS && i > 0.1 * sr && blockMax < peak * stopLin) {
            end = i;
            break;
          }
          blockMax = 0;
        }
      }
      if (i >= dampFrom) gDamp += (gDampEnd - gDamp) * 0.004;
      let gC = 1;
      if (contactAt >= 0) {
        const j = i - contactAt;
        if (j < contactLen) gC = 1 - 0.45 * (1 - Math.cos((TAU * j) / contactLen));
        else contactAt = -1;
      }
      let e = 0;
      for (let k = plucks.length - 1; k >= 0; k--) {
        const p = plucks[k];
        const j = i - p.s;
        if (j >= p.e.length) {
          plucks.splice(k, 1);
          continue;
        }
        e += p.a * p.e[j];
      }
      const zS = gS * gDamp * gC * lpS.tick(dS.read(DS));
      const zF = gF * gDamp * gC * lpF.tick(dF.read(DF));
      const wS = zS + split * e;
      const wF = zF + (1 - split) * e;
      dS.write(wS);
      dF.write(wF);
      let x = wF + c.mixSlow * wS;
      if (knock) {
        for (let k = knocks.length - 1; k >= 0; k--) {
          const j = i - knocks[k].s;
          if (j >= knock.length) {
            knocks.splice(k, 1);
            continue;
          }
          x += knocks[k].a * knock[j];
        }
      }
      x = dc.tick(x);
      out[i] = x;
      const ax = x < 0 ? -x : x;
      if (ax > blockMax) blockMax = ax;
      if (ax > peak) peak = ax;
    }
    const res = end < len ? out.slice(0, end) : out;
    if (offS <= 0) return res;
    // later in the stroke: the string speaks when the stick reaches it
    const shifted = new Float32Array(offS + res.length);
    shifted.set(res, offS);
    return shifted;
  };
}
