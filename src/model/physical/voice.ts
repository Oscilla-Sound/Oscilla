/**
 * Singing voice as a physical model (v3): a geometric (kinematic) glottis whose two fold edges move on a prescribed
 * phase, a glottal flow solved every sample against the pressures of a subglottal tube (trachea) below and a
 * Kelly–Lochbaum vocal tract above (with yielding walls, a nasal side branch, lip and nostril radiation), and a
 * turbulence noise source driven by that flow. Shared by female_voice (and a later male_voice: everything that
 * differs is in VoiceCfg).
 *
 * Design values; sources:
 *  - v2 (self-oscillating two-mass folds) was judged "robotic" on open vowels. Measuring it showed (1) formant bandwidths
 *    about half a human's (closed glottis, lip radiation included: B1 38–59 Hz, B2 44–82 Hz, B3·B4 of o·u 31–68 Hz;
 *    human females are 70–100 Hz even without radiation loss — Hanna, Smith & Wolfe, JASA 139(5), 2016, 2924–2936,
 *    Table II), (2) no breath noise in the F2–F3 band (voiced ÷ aspiration 29–45 dB at 1–3 kHz), and (3) a timbre that
 *    barely changed with dynamics (F3 +8 dB per F1 +10 dB; Fant 1995 has +16 dB). So the source and tract were rebuilt.
 *  - Glottis: Titze's geometric model (JASA 75(2), 1984, 570–580) extended as in Birkholz, Drechsel & Stone (Interspeech
 *    2019, 3765–3769). Lateral displacement of the lower/upper fold edges x_i(y,t) = x_rest,i·(1 − y/L) +
 *    x_max·sin(πy/L)·sin β_i(t); the upper edge lags in phase by φ. β is made by bending the phase piecewise-linearly with
 *    skew s (slow opening, fast closing), and double pulsing can reduce the amplitude by d once every two periods. Area
 *    A_i = 2∫max(x_i,0)dy + A_chink, A_chink = 2·x_rest,1·(posterior gap length). Length L = L0·(f0/f_nat)^γ (Birkholz
 *    2019 has γ = 1; over the wide range of singing the length cannot stretch that much, so γ and the range are reduced
 *    design values), thickness T = T0·L0/L, amplitude x_max = c·x_rel·√P_trans·L0/L
 *    (1 mm at 800 Pa, L = L0, x_rel = 1 — Birkholz 2019). Pitch is exact because it is set by integrating the phase (v2's
 *    per-vowel correction table and "ear" were removed).
 *  - Glottal flow: lower pressure p_sub = 2·f_s − Z_s·U, upper pressure p_sup = 2·b + Z_1·U (wave variables), their
 *    difference = (ρ/2)(U/a)² (Bernoulli, the jet separates at the exit) + 12μ·T·L²·U/a³ (viscous, in the form of
 *    Ishizaka & Flanagan 1972) + (ρT/a)·dU/dt (inertia of the air in the glottis). a = min(A1, A2). A quadratic in U is
 *    solved every internal sample → source–tract interaction (inertance skews the flow pulse and makes ripples around
 *    F1) comes in as is (Titze, JASA 123(5), 2008, 2733–2749 — volume/page to be verified).
 *  - Dynamics = fold adduction and lung pressure: soft singing spreads the folds (large x_rest → a permanently open
 *    triangular gap, long open phase, breathy), loud singing presses them (x_rest below 0 → long closed phase, fast
 *    closing, large skew s). The target is Fant's (STL-QPSR 36(2–3), 1995, 119–156) Rd = (U0/Ee)(F0/110): soft ≈ 1.6–2.0,
 *    normal ≈ 1.0–1.3, loud ≈ 0.5–0.7 (the assignment of values is an estimate).
 *    In Birkholz 2019's listening test the most natural female voice was x_rest = 0.6 mm, φ = 50°, s = 0.2, d = 0.05.
 *  - Aspiration: when Re = 2ρ|U|/(μL) exceeds Re_c, p_n ∝ (Re² − Re_c²)·noise (Flanagan-type turbulence source). It is
 *    injected as a pressure source (dipole) at the junction just above the glottis — a source inside the tract, not a
 *    noise layer mixed into the output. It follows the flow, so it is strong only in the open phase (pitch-synchronous
 *    noise: Hermes 1991, Klatt & Klatt 1990 — pages to be verified). The spectrum of turbulence noise itself falls above
 *    a few kHz, so it is made with a 2-pole lowpass (cutoff frequency a design value).
 *  - Vocal tract: Kelly–Lochbaum tube, internal sample rate 2 × 44.1 kHz → sections of 3.97 mm. Loss per section is
 *    1 − (α0 + α1/√A), a design value fitted to measured female bandwidths (Hanna 2016: R1–R4 70–95 Hz without glottal
 *    closure or radiation, 75–90 Hz during phonation).
 *    The walls yield: at each junction a mass per unit area of 15 kg/m², stiffness 2.1×10⁵ Pa/m (wall resonance ≈ 19 Hz),
 *    resistance 1×10⁴ Pa·s/m — Hanna 2016 Table III female values (L_t 1.4×10³ kg/m⁴, S 0.010 m², k_t 2.1 kN/m,
 *    b 1.0 MPa·s/m³) converted to unit area.
 *    Wall area is circumference (taken as a circle, estimate) × section length. The lip and nostril ends are reflection
 *    filters from the bilinear transform of the radiation impedance of a piston in an infinite baffle (Flanagan 1972's
 *    parallel R–L approximation); radiated pressure ∝ d/dt (lip and nostril volume velocity).
 *  - Below the glottis: the trachea and bronchi are modelled as tubes (area and length estimated, aiming at a first
 *    resonance ≈ 600–700 Hz — female subglottal resonance values to be verified). The lung end is a large space with lung
 *    pressure Ps: reflection r_l (negative, lossy, design value) and an incident wave such that the DC pressure is Ps.
 *    When the glottis opens this damps F1 more and adds the subglottal resonances.
 *  - Nose: a 3-way junction at the velum. Closed for vowels; for "m" (humming) it opens and the lips close.
 *  - Fluctuation (not output noise, but on fold phase/amplitude and lung pressure): pitch flutter is Klatt & Klatt's
 *    (JASA 87(2), 1990, 820–857) Δf0 = (FL/50)(F0/100)[sin(2π·12.7t) + sin(2π·7.1t) + sin(2π·4.7t)] Hz (random phase
 *    per note); per-period pitch (jitter) and amplitude (shimmer) variation is kept small (Klatt & Klatt: normal
 *    sustained-vowel jitter 0.5–1 %; increasing random jitter makes the voice rough). Slow drift of lung pressure.
 *  - Vowel area functions and formant fitting are in instruments/voice_phys.ts. On high notes the jaw opens (log area
 *    mixed toward the "open" shape) to keep F1 above f0, and if that is not enough the larynx rises to shorten the tube
 *    (soprano R1 tuning: Joliveau, Smith & Wolfe, Nature 427, 2004, 116 — to be verified).
 *  - Onsets and connections: a separately sung note starts as lung pressure rises (gently over 60 ms; accent/marcato
 *    press the folds together in 12 ms for a firm start). A note connected legato starts already vibrating from 60 ms
 *    before, glides from the previous pitch over 50 ms, and the vowel's area function changes over 80 ms. At the end
 *    lung pressure falls and the folds spread (design values).
 *  - v4 (listening: "tearing", "clicks" in legato): above 5 kHz it was mostly aspiration (2-pole noise + radiation
 *    +6 dB/oct → falling only at −6 dB/oct). The number of poles of the noise spectrum was made configurable (female:
 *    3 poles at 2.5 kHz), and the fold cover was made to meet softly: edge opening x becomes (x + w)²/(4w) for |x| < w
 *    (w 0.25 mm, design value) → closure is rounded and the treble drops (same direction as the return phase Ta of the
 *    LF model). Connected legato notes are grouped by the renderer into one phrase (NoteInfo.segs) and sung by one voice:
 *    the vowel changes over vowelGlide centred on the note change, and larynx height is set once from the phrase's
 *    highest note.
 *  - v7 (listening: "sizzle" in soft notes, a faint dissonance even with everything turned off): picking the narrower of
 *    the two edges with min() put a kink in the area every time the edges swapped, creating harmonics above the internal
 *    Nyquist (44.1 kHz) that folded down to 88.2 kHz − k·f0 (at A4: 1080·2840·6360 Hz, −72 dB). Vibrato and jitter swept
 *    these folded tones in the opposite direction, tens of times faster, which became the sizzle. Soft minimum
 *    (A1^−p + A2^−p)^(−1/p), p = 8 (design value) → folded components −58 → −115 dB.
 *  - v9: the velum opening is the first section of the nasal tube (area = velum opening). Before, the equations switched
 *    between a 3-way junction when open and a closed end at 0, so every vowel change involving "m" made a "tick".
 *  - Downsampling from the internal rate to 44.1 kHz: half-band FIR (Kaiser, 95 taps, for resampling, not a tone
 *    filter). DC blocker only.
 */
import type { NoteInfo, PhysIO, PhysicalVoice } from "../types.js";

const TAU = 2 * Math.PI;
const RHO = 1.15; // kg/m³
const C = 350; // m/s (warm, humid air)
const MU = 1.85e-5; // Pa·s

export interface GlottisCfg {
  /** fold length L0 (m), thickness T0 (m) at the natural pitch fNat (Hz) */
  L0: number;
  T0: number;
  fNat: number;
  /** L = L0 · (f0/fNat)^lenExp, clamped to [lenMin, lenMax] · L0 */
  lenExp: number;
  lenMin: number;
  lenMax: number;
  /** phase lag of the upper edge behind the lower edge, degrees */
  phase: number;
  /** oscillation amplitude (m) at 800 Pa transglottal, L = L0, x_rel = 1 */
  xmax800: number;
  /** above fHigh the amplitude shrinks: × (fHigh/f0)^relExp (stiffer, thinner folds on high notes) */
  fHigh: number;
  relExp: number;
  /** posterior chink length (m): A_chink = 2 · x_rest,1 · chinkLen (Birkholz 2019) */
  chinkLen: number;
  /** soft contact (m): the soft fold covers meet gradually — an edge's opening x becomes (x + w)²/(4w) for |x| < w */
  contact: number;
  /** exponent p of the smooth minimum of the two edge areas, (A1^−p + A2^−p)^(−1/p) (≤ 9 % under min() at p = 8) */
  softMin: number;
}

/** values at h = 0 (soft), 0.5, 1 (loud); interpolated piecewise-linearly */
export interface EffortCfg {
  /** lung pressure, Pa (× (f0/fRef)^psExp) */
  ps: number[];
  /** rest displacement of the lower / upper edge at the vocal processes, m (negative = pressed together) */
  xRest1: number[];
  xRest2: number[];
  /** skewness s of the area pulse (−1..1) */
  skew: number[];
  /** amplitude factor x_rel */
  xRel: number[];
  /** degree of double pulsing d (0..1) */
  dPulse: number[];
}

export interface Wobble {
  /** Klatt flutter FL, percent */
  flutter: number;
  /** cycle-to-cycle period variation (rms share) and amplitude variation (rms share) */
  jitter: number;
  shimmer: number;
  /** lung pressure: slow wander (rms share, bandwidth Hz) */
  psDrift: number;
  psDriftHz: number;
}

export interface WallCfg {
  /** per unit wall area: mass kg/m², stiffness Pa/m, resistance Pa·s/m */
  m: number;
  k: number;
  r: number;
}

export interface VoiceCfg {
  glottis: GlottisCfg;
  effort: EffortCfg;
  psExp: number;
  fRef: number;
  /** extra rest displacement (m, both edges) at breath add-on 1 */
  breathRest: number;
  /** turbulence: critical Reynolds number, gain, noise low-pass (Hz) and its order, junction above the glottis where it enters */
  reC: number;
  noise: number;
  noiseHz: number;
  noisePoles: number;
  noiseAt: number;
  /** vocal tract: sections (each c/fs_int long), velum junction section, losses 1 − (loss0 + loss1/√(A/cm²)) */
  tractN: number;
  velum: number;
  loss0: number;
  loss1: number;
  walls: WallCfg;
  nasal: number[];
  nostril: number;
  /** velum port area for hum, m² */
  velumOpen: number;
  /** subglottal tube areas (cm², lungs → glottis), lung-end reflection */
  sub: number[];
  lungRefl: number;
  /** area functions, cm², glottis → lips, length tractN; "m" is the hum shape (lips closed) */
  vowels: Record<string, number[]>;
  /** formant tuning: the open-jaw shape (cm²), the blend grid toward it, and the F1 (Hz) each vowel reaches there */
  open: number[];
  jawJ: number[];
  jawF1: Record<string, number[]>;
  /** F1 kept above f0 × this when it would fall below */
  tuneRatio: number;
  jawMax: number;
  /** most sections the larynx may rise (each c/fs_int) */
  raiseMax: number;
  /** sections the tract is shorter for this voice at every pitch (a smaller, younger-sounding singer) */
  shorten: number;
  wobble: Wobble;
  /** onsets: Ps rise time (s) soft / firm, release time (s), vowel glide time (s), legato pitch glide (s) */
  rise: [number, number];
  release: number;
  vowelGlide: number;
  slurGlide: number;
}

/** jaw opening: widens the front of the tract (from the middle to the lips), J = relative widening at the lips */
export function jawShape(area: number[], J: number): number[] {
  const n = area.length;
  return area.map((a, k) => {
    const x = k / (n - 1);
    const w = x < 0.45 ? 0 : Math.pow((x - 0.45) / 0.55, 1.5);
    return a * (1 + J * w);
  });
}

/** lip / nostril radiation reflection (pressure wave), piston in a baffle: R(s) = (s·l(r−1) − r)/(s·l(r+1) + r) */
function radCoef(areaM2: number, fs: number): [number, number, number] {
  const a = Math.sqrt(Math.max(1e-8, areaM2) / Math.PI);
  const r = 128 / (9 * Math.PI * Math.PI);
  const l = (8 * a) / (3 * Math.PI * C);
  const K = 2 * fs;
  const b0 = l * (r - 1) * K - r;
  const b1 = -l * (r - 1) * K - r;
  const a0 = l * (r + 1) * K + r;
  const a1 = -l * (r + 1) * K + r;
  return [b0 / a0, b1 / a0, a1 / a0];
}

/** half-band low-pass for 2:1 decimation (windowed sinc, 95 taps, Kaiser β = 9: flat to 20 kHz, −40 dB at 24 kHz,
 *  −90 dB from 26 kHz, so nothing above the output Nyquist folds back as inharmonic tones) */
const HB = (() => {
  const n = 95;
  const beta = 9;
  const i0 = (x: number) => {
    let s = 1;
    let t = 1;
    for (let k = 1; k < 40; k++) {
      t *= (x / (2 * k)) ** 2;
      s += t;
    }
    return s;
  };
  const h = new Float64Array(n);
  let s = 0;
  for (let i = 0; i < n; i++) {
    const t = i - (n - 1) / 2;
    const sinc = t === 0 ? 0.5 : Math.sin((Math.PI * t) / 2) / (Math.PI * t);
    const r = (2 * i) / (n - 1) - 1;
    h[i] = sinc * (i0(beta * Math.sqrt(Math.max(0, 1 - r * r))) / i0(beta));
    s += h[i];
  }
  for (let i = 0; i < n; i++) h[i] /= s;
  return h;
})();
/** the taps that are not zero (every other tap of a half-band filter is zero) */
const HB_NZ = Array.from(HB.keys()).filter((k) => Math.abs(HB[k]) > 1e-12);

const lossOf = (c: { loss0: number; loss1: number }, aM2: number) => 1 - (c.loss0 + c.loss1 / Math.sqrt(aM2 * 1e4));

/**
 * The supraglottal tract as a waveguide (oral + nasal), stepped one internal sample at a time. Pressure waves:
 * p = F + B, U = (F − B)·A/(ρc). Each oral junction has a yielding-wall shunt (mass–spring–damper per unit area).
 */
class Tract {
  N: number;
  F: Float64Array; // right-going wave arriving at the right end of each section
  B: Float64Array; // left-going wave arriving at the left end
  Lf: Float64Array;
  Lb: Float64Array;
  A: Float64Array; // areas, m²
  Y: Float64Array; // admittances A/(ρc)
  g: Float64Array; // per-section loss
  Sw: Float64Array; // wall area at each junction, m²
  wv: Float64Array; // wall velocity
  wx: Float64Array; // wall displacement
  wa: number; // wall update constants
  wb: number;
  wk: number;
  Nn: number;
  Fn: Float64Array;
  Bn: Float64Array;
  Lfn: Float64Array;
  Lbn: Float64Array;
  An: Float64Array;
  gn: Float64Array;
  av = 0; // velum port area
  kv: number;
  rl: [number, number, number] = [0, 0, 0];
  rn: [number, number, number];
  zl = 0; // radiation filter states
  zn = 0;
  uL1 = 0;
  uN1 = 0;
  /** analysis only: lips as an ideal open end (−1, no radiation loss) or a rigid wall (+1) */
  lipMode: "rad" | "open" | "closed" = "rad";
  walls: boolean;
  nasalLive = false;
  constructor(N: number, kv: number, private c: VoiceCfg, fs: number, walls = true) {
    this.N = N;
    this.kv = kv;
    this.fs = fs;
    this.walls = walls;
    this.F = new Float64Array(N);
    this.B = new Float64Array(N);
    this.Lf = new Float64Array(N);
    this.Lb = new Float64Array(N);
    this.A = new Float64Array(N).fill(3e-4);
    this.Y = new Float64Array(N);
    this.g = new Float64Array(N).fill(1);
    this.Sw = new Float64Array(N);
    this.wv = new Float64Array(N);
    this.wx = new Float64Array(N);
    const dt = 1 / fs;
    const w = c.walls;
    // semi-implicit Euler: v' = (p − k x − r v)/m → v_new = (v + dt/m (p − k x)) / (1 + dt r/m)
    this.wa = 1 / (1 + (dt * w.r) / w.m);
    this.wb = (dt / w.m) * this.wa;
    this.wk = w.k;
    // nasal tube: section 0 is the velopharyngeal port (its area = the velum opening, 0 when closed), then the nose
    this.Nn = c.nasal.length + 1;
    this.Fn = new Float64Array(this.Nn);
    this.Bn = new Float64Array(this.Nn);
    this.Lfn = new Float64Array(this.Nn);
    this.Lbn = new Float64Array(this.Nn);
    this.An = Float64Array.from([0, ...c.nasal], (a) => a * 1e-4);
    this.gn = Float64Array.from(this.An, (a) => Math.max(0, lossOf(c, Math.max(a, 1e-6))));
    this.rn = radCoef(c.nostril * 1e-4, fs);
  }
  fs: number;
  /** set areas (cm²) and velum port (m²) */
  shape(cm2: ArrayLike<number>, velum: number) {
    const dx = C / this.fs;
    for (let k = 0; k < this.N; k++) {
      const a = Math.max(0.005, cm2[k]) * 1e-4;
      this.A[k] = a;
      this.Y[k] = a / (RHO * C);
      this.g[k] = lossOf(this.c, a);
    }
    if (this.walls)
      for (let k = 0; k < this.N - 1; k++) this.Sw[k] = dx * (Math.sqrt(Math.PI * this.A[k]) + Math.sqrt(Math.PI * this.A[k + 1]));
    this.av = velum;
    // the port is a short tube of the opening's area: as it closes, the wave into the nose fades to nothing and the
    // nose behind it sees a closed end — no switch between a three-way and a two-way junction (that clicked, v8)
    this.An[0] = velum;
    this.gn[0] = velum > 0 ? Math.max(0, Math.min(1, lossOf(this.c, Math.max(velum, 1e-6)))) : 1;
    this.rl = radCoef(this.A[this.N - 1], this.fs);
  }
  /** the incoming (left-going) wave at the glottal end */
  get bIn() {
    return this.B[0];
  }
  /**
   * one step: the glottis launches `f0` into section 0; a pressure source `pn` (turbulence) sits at junction `at`
   * (between sections at and at+1, as a dipole: +pn/2 forward, −pn/2 backward). Returns the radiated sample
   * (d/dt of lip + nostril flow).
   */
  step(f0: number, pn: number, at: number): number {
    const N = this.N;
    const F = this.F;
    const B = this.B;
    const Y = this.Y;
    const Lf = this.Lf;
    const Lb = this.Lb;
    const dt = 1 / this.fs;
    Lf[0] = f0;
    for (let k = 0; k < N - 1; k++) {
      {
        // junction with the wall shunt: Y_k(2F − p) + Y_k+1(2B − p) [+ Y_n(2B_n − p) at the velum] = S_w · v_wall(p)
        const vel = k === this.kv - 1;
        const Yn = vel ? this.av / (RHO * C) : 0;
        const inN = vel ? Yn * this.Bn[0] : 0;
        let p: number;
        if (this.walls) {
          const v0 = this.wa * (this.wv[k] - (dt / this.c.walls.m) * this.wk * this.wx[k]);
          const S = this.Sw[k];
          p = (2 * (Y[k] * F[k] + Y[k + 1] * B[k + 1] + inN) - S * v0) / (Y[k] + Y[k + 1] + Yn + S * this.wb);
          const v = v0 + this.wb * p;
          this.wv[k] = v;
          this.wx[k] += v * dt;
        } else p = (2 * (Y[k] * F[k] + Y[k + 1] * B[k + 1] + inN)) / (Y[k] + Y[k + 1] + Yn);
        Lf[k + 1] = p - B[k + 1];
        Lb[k] = p - F[k];
        if (vel) this.Lfn[0] = p - this.Bn[0];
      }
      if (k === at && pn !== 0) {
        Lf[k + 1] += 0.5 * pn;
        Lb[k] -= 0.5 * pn;
      }
    }
    // lips
    const fl = F[N - 1];
    let bl: number;
    if (this.lipMode === "rad") {
      const [b0, b1, a1] = this.rl;
      bl = b0 * fl + this.zl;
      this.zl = b1 * fl - a1 * bl;
    } else bl = this.lipMode === "open" ? -fl : fl;
    Lb[N - 1] = bl;
    const uL = ((fl - bl) * this.A[N - 1]) / (RHO * C);
    // nose
    let uN = 0;
    if (this.av > 0 || this.nasalLive) {
      const Nn = this.Nn;
      const Fn = this.Fn;
      const Bn = this.Bn;
      const An = this.An;
      for (let k = 0; k < Nn - 1; k++) {
        const r = (An[k] - An[k + 1]) / (An[k] + An[k + 1]);
        this.Lfn[k + 1] = (1 + r) * Fn[k] - r * Bn[k + 1];
        this.Lbn[k] = r * Fn[k] + (1 - r) * Bn[k + 1];
      }
      const fn = Fn[Nn - 1];
      const [c0, c1, d1] = this.rn;
      const bn = c0 * fn + this.zn;
      this.zn = c1 * fn - d1 * bn;
      this.Lbn[Nn - 1] = bn;
      uN = ((fn - bn) * An[Nn - 1]) / (RHO * C);
      let e = 0;
      for (let k = 0; k < Nn; k++) {
        Fn[k] = this.gn[k] * this.Lfn[k];
        Bn[k] = this.gn[k] * this.Lbn[k];
        e += An[k] * (Fn[k] * Fn[k] + Bn[k] * Bn[k]); // acoustic energy (∝ area · p²): the closed port holds none
      }
      this.nasalLive = e > 1e-16;
    }
    // delays (one sample per section) with losses
    const g = this.g;
    for (let k = 0; k < N; k++) {
      F[k] = g[k] * Lf[k];
      B[k] = g[k] * Lb[k];
    }
    const y = uL - this.uL1 + (uN - this.uN1);
    this.uL1 = uL;
    this.uN1 = uN;
    return y;
  }
}

/** the subglottal tube (lungs → glottis): F = upward wave arriving at the glottal end of each section */
class Sub {
  N: number;
  F: Float64Array;
  B: Float64Array;
  Lf: Float64Array;
  Lb: Float64Array;
  A: Float64Array;
  g: Float64Array;
  constructor(cm2: number[], private c: VoiceCfg, private rl: number) {
    const N = cm2.length;
    this.N = N;
    this.F = new Float64Array(N);
    this.B = new Float64Array(N);
    this.Lf = new Float64Array(N);
    this.Lb = new Float64Array(N);
    this.A = Float64Array.from(cm2, (a) => a * 1e-4);
    this.g = Float64Array.from(this.A, (a) => lossOf(c, a));
  }
  /** the upward wave arriving at the glottis */
  get fIn() {
    return this.F[this.N - 1];
  }
  /** one step: the lungs hold pressure ps (DC at the lung end = ps), the glottis sends `bTop` down into the top section */
  step(ps: number, bTop: number) {
    const { N, F, B, Lf, Lb, A, g } = this;
    // lung end: F0 = ps(1 − r)/2 + r·B0 → the DC pressure there is ps (a large chamber), acoustic reflection r
    Lf[0] = 0.5 * ps * (1 - this.rl) + this.rl * B[0];
    for (let k = 0; k < N - 1; k++) {
      const r = (A[k] - A[k + 1]) / (A[k] + A[k + 1]);
      Lf[k + 1] = (1 + r) * F[k] - r * B[k + 1];
      Lb[k] = r * F[k] + (1 - r) * B[k + 1];
    }
    Lb[N - 1] = bTop;
    for (let k = 0; k < N; k++) {
      F[k] = g[k] * Lf[k];
      B[k] = g[k] * Lb[k];
    }
  }
}

/**
 * impulse response of a tract shape (glottis closed), internal rate: for fitting / checking formants.
 * lips: "rad" (radiation, the normal case), "open" (ideal open end, no radiation loss), "closed".
 * Returns the radiated pressure (d/dt lip + nostril flow), or the lip flow itself when lips = "open".
 */
export function tractResponse(c: VoiceCfg, cm2: number[], velum: number, n: number, fs: number, lips: "rad" | "open" = "rad", walls = true): Float64Array {
  const t = new Tract(cm2.length, c.velum, c, fs, walls);
  t.shape(cm2, velum);
  t.lipMode = lips;
  const out = new Float64Array(n);
  let acc = 0;
  for (let i = 0; i < n; i++) {
    // closed glottis: the incoming wave reflects fully (+1); a unit flow impulse at i = 0
    const f0 = t.bIn + (i === 0 ? (RHO * C) / t.A[0] : 0);
    const y = t.step(f0, 0, -1);
    acc += y;
    out[i] = lips === "open" ? acc : y;
  }
  return out;
}

/** internal signals for analysis (not used when rendering) */
export interface VoiceProbe {
  U: number[];
  pn: number[];
  a: number[];
  ps: number[];
}

const VOWELS = ["a", "e", "i", "o", "u", "m"];
const lerp3 = (v: number[], h: number) => (h < 0.5 ? v[0] + (v[1] - v[0]) * (h / 0.5) : v[1] + (v[2] - v[1]) * ((h - 0.5) / 0.5));

/** piecewise-linear phase warp over two cycles (Birkholz 2019, Fig. 3): s > 0 = slow opening, fast closing */
function warp(a: number, s: number): number {
  const q = 0.5 * Math.PI * s;
  const P = Math.PI;
  const xa = [0, 0.5 * P + q, 1.5 * P - q, 2.5 * P + q, 3.5 * P - q, 4 * P];
  const xb = [0, 0.5 * P, 1.5 * P, 2.5 * P, 3.5 * P, 4 * P];
  for (let k = 1; k < 6; k++) if (a <= xa[k]) return xb[k - 1] + ((a - xa[k - 1]) * (xb[k] - xb[k - 1])) / (xa[k] - xa[k - 1]);
  return a;
}

export function voiceVoice(c: VoiceCfg, probe?: VoiceProbe): PhysicalVoice {
  const gl = c.glottis;
  const NY = 16;
  const SY = Float64Array.from({ length: NY }, (_, j) => Math.sin((Math.PI * (j + 0.5)) / NY));
  const YL = Float64Array.from({ length: NY }, (_, j) => 1 - (j + 0.5) / NY);
  return (n: NoteInfo, io: PhysIO): Float32Array => {
    const OS = 2;
    const sr = io.sr;
    const fs = sr * OS;
    const dt = 1 / fs;
    const ad = n.addons ?? {};
    const art = n.articulation;
    const rng = io.rng;
    const vowel = n.vowel && VOWELS.includes(n.vowel) ? n.vowel : "a";
    const prevVowel = n.prevVowel && VOWELS.includes(n.prevVowel) ? n.prevVowel : vowel;
    const slur = io.slurred;
    const breath = ad["voice.breath"] ?? 0;
    const hOf = (t: number) => (n.hAt ? n.hAt(t) : n.h);
    const firm = art === "accent" || art === "marcato" ? 1 : 0;

    // ---- length
    const relS = c.release;
    const pre = slur ? 0.06 : 0; // legato: the folds are already vibrating (warm start, not heard)
    const len = Math.ceil((n.dur + relS + 0.06) * sr);
    const out = new Float32Array(len);

    // ---- tract
    // larynx height: for notes whose F1 the open jaw can't keep above f0, the larynx rises and the tract shortens
    // (set once per note; whole sections of c/fs each)
    const F1open = Math.max(...Object.keys(c.jawF1).filter((v) => v !== "m").map((v) => c.jawF1[v][c.jawF1[v].length - 1]));
    // a sung phrase: the notes' vowels in time (each changes over vowelGlide, centred on the note change) and the
    // larynx set once for the phrase's highest note (the tube can't change length mid-phrase without a click)
    const segs = n.segs && n.segs.length > 1 ? n.segs.map((s) => ({ t: s.t, v: s.vowel && VOWELS.includes(s.vowel) ? s.vowel : vowel, f0: 440 * Math.pow(2, (s.midi - 69) / 12) })) : null;
    const topF0 = segs ? Math.max(...segs.filter((s) => s.v !== "m").map((s) => s.f0), 0) : vowel === "m" ? 0 : n.f0;
    const wantTop = topF0 * c.tuneRatio;
    const raise = topF0 === 0 ? c.shorten : Math.max(c.shorten, Math.min(c.raiseMax, Math.ceil(c.tractN * (1 - F1open / wantTop))));
    const Nt = c.tractN - raise;
    const lenK = c.tractN / Nt; // formants scale up as the tract shortens
    const rsCache = new Map<number[], number[]>();
    const rs = (a: number[]) => {
      if (raise === 0) return a;
      let r = rsCache.get(a);
      if (!r) {
        r = Array.from({ length: Nt }, (_, k) => {
          const x = (k * (a.length - 1)) / (Nt - 1);
          const i0 = Math.floor(x);
          const i1 = Math.min(a.length - 1, i0 + 1);
          return a[i0] + (x - i0) * (a[i1] - a[i0]);
        });
        rsCache.set(a, r);
      }
      return r;
    };
    const open = rs(c.open);
    const tr = new Tract(Nt, Math.round(c.velum / lenK), c, fs);
    const shapeAt = (v: string, f0: number) => {
      const base = rs(c.vowels[v]);
      if (v === "m") return base;
      // formant tuning: open the jaw so F1 stays above f0·tuneRatio
      const want = f0 * c.tuneRatio;
      const F1s = c.jawF1[v].map((f) => f * lenK);
      let J = 0;
      if (want > F1s[0]) {
        J = c.jawJ[c.jawJ.length - 1];
        for (let k = 1; k < F1s.length; k++) {
          if (F1s[k] >= want) {
            const u = (want - F1s[k - 1]) / (F1s[k] - F1s[k - 1]);
            J = c.jawJ[k - 1] + u * (c.jawJ[k] - c.jawJ[k - 1]);
            break;
          }
        }
        J = Math.min(c.jawMax, J);
      }
      if (J <= 0) return base;
      // vowel modification: jaw drop (and the tongue with it) moves the tract toward the open shape, in log-area
      return base.map((a, k) => Math.exp((1 - J) * Math.log(a) + J * Math.log(open[k])));
    };
    const cur = new Float64Array(Nt);
    // the vowel at time t: [from, to, weight of `to`]. Glide from the previous vowel (legato): 0 → 1 over vowelGlide
    const vowelAt = (t: number): [string, string, number] => {
      let v0 = prevVowel;
      let v1 = vowel;
      let w = slur && prevVowel !== vowel ? Math.min(1, Math.max(0, (t + pre) / c.vowelGlide)) : 1;
      if (segs) {
        const half = c.vowelGlide / 2;
        let k = 0;
        while (k + 1 < segs.length && t >= segs[k + 1].t - half) k++;
        if (k > 0) {
          v0 = segs[k - 1].v;
          v1 = segs[k].v;
          w = v0 === v1 ? 1 : Math.min(1, (t - (segs[k].t - half)) / c.vowelGlide);
        }
      }
      return [v0, v1, 0.5 - 0.5 * Math.cos(Math.PI * w)];
    };
    let lastShapeF0 = -1;
    let lastShapeKey = "";
    const setShape = (t: number, f0: number) => {
      const [v0, v1, ws] = vowelAt(t);
      const key = ws < 1 ? `${v0}${v1}${ws}` : v1;
      // the shape only changes when the glide moves or f0 moves enough to change the jaw (cheap path otherwise)
      if (key === lastShapeKey && Math.abs(f0 - lastShapeF0) < 0.002 * f0) return;
      lastShapeKey = key;
      lastShapeF0 = f0;
      const s1 = shapeAt(v1, f0);
      const s0 = ws < 1 ? shapeAt(v0, f0) : s1;
      for (let k = 0; k < Nt; k++) cur[k] = Math.exp((1 - ws) * Math.log(s0[k]) + ws * Math.log(s1[k]));
      const vn = (v1 === "m" ? ws : 0) + (v0 === "m" ? 1 - ws : 0);
      curV = vn * c.velumOpen;
      shapeMoved = true;
    };
    // the tract moves toward each block's shape every 2 internal samples (a 32-sample staircase rang at fs/32 and
    // its harmonics — an 11 kHz whistle during vowel changes; steps every 2 samples sit at 44.1 kHz, which the
    // decimator removes)
    let curV = 0;
    let shapeMoved = false;
    const shFrom = new Float64Array(Nt);
    const shTo = new Float64Array(Nt);
    const shNow = new Float64Array(Nt);
    let vFrom = 0;
    let vTo = 0;
    let shapeLive = false;

    // ---- subglottal tube
    const sub = new Sub(c.sub, c, c.lungRefl);
    const Zs = (RHO * C) / sub.A[sub.N - 1];

    // ---- glottis: phase, physiological unsteadiness
    const wb = c.wobble;
    const gauss = () => (rng() + rng() + rng() + rng() - 2) * Math.sqrt(3);
    const blockN = 32;
    const wander = (hz: number, rmsV: number) => {
      if (!(rmsV > 0)) return () => 0;
      const a = 1 - Math.exp((-TAU * hz * blockN) / fs);
      const k = rmsV * Math.sqrt((2 - a) / a);
      let y = rmsV * gauss();
      return () => (y += a * (k * gauss() - y));
    };
    const psDrift = wander(wb.psDriftHz, wb.psDrift);
    // Klatt & Klatt (1990) flutter: three slow sines, random phases per note
    const fph = [rng(), rng(), rng()].map((v) => v * TAU);
    const flutK = wb.flutter / 50 / 100; // Δf0/f0 per sine
    const flutter = (t: number) =>
      1 + flutK * (Math.sin(TAU * 12.7 * t + fph[0]) + Math.sin(TAU * 7.1 * t + fph[1]) + Math.sin(TAU * 4.7 * t + fph[2]));

    // legato: start at the previous pitch and move quickly to the new one
    // (not when the score already glides there: then f0At starts at the old pitch itself)
    const scoreGlides = Math.abs(Math.log2(io.f0At(0) / n.f0)) > 0.02;
    const fPrev = slur && !scoreGlides && n.prevMidi !== undefined ? 440 * Math.pow(2, (n.prevMidi - 69) / 12) : 0;
    const f0At = (t: number) => {
      const f = io.f0At(Math.max(0, t));
      if (fPrev > 0 && t < c.slurGlide) {
        const u = Math.max(0, t / c.slurGlide);
        const w = 0.5 - 0.5 * Math.cos(Math.PI * u);
        return Math.exp((1 - w) * Math.log(fPrev * (f / n.f0)) + w * Math.log(f));
      }
      return f;
    };

    // control values (updated every block)
    let f0c = n.f0;
    let Ps = 0;
    let xr1 = 0;
    let xr2 = 0;
    let skew = 0;
    let xrel = 1;
    let dpul = 0;
    let L = gl.L0;
    let T = gl.T0;
    let chink = 0;
    const setFolds = (t: number) => {
      const f0 = f0At(t);
      const h = Math.min(1, Math.max(0, hOf(Math.max(0, t))));
      f0c = f0 * flutter(t);
      const ha = Math.max(h, firm); // adduction: accents press the folds together like a loud note
      const ps = lerp3(c.effort.ps, h) * Math.pow(f0 / c.fRef, c.psExp) * io.gainAt(Math.max(0, t));
      const rise = slur ? 1e-3 : c.rise[0] + (c.rise[1] - c.rise[0]) * Math.max(firm, h * 0.5);
      let env = Math.min(1, (t + pre) / rise);
      let abd = 0;
      if (t > n.dur) {
        const u = Math.min(1, (t - n.dur) / relS);
        env *= 1 - u;
        abd = 0.8e-3 * u; // releasing: the folds open (abduct) as the breath stops
      }
      Ps = ps * env * (1 + psDrift());
      xr1 = lerp3(c.effort.xRest1, ha) + c.breathRest * breath + abd;
      xr2 = lerp3(c.effort.xRest2, ha) + c.breathRest * breath + abd;
      skew = lerp3(c.effort.skew, ha);
      dpul = lerp3(c.effort.dPulse, h);
      const hi = f0 > gl.fHigh ? Math.pow(gl.fHigh / f0, gl.relExp) : 1;
      xrel = lerp3(c.effort.xRel, h) * hi;
      L = gl.L0 * Math.min(gl.lenMax, Math.max(gl.lenMin, Math.pow(f0 / gl.fNat, gl.lenExp)));
      T = (gl.T0 * gl.L0) / L;
      chink = 2 * Math.max(0, xr1) * gl.chinkLen;
    };

    // glottal area of one edge at warped phase β (two-cycle phase in [0, 4π))
    const edgeArea = (beta: number, xr: number, xmax: number, d: number) => {
      const dyn = d > 0 && beta > 1.5 * Math.PI && beta < 3.5 * Math.PI ? (1 - d / 2) * (Math.sin(beta) + 1) - 1 : Math.sin(beta);
      const xd = xmax * dyn;
      let s = 0;
      for (let j = 0; j < NY; j++) {
        const x = xr * YL[j] + xd * SY[j];
        if (x >= cw) s += x;
        else if (x > -cw) s += ((x + cw) * (x + cw)) / (4 * cw);
      }
      return (2 * s * L) / NY;
    };

    const cw = Math.max(1e-9, gl.contact);
    const eps = 2 * Math.PI * 1e-12;
    const phiLag = (gl.phase * Math.PI) / 180;
    const noiseA = 1 - Math.exp((-TAU * c.noiseHz) / fs);
    const nz = new Float64Array(Math.max(1, c.noisePoles));
    const reC2 = c.reC * c.reC;
    let alpha = 0; // lower-edge phase, two cycles [0, 4π)
    let cyc = 0;
    let jit = 1;
    // shimmer: each cycle draws a new amplitude, reached by moving across the cycle (a jump at the cycle start, while
    // the lagging upper edge is still open, stepped the glottal area — a click every cycle on soft, never-closing
    // notes: the v5 "sizzle")
    let shim0 = 1;
    let shim1 = 1;
    let pTrans = slur ? lerp3(c.effort.ps, n.h) : 0; // smoothed transglottal pressure (sets the amplitude)
    const aT = 1 - Math.exp((-TAU * 30) / fs);
    let U = 0;
    const dc = { x: 0, y: 0, r: Math.exp((-TAU * 20) / sr) };
    const hist = new Float64Array(HB.length);
    let hp = 0;
    const startI = -Math.round(pre * fs);
    const endI = len * OS;
    let peak = 0;
    // the fold controls (lung pressure, rest positions, length…) are computed once a block and moved linearly in
    // between: stepping them every 32 samples rang the subglottal tube at fs/32 and its harmonics (an 11 kHz "beep"
    // while the pressure rose at the onset — v4 fix)
    const g0 = new Float64Array(9);
    const g1 = new Float64Array(9);
    const pack = (g: Float64Array) => {
      g[0] = f0c; g[1] = Ps; g[2] = xr1; g[3] = xr2; g[4] = skew; g[5] = xrel; g[6] = L; g[7] = T; g[8] = chink;
    };
    setFolds(startI * dt);
    pack(g1);
    for (let i = startI; i < endI; i++) {
      const t = i * dt;
      const bi = (i - startI) % blockN;
      if (bi === 0) {
        g0.set(g1);
        setFolds(t + blockN * dt);
        pack(g1);
        shFrom.set(shTo);
        vFrom = vTo;
        shapeMoved = false;
        setShape(t + blockN * dt, f0At(t + blockN * dt));
        if (shapeMoved) {
          shTo.set(cur);
          vTo = curV;
        }
        if (i === startI) {
          // the first shape is there from the start
          shFrom.set(shTo);
          vFrom = vTo;
          tr.shape(shTo, vTo);
        }
        shapeLive = vFrom !== vTo || shFrom.some((a, k) => a !== shTo[k]);
      }
      if (shapeLive && (bi & 1) === 0) {
        const u = (bi + 2) / blockN;
        for (let k = 0; k < Nt; k++) shNow[k] = shFrom[k] + u * (shTo[k] - shFrom[k]);
        tr.shape(shNow, vFrom + u * (vTo - vFrom));
      }
      {
        const u = bi / blockN;
        f0c = g0[0] + u * (g1[0] - g0[0]);
        Ps = g0[1] + u * (g1[1] - g0[1]);
        xr1 = g0[2] + u * (g1[2] - g0[2]);
        xr2 = g0[3] + u * (g1[3] - g0[3]);
        skew = g0[4] + u * (g1[4] - g0[4]);
        xrel = g0[5] + u * (g1[5] - g0[5]);
        L = g0[6] + u * (g1[6] - g0[6]);
        T = g0[7] + u * (g1[7] - g0[7]);
        chink = g0[8] + u * (g1[8] - g0[8]);
      }
      // --- phase (exact pitch: the phase integrates f0); a new cycle draws new jitter / shimmer values
      alpha += TAU * f0c * jit * dt;
      if (alpha >= 4 * Math.PI) alpha -= 4 * Math.PI;
      const c2 = Math.floor(alpha / TAU);
      if (c2 !== cyc) {
        cyc = c2;
        jit = 1 + wb.jitter * gauss();
        shim0 = shim1;
        shim1 = 1 + wb.shimmer * gauss();
      }
      const xmax = gl.xmax800 * xrel * Math.sqrt(Math.max(0, pTrans) / 800) * (gl.L0 / L) * (shim0 + (shim1 - shim0) * (alpha / TAU - c2));
      let a2p = alpha - phiLag;
      if (a2p < 0) a2p += 4 * Math.PI;
      const A1 = edgeArea(warp(alpha, skew), xr1, xmax, dpul) + chink;
      const A2 = edgeArea(warp(a2p, skew), xr2, xmax, dpul) + chink;
      // the narrower edge sets the flow; a smooth minimum (p-norm) so the jet's separation point moves over
      // continuously when the edges swap (min() had a corner there twice a cycle: harmonics up to the internal
      // Nyquist that folded back as inharmonic tones — swept by vibrato and jitter into a "sizzle" on soft notes)
      const a = Math.pow(Math.pow(A1, -gl.softMin) + Math.pow(A2, -gl.softMin), -1 / gl.softMin);
      // --- glottal flow: 2f_s − 2b − (Z_s + Z_1)U = (ρ/2)U|U|/a² + R_v U + (ρT/a)(U − U_prev)/dt
      const Z1 = (RHO * C) / tr.A[0];
      const b = tr.bIn;
      const fsub = sub.fIn;
      const dP = 2 * fsub - 2 * b;
      if (a > eps) {
        const kq = RHO / (2 * a * a);
        const Rv = (12 * MU * T * L * L) / (a * a * a);
        const In = (RHO * T) / a / dt;
        const lin = Zs + Z1 + Rv + In;
        const R = dP + In * U;
        const s = Math.sqrt(lin * lin + 4 * kq * Math.abs(R));
        U = (Math.sign(R) * (s - lin)) / (2 * kq);
      } else U = 0;
      const pSup = 2 * b + Z1 * U;
      const pSub = 2 * fsub - Zs * U;
      pTrans += aT * (pSub - pSup - pTrans);
      // --- turbulence at the glottis (flow-driven: Reynolds number of the slit, hydraulic diameter 2a/L)
      const Re = (2 * RHO * Math.abs(U)) / (MU * L);
      let w = 2 * rng() - 1;
      for (let k = 0; k < nz.length; k++) w = nz[k] += noiseA * (w - nz[k]);
      const pn = Re > c.reC ? c.noise * (Re * Re - reC2) * 1e-6 * w : 0;
      // --- tubes
      sub.step(Ps, fsub - Zs * U);
      const y = tr.step(b + Z1 * U, pn, c.noiseAt);
      if (probe && i >= 0) {
        probe.U.push(U);
        probe.pn.push(pn);
        probe.a.push(a);
        probe.ps.push(pSub);
      }
      if (i < 0) continue;
      // decimate 2:1 through the half-band filter
      hist[hp] = y;
      hp = (hp + 1) % hist.length;
      if ((i & 1) === 1) {
        let s = 0;
        const H = hist.length;
        for (const k of HB_NZ) {
          const q = hp + k;
          s += HB[k] * hist[q >= H ? q - H : q];
        }
        const o = (i - 1) >> 1;
        const z = s - dc.x + dc.r * dc.y;
        dc.x = s;
        dc.y = z;
        if (o < len) out[o] = z;
        const az = Math.abs(z);
        if (az > peak) peak = az;
      }
    }
    if (!Number.isFinite(peak)) out.fill(0);
    return out;
  };
}
