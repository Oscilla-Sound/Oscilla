/**
 * Percussion family helpers: membrane, bar and plate modes.
 *
 * Design values; sources: modes of an ideal circular membrane (zeros j_mn of Bessel functions J_m, mode shapes J_m(j_mn·r)),
 * bending modes of a free-free bar (cos βL · cosh βL = 1, mode-shape formula), and the principle that the mode density of a thin plate
 * is nearly constant over frequency (so plate partials scatter evenly on a linear scale).
 * In a plate that is not perfectly round, degenerate (m,n) mode pairs (sin/cos) split slightly and beat slowly → plateCloud's
 * split (design value, general principle of plate vibration; see the plate/bell chapters of Fletcher & Rossing, The Physics of Musical Instruments, to be verified).
 * Membrane modes can be computed up to j ≤ 30 (m < 32, n < 14).
 * All ratios are computed from the formulas above. No numbers measured from recordings are used.
 */
import { mulberry32 } from "../../engine/oscillators.js";
import type { ModelSpec } from "../types.js";

export const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/**
 * A ModelSpec whose partials are modes with their own T60 (seconds to −60 dB).
 * The add-ons "perc.modes" and "membrane.roll" read `modeT60` to decay each mode.
 */
export interface ModalSpec extends ModelSpec {
  /** per-partial T60 (same order as source().ratio); pure in (midi, h) */
  modeT60(midi: number, h: number): number[];
  /** level of this drum/bar in dB (kit balance; applied as a constant gain by perc.modes) */
  levelDb?: number;
}

export const isModal = (m: ModelSpec): m is ModalSpec => typeof (m as ModalSpec).modeT60 === "function";

// ---------------------------------------------------------------------------
// Bessel functions (power series; fine for x < 20)
// ---------------------------------------------------------------------------
export function besselJ(m: number, x: number): number {
  let term = Math.pow(x / 2, m);
  for (let i = 1; i <= m; i++) term /= i;
  let sum = term;
  const q = -(x * x) / 4;
  for (let k = 1; k < 80; k++) {
    term *= q / (k * (k + m));
    sum += term;
    if (Math.abs(term) < 1e-16 * Math.max(1, Math.abs(sum))) break;
  }
  return sum;
}

const zeroCache = new Map<string, number>();
/** n-th positive zero (n ≥ 1) of J_m, by scanning + bisection. */
export function besselZero(m: number, n: number): number {
  const key = `${m},${n}`;
  const c = zeroCache.get(key);
  if (c !== undefined) return c;
  let found = 0;
  let x0 = m === 0 ? 0.5 : m * 0.9 + 0.5;
  let y0 = besselJ(m, x0);
  for (let x = x0 + 0.05; x < 40; x += 0.05) {
    const y = besselJ(m, x);
    if (y0 === 0 || y0 * y < 0) {
      let a = x0;
      let b = x;
      for (let i = 0; i < 60; i++) {
        const mid = (a + b) / 2;
        if (besselJ(m, a) * besselJ(m, mid) <= 0) b = mid;
        else a = mid;
      }
      found++;
      if (found === n) {
        const z = (a + b) / 2;
        zeroCache.set(key, z);
        return z;
      }
    }
    x0 = x;
    y0 = y;
  }
  throw new Error(`besselZero(${m},${n}) not found`);
}

export interface MembraneMode {
  m: number;
  n: number;
  /** j_mn (ideal frequency ∝ j_mn) */
  j: number;
  /** strike response in dB (mode shape at the strike radius / modal mass, plus radiation) */
  db: number;
}

/**
 * Modes of an ideal circular membrane up to j ≤ jMax, struck at radius rs (0 = centre, 1 = rim).
 * Response ∝ J_m(j·rs) / modal mass (mass ∝ J_{m+1}(j)² · (m = 0 ? 2 : 1)).
 * Radiation: m = 0 (monopole) radiates best; each extra nodal diameter costs `radDb` dB.
 */
export function membraneModes(rs: number, jMax: number, radDb = 4): MembraneMode[] {
  const out: MembraneMode[] = [];
  for (let m = 0; m < 32; m++) {
    for (let n = 1; n < 14; n++) {
      const j = besselZero(m, n);
      if (j > jMax) break;
      const shape = Math.abs(besselJ(m, j * rs));
      const mass = besselJ(m + 1, j) ** 2 * (m === 0 ? 2 : 1);
      const db = 20 * Math.log10(Math.max(1e-6, shape / mass) ) - radDb * m;
      out.push({ m, n, j, db });
    }
  }
  return out.sort((a, b) => a.j - b.j);
}

// ---------------------------------------------------------------------------
// Free-free bar (Euler–Bernoulli): roots of cos x · cosh x = 1
// ---------------------------------------------------------------------------
const betaCache: number[] = [];
/** βL of the n-th (1-based) bending mode of a free-free bar. */
export function freeBarBeta(n: number): number {
  if (betaCache[n]) return betaCache[n];
  const f = (x: number) => Math.cos(x) * Math.cosh(x) - 1;
  // roots lie near (n + 1/2)π
  let a = (n + 0.5) * Math.PI - 0.6;
  let b = (n + 0.5) * Math.PI + 0.6;
  for (let i = 0; i < 80; i++) {
    const mid = (a + b) / 2;
    if (f(a) * f(mid) <= 0) b = mid;
    else a = mid;
  }
  betaCache[n] = (a + b) / 2;
  return betaCache[n];
}

/** Uniform free-free bar frequency ratios: (β_n / β_1)² → 1 : 2.756 : 5.404 : 8.933 … */
export const freeBarRatio = (n: number) => (freeBarBeta(n) / freeBarBeta(1)) ** 2;

/** Mode shape of the n-th free-free bar mode at x (0..1 along the bar), normalised to 2 at the ends. */
export function freeBarShape(n: number, x: number): number {
  const b = freeBarBeta(n);
  const s = (Math.cosh(b) - Math.cos(b)) / (Math.sinh(b) - Math.sin(b));
  const u = b * x;
  return Math.cosh(u) + Math.cos(u) - s * (Math.sinh(u) + Math.sin(u));
}

// ---------------------------------------------------------------------------
// Plates (cymbals, hi-hats): a fixed cloud of inharmonic modes
// ---------------------------------------------------------------------------
export interface PlateCloudOpts {
  /** fixed design seed: the same cymbal always has the same modes */
  seed: number;
  /** number of body modes, spread linearly (constant modal density) between lo and hi Hz */
  n: number;
  lo: number;
  hi: number;
  /** low "dome/bell" modes, spread on a log axis between domeLo and domeHi Hz */
  dome: number;
  domeLo: number;
  domeHi: number;
  /** dome modes level re. the body, dB */
  domeDb: number;
  /** random level scatter per mode, ± dB */
  scatter: number;
  /**
   * doublet split: each body mode becomes a pair at hz·(1 ∓ split·u), u random in 0.3..1
   * (a real cymbal is not perfectly round, so the degenerate sin/cos pair of every (m,n) mode splits
   * and the two beat slowly). 0 or absent = single modes.
   */
  split?: number;
}

export interface PlateMode {
  hz: number;
  /** fixed level offset (dB), before the tilt */
  db: number;
  /** fixed T60 scatter factor (≈ 0.8..1.25) */
  tFac: number;
  dome: boolean;
}

/** Deterministic mode cloud; depends only on the options (seed included), never on the note. */
export function plateCloud(o: PlateCloudOpts): PlateMode[] {
  const r = mulberry32(o.seed);
  const modes: PlateMode[] = [];
  for (let i = 0; i < o.dome; i++) {
    const x = (i + 0.5 + 0.7 * (r() - 0.5)) / Math.max(1, o.dome);
    modes.push({ hz: o.domeLo * Math.pow(o.domeHi / o.domeLo, x), db: o.domeDb + o.scatter * (r() * 2 - 1), tFac: 1.1 + 0.3 * r(), dome: true });
  }
  for (let i = 0; i < o.n; i++) {
    const x = (i + 0.5 + 0.9 * (r() - 0.5)) / o.n;
    const hz = o.lo + (o.hi - o.lo) * x;
    const db = o.scatter * (r() * 2 - 1);
    const tFac = 0.8 + 0.45 * r();
    if (o.split) {
      const d = o.split * (0.3 + 0.7 * r());
      // the pair shares the energy (−3 dB each) but not exactly: ±1.5 dB, slightly different damping
      const e = 1.5 * (r() * 2 - 1);
      modes.push({ hz: hz * (1 - d), db: db - 3 + e, tFac: tFac * (0.9 + 0.2 * r()), dome: false });
      modes.push({ hz: hz * (1 + d), db: db - 3 - e, tFac: tFac * (0.9 + 0.2 * r()), dome: false });
    } else modes.push({ hz, db, tFac, dome: false });
  }
  return modes.sort((a, b) => a.hz - b.hz);
}
