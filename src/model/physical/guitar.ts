/**
 * Guitars as physical models: steel strings on frets (digital waveguide, two polarisations, stiffness dispersion),
 * picked or plucked by a contact model, heard through an acoustic body (commuted modal response) or through
 * magnetic pickups, the pickup circuit, a tube stage and a speaker. Acoustic, electric and bass guitar.
 *
 * Design values; sources:
 *  - String: one round-trip delay line + first-order loss filter + fractional-delay (Lagrange) tuning, two polarizations
 *    (same skeleton as physical/plucked.ts:
 *    Jaffe & Smith, CMJ 7(2), 1983; Karjalainen, Välimäki & Tolonen, CMJ 22(3), 1998). The loss filter is plucked.ts's
 *    designLoss (designed from two values, fundamental T60 and treble T60). Wound strings lose treble faster (shorter
 *    t60Hi, design value).
 *  - Stiffness: B = π³·E·d⁴/(64·T·L²) (stiff-string formula of Fletcher, JASA 36, 1964; d = core diameter, the winding
 *    is taken to add mass only — estimate). Dispersion is added with piano.ts's allpass chain (designDispersion: method
 *    of Van Duyne & Smith, ICMC 1994; Rauhala & Välimäki, IEEE SPL 13(5), 2006). Tuned so the fundamental lands on the
 *    written note.
 *  - Strings and frets: standard tuning E2 A2 D3 G3 B3 E4 (bass E1 A1 D2 G2). "Lowest fret" rule per note — the highest
 *    open string not higher than the note is chosen (first-position playing, a design rule). Speaking length
 *    L = scale·2^(−fret/12). Notes below the lowest string are taken as that string detuned down (same length,
 *    tension ∝ f²).
 *  - Pluck point: a fixed distance d from the bridge (acoustic pick ≈ toward the soundhole edge, electric ≈ between the
 *    two pickups, bass ≈ over the pickup; all estimates) → β = d/L. The higher the fret, the larger β and the rounder
 *    the sound (the tone change of a real guitar).
 *  - Contact (excitation): the pick/finger pushes the string and slips off. At release the string shape = a triangle at
 *    β → a rectangular pulse of width βN at the bridge (partials ∝ sin(kπβ)/k). The time it takes to release (slip time)
 *    sets the brightness: a pick edge is short (≈0.1 ms), finger flesh long (≈1 ms) — the pulse edges are rounded with a
 *    raised-cosine window (estimate).
 *    A short impulse of the pick hitting the string (velocity impulse = partials ∝ sin(kπβ), brighter) is added a little,
 *    proportional to strength² → the initial "tick" comes from the contact itself. No noise burst is used. Up-strokes
 *    push in the opposite direction (opposite sign).
 *  - Tension modulation: a hard pluck starts slightly sharp and then falls (Tolonen, Välimäki & Karjalainen, IEEE Trans.
 *    SAP 8(3), 2000 — citation to be verified). cents ∝ strength², following the decay envelope (design value).
 *  - Acoustic body: modal response to the bridge force. Low modes: air Helmholtz A0 ≈ 100 Hz, top plate T(1,1) ≈ 200 Hz
 *    (two-oscillator coupled model: Christensen & Vistisen, JASA 68(3), 1980 — citation to be verified; Fletcher &
 *    Rossing, The Physics of Musical Instruments ch. 9 — chapter number to be verified), above them the T(2,1)·T(1,2)·T(3,1)
 *    plate modes and back modes (all values estimates), above 600 Hz dense modes with a fixed seed. No hill/top filter.
 *    The body is commuted: the body impulse response is pre-multiplied into the excitation (Karjalainen, Välimäki &
 *    Jánosy, "Towards high-quality sound synthesis of the guitar and string
 *    instruments", ICMC 1993; Smith, "Efficient synthesis of stringed musical instruments", ICMC 1993 — citation to be verified).
 *  - Electric pickups: a magnetic pickup reads the string velocity at its position. In a round-trip delay line the
 *    velocity at a point x_p from the bridge is
 *    w(n) − w(n − (x_p/L)·N) (difference of the two travelling waves) → a pickup-position comb. Neck ≈ 160 mm, bridge
 *    ≈ 40 mm (estimate). Of the two polarizations, the one perpendicular to the fingerboard is read more (senseH < 1,
 *    estimate). This is part of the instrument itself, so it is allowed.
 *  - Pickup circuit: coil L·R in series + load C (the coil's own + cable) ∥ Rl (volume/tone pots ∥ amp input) = a
 *    second-order RLC lowpass
 *    H(s) = Rl / (L·C·Rl·s² + (L + R·C·Rl)·s + R + Rl), bilinear transform. L 3 H, R 7.5 kΩ, C 650 pF, Rl 110 kΩ →
 *    resonance ≈ 3.6 kHz (design value in the usual range of passive pickups, estimate). This too is part of the
 *    instrument, so it is allowed.
 *  - Amp: tube stage = two stages of asymmetric soft saturation tanh(x + b) − tanh(b) (the second stage inverts phase),
 *    coupling capacitor between stages = DC blocking. Saturation is computed with first-order antiderivative anti-aliasing
 *    (Parker, Zavalishin & Le Bivic, "Reducing the
 *    aliasing of nonlinear waveshaping using continuous-time convolution", DAFx 2016). Gain follows guitar.drive
 *    (0 = clean, 1 = high gain). Master volume is computed from the static curve to keep the initial loudness at
 *    strength 0.7 (like a player setting the volume, design value).
 *  - Speaker: closed-back 12" driver = low resonance (≈100 Hz, second-order highpass, Qtc ≈ 1) + cone rolloff (≈4.5 kHz,
 *    second-order lowpass) (second-order highpass behaviour of a Thiele/Small sealed box; limit of the cone's piston
 *    region — values are estimates). There is no other tone filter.
 *  - Bass: long stiff strings, fingers by default (guitar.pick 0), pickup → DI (clean preamp, no speaker). drive raises
 *    the preamp gain (pushing a tube DI hard).
 *  - Techniques: staccato = the left hand lifts slightly to mute (T60 ramp), choke = faster, palm mute = palm resting near
 *    the bridge (largest treble loss, and shorter overall), legato = hammer-on/pull-off (no pick, the finger strikes on
 *    the fret side: soft and weak), harmonics = a finger touching the 12th-fret node so the string rings in two halves,
 *    tremolo = re-picking the ringing string (alternating down/up, the string is briefly damped as the pick touches it),
 *    bend/slide = io.f0At (string length/tension change continuously).
 *  - Fret buzz: a one-sided barrier collision where the vertical vibration of the ringing string hits the fret crowns
 *    below it. No sound effects or noise are added. The clearance comes from the geometry: the string runs straight from
 *    the stopped fret (the nut for an open string) to the saddle; saddle height is set from the open-string 12th-fret
 *    action (acoustic 2.4→1.8 mm, electric 1.7→1.4 mm, bass 2.4→2.0 mm, low string → high string), the 1st-fret
 *    clearance above the nut slot (0.35 / 0.3 / 0.5 mm), and neck relief (middle 0.25 / 0.2 / 0.35 mm, 0 at the
 *    neck–body joint ≈ scale 0.6) — all estimates in common setup ranges. So the frets just above the stopped fret have
 *    the smallest clearance, and an open string, with its large clearance at the nut, touches only when it swings very wide.
 *    String height is integrated from the velocity at that point obtained from the delay line's two travelling waves
 *    (metres set by Y0 = β(1−β)·h/f for an ideal pluck; vertical swing at the pluck point at strength 1, yMax, acoustic
 *    2.5, electric 2.2, bass 5 mm, estimate). The excitation is a zero-mean pulse, so the integration starts at rest (0),
 *    and drift of the integral is prevented by subtracting a ≈4-period moving average (the string swings around its rest
 *    line). The loss and dispersion filters are
 *    taken to be lumped at the bridge, and fret positions are placed proportionally along the delay-line length
 *    (approximation, estimate).
 *    When the string approaches and touches a fret crown: a short elastic collision (0.07 ms, coefficient of restitution
 *    1, estimate): the two travelling waves at that point are swapped and
 *    inverted (I' = −O, O' = −I; energy-preserving reflection). Sliding around the fret after contact is not modelled.
 *    Brightening, loss of energy from the fundamental and slight timbre flutter all come from this collision. Notes that
 *    cannot touch (judged by the ideal envelope ×1.25)
 *    skip the computation and are bit-identical to no frets. For the acoustic the body is commuted, so a body-less copy
 *    of the vertical string runs alongside to judge collisions, and the collision reflection is put into both strings
 *    (approximation: the collision component does not pass through the body). See: Rank & Kubin, slap bass waveguide
 *    model, ICASSP 1997 (to be verified); Evangelista & Eckerholm, touch/collision model of the guitar, IEEE TASLP 2010
 *    (to be verified) — structural ideas only.
 *  - Slap/pop (bass, on top of the fret barrier): pop = a finger at the neck end (≈ 250 mm from the bridge) pulls the
 *    string away from the fingerboard and lets go — a triangular excitation at that point (up to 8 mm depending on
 *    strength × weight, estimate) is put in away from the fingerboard, so the string passes its rest line and comes back
 *    to hit the frets. Slap = the thumb (effective mass 25 g, 4 m/s at strength 1, estimate) strikes the same point
 *    toward the frets: Hunt–Crossley flesh contact F = K·δ^1.5·(1 + λ·δ') (Hunt & Crossley, J. Appl. Mech. 42, 1975 —
 *    to be verified) applied to the string's point impedance 2Z (Z = T/c) — force F adds F/(2Z) to that point's
 *    velocity (put into the two outgoing waves). The string under the thumb touches the fret crown just below, and the
 *    thumb leaves when it bounces off. Meanwhile the fret pushes the string back every sample with a stiff elastic
 *    contact (penetration depth × kF, kF = 0.8·Z·sr: as stiff as the explicit step stays stable, design value) — the
 *    string does not pass through the fret. The "thump", the "snap" and the fret sound all come from these contacts.
 *    Slap/pop notes use the 0.8 setting (low action, a slap player's setup) when guitar.buzz is absent, and watch all
 *    frets. 85% of the excitation goes into the vertical polarization.
 *  - Output processing: DC blocker only. No numbers measured from recordings are used. String diameters and tensions are
 *    design values (estimate) for common sets (acoustic 012–053, electric 010–046, bass 045–105).
 */
import type { NoteInfo, PhysIO, PhysicalVoice } from "../types.js";
import { Biquad, Control, Delay, ModalBank, OnePole, type Mode } from "./dsp.js";
import { designLoss } from "./plucked.js";
import { apDelay, designDispersion, lpDelay } from "./piano.js";

const TAU = 2 * Math.PI;

/** one string: open pitch (midi), core and outer diameter (m), tension at pitch (N), wound or plain */
export interface GString {
  open: number;
  core: number;
  outer: number;
  T: number;
  wound: boolean;
}

export interface GuitarCfg {
  /** scale length (nut → saddle), m */
  scale: number;
  /** strings, low → high */
  strings: GString[];
  /** pluck point from the saddle, m, and its random spread (fraction) */
  pluckD: number;
  pluckJit: number;
  /** Young's modulus of the core (steel), Pa, and a scale on the resulting B */
  E: number;
  stiff: number;
  /** T60 of the fundamental at t60Ref Hz (s), × (t60Ref/f)^pitchExp, capped at t60Max */
  t60: number;
  t60Ref: number;
  pitchExp: number;
  t60Max: number;
  /** T60 at hiHz (s) for plain and wound strings */
  hiHz: number;
  t60HiPlain: number;
  t60HiWound: number;
  /** vertical polarisation: T60 × fastRatio; excitation share of the horizontal one; its output share; its detune (cents) */
  fastRatio: number;
  splitSlow: number;
  mixSlow: number;
  detune: number;
  /** guitar.pick default (0 finger … 1 hard pick) */
  pick: number;
  /** slip (release) time of the pick edge and of a fingertip, s */
  slipPick: number;
  slipFinger: number;
  /** strike "tick" of a hard pick, re. the pluck */
  tick: number;
  /** amplitude = vel^velExp */
  velExp: number;
  /** cents sharp at the start of a velocity-1 pluck (tension modulation) */
  sharp: number;
  /** T60 when damped by the fretting hand (staccato), s */
  damp: number;
  /** palm mute at weight 1: divides the fundamental T60 by (1 + palmLo), the highs' by (1 + palmHi) */
  palmLo: number;
  palmHi: number;
  /** tremolo picking strokes per second */
  tremRate: number;
  /** longest render, s; stop when the ring is stopDb below its peak */
  maxT: number;
  stopDb: number;
  /** acoustic body (commuted): modes + direct share, impulse-response length s */
  body?: { modes: Mode[]; direct: number; irSec: number };
  /** magnetic pickups: positions from the saddle (m), default blend (0 neck … 1 bridge), horizontal sensitivity */
  pickups?: { neck: number; bridge: number; blend: number; senseH: number };
  /** pickup circuit (H, Ω, F, Ω) */
  coil?: { L: number; R: number; C: number; Rl: number };
  /** amp: default drive, input scale, clean pre-gain, extra gain at drive 1 (dB) for stage 1 / stage 2, tube biases,
   *  and the amplitude (at the first stage, before its gain) whose level the master keeps */
  amp?: { drive: number; kIn: number; gain0: number; db1: number; db2: number; bias1: number; bias2: number; uRef: number };
  /** speaker: closed-box low resonance (Hz, Q) and cone roll-off (Hz, Q); absent = DI */
  cab?: { fs: number; qs: number; fc: number; qc: number };
  /**
   * frets under the string (fret buzz): string height above the fret crowns at the 12th fret of an open string for the
   * lowest / highest string (m), nut-slot clearance over fret 1 (m), neck relief at mid-neck (m), how high the vertical
   * swing at the pluck point gets at velocity 1 (m), restitution of a string–fret impact, impact duration (s), number of frets
   */
  frets?: { action: [number, number]; nut: number; relief: number; yMax: number; e: number; contact: number; count: number };
  /**
   * slap & pop (bass): where the thumb strikes / the finger pulls, m from the saddle; thumb mass (kg), speed at velocity 1
   * (m/s), Hunt–Crossley contact K·δ^α·(1 + λ·δ'), how long the thumb stays near the string (s); pop pull height at
   * velocity 1 (m) and the release time off the finger (s); excitation share of the horizontal polarisation; the
   * guitar.buzz setup used for these strokes when the score doesn't give one
   */
  slap?: { x: number; thumbM: number; thumbV: number; K: number; alpha: number; lambda: number; hold: number; popY: number; popSlip: number; split: number; buzz: number };
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

/** the string a player uses for a note: the highest open string not above it (lowest fret) */
export function stringFor(strings: GString[], midi: number): { s: GString; fret: number } {
  let s = strings[0];
  for (const x of strings) if (x.open <= midi + 1e-6 && x.open >= s.open) s = x;
  return { s, fret: midi - s.open };
}

/** stiffness B = π³·E·d⁴ / (64·T·L²) */
export function stiffnessB(E: number, d: number, T: number, L: number): number {
  return (Math.PI ** 3 * E * d ** 4) / (64 * T * L * L);
}

/** raised-cosine window of width K samples, sum 1 (the release of the string from the pick / finger) */
export function slipKernel(K: number): Float64Array {
  const n = Math.max(1, Math.round(K));
  const w = new Float64Array(n);
  let s = 0;
  for (let i = 0; i < n; i++) {
    w[i] = n === 1 ? 1 : 0.5 - 0.5 * Math.cos((TAU * (i + 0.5)) / n);
    s += w[i];
  }
  for (let i = 0; i < n; i++) w[i] /= s;
  return w;
}

/** body impulse response (modal bank, fixed modes), faded out over its last 20% */
const irCache = new Map<string, Float64Array>();
export function bodyIR(body: NonNullable<GuitarCfg["body"]>, sr: number, key: string): Float64Array {
  const k = `${key}|${sr}`;
  let ir = irCache.get(k);
  if (!ir) {
    const n = Math.round(body.irSec * sr);
    ir = new Float64Array(n);
    const bank = new ModalBank(body.modes, sr, body.direct);
    for (let i = 0; i < n; i++) ir[i] = bank.tick(i === 0 ? 1 : 0);
    const f0 = Math.round(0.8 * n);
    for (let i = f0; i < n; i++) ir[i] *= 0.5 + 0.5 * Math.cos((Math.PI * (i - f0)) / (n - f0));
    irCache.set(k, ir);
  }
  return ir;
}

/**
 * Excitation at the bridge for one pluck: the released triangle (zero-mean rectangular pulse of width M in a
 * period N) plus the pick's strike tick (+δ at 0, −δ at M), commuted through the body if there is one, then
 * smoothed by the release (slip) window.
 */
export function excitation(M: number, N: number, tick: number, slip: Float64Array, ir: Float64Array | null): Float64Array {
  const K = slip.length;
  const m = M / N;
  let x: Float64Array;
  if (ir) {
    const L = ir.length;
    const S = new Float64Array(L + 1); // S[j] = Σ_{i<j} ir[i]
    for (let i = 0; i < L; i++) S[i + 1] = S[i] + ir[i];
    const Sat = (j: number) => (j <= 0 ? 0 : S[Math.min(L, j)]);
    const hAt = (j: number) => (j < 0 || j >= L ? 0 : ir[j]);
    const n = L + N;
    x = new Float64Array(n);
    for (let j = 0; j < n; j++) {
      // rect[0,M) ⊗ h − m·rect[0,N) ⊗ h + tick·(h − h(·−M))
      x[j] = Sat(j + 1) - Sat(j + 1 - M) - m * (Sat(j + 1) - Sat(j + 1 - N)) + tick * (hAt(j) - hAt(j - M));
    }
  } else {
    x = new Float64Array(N);
    for (let j = 0; j < N; j++) x[j] = (j < M ? 1 : 0) - m;
    x[0] += tick;
    if (M < N) x[M] -= tick;
  }
  if (K === 1) return x;
  const y = new Float64Array(x.length + K - 1);
  for (let j = 0; j < x.length; j++) {
    const v = x[j];
    if (v === 0) continue;
    for (let k = 0; k < K; k++) y[j + k] += v * slip[k];
  }
  return y;
}

/** pickup circuit: coil (L, R) into C ∥ Rl, bilinear transform prewarped at the resonance */
function coilFilter(c: NonNullable<GuitarCfg["coil"]>, sr: number) {
  const a2s = c.L * c.C * c.Rl;
  const a1s = c.L + c.R * c.C * c.Rl;
  const a0s = c.R + c.Rl;
  const w0 = 1 / Math.sqrt(c.L * c.C);
  const K = w0 / Math.tan(Math.min(0.49 * Math.PI, w0 / (2 * sr)));
  const A0 = a2s * K * K + a1s * K + a0s;
  const b0 = c.Rl / A0;
  const b1 = (2 * c.Rl) / A0;
  const b2 = c.Rl / A0;
  const a1 = (2 * (a0s - a2s * K * K)) / A0;
  const a2 = (a2s * K * K - a1s * K + a0s) / A0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x: number) => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

/** log cosh, overflow-safe */
const lncosh = (z: number) => {
  const a = Math.abs(z);
  return a + Math.log1p(Math.exp(-2 * a)) - Math.LN2;
};

/** one tube stage: f(x) = tanh(x + b) − tanh(b), first-order antiderivative anti-aliasing */
class TubeStage {
  private xp = 0;
  private Fp: number;
  private tb: number;
  constructor(private b: number) {
    this.tb = Math.tanh(b);
    this.Fp = this.F(0);
  }
  private F(x: number): number {
    return lncosh(x + this.b) - x * this.tb;
  }
  static f(x: number, b: number): number {
    return Math.tanh(x + b) - Math.tanh(b);
  }
  tick(x: number): number {
    const Fx = this.F(x);
    const d = x - this.xp;
    const y = Math.abs(d) > 1e-6 ? (Fx - this.Fp) / d : TubeStage.f(0.5 * (x + this.xp), this.b);
    this.xp = x;
    this.Fp = Fx;
    return y;
  }
}

/** coupling capacitor / DC blocker, one pole at fc Hz */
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

/** amp gains for a drive setting, and the master that keeps a reference amplitude (the ringing part of a note) at its level */
export function ampGains(a: NonNullable<GuitarCfg["amp"]>, drive: number): { g1: number; g2: number; master: number } {
  // gain knob: dB grows as drive^0.7 (more of the change in the first half, like an audio-taper pot; design value)
  const d = Math.pow(Math.max(0, Math.min(1, drive)), 0.7);
  const g1 = a.gain0 * Math.pow(10, (a.db1 * d) / 20);
  const g2 = Math.pow(10, (a.db2 * d) / 20);
  const peak = (u: number) => Math.abs(TubeStage.f(g2 * TubeStage.f(g1 * u, a.bias1), a.bias2));
  const ref = 0.5 * (peak(a.uRef) + peak(-a.uRef));
  return { g1, g2, master: ref > 1e-12 ? a.uRef / ref : 1 };
}

/**
 * Clearance between the string and each fret crown under its speaking length (fret buzz). The string runs straight
 * from the fretted fret (or the nut) to the saddle; the saddle height follows from the action at the 12th fret;
 * neck relief (a concave bow, zero at the nut and at the body joint ≈ 0.6 of the scale) lowers the crowns in between.
 * Returns, per fret, its place as a fraction of the speaking length from the bridge and the clearance (m).
 */
export function fretClearances(c: GuitarCfg, strIdx: number, fret: number, k: number): { a: number; c: number }[] {
  const fr = c.frets;
  if (!fr) return [];
  const S = c.scale;
  const nStr = c.strings.length;
  const u = nStr > 1 ? strIdx / (nStr - 1) : 0;
  const act = (fr.action[0] + (fr.action[1] - fr.action[0]) * u) * k;
  const cNut = fr.nut * k;
  const rel = fr.relief * k;
  const Hs = 2 * act - cNut; // string height over the fret plane at the saddle
  const pos = (j: number) => S * (1 - Math.pow(2, -j / 12));
  const relief = (x: number) => {
    const v = Math.min(1, Math.max(0, x / (0.6 * S)));
    return rel * 4 * v * (1 - v);
  };
  const f = Math.max(0, Math.round(fret));
  const pf = pos(f);
  const L = S - pf;
  const out: { a: number; c: number }[] = [];
  for (let j = f + 1; j <= fr.count; j++) {
    const x = pos(j);
    const h = f === 0 ? cNut + ((Hs - cNut) * x) / S : -relief(pf) + ((Hs + relief(pf)) * (x - pf)) / L;
    out.push({ a: (S - x) / L, c: h + relief(x) });
  }
  return out;
}

// ---------------------------------------------------------------------------
// the voice
// ---------------------------------------------------------------------------

interface NoteDesign {
  B: number;
  M: number;
  a: number;
  lossS: { g: number; p: number };
  lossF: { g: number; p: number };
  t1: number;
  L: number;
  wound: boolean;
}

interface Pluck {
  s: number;
  e: Float64Array;
  a: number;
  /** the same pluck without the body (acoustic: drives the bare string that the frets see) */
  raw?: Float64Array;
}

export function guitarVoice(c: GuitarCfg, key: string): PhysicalVoice {
  const cache = new Map<string, NoteDesign>();
  return (n: NoteInfo, io: PhysIO): Float32Array => {
    const sr = io.sr;
    const art = n.articulation;
    const rng = io.rng;
    const ad = n.addons ?? {};
    const vel = Math.max(0.02, Math.min(1, n.vel));
    const harm = art === "harmonics";
    const mult = harm ? 2 : 1; // touched at the 12th-fret node: two halves, an octave up (sounds an octave above the written pitch, like the harp)
    const F = n.f0; // written pitch (the harmonic sounds at F * mult)
    const pickW = Math.max(0, Math.min(1, ad["guitar.pick"] ?? c.pick));
    const palm = Math.max(0, Math.min(1, ad["guitar.palm_mute"] ?? 0));

    // --- string, fret, length, stiffness, losses (cached per note design)
    const fretted = n.midi - (harm ? 12 : 0);
    const { s: str, fret } = stringFor(c.strings, fretted);
    const strIdx = c.strings.indexOf(str);
    const L = c.scale * Math.pow(2, -Math.max(0, fret) / 12);
    const T = str.T * (fret < 0 ? Math.pow(2, (2 * fret) / 12) : 1); // tuned down below the lowest string
    const Lv = L / mult;
    const dkey = `${n.midi}|${harm ? 1 : 0}|${palm.toFixed(3)}|${sr}`;
    let des = cache.get(dkey);
    if (!des) {
      const B = c.stiff * stiffnessB(c.E, str.core, T, Lv);
      let t1 = Math.min(c.t60Max, c.t60 * Math.pow(c.t60Ref / F, c.pitchExp));
      let th = Math.min(0.9 * t1, str.wound ? c.t60HiWound : c.t60HiPlain);
      t1 /= 1 + c.palmLo * palm;
      th = Math.min(0.9 * t1, th / (1 + c.palmHi * palm));
      const fh = Math.max(c.hiHz, 2.5 * F);
      const detS = Math.pow(2, c.detune / 1200);
      const lossS = designLoss(F * detS, t1, fh, th, sr);
      const lossF = designLoss(F, t1 * c.fastRatio, fh, th * c.fastRatio, sr);
      const dd = designDispersion(F, B, sr, lossS.p);
      des = { B, M: dd.M, a: dd.a, lossS, lossF, t1, L, wound: str.wound };
      cache.set(dkey, des);
    }
    const { M, a } = des;

    // --- how the string is set going
    const f00 = io.f0At(0);
    const slid = Math.abs(1200 * Math.log2(f00 / F)) > 50; // glide from the previous note: the finger slides in
    const hammer = io.slurred;
    // slap / pop (bass): the thumb strikes or a finger pulls the string near the end of the neck (not on a slurred note)
    const sl = c.slap;
    const stroke: "slap" | "pop" | null =
      sl && c.frets && !harm && !hammer && !slid ? (ad["bass.slap"] !== undefined ? "slap" : ad["bass.pop"] !== undefined ? "pop" : null) : null;
    let beta = ((stroke && sl ? sl.x : c.pluckD) / Lv) * (1 + c.pluckJit * (2 * rng() - 1));
    let amp = Math.pow(vel, c.velExp);
    // a soft stroke lets the string roll slowly off the pick / fingertip, a hard one snaps it off (design value)
    let slipT = Math.pow(c.slipFinger, 1 - pickW) * Math.pow(c.slipPick, pickW) * (0.3 + 2.4 * Math.pow(1 - vel, 1.5));
    let tick = c.tick * pickW * vel * vel;
    if (art === "accent") {
      // the renderer already plays it ×1.2 louder: here only the harder, faster release
      slipT *= 0.7;
      tick *= 1.5;
    }
    if (art === "marcato") {
      slipT *= 0.5;
      tick *= 2;
    }
    if (harm) {
      amp *= 0.6;
      tick *= 0.5;
    }
    if (stroke === "pop" && sl && c.frets) {
      // the finger pulls the string away from the fretboard (pull height grows with velocity and weight) and lets go fast
      const w = Math.max(0, Math.min(1, ad["bass.pop"]));
      amp = -(sl.popY * vel * (0.3 + 0.7 * w)) / c.frets.yMax; // loop units (yMax ↔ 1); negative = away from the frets
      slipT = sl.popSlip;
      tick = 0;
    }
    if (stroke === "slap") {
      amp = 0; // the thumb's contact does it all
      tick = 0;
    }
    if (hammer || slid) {
      // no pick: a fretting finger hammers (or slides) the string; soft, near the fret end
      amp *= hammer ? 0.5 : 0.6;
      slipT = Math.max(slipT, 0.8e-3);
      tick = 0;
      if (hammer) beta = 0.06 + 0.02 * rng();
    }
    beta = Math.max(0.02, Math.min(0.5, beta));

    // --- damping after the written length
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
    let gS = des.lossS.g;
    let gF = des.lossF.g;
    const fMin = Math.max(15, Math.min(F, f00) / 4);
    const maxD = Math.ceil((1.6 * sr) / fMin) + 8;
    const dS = new Delay(maxD);
    const dF = new Delay(maxD);
    const apS = new Float64Array(2 * Math.max(1, M));
    const apF = new Float64Array(2 * Math.max(1, M));
    const f0c = new Control(io.f0At, sr);

    // --- the pickups and amp (electric, bass) or the body (acoustic, commuted into the excitation)
    const ir = c.body ? bodyIR(c.body, sr, key) : null;
    const pu = c.pickups;
    const blend = pu ? Math.max(0, Math.min(1, ad["guitar.pickup"] ?? pu.blend)) : 0;
    const coil = c.coil ? coilFilter(c.coil, sr) : null;
    const ampC = c.amp;
    const gains = ampC ? ampGains(ampC, ad["guitar.drive"] ?? ampC.drive) : null;
    const tube1 = ampC ? new TubeStage(ampC.bias1) : null;
    const tube2 = ampC ? new TubeStage(ampC.bias2) : null;
    const cc1 = new DcBlock(sr, 15);
    const cc2 = new DcBlock(sr, 15);
    const cabHp = c.cab ? new Biquad("hp", sr, c.cab.fs, c.cab.qs) : null;
    const cabLp = c.cab ? new Biquad("lp", sr, c.cab.fc, c.cab.qc) : null;
    const dc = new DcBlock(sr, 10);

    // --- fret buzz: the vertical swing of the string meets the fret crowns under it (one-sided barrier).
    // Only frets the string could reach at this amplitude are watched (ideal-pluck envelope × 1.25 margin); a note that
    // can't reach any runs exactly as without frets.
    // slap / pop: players set a low action for it; that setup unless the score gives guitar.buzz
    const buzzW = Math.max(0, Math.min(1, ad["guitar.buzz"] ?? (stroke && sl ? sl.buzz : 0.5)));
    const fr = c.frets;
    const shape = (x: number) => (x >= beta ? (1 - x) / (1 - beta) : x / beta);
    const bars: { a: number; c: number; y: number; m: number; hold: number; inC: boolean }[] = [];
    if (fr && !harm) {
      const yPk = fr.yMax * amp * 1.1;
      for (const q of fretClearances(c, strIdx, fret, Math.pow(2, 1 - 2 * buzzW))) {
        if (stroke || yPk * shape(q.a) * 1.25 > q.c) bars.push({ a: q.a, c: q.c, y: 0, m: 0, hold: 0, inC: false });
      }
    }
    const buzz = bars.length > 0;
    // metres per (loop unit · s): an ideal pluck of loop height h gives a peak Y0 = β(1−β)·h/f at the pluck point
    const split = stroke && sl ? sl.split : c.splitSlow;
    const sigma = fr ? (fr.yMax * F) / (beta * (1 - beta) * (1 - split)) : 0;
    const restK = fr ? (1 + fr.e) / 2 : 0;
    const impactN = fr ? Math.max(1, Math.round(fr.contact * sr)) : 1;
    const leak = 1 - (TAU * 1) / sr;
    // the integrated height creeps (the folded loop is not exactly zero-mean at a point): its running mean over ≈4 periods
    // is taken out, since a string swings about its rest line
    const meanK = 1 - Math.exp(-F / (4 * sr));
    const tauB = new Float64Array(bars.length);
    // acoustic (commuted body): a bare copy of the vertical string carries the true string motion for the frets
    // slap thumb: a mass moving toward the frets, Hunt–Crossley contact with the string at the slap point; the string's
    // point impedance is 2Z (Z = T/c), so a force F adds F/(2Z) to the point velocity (F/(4Zσ) on each wave in loop units)
    const thumb =
      stroke === "slap" && sl
        ? { x: 0, v: sl.thumbV * vel * (0.4 + 0.6 * Math.max(0, Math.min(1, ad["bass.slap"]))), y: 0, end: Math.round(sl.hold * sr), tau: 1, hit: false }
        : null;
    const Zs = T / (2 * L * F);
    const kF = 0.8 * Zs * sr;
    // the fret crowns right under the thumb (the nearest fret to the slap point): the string there is pinned on them
    let cS = -1;
    let cA = 0;
    const shadow = buzz && ir ? { d: new Delay(maxD), lp: new OnePole(des.lossF.p), ap: new Float64Array(2 * Math.max(1, M)) } : null;

    // --- plucks
    const plucks: Pluck[] = [];
    const slipWin = slipKernel(slipT * sr);
    const pluck = (i: number, ampl: number, f: number, tk: number) => {
      const N = Math.max(2, Math.round(sr / f));
      const Mp = Math.max(1, Math.min(N - 1, Math.round(beta * N)));
      plucks.push({ s: i, e: excitation(Mp, N, tk, slipWin, ir), a: ampl, ...(shadow ? { raw: excitation(Mp, N, tk, slipWin, null) } : {}) });
    };
    if (amp !== 0) pluck(0, amp, f00 * mult, tick);
    const tremStep = Math.round(sr / c.tremRate);
    let nextTrem = tremolo ? tremStep : Infinity;
    let up = false;
    let lastF = f00;
    // pick contact on a ringing string: the pick catches it before the next release (a smooth window over two
    // periods, so every point of the wave meets it twice; most of the old vibration is taken out — design value)
    let contactAt = -1;
    let contactLen = 1;
    const sharpK = c.sharp * vel * vel * (art === "marcato" ? 1.4 : 1) * (harm ? 0.3 : 1) * (hammer || slid ? 0.3 : 1);
    const tauSharp = Math.min(0.25, (des.t1 * c.fastRatio) / 5);
    const dampFrom = damped ? durS : Infinity;
    let gDamp = 1;
    const gDampEnd = Math.pow(10, -3 / (F * tDamp));

    let DS = 0;
    let DF = 0;
    let tapN = 0;
    let tapB = 0;
    let peak = 0;
    let blockMax = 0;
    let end = len;
    const stopLin = Math.pow(10, -c.stopDb / 20);
    const senseH = pu ? pu.senseH : c.mixSlow;
    for (let i = 0; i < len; i++) {
      if ((i & 31) === 0) {
        const t = i / sr;
        const fNow = f0c.at(i);
        if (i >= nextTrem && i < durS) {
          // tremolo picking: alternate down / up strokes on the ringing string; the pick stops it briefly first
          up = !up;
          pluck(i, (up ? -0.85 : 1) * amp * (0.9 + 0.2 * rng()), fNow * mult, tick);
          contactAt = i;
          contactLen = Math.round((2 * sr) / fNow);
          nextTrem = i + Math.round(tremStep * (0.94 + 0.12 * rng()));
        }
        if (art === "trill" && i < durS && Math.abs(1200 * Math.log2(fNow / lastF)) > 50) {
          // trill on one string: hammer-ons and pull-offs, a soft re-excitation at each change
          pluck(i, amp * 0.3, fNow * mult, 0);
          lastF = fNow;
        }
        const f = fNow * mult * Math.pow(2, (sharpK * Math.exp(-t / tauSharp)) / 1200);
        const wS = (TAU * f * detS) / sr;
        const wF = (TAU * f) / sr;
        DS = sr / (f * detS) - M * apDelay(a, wS) - lpDelay(des.lossS.p, wS);
        DF = sr / f - M * apDelay(a, wF) - lpDelay(des.lossF.p, wF);
        // the delay line holds DF of the period (loss and dispersion filters are lumped at the bridge): frets sit on it in proportion
        if (buzz) for (let k = 0; k < bars.length; k++) tauB[k] = Math.max(1, 0.5 * bars[k].a * DF);
        if (thumb) thumb.tau = Math.max(1, 0.5 * beta * DF);
        if (thumb && cS < 0) for (const b of bars) if (cS < 0 || Math.abs(b.a - beta) < Math.abs(cA - beta)) [cS, cA] = [b.c, b.a];
        if (pu) {
          const P = sr / f;
          tapN = Math.max(1, (pu.neck / Lv) * P);
          tapB = Math.max(1, (pu.bridge / Lv) * P);
        }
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
      if (thumb && sl && i < thumb.end) {
        const tt = thumb.tau;
        const vs = sigma * (dF.read(DF - tt) - dF.read(tt)); // string velocity at the slap point, m/s (+ = toward the frets)
        thumb.y += vs / sr;
        const d = thumb.x - thumb.y;
        let Fc = 0;
        if (d > 0) {
          Fc = Math.max(0, sl.K * Math.pow(d, sl.alpha) * (1 + sl.lambda * (thumb.v - vs)));
          thumb.hit = true;
        } else if (thumb.hit) thumb.end = i; // bounced off: the thumb is gone (the player lifts it away)
        thumb.v -= Fc / sl.thumbM / sr;
        thumb.x += thumb.v / sr;
        if (Fc > 0) {
          thumb.y += Fc / (2 * Zs) / sr; // the point moves with the force this sample (it leaves on the outgoing waves)
          const dv = Fc / (4 * Zs * sigma);
          dF.add(DF - tt, dv);
          dF.add(tt, -dv);
        }
        if (cS > 0 && thumb.y > cS) {
          // driven onto the crowns under the thumb: they push back (same stiff contact as the other frets)
          const Fp = kF * (thumb.y - cS);
          thumb.y -= Fp / (2 * Zs) / sr;
          const dv = -Fp / (4 * Zs * sigma);
          dF.add(DF - tt, dv);
          dF.add(tt, -dv);
        }
      }
      // fret contact: string velocity at each watched fret (two travelling waves), integrated to its height; swinging onto
      // a crown it is thrown back with restitution e (e = 1: the two waves there are swapped and inverted, no energy lost)
      if (buzz) {
        const line = shadow ? shadow.d : dF;
        for (let k = 0; k < bars.length; k++) {
          const b = bars[k];
          const tk = tauB[k];
          const v = line.read(DF - tk) - line.read(tk);
          b.y = (b.y + (sigma * v) / sr) * leak;
          b.m += (b.y - b.m) * meanK;
          const yy = b.y - b.m;
          if (stroke) {
            // slap / pop: the string is driven onto the frets (by the thumb, or snapping back) and must not pass through
            // them: a stiff elastic crown force F = kF·penetration for as long as it presses in (kF = 0.8·Z·sr takes out
            // 40% of the penetration per sample: as stiff as the explicit step allows, design value)
            if (yy > b.c) {
              // the crown's push leaves on the outgoing waves; the point itself moves by it now (velocity F/2Z this sample)
              const Fp = kF * (yy - b.c);
              const dv = -Fp / (4 * Zs * sigma);
              dF.add(DF - tk, dv);
              dF.add(tk, -dv);
              b.y -= Fp / (2 * Zs) / sr;
              if (!b.inC) {
                b.inC = true;
                b.hold++; // contact count (diagnostics)
              }
            } else if (yy < 0.98 * b.c) b.inC = false;
            continue;
          }
          // one short impact each time the string swings onto the crown (it then rides past: wrapping is not modelled)
          if (yy > b.c) {
            if (!b.inC) {
              b.inC = true;
              b.hold = impactN;
            }
          } else if (yy < 0.98 * b.c) b.inC = false;
          if (b.hold > 0) {
            b.hold--;
            if (v > 0) {
              const dv = -restK * v;
              line.add(DF - tk, dv);
              line.add(tk, -dv);
              if (shadow) {
                dF.add(DF - tk, dv);
                dF.add(tk, -dv);
              }
            }
          }
        }
      }
      // excitation
      let e = 0;
      let eRaw = 0;
      for (let k = plucks.length - 1; k >= 0; k--) {
        const p = plucks[k];
        const j = i - p.s;
        if (j >= p.e.length) {
          plucks.splice(k, 1);
          continue;
        }
        e += p.a * p.e[j];
        if (p.raw && j < p.raw.length) eRaw += p.a * p.raw[j];
      }
      if (shadow) {
        let z = gF * gDamp * gC * shadow.lp.tick(shadow.d.read(DF));
        for (let k = 0; k < M; k++) {
          const o = 2 * k;
          const y = a * z + shadow.ap[o] - a * shadow.ap[o + 1];
          shadow.ap[o] = z;
          shadow.ap[o + 1] = y;
          z = y;
        }
        shadow.d.write(z + (1 - c.splitSlow) * eRaw);
      }
      // two polarisations: loss → dispersion → + excitation
      let zS = gS * gDamp * gC * lpS.tick(dS.read(DS));
      let zF = gF * gDamp * gC * lpF.tick(dF.read(DF));
      for (let k = 0; k < M; k++) {
        const o = 2 * k;
        const yS = a * zS + apS[o] - a * apS[o + 1];
        apS[o] = zS;
        apS[o + 1] = yS;
        zS = yS;
        const yF = a * zF + apF[o] - a * apF[o + 1];
        apF[o] = zF;
        apF[o + 1] = yF;
        zF = yF;
      }
      const wS = zS + split * e;
      const wF = zF + (1 - split) * e;
      let x: number;
      if (pu) {
        // string velocity at the pickups (two travelling waves), vertical polarisation sensed most
        const vN = wF - dF.read(tapN) + senseH * (wS - dS.read(tapN));
        const vB = wF - dF.read(tapB) + senseH * (wS - dS.read(tapB));
        x = (1 - blend) * vN + blend * vB;
      } else x = wF + c.mixSlow * wS;
      dS.write(wS);
      dF.write(wF);
      if (coil) x = coil(x);
      if (ampC && gains && tube1 && tube2) {
        x *= ampC.kIn;
        x = cc1.tick(tube1.tick(gains.g1 * x));
        x = cc2.tick(-tube2.tick(gains.g2 * x));
        x *= gains.master;
      }
      if (cabHp && cabLp) x = cabLp.tick(cabHp.tick(x));
      x = dc.tick(x);
      out[i] = x;
      const ax = x < 0 ? -x : x;
      if (ax > blockMax) blockMax = ax;
      if (ax > peak) peak = ax;
    }
    return end < len ? out.slice(0, end) : out;
  };
}
