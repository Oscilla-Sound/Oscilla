/**
 * The singer's vocal tract as a tube of short sections (Kelly–Lochbaum waveguide at 88.2 kHz, one section ≈ 3.97 mm).
 *  - The first sections are a narrow epilarynx tube of the singer, the same on every vowel (Titze & Story 1997).
 *  - Closed piriform side cavities branch off above it and give the dip at about 4–5 kHz (Dang & Honda 1997).
 *  - The nose is a side branch; the opening of the soft palate is its first section, so it opens without a click.
 *  - Soft walls (mass, spring, damping per area; order of magnitude of Hanna et al. 2016), losses in every section.
 *  - A consonant is a narrowing by lips, tongue tip or tongue back, each on its own; at the narrowest place the flow loses its
 *    energy in a jet, which hisses once it is fast enough (Stevens 1971).
 * Design values from the literature and by ear; no numbers measured from recordings, no filter after the model.
 */

export const C = 350; // m/s, warm humid air
export const RHO = 1.15; // kg/m³
export const MU = 1.85e-5; // Pa·s
/** opening (m²) at which a consonant's jet no longer matters */
export const OPEN_JET = 3e-4;
const WALL_RAD = 0.5;
const TAU = 2 * Math.PI;

/** Acoustic piston-in-baffle radiation reflection coefficients [b0, b1, a1] */
export function radCoef(areaM2: number, fs: number): [number, number, number] {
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

export const lossOf = (loss0: number, loss1: number, aM2: number): number => {
  const aCm2 = Math.max(0.01, aM2 * 1e4);
  return Math.max(0.5, Math.min(0.9999, 1 - (loss0 + loss1 / Math.sqrt(aCm2))));
};

/**
 * Critically-damped 2nd-order articulator:
 *   x'' = ω²(target - x) - 2ω x'
 * Unconditionally smooth (C¹ position, continuous velocity), zero overshoot, zero clicks.
 */
export class Articulator {
  x: number;
  v = 0;
  target: number;
  omega: number;
  constructor(initial: number, hz: number) {
    this.x = initial;
    this.target = initial;
    this.omega = TAU * hz;
  }
  step(dt: number): number {
    // Exact exponential step for critically-damped harmonic oscillator
    const w = this.omega;
    const e = Math.exp(-w * dt);
    const d = this.x - this.target;
    const c = this.v + w * d;
    this.x = this.target + (d + c * dt) * e;
    this.v = (this.v - w * c * dt) * e;
    return this.x;
  }
}

/** Smooth Gaussian bump centered at `c` with width `w` */
const gauss = (x: number, c: number, w: number): number => Math.exp(-0.5 * ((x - c) / w) ** 2);

/** How far each organ is open (cm²) and where it closes the tube; 99 = out of the way. */
export interface Closures {
  lipAp: number;
  tipAp: number;
  tipPlace: number;
  tipWidth: number;
  dorsAp: number;
  dorsPlace: number;
  dorsWidth: number;
}

/** What makes one singer's tube differ from another's of the same length. */
export interface TractBody {
  /** > 0: longer throat, shorter mouth (share of the length the border moves by) */
  throat: number;
  /** × the area of throat and mouth */
  throatWide: number;
  mouthWide: number;
}
const NEUTRAL_BODY: TractBody = { throat: 0, throatWide: 1, mouthWide: 1 };
/** where a place of the average tube (0 = folds … 1 = lips) lies in this singer's */
export const placeIn = (body: TractBody, place: number): number => (body.throat === 0 ? place : place + body.throat * Math.sin(Math.PI * Math.min(1, Math.max(0, place))));

/**
 * Compute a smooth 37-section (or `N`-section) vocal tract area function (cm²)
 * from the 4 articulatory coordinates + speaker parameters.
 *
 * Sections 0..(epiN-1) are the FIXED per-speaker epilarynx tube — identical across ALL vowels!
 */
export function buildTractAreas(
  out: Float64Array,
  N: number,
  epiN: number,
  epiAreaCm2: number,
  jaw: number,
  tongueFront: number,
  tongueHigh: number,
  lipRound: number,
  cons: Closures | null = null,
  hiHorn = 0,
  body: TractBody = NEUTRAL_BODY,
): Float64Array {
  // Neutral open pharynx–mouth profile (cm²) beyond the epilarynx
  for (let k = 0; k < N; k++) {
    if (k < epiN) {
      // Fixed speaker epilarynx: slight flare at the top entering the pharynx
      const u = k / Math.max(1, epiN - 1);
      out[k] = epiAreaCm2 * (1 + 0.18 * u * u);
      continue;
    }

    // Normalized position along main vocal tract: 0 = just above epilarynx, 1 = lips
    // (`throat` moves the border between throat and mouth: the same tongue sits elsewhere in another singer's tube)
    const x0 = (k - epiN) / Math.max(1, N - 1 - epiN);
    const x = body.throat === 0 ? x0 : x0 - body.throat * Math.sin(Math.PI * x0);

    // Base neutral tube (~4.2 cm² wide pharynx, gentle expansion to oral cavity)
    let a = 3.8 + 1.4 * Math.sin(Math.PI * Math.pow(x, 0.85));

    // Tongue constriction position moves smoothly from lower pharynx (/a/ ≈ 0.24)
    // to uvular/velar (/o/ ≈ 0.40, /u/ ≈ 0.48) to hard palate (/e/ ≈ 0.66, /i/ ≈ 0.70)
    const backPlace = 0.22 + 0.30 * (1 - jaw);
    const frontPlace = 0.62 + 0.10 * tongueHigh;
    const place = backPlace * (1 - tongueFront) + frontPlace * tongueFront;

    // Width of tongue constriction
    const width = 0.17 - 0.03 * tongueHigh;

    // Strong tongue narrowing so front/back cavities decouple cleanly (accurate F1 & F2)
    const narrowStrength = tongueHigh * (0.94 - 0.05 * jaw * tongueFront);
    const constrict = gauss(x, place, width);

    // Compensatory cavity expansion opposite the tongue constriction:
    // - Front vowels (i/e): wide pharynx behind the palatal constriction (lowers F1, raises F2)
    // - Low back vowel (a): wide front oral cavity (raises F1, keeps F2 ~1250 Hz)
    // - Rounded back vowels (o/u): big oral Helmholtz cavity behind tight lips (pulls F2 down to 800-950 Hz!)
    const frontOpen = tongueFront * (1 - 0.45 * jaw) * gauss(x, 0.26, 0.24);
    const mouthOpen = (1 - tongueFront) * jaw * gauss(x, 0.76, 0.23);
    const backPharOpen = (1 - tongueFront) * (1 - jaw * 0.7) * tongueHigh * gauss(x, 0.14, 0.13);
    const roundPocket = (1 - tongueFront) * lipRound * gauss(x, 0.76, 0.14);

    a += 6.8 * frontOpen + 6.0 * mouthOpen + 5.2 * backPharOpen + 5.5 * roundPocket;

    // This singer's throat and mouth are wide or narrow on every vowel
    if (body.throatWide !== 1 || body.mouthWide !== 1) {
      const front = 1 / (1 + Math.exp(-(x - 0.5) / 0.07));
      a *= body.throatWide + (body.mouthWide - body.throatWide) * front;
    }

    // Apply tongue narrowing down to a realistic constriction area (~0.32–0.50 cm²)
    const minArea = 0.30 + 0.22 * (1 - tongueHigh) - 0.14 * Math.pow(tongueFront * tongueHigh, 3);
    // Close vowels (i, u, eu) bring the tongue right up to the palate; open ones leave more room
    const close = Math.pow(tongueHigh, 4) * Math.pow(1 - jaw, 2);
    a = minArea + (a - minArea) * (1 - (0.94 * narrowStrength + CLOSE * (1 - 0.94 * narrowStrength) * close) * constrict);

    // Jaw opening flares the anterior oral cavity and lips
    if (x > 0.48) {
      const jw = Math.pow((x - 0.48) / 0.52, 1.25);
      a *= 1 + 0.95 * jaw * jw;
    }

    // Lip rounding strongly narrows the front lip orifice (x ≈ 0.85..1.0)
    // Creates the classic Helmholtz low F2 for /o/ and /u/
    if (x > 0.78) {
      const lw = Math.pow((x - 0.78) / 0.22, 1.2);
      const lipMin = 0.24 + 0.55 * (1 - lipRound);
      const roundBlend = softLimit(lw * lipRound * 1.15);
      a = a * (1 - roundBlend) + lipMin * roundBlend;
    }

    // High soprano wide mouth horn flare (F5–F6): opens oral cavity & lips smoothly toward 16 cm²
    // ZERO effect when hiHorn = 0 (normal singing / choir base sound unchanged).
    if (hiHorn > 0 && x > 0.35) {
      const hw = Math.pow((x - 0.35) / 0.65, 1.35);
      const hornTarget = 4.5 + 11.5 * hw;
      a = a + (Math.max(a, hornTarget) - a) * hiHorn;
    }

    // Slight smooth transition right after epilarynx (k = epiN)
    if (k === epiN) {
      a = out[epiN - 1] * 0.40 + a * 0.60;
    }

    out[k] = Math.max(0.15, Math.min(18.0, a));
  }

  if (cons) {
      // Each organ leaves an opening of `Ap` cm² at its place; away from it the passage widens as a parabola.
      // The passage is the narrower of the vowel shape and that opening (smooth minimum).
      narrow(out, N, epiN, cons.dorsPlace, cons.dorsWidth * N, cons.dorsAp);
      narrow(out, N, epiN, cons.tipPlace, cons.tipWidth * N, cons.tipAp);
      narrow(out, N, epiN, 1, 0.05 * N, cons.lipAp);
  }
  return out;
}

const CLOSE = 0.9;
/** min(1, q) with a rounded corner: the lips reach their narrowest without a jerk, which would be heard as a tick (o to u) */
const CORNER = 0.011;
function softLimit(q: number): number {
  return q <= 1 - CORNER ? q : 1 - CORNER * Math.exp((1 - CORNER - q) / CORNER);
}
function narrow(out: Float64Array, N: number, epiN: number, place: number, wSec: number, ap: number): void {
  if (!(ap < 14)) return;
  const kc = place * (N - 1);
  const fade = ap > 9 ? (ap - 9) / 5 : 0; // hand back to the vowel without a step
  for (let k = epiN; k < N; k++) {
    const d = (k - kc) / wSec;
    const lim = ap + 1.5 * d * d;
    if (lim > 40) continue;
    const a = out[k];
    const r = a / lim;
    const v = a / Math.sqrt(Math.sqrt(1 + r * r * r * r));
    out[k] = v + (a - v) * fade;
  }
}

/**
 * The two lowest resonances (Hz) of a tube closed at the folds and open at the lips: where the flow at the lips grows without
 * bound (chain matrix of lossless sections, zero crossings). A quick estimate for fitVowels; the sound comes from VocalTract.
 */
function twoResonances(cm2: Float64Array, N: number, dx: number): [number, number] {
  const end = 0.85 * Math.sqrt((cm2[N - 1] * 1e-4) / Math.PI); // the air just outside the lips moves along
  const D = (f: number): number => {
    // pressure and flow (flow × rho c, so that both stay real) from the lips back to the folds
    const k = (TAU * f) / C;
    let p = Math.tan(k * end) / cm2[N - 1], u = 1;
    const c = Math.cos(k * dx), s = Math.sin(k * dx);
    for (let i = N - 1; i >= 0; i--) {
      const q = p * c + (u * s) / cm2[i];
      u = u * c - p * s * cm2[i];
      p = q;
    }
    return u;
  };
  const found: number[] = [];
  let f0 = 120, d0 = D(f0);
  for (let f = 160; f < 5000 && found.length < 2; f += 40) {
    const d = D(f);
    if (d0 * d < 0) found.push(f0 + (40 * d0) / (d0 - d));
    f0 = f;
    d0 = d;
  }
  return [found[0] ?? 500, found[1] ?? 1500];
}

/** a mouth: jaw, tongue front, tongue high, lips */
export type Pose = [number, number, number, number];
/** the two lowest resonances (Hz) of a pose */
export function resonancesOf(pose: Pose, N: number, epiN: number, epiAreaCm2: number, dx: number, body?: TractBody): [number, number] {
  return twoResonances(buildTractAreas(new Float64Array(N), N, epiN, epiAreaCm2, pose[0], pose[1], pose[2], pose[3], null, 0, body), N, dx);
}
/**
 * The pose nearest to `pose` that has the two resonances `goal` (Hz) in this mouth. A singer with an unusual throat or mouth
 * still sings the same vowels: jaw, tongue and lips find the place where the two lowest resonances, which make the vowel, are
 * right. The higher ones, which make the person, stay their own. Least squares with a small cost for moving far.
 */
export function fitVowel(pose: Pose, goal: [number, number], N: number, epiN: number, epiAreaCm2: number, body: TractBody, dx: number): Pose {
  const g0 = Math.log(goal[0]), g1 = Math.log(goal[1]);
  const COST = 0.02;
  const miss = (q: Pose) => {
    const [f1, f2] = resonancesOf(q, N, epiN, epiAreaCm2, dx, body);
    return (Math.log(f1) - g0) ** 2 + (Math.log(f2) - g1) ** 2 + COST * q.reduce((s, x, i) => s + (x - pose[i]) ** 2, 0);
  };
  let q = pose, now = miss(q);
  let step = 0.12;
  // coordinate search with a shrinking step: robust where a resonance jumps, and always ends at least as good as it began
  while (step > 0.004) {
    let better = false;
    for (let i = 0; i < 4; i++)
      for (const s of [step, -step]) {
        const t = [...q] as Pose;
        t[i] = Math.min(1, Math.max(0, t[i] + s));
        const m = miss(t);
        if (m < now - 1e-9) {
          q = t;
          now = m;
          better = true;
        }
      }
    if (!better) step /= 2;
  }
  return q;
}

/** yielding walls: mass, stiffness, resistance per m² */
const WALLS = { m: 15, k: 2.1e5, r: 1e4 };

export interface TractCfg {
  /** sections, and the sampling rate that gives their length */
  N: number;
  fs: number;
  /** piriform cavities: junction, sections, area */
  pfJ: number;
  pfN: number;
  pfAreaCm2: number;
  /** junction of the nose, and the nostrils */
  velumJ: number;
  nostrilCm2: number;
  loss0: number;
  loss1: number;
  lossHf: number;
}

/** Mouth, throat and nose, with one consonant jet at section `vk` (opening `va` m², noise `vn`). */
export class VocalTract {
  F: Float64Array;
  B: Float64Array;
  Lf: Float64Array;
  Lb: Float64Array;
  Pf: Float64Array;
  Pb: Float64Array;
  A: Float64Array;
  Y: Float64Array;
  g: Float64Array;
  Sw: Float64Array;
  wv: Float64Array;
  wx: Float64Array;
  Fp: Float64Array;
  Bp: Float64Array;
  Lfp: Float64Array;
  Lbp: Float64Array;
  Ap: Float64Array;
  gp: Float64Array;
  Fn: Float64Array;
  Bn: Float64Array;
  Lfn: Float64Array;
  Lbn: Float64Array;
  An: Float64Array;
  gn: Float64Array;
  N: number;
  fs: number;
  dx: number;
  loss0: number;
  loss1: number;
  lossHf: number;
  wa: number;
  wb: number;
  wk: number;
  pfJ: number;
  pfN: number;
  Yp: number;
  velumJ: number;
  Nn: number;
  av: number;
  zl: number;
  zn: number;
  uL1: number;
  uN1: number;
  uW1: number;
  vk: number;
  va: number;
  vU: number;
  vP: number;
  vn: number;
  nasalLive: boolean;
  rl: [number, number, number];
  rn: [number, number, number];
  constructor(cfg: TractCfg) {
    const { N, fs, pfJ, pfN, pfAreaCm2, velumJ, nostrilCm2, loss0, loss1, lossHf } = cfg;
    const walls = WALLS;
    this.N = N;
    this.fs = fs;
    this.dx = C / fs;
    this.loss0 = loss0;
    this.loss1 = loss1;
    this.lossHf = lossHf;

    // Oral tube
    this.F = new Float64Array(N);
    this.B = new Float64Array(N);
    this.Lf = new Float64Array(N);
    this.Lb = new Float64Array(N);
    this.Pf = new Float64Array(N);
    this.Pb = new Float64Array(N);
    this.A = new Float64Array(N).fill(3e-4);
    this.Y = new Float64Array(N);
    this.g = new Float64Array(N).fill(0.995);

    // Yielding walls
    this.Sw = new Float64Array(N);
    this.wv = new Float64Array(N);
    this.wx = new Float64Array(N);
    const dt = 1 / fs;
    this.wa = 1 / (1 + (dt * walls.r) / walls.m);
    this.wb = (dt / walls.m) * this.wa;
    this.wk = walls.k;

    // Piriform fossae side branch (closed-end cavities coupled at junction pfJ)
    this.pfJ = pfJ;
    this.pfN = pfN;
    this.Fp = new Float64Array(pfN);
    this.Bp = new Float64Array(pfN);
    this.Lfp = new Float64Array(pfN);
    this.Lbp = new Float64Array(pfN);
    this.Ap = new Float64Array(pfN);
    this.Yp = 0;
    this.gp = new Float64Array(pfN).fill(0.99);
    {
      // Slight taper toward the closed bottom of the piriform sinus
      for (let k = 0; k < pfN; k++) {
        const u = k / Math.max(1, pfN - 1);
        this.Ap[k] = pfAreaCm2 * (1 - 0.35 * u) * 1e-4;
        this.gp[k] = lossOf(loss0 * 1.6, loss1 * 1.4, this.Ap[k]);
      }
      this.Yp = this.Ap[0] / (RHO * C);
    }

    // Nasal side branch (section 0 = velum port opening)
    this.velumJ = velumJ;
    const nas = Array.from({ length: 26 }, (_, k) => {
      const x = k / 25;
      return 0.65 + 2.1 * Math.sin(Math.PI * Math.min(1, x * 1.15));
    });
    this.Nn = nas.length + 1;
    this.Fn = new Float64Array(this.Nn);
    this.Bn = new Float64Array(this.Nn);
    this.Lfn = new Float64Array(this.Nn);
    this.Lbn = new Float64Array(this.Nn);
    this.An = Float64Array.from([0, ...nas], (a) => a * 1e-4);
    this.gn = Float64Array.from(this.An, (a) => lossOf(loss0, loss1, Math.max(a, 1e-6)));
    this.av = 0;
    this.nasalLive = false;

    // Radiation
    this.rl = [0, 0, 0];
    this.rn = radCoef(nostrilCm2 * 1e-4, fs);
    this.zl = 0;
    this.zn = 0;
    this.uL1 = 0;
    this.uN1 = 0;
    this.uW1 = 0;

    // Consonant valve
    this.vk = -1;
    this.va = Infinity;
    this.vU = 0;
    this.vP = 0;
    this.vn = 0;
  }

  get bIn(): number {
    return this.B[0];
  }

  shape(cm2: Float64Array, velumM2 = 0): void {
    const dx = this.dx;
    for (let k = 0; k < this.N; k++) {
      const a = Math.max(0.005, cm2[k]) * 1e-4;
      this.A[k] = a;
      this.Y[k] = a / (RHO * C);
      this.g[k] = lossOf(this.loss0, this.loss1, a);
    }
    for (let k = 0; k < this.N - 1; k++) {
      this.Sw[k] = dx * (Math.sqrt(Math.PI * this.A[k]) + Math.sqrt(Math.PI * this.A[k + 1]));
    }
    this.av = velumM2;
    this.An[0] = velumM2;
    this.gn[0] = velumM2 > 0 ? lossOf(this.loss0, this.loss1, Math.max(velumM2, 1e-6)) : 1;
    this.rl = radCoef(this.A[this.N - 1], this.fs);
  }

  step(f0: number, pn: number, noiseAt: number): number {
    const { N, F, B, Y, Lf, Lb, Pf, Pb, g, Sw, wv, wx } = this;
    const dt = 1 / this.fs;
    Lf[0] = f0;
    let uW = 0;

    for (let k = 0; k < N - 1; k++) {
      const isPf = k === this.pfJ;
      const isVel = k === this.velumJ - 1;
      const Yp = isPf ? this.Yp : 0;
      const inP = isPf ? Yp * this.Bp[0] : 0;
      const Yn = isVel ? this.av / (RHO * C) : 0;
      const inN = isVel ? Yn * this.Bn[0] : 0;

      if (k === this.vk && this.va < Infinity) {
        const v0 = this.wa * (wv[k] - (dt / WALLS.m) * this.wk * wx[k]);
        const S = Sw[k];
        const G = Y[k] + Yp + Yn + S * this.wb;
        const P0 = (2 * (Y[k] * F[k] + inP + inN) - S * v0) / G;
        const lin = 1 / G + 1 / Y[k + 1];
        const dP = P0 - 2 * B[k + 1];
        let U = 0;
        if (this.va > 1e-8) {
          // the jet loses its energy behind the opening; no loss once the opening is as wide as the mouth
          const kq = 0.5 * RHO * Math.max(0, 1 / (this.va * this.va) - 1 / (OPEN_JET * OPEN_JET));
          U = (2 * dP) / (lin + Math.sqrt(lin * lin + 4 * kq * Math.abs(dP)));
        }
        const p1 = P0 - U / G;
        const p2 = 2 * B[k + 1] + U / Y[k + 1];
        const v = v0 + this.wb * p1;
        wv[k] = v;
        wx[k] += v * dt;
        uW += S * v;
        this.vU = U;
        this.vP = p1 - p2;
        Lb[k] = p1 - F[k];
        Lf[k + 1] = p2 - B[k + 1] + this.vn;
        if (isPf) this.Lfp[0] = p1 - this.Bp[0];
        if (isVel) this.Lfn[0] = p1 - this.Bn[0];
        continue;
      }

      const v0 = this.wa * (wv[k] - (dt / WALLS.m) * this.wk * wx[k]);
      const S = Sw[k];
      const p = (2 * (Y[k] * F[k] + Y[k + 1] * B[k + 1] + inP + inN) - S * v0) / (Y[k] + Y[k + 1] + Yp + Yn + S * this.wb);
      const v = v0 + this.wb * p;
      wv[k] = v;
      wx[k] += v * dt;
      uW += S * v;

      Lf[k + 1] = p - B[k + 1];
      Lb[k] = p - F[k];
      if (isPf) this.Lfp[0] = p - this.Bp[0];
      if (isVel) this.Lfn[0] = p - this.Bn[0];

      if (k === noiseAt && pn !== 0) {
        Lf[k + 1] += 0.5 * pn;
        Lb[k] -= 0.5 * pn;
      }
    }

    // Lip radiation
    const fl = F[N - 1];
    const [b0, b1, a1] = this.rl;
    const bl = b0 * fl + this.zl;
    this.zl = b1 * fl - a1 * bl;
    Lb[N - 1] = bl;
    const uL = ((fl - bl) * this.A[N - 1]) / (RHO * C);

    // Piriform fossae closed-end side branch
    {
      const { pfN, Fp, Bp, Lfp, Lbp, Ap, gp } = this;
      for (let k = 0; k < pfN - 1; k++) {
        const r = (Ap[k] - Ap[k + 1]) / (Ap[k] + Ap[k + 1]);
        Lfp[k + 1] = (1 + r) * Fp[k] - r * Bp[k + 1];
        Lbp[k] = r * Fp[k] + (1 - r) * Bp[k + 1];
      }
      // Rigid closed end: pressure reflects with +1
      Lbp[pfN - 1] = Fp[pfN - 1];
      for (let k = 0; k < pfN; k++) {
        Fp[k] = gp[k] * Lfp[k];
        Bp[k] = gp[k] * Lbp[k];
      }
    }

    // Nasal side branch
    let uN = 0;
    if (this.av > 0 || this.nasalLive) {
      const { Nn, Fn, Bn, Lfn, Lbn, An, gn } = this;
      for (let k = 0; k < Nn - 1; k++) {
        const r = (An[k] - An[k + 1]) / (An[k] + An[k + 1]);
        Lfn[k + 1] = (1 + r) * Fn[k] - r * Bn[k + 1];
        Lbn[k] = r * Fn[k] + (1 - r) * Bn[k + 1];
      }
      const fn = Fn[Nn - 1];
      const [c0, c1, d1] = this.rn;
      const bn = c0 * fn + this.zn;
      this.zn = c1 * fn - d1 * bn;
      Lbn[Nn - 1] = bn;
      uN = ((fn - bn) * An[Nn - 1]) / (RHO * C);
      let e = 0;
      for (let k = 0; k < Nn; k++) {
        Fn[k] = gn[k] * Lfn[k];
        Bn[k] = gn[k] * Lbn[k];
        e += An[k] * (Fn[k] * Fn[k] + Bn[k] * Bn[k]);
      }
      this.nasalLive = e > 1e-16;
    }

    // Oral delays with gentle frequency-dependent loss
    const e = this.lossHf;
    for (let k = 0; k < N; k++) {
      F[k] = g[k] * (Lf[k] + e * (Pf[k] - Lf[k]));
      B[k] = g[k] * (Lb[k] + e * (Pb[k] - Lb[k]));
      Pf[k] = Lf[k];
      Pb[k] = Lb[k];
    }

    const y = uL - this.uL1 + (uN - this.uN1) + WALL_RAD * (uW - this.uW1);
    this.uL1 = uL;
    this.uN1 = uN;
    this.uW1 = uW;
    return y;
  }
}

/** Subglottal trachea tube (lungs → glottis) */
export class SubglottalTube {
  readonly N: number;
  readonly rl: number;
  F: Float64Array;
  B: Float64Array;
  Lf: Float64Array;
  Lb: Float64Array;
  A: Float64Array;
  g: Float64Array;
  constructor(areasCm2: number[], loss0: number, loss1: number, lungRefl = -0.8) {
    const N = areasCm2.length;
    this.N = N;
    this.rl = lungRefl;
    this.F = new Float64Array(N);
    this.B = new Float64Array(N);
    this.Lf = new Float64Array(N);
    this.Lb = new Float64Array(N);
    this.A = Float64Array.from(areasCm2, (a) => a * 1e-4);
    this.g = Float64Array.from(this.A, (a) => lossOf(loss0, loss1, a));
  }
  get fIn(): number {
    return this.F[this.N - 1];
  }
  get Zs(): number {
    return (RHO * C) / this.A[this.N - 1];
  }
  step(ps: number, bTop: number): void {
    const { N, F, B, Lf, Lb, A, g, rl } = this;
    Lf[0] = 0.5 * ps * (1 - rl) + rl * B[0];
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
