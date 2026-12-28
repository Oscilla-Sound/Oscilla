/**
 * Piano as a physical model: nonlinear felt hammer → dispersive digital-waveguide strings (1–3 per key,
 * coupled at the bridge) → commuted soundboard. Renders the whole note, ring and damper included.
 *
 * Design values; sources:
 *  - Hammer: felt force F = K·x^p (x = felt compression); a hammer of mass m strikes one point of the string (about 1/8 of
 *    the string length). At that point the string presents impedance Z = T/c to both sides, and waves returning from both
 *    ends reshape the force during contact
 *    (Chaigne & Askenfelt, "Numerical simulations of piano strings. I", JASA 95(2), 1994; structure only).
 *    The exponent p is a design value in the range bass 2.3 → treble 3.0 (recalled as the range used in that paper; to be
 *    verified). Hammer mass is a design value of bass 9 g → treble 4 g (to be verified). K is not copied from a table; it is
 *    fitted numerically per note so that the contact time at mf (2 m/s) is bass ≈4 ms → top note ≈0.5 ms
 *    (Askenfelt & Jansson, "From touch to string vibration", Five Lectures on the
 *    Acoustics of the Piano, 1990). Dynamics → loudness and brightness come out of this nonlinearity (the harder the
 *    strike, the shorter and sharper the contact).
 *  - String: one round-trip delay line + first-order loss filter + M first-order allpass filters with the same coefficient
 *    (dispersion from stiffness; Van Duyne & Smith,
 *    "A simplified approach to modeling dispersion caused by stiffness in strings and plates", ICMC 1994;
 *    Rauhala & Välimäki, "Tunable dispersion filter design for piano synthesis", IEEE SPL 13(5), 2006).
 *    The coefficient and M are found per note by numerical search to match partials f_k = k·f0·√(1+B·k²), instead of
 *    the paper's closed-form expressions.
 *    B is pianoB from families/strings.ts (Fletcher, "Normal vibration frequencies of a stiff piano string", JASA 36, 1964).
 *  - Loss: decay rate of the form σ(f) = b1 + b3·f² (the loss-term form of Chaigne & Askenfelt 1994), values are design
 *    values → treble decays fast, bass rings long.
 *  - Unison: 1/2/3 strings, a few cents apart, resistive coupling at the bridge → two-stage decay where the in-phase
 *    component dies fast (prompt) and the out-of-phase component slowly (after-sound), with beating
 *    (Weinreich, "Coupled piano strings", JASA 62, 1977).
 *  - Soundboard: commuted synthesis — the hammer force is pre-multiplied by the soundboard impulse response (a dense sum of
 *    modes with a fixed seed) and excites the string
 *    (Smith & Van Duyne, "Commuted piano synthesis", ICMC 1995; Bank, Välimäki, Sujbert & Avanzini,
 *    "Physically informed signal-processing methods for piano sound synthesis: a research overview",
 *    EURASIP JASP 2003). Mode spacing, Q and gains are design values.
 *  - Phantom partials: longitudinal force ∝ square of the transverse amplitude → the squared bridge signal, band-filtered
 *    near the longitudinal modes, is added
 *    (Conklin, JASA 105, 1999; Bank & Sujbert, JASA 117, 2005). Strength is a design value, bass and mid only.
 *  - Damper: releasing the key raises the loss sharply. The top ≈1.5 octaves (design value midi ≥ 90) have no dampers.
 *  - No numbers measured from recordings are used. String length, tension and time constants are design values of typical
 *    magnitude (to be verified).
 */
import type { NoteInfo, PhysIO, PhysicalVoice } from "../types.js";
import { pianoB } from "../families/strings.js";

export interface PianoPhys {
  /** inharmonicity B at middle C, and its rise toward treble / bass (octaves of B per octave) */
  bMid: number;
  trebleRise: number;
  bassRise: number;
  /** strike point, fraction of the string from the agraffe */
  strike: number;
  /** string tension, N (sets the string impedance the hammer sees) */
  tension: number;
  /** hammer speed at velocity 0 and 1, m/s (exponential in between) */
  vLo: number;
  vHi: number;
  /** mf contact time at A0 and at C8, ms (K is solved per key to give these) */
  tcBass: number;
  tcTop: number;
  /** felt exponent p at A0 and C8 */
  pBass: number;
  pTop: number;
  /** hammer mass at A0 and C8, g */
  mBass: number;
  mTop: number;
  /** how much of the hammer the two neighbour strings carry in the treble (3 = one string feels a quarter of the mass) */
  mShare: number;
  /** after-sound T60 of the fundamental at middle C, s, and its exponent vs f0 */
  t60: number;
  t60Exp: number;
  /** frequency-dependent loss b3: extra decay rate at 1 kHz, 1/s (grows with f²) */
  hiLoss: number;
  /** prompt-sound extra decay (in-phase unison mode) as a multiple of the after-sound rate */
  prompt: number;
  /** unison mistuning spread, cents */
  unison: number;
  /** damper T60 at A0 and at the top damped key, s */
  damperBass: number;
  damperTop: number;
  /** first key without a damper (midi) */
  noDamper: number;
  /** soundboard ring level re. the direct hammer pulse, and the board's mode spacing Hz */
  board: number;
  boardSpacing: number;
  /** direct soundboard knock in the output */
  knock: number;
  /** phantom partial level (at mf) */
  phantom: number;
  /** longitudinal mode / f0: centre of the phantom band */
  longRatio: number;
  /** output highpass Hz (weak radiation of the lowest fundamentals) and top lowpass Hz */
  radLow: number;
  radTop: number;
  /** stop rendering when the note is this many dB below its peak */
  stopDb: number;
  /** soundboard seed */
  seed: number;
}

// ---------------------------------------------------------------------------
// small DSP (local copies; per-sample code is kept flat for speed)

const TAU = 2 * Math.PI;

class Biq {
  b0 = 1; b1 = 0; b2 = 0; a1 = 0; a2 = 0;
  x1 = 0; x2 = 0; y1 = 0; y2 = 0;
  constructor(type: "lp" | "hp" | "bp", sr: number, f: number, q: number) {
    const w = (TAU * Math.min(f, sr * 0.45)) / sr;
    const c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), a0 = 1 + al;
    let b0: number, b1: number, b2: number;
    if (type === "lp") { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
    else if (type === "hp") { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; }
    else { b0 = al; b1 = 0; b2 = -al; }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0;
    this.a1 = (-2 * c) / a0; this.a2 = (1 - al) / a0;
  }
  tick(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

/** phase delay (samples) of the first-order allpass (a + z⁻¹)/(1 + a z⁻¹) */
export const apDelay = (a: number, w: number) => 1 - (2 / w) * Math.atan2(a * Math.sin(w), 1 + a * Math.cos(w));
/** phase delay of the loss one-pole (1−p)/(1 − p z⁻¹) */
export const lpDelay = (p: number, w: number) => Math.atan2(p * Math.sin(w), 1 - p * Math.cos(w)) / w;
/** magnitude of the normalised one-pole */
const lpMag = (p: number, w: number) => (1 - p) / Math.sqrt(1 - 2 * p * Math.cos(w) + p * p);

// ---------------------------------------------------------------------------
// register-dependent design

const lerpKey = (midi: number, lo: number, hi: number) => lo + (hi - lo) * Math.min(1, Math.max(0, (midi - 21) / 87));
const geoKey = (midi: number, lo: number, hi: number) => lo * Math.pow(hi / lo, Math.min(1, Math.max(0, (midi - 21) / 87)));

/** speaking length, m (design: ≈0.62 m at C4, ≈5 cm at C8; the bass is foreshortened to ≈2 m with wound strings) */
function stringLength(midi: number): number {
  if (midi >= 45) return 0.62 * Math.pow(2, (-(midi - 60) * 0.9) / 12);
  return 0.62 * Math.pow(2, (15 * 0.9) / 12) * Math.pow(2, ((45 - midi) * 0.25) / 12);
}

/** strings per key (design: single strings in the lowest bass, bichords in the bass, trichords above) */
const unisonCount = (midi: number) => (midi < 31 ? 1 : midi < 46 ? 2 : 3);

/** deterministic 0..1 per key (the instrument is tuned once: the same key always beats the same way) */
function keyHash(a: number, b: number): number {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * hammer mass one string feels, kg. The contact is computed on a single string, so without the share the treble hammer stayed
 * on it for about 1.5 periods, where the force has a null at f0: A#5–C6 sounded an octave up. The three strings of a key stop
 * the hammer together; the share fades in from D5 to D6 (design values).
 */
function hammerMass(c: PianoPhys, midi: number): number {
  const x = Math.min(1, Math.max(0, (midi - 74) / 12));
  return geoKey(midi, c.mBass, c.mTop) / 1000 / (1 + c.mShare * x * x * (3 - 2 * x));
}

interface Hammer {
  K: number;
  p: number;
  m: number;
  Z: number;
  P: number; // period, samples
}

/**
 * Hammer–string contact (Chaigne & Askenfelt structure): hammer mass on a nonlinear felt spring against a
 * lossless string point with impedance 2Z; the waves leaving it come back inverted from both ends.
 * Returns the force at audio rate (averaged over the oversampled steps). `firstOnly` stops at the first release.
 */
function hammerForce(h: Hammer, v0: number, beta: number, sr: number, firstOnly = false): { F: Float64Array; tc: number } {
  const OS = h.P < 40 ? 16 : 8;
  const dt = 1 / (sr * OS);
  const dn = Math.max(1, Math.round(beta * h.P * OS));
  const df = Math.max(1, Math.round((1 - beta) * h.P * OS));
  const outL = new Float64Array(dn + 1);
  const outR = new Float64Array(df + 1);
  const maxSteps = Math.round(0.03 * sr * OS);
  const F = new Float64Array(Math.ceil(maxSteps / OS) + 1);
  const z2 = 1 / (2 * h.Z);
  let yh = 0, vh = v0, ys = 0;
  let iL = 0, iR = 0;
  let free = 0;
  let tc = 0;
  let last = 0;
  let touched = false;
  for (let n = 0; n < maxSteps; n++) {
    const inL = -outL[iL];
    const inR = -outR[iR];
    const x = yh - ys;
    const f = x > 0 ? h.K * Math.pow(x, h.p) : 0;
    const vs = inL + inR + f * z2;
    outL[iL] = inR + f * z2;
    outR[iR] = inL + f * z2;
    iL = iL + 1 > dn ? 0 : iL + 1;
    iR = iR + 1 > df ? 0 : iR + 1;
    vh -= (f / h.m) * dt;
    yh += vh * dt;
    ys += vs * dt;
    F[(n / OS) | 0] += f / OS;
    if (f > 0) {
      touched = true;
      free = 0;
      last = n;
    } else if (touched) {
      if (tc === 0) {
        tc = n * dt;
        if (firstOnly) break;
      }
      // hammer gone for good: moving away faster than the string point and 3 ms clear
      if (++free > 0.003 * sr * OS && vh < 0) break;
    }
  }
  const len = Math.ceil(last / OS) + 2;
  return { F: F.subarray(0, Math.min(F.length, len)), tc };
}

/** log Γ (Lanczos, g = 7) */
function lgamma(x: number): number {
  const g = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
  x -= 1;
  let a = g[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += g[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

/**
 * Felt stiffness K that gives contact time tc for a hammer of mass m hitting a rigid stop at the reference
 * speed VREF with F = K·x^p (energy integral: tc = 2·xmax/v0 · B(1/q, 1/2)/q, q = p+1). On a real string the
 * contact is a little longer because the string yields; the full simulation gives that.
 */
const VREF = 2;
function feltK(tc: number, p: number, m: number): number {
  const q = p + 1;
  const I = Math.exp(lgamma(1 / q) + lgamma(0.5) - lgamma(1 / q + 0.5)) / q;
  const xm = (tc * VREF) / (2 * I);
  const a = (VREF * VREF) / Math.pow(xm, q);
  return (a * m * q) / 2;
}

interface KeyDesign {
  B: number;
  nStr: number;
  hammer: Hammer;
  M: number; // allpass sections
  a: number; // allpass coefficient
  disp: number; // dispersion err (cents rms)
}

/** choose M and a so the loop's partials follow k·f0·√(1+Bk²) (numerical; Rauhala & Välimäki give closed forms) */
export function designDispersion(f0: number, B: number, sr: number, lp: number): { M: number; a: number; err: number } {
  const P = sr / f0;
  const w1 = (TAU * f0) / sr;
  const ks: number[] = [];
  for (let k = 1; k <= 32; k++) {
    const fk = k * f0 * Math.sqrt(1 + B * k * k);
    if (fk > Math.min(0.4 * sr, Math.max(6000, 4.5 * f0))) break;
    ks.push(k);
  }
  if (ks.length < 2 || B <= 0) return { M: 0, a: 0, err: 0 };
  const errFor = (M: number, a: number): number => {
    const D = P - M * apDelay(a, w1) - lpDelay(lp, w1);
    if (D < 3) return Infinity;
    let e = 0, wsum = 0;
    for (const k of ks) {
      const target = (TAU * k * f0 * Math.sqrt((1 + B * k * k) / (1 + B))) / sr; // partial 1 tuned to f0
      let w = target;
      for (let it = 0; it < 8; it++) w = (TAU * k) / (D + M * apDelay(a, w) + lpDelay(lp, w));
      const c = 1200 * Math.log2(w / target);
      const wt = 1 / k;
      e += wt * c * c;
      wsum += wt;
    }
    return Math.sqrt(e / wsum);
  };
  const base = errFor(0, 0);
  let best = { M: 0, a: 0, err: base };
  for (const M of [1, 2, 3, 4, 6, 8, 12, 16, 20, 24, 32]) {
    let bestA = 0, bestE = Infinity;
    for (let j = 1; j <= 48; j++) {
      const a = -0.98 * (j / 48);
      const e = errFor(M, a);
      if (e < bestE) { bestE = e; bestA = a; }
    }
    // refine
    let step = 0.98 / 48;
    for (let r = 0; r < 12; r++) {
      step /= 2;
      for (const a of [bestA - step, bestA + step]) {
        if (a <= -0.995 || a >= 0) continue;
        const e = errFor(M, a);
        if (e < bestE) { bestE = e; bestA = a; }
      }
    }
    // cost: each section ≈ 0.25 cent of rms error (speed vs. accuracy; design value)
    if (bestE + 0.25 * M < best.err + 0.25 * best.M) best = { M, a: bestA, err: bestE };
  }
  return best;
}

// ---------------------------------------------------------------------------
// soundboard impulse response (commuted): fixed seed, dense modes, built once per parameter set

/**
 * Extra board modes [Hz, Q, gain]. The random signs of the dense modes left gaps near 113 Hz (A2, A#2, B2 sounded an octave up)
 * and at E6 (weaker than its neighbours); these fill them. The next four even out C#7 and D7: the board had a gap on one and a
 * peak on the other, so D7 came out 12–15 dB louder (now 3–4 dB). The last four fill what was left of the gaps at F#2, A#2 and
 * B2 (octave 13 → 6–7 dB over the note, like the keys around them). They belong to this board's seed (design values).
 */
const BOARD_PATCH: [number, number, number][] = [
  [116.54, 12, 0.547],
  [113.22, 12, 0.204],
  [1318.5, 30, 1.9],
  [2282.3, 83, 5.547],
  [2383.5, 50, -2.24],
  [2136.1, 71, -1.381],
  [2198.8, 100, 0.442],
  [120, 40, 1.5053],
  [90.44, 40, -2.3686],
  [111.17, 40, -0.8322],
  [80.1, 18.3, 0.267],
];

function boardIR(c: PianoPhys, sr: number): Float64Array {
  const len = Math.round(0.12 * sr);
  const ir = new Float64Array(len);
  let x = c.seed >>> 0 || 1;
  const rnd = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let f = 55 + rnd() * c.boardSpacing; f < 6500; f += c.boardSpacing * (0.4 + 1.2 * rnd())) {
    // Q rises slowly with frequency; level rolls off above ~2 kHz (board is a heavy plate) — design values
    const q = 18 + 30 * rnd() + 10 * Math.log2(1 + f / 500);
    const g = (rnd() < 0.5 ? -1 : 1) * Math.exp(0.6 * (rnd() * 2 - 1)) / (1 + Math.pow(f / 2200, 2));
    const w = (TAU * f) / sr;
    const r = Math.exp(-w / (2 * q));
    // decaying sine, unit-area-ish per mode: amplitude ∝ w/q
    const amp = (g * w) / q;
    let re = 1, im = 0;
    const cr = r * Math.cos(w), ci = r * Math.sin(w);
    for (let n = 0; n < len; n++) {
      ir[n] += amp * im;
      const nr = re * cr - im * ci;
      im = re * ci + im * cr;
      re = nr;
      if ((n & 255) === 0 && Math.abs(re) + Math.abs(im) < 1e-5) break;
    }
  }
  let e = 0;
  for (let n = 0; n < len; n++) e += ir[n] * ir[n];
  const k = c.board / Math.sqrt(Math.max(1e-30, e));
  for (let n = 0; n < len; n++) ir[n] *= k;
  for (const [f, q, g] of BOARD_PATCH) {
    const w = (TAU * f) / sr;
    const r = Math.exp(-w / (2 * q));
    const cr = r * Math.cos(w), ci = r * Math.sin(w);
    let re = 1, im = 0;
    for (let n = 0; n < len; n++) {
      ir[n] += ((g * w) / q) * im;
      const nr = re * cr - im * ci;
      im = re * ci + im * cr;
      re = nr;
    }
  }
  ir[0] += 1; // the direct (non-resonant) part of the bridge response
  return ir;
}

// ---------------------------------------------------------------------------

export function pianoVoice(c: PianoPhys): PhysicalVoice {
  const keyCache = new Map<string, KeyDesign>();
  let irCache: { sr: number; ir: Float64Array } | null = null;

  const lossFor = (f0: number, sr: number) => {
    // after-sound decay of a single string: σ(f) = σ1 + b3·f² (design)
    const t1 = Math.min(40, c.t60 * Math.pow(f0 / 261.6, -c.t60Exp));
    const s1 = 6.91 / t1;
    const sig = (f: number) => s1 + c.hiLoss * (f / 1000) * (f / 1000);
    const fh = Math.min(0.35 * sr, Math.max(4 * f0, 1500));
    const w0 = (TAU * f0) / sr, wh = (TAU * fh) / sr;
    const G1 = Math.exp(-sig(f0) / f0);
    const Gh = Math.exp(-sig(fh) / f0);
    const r = Gh / G1;
    let lo = 0, hi = 0.995;
    for (let it = 0; it < 40; it++) {
      const p = (lo + hi) / 2;
      if (lpMag(p, wh) / lpMag(p, w0) > r) lo = p; else hi = p;
    }
    const p = (lo + hi) / 2;
    return { p, g: G1 / lpMag(p, w0), s1 };
  };

  const design = (midi: number, f0: number, sr: number, lp: number, contactScale: number): KeyDesign => {
    const key = `${midi}|${f0.toFixed(3)}|${sr}|${contactScale}`;
    let d = keyCache.get(key);
    if (d) return d;
    const B = pianoB(midi, c.bMid, c.trebleRise, c.bassRise);
    const L = stringLength(midi);
    const Z = c.tension / (2 * L * f0);
    const p = lerpKey(midi, c.pBass, c.pTop);
    const m = hammerMass(c, midi);
    const tcTarget = (geoKey(midi, c.tcBass, c.tcTop) / 1000) * contactScale;
    const P = sr / f0;
    const hammer: Hammer = { K: feltK(tcTarget, p, m), p, m, Z, P };
    const dd = designDispersion(f0, B, sr, lp);
    d = { B, nStr: unisonCount(midi), hammer, M: dd.M, a: dd.a, disp: dd.err };
    keyCache.set(key, d);
    return d;
  };

  const voice = (n: NoteInfo, io: PhysIO): Float32Array => {
    const sr = io.sr;
    const art = n.articulation;
    const harm = art === "harmonics";
    const f0n = n.f0 * (harm ? 2 : 1);
    const midi = n.midi + (harm ? 12 : 0);
    if (!irCache || irCache.sr !== sr) irCache = { sr, ir: boardIR(c, sr) };
    const ir = irCache.ir;

    const loss = lossFor(f0n, sr);
    // technique → hammer
    const contactScale = art === "pizzicato" ? 4 : art === "col_legno" ? 0.35 : 1;
    // Una corda: a softer felt contact and less direct excitation of the outer string.
    const soft = n.pianoControl?.soft ?? 0;
    const kd = design(midi, f0n, sr, loss.p, contactScale * (1 + 0.32 * soft));
    let v0 = c.vLo * Math.pow(c.vHi / c.vLo, Math.min(1, Math.max(0, n.vel)));
    if (art === "accent") v0 *= 1.3;
    if (art === "marcato") v0 *= 1.5;
    if (harm) v0 *= 0.6;
    if (art === "pizzicato") v0 *= 2.5; // a finger pull displaces the string further than a soft hammer
    v0 = Math.min(v0, 8) * (1 - 0.21 * soft);
    const beta = art === "sul_ponticello" ? 0.04 : art === "pizzicato" ? 0.25 : c.strike;

    // excitation u = (F/2Z) * board IR, then the strike-point comb u(n) − u(n − βN)
    const strike = (v: number): Float64Array => {
      const { F } = hammerForce(kd.hammer, v, beta, sr);
      const nF = F.length, nI = ir.length;
      const u = new Float64Array(nF + nI);
      const z2 = 1 / (2 * kd.hammer.Z);
      for (let i = 0; i < nF; i++) {
        const fi = F[i] * z2;
        if (fi === 0) continue;
        for (let j = 0; j < nI; j++) u[i + j] += fi * ir[j];
      }
      const bn = Math.max(1, Math.round(beta * kd.hammer.P));
      const e = new Float64Array(u.length + bn);
      for (let i = 0; i < e.length; i++) e[i] = (i < u.length ? u[i] : 0) - (i >= bn ? u[i - bn] : 0);
      return e;
    };

    // strikes: the main one, plus re-strikes when the pitch jumps (trill: the other key is played)
    const strikes: { at: number; e: Float64Array }[] = [{ at: 0, e: strike(v0) }];
    const durS = Math.max(1, Math.round(n.dur * sr));
    if (art === "trill") {
      let prev = io.f0At(0);
      for (let i = 256; i < durS; i += 64) {
        const f = io.f0At(i / sr);
        if (Math.abs(1200 * Math.log2(f / prev)) > 40) strikes.push({ at: i, e: strike(v0 * 0.7) });
        prev = f;
      }
    }

    // strings
    const nStr = kd.nStr;
    // unison spread narrows toward the treble (design: the same cents would beat too fast up there)
    const spread = c.unison * (midi > 60 ? Math.max(0.4, 1 - (0.6 * (midi - 60)) / 48) : 1);
    const det: number[] = [];
    const amp: number[] = [];
    for (let s = 0; s < nStr; s++) {
      const off = nStr === 1 ? 0 : ((s / (nStr - 1) - 0.5) + (keyHash(midi, s + 1) - 0.5) * 0.5) * spread;
      det.push(Math.pow(2, off / 1200));
      amp.push((0.9 + 0.2 * keyHash(midi, s + 11)) * (nStr > 1 && s === nStr - 1 ? 1 - soft : 1));
    }
    const M = kd.M, a = kd.a;
    const w1 = (TAU * f0n) / sr;
    const phaseOff = M * apDelay(a, w1) + lpDelay(loss.p, w1);
    // bridge coupling: in-phase unison mode gets the extra prompt-sound loss
    const sb = c.prompt * loss.s1 * (midi > 60 ? Math.max(0.4, 1 - (0.6 * (midi - 60)) / 48) : 1);
    const cpl = nStr > 1 ? (1 - Math.exp(-sb / f0n)) / nStr : 0;

    // dampers
    const damped = n.midi < c.noDamper;
    let tDamp = geoKey(n.midi, c.damperBass, c.damperTop);
    if (art === "choke") tDamp *= 0.4;
    if (art === "staccato") tDamp *= 0.7;
    if (art === "tremolo") tDamp *= 3; // repeated strokes: the damper barely settles between them
    const gDampEnd = Math.exp(-6.91 / (tDamp * f0n));

    // length: key-down + ring; ended early by the −stopDb rule
    const maxTail = damped ? tDamp * 2.5 + 0.2 : Math.min(12, 2 * Math.min(40, c.t60 * Math.pow(f0n / 261.6, -c.t60Exp)));
    const lifts = damped ? n.pianoControl?.lifts : undefined;
    const lastChange = lifts?.[lifts.length - 1]?.at ?? durS;
    const len = Math.max(64, Math.ceil(n.dur * sr + maxTail * sr + (lastChange - durS)));
    let liftIndex = 0, pressure = 0, target = 0, from = 0, remaining = 0;
    let pedalGain = 1;
    const out = new Float32Array(len);

    const maxP = Math.ceil(sr / Math.max(10, f0n / 4)) + 8;
    let size = 1;
    while (size < maxP + 4) size <<= 1;
    const mask = size - 1;
    const bufs: Float64Array[] = [];
    for (let s = 0; s < nStr; s++) bufs.push(new Float64Array(size));
    const lpY = new Float64Array(nStr);
    const apX = new Float64Array(nStr * Math.max(1, M));
    const apY = new Float64Array(nStr * Math.max(1, M));
    const y = new Float64Array(nStr);
    // loop delay = integer delay Di + first-order Thiran allpass (lossless fractional delay)
    const Di = new Int32Array(nStr);
    const eta = new Float64Array(nStr);
    const thX = new Float64Array(nStr);
    const thY = new Float64Array(nStr);
    let w = 0;

    const hp = new Biq("hp", sr, c.radLow, 0.6);
    const top = new Biq("lp", sr, c.radTop, 0.6);
    const usePh = c.phantom > 0 && n.midi < 64;
    const phBand = new Biq("bp", sr, Math.min(0.4 * sr, c.longRatio * f0n), 1.2);
    const phLvl = usePh ? c.phantom * Math.min(1, (64 - n.midi) / 12) : 0;
    // phantom scale: square of the bridge signal relative to the mf peak of the excitation (∝ amplitude²)
    let phRef = 1e-9;
    if (usePh) {
      const e0 = strikes[0].e;
      for (let i = 0; i < e0.length; i++) phRef = Math.max(phRef, Math.abs(e0[i]));
      phRef *= Math.pow(2 / v0, 1); // ≈ peak at 2 m/s (the force grows faster than v; fine for a design scale)
    }

    const g = loss.g, lp = loss.p, lp1 = 1 - lp;
    let f0last = -1;
    const stopLin = Math.pow(10, -Math.abs(c.stopDb) / 20);
    let peak = 0, blkPeak = 0, quiet = 0;
    let end = len;
    const rampS = Math.round(0.008 * sr);
    let si = 0;
    let nextStrike = 1;
    let trillAt = -1;
    const perS = Math.max(8, Math.round(sr / f0n));
    const LN_TRILL = Math.log(0.3);
    for (let i = 0; i < len; i++) {
      if ((i & 31) === 0) {
        const f = io.f0At(i / sr) * (harm ? 2 : 1);
        if (f !== f0last) {
          f0last = f;
          for (let s = 0; s < nStr; s++) {
            const T = Math.max(3, sr / (f * det[s]) - phaseOff);
            const ws = (TAU * f * det[s]) / sr;
            const di = Math.max(2, Math.floor(T - 0.5));
            let d = T - di;
            for (let it = 0; it < 4; it++) {
              const e = (1 - d) / (1 + d);
              d = Math.min(1.9, Math.max(0.2, d + (T - di - apDelay(e, ws))));
            }
            Di[s] = di;
            eta[s] = (1 - d) / (1 + d);
          }
        }
      }
      // damper engagement (8 ms ramp in log gain)
      let gd = 1;
      if (lifts && i >= durS) {
        while (liftIndex < lifts.length && lifts[liftIndex].at <= i) {
          // Partial lift reduces contact nonlinearly. Start each ramp at the
          // current pressure so rapid re-pedalling never steps the feedback.
          target = (1 - lifts[liftIndex++].depth) ** 2;
          remaining = rampS;
          from = pressure;
        }
        gd = pedalGain;
        if (remaining > 0) {
          // counted, not summed step by step: the same rounding as the ramp of a note without pedals below
          pressure = --remaining === 0 ? target : from + ((target - from) * (rampS - remaining)) / rampS;
          pedalGain = Math.pow(gDampEnd, pressure);
        }
      } else if (damped && i >= durS) gd = Math.pow(gDampEnd, Math.min(1, (i - durS) / rampS));
      // read the strings at the bridge
      let S = 0;
      for (let s = 0; s < nStr; s++) {
        const x0 = bufs[s][(w - Di[s] + 1) & mask];
        const v = eta[s] * x0 + thX[s] - eta[s] * thY[s];
        thX[s] = x0;
        thY[s] = v;
        y[s] = v;
        S += v;
      }
      // trill: as the other key speaks, the previous key's string is damped (one loop plays both keys):
      // every point of the travelling wave passes a smooth ×0.3 window spread over two periods
      if (nextStrike < strikes.length && strikes[nextStrike].at === i) {
        trillAt = i;
        nextStrike++;
      }
      let gt = 1;
      if (trillAt >= 0) {
        const j = i - trillAt;
        if (j < 2 * perS) gt = Math.exp(LN_TRILL * 0.5 * (1 - Math.cos((Math.PI * j) / perS)));
        else trillAt = -1;
      }
      // excitation at this sample
      let ex = 0;
      for (let k = si; k < strikes.length; k++) {
        const st = strikes[k];
        const j = i - st.at;
        if (j < 0) break;
        if (j < st.e.length) ex += st.e[j];
        else if (k === si) si++;
      }
      // bridge reflection with coupling, loss, dispersion, + hammer
      for (let s = 0; s < nStr; s++) {
        let z = (y[s] - cpl * S) * gd * gt * g;
        z = lp1 * z + lp * lpY[s];
        lpY[s] = z;
        const o = s * M;
        for (let k = 0; k < M; k++) {
          const yy = a * z + apX[o + k] - a * apY[o + k];
          apX[o + k] = z;
          apY[o + k] = yy;
          z = yy;
        }
        bufs[s][(w + 1) & mask] = z + amp[s] * ex;
      }
      w = (w + 1) & mask;
      let o = S + c.knock * ex;
      if (usePh) o += phBand.tick((phLvl * S * S) / phRef);
      const v = top.tick(hp.tick(o));
      out[i] = v;
      const av = v < 0 ? -v : v;
      if (av > blkPeak) blkPeak = av;
      if ((i & 1023) === 1023) {
        if (blkPeak > peak) peak = blkPeak;
        // three quiet blocks in a row (a single unison beat null must not end the note)
        quiet = i > 0.1 * sr && blkPeak < peak * stopLin ? quiet + 1 : 0;
        if (quiet >= 3) {
          end = i + 1;
          break;
        }
        blkPeak = 0;
      }
    }
    return end < len ? out.slice(0, end) : out;
  };
  return voice;
}

/** for tests: the per-key design (B, strings, hammer K, allpass sections, dispersion error) */
export function pianoKeyInfo(c: PianoPhys, midi: number, sr: number, v = 2) {
  const f0 = 440 * Math.pow(2, (midi - 69) / 12);
  const B = pianoB(midi, c.bMid, c.trebleRise, c.bassRise);
  const L = stringLength(midi);
  const Z = c.tension / (2 * L * f0);
  const P = sr / f0;
  const p = lerpKey(midi, c.pBass, c.pTop);
  const m = hammerMass(c, midi);
  const tcT = geoKey(midi, c.tcBass, c.tcTop) / 1000;
  const K = feltK(tcT, p, m);
  const hf = hammerForce({ K, p, m, Z, P }, v, c.strike, sr);
  let fmax = 0;
  for (const x of hf.F) fmax = Math.max(fmax, x);
  return { f0, B, L, Z, K, tcT, tc: hf.tc, Flen: hf.F.length, fmax, strings: unisonCount(midi), disp: designDispersion(f0, B, sr, 0.3) };
}
