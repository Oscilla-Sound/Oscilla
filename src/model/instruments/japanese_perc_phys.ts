/**
 * Physical small Japanese percussion: atarigane (当り鉦, hand gong), hyoshigi (拍子木, wooden clappers), mokugyo (木魚, hollow
 * wood block) and rin (鈴, bowl bell). All are struck solid bodies from physical/struck.ts.
 *
 * Design values; sources (no numbers measured from recordings are used; every size, ring time, mass and speed is an estimate):
 *  - Atarigane: a small brass dish, 15 cm wide, 3 mm thick. Base frequency from the free round plate, f(2,0) = 0.2413·c·h/a²
 *    (Fletcher & Rossing 1998 ch. 3) ≈ 470 Hz, doubled for the raised rim that stiffens the dish (estimate). Mode ratios:
 *    the flat free plate's table. Mode shapes: r^m for the edge modes, parabolas with a nodal circle for the others
 *    (approximation). So the centre stroke (chan) wakes the round modes and the inner-edge strokes (chi, ki) the edge modes.
 *    Deer-horn mallet: 15 g effective, 0.12 ms contact. The hand behind the gong shortens chi / ki and stops the muted stroke.
 *  - Hyoshigi: two hardwood bars. Medium 27.5 × 5 × 3.5 cm and small 21 × 3 × 2.5 cm are sizes sold in Japan; large
 *    33 × 5.5 × 4.5 cm is an estimate. The pitch follows from the size: free–free bar f1 = 1.028·c·h/L² (c ≈ 4100 m/s along the
 *    grain), lowered by shear, which is strong in wood (estimate E/κG = 17). Each bar bends in two planes and twists. One end
 *    touches first, the whole face some ms later. Wood loses under 1 % per radian here, more above 2 kHz, where its damping is
 *    reported to rise; the dense modes that die unevenly are what tell wood from glass.
 *  - Mokugyo: the air in the hollow (a slot opens it: a Helmholtz resonator) carries the pitch, the thick wall adds a short
 *    knock. Three sizes; padded beater.
 *  - Rin: a thick bowl whose rim bends as a ring: f ∝ m(m²−1)/√(m²+1), lowered for the upper modes by shear, plus modes with
 *    a nodal circle (estimates). Not perfectly round, so each mode is a close pair that beats. The lowest mode outlives the
 *    others by far; the metal is heard in the many short upper partials, so the stick is hard with a thin leather skin.
 */
import type { ParamMeta } from "../types.js";
import { FREE_BAR_RATIO, ringRatio, type StruckDef } from "../physical/struck.js";
import { kitModel, type Piece } from "../physical/drum_pieces.js";

const JPERC = {
  kaneHz: 940,
  /** open ring of the lowest gong mode, T60 s */
  kaneRing: 1.6,
  /** loss factor (1/Q) of a hand-held bar */
  hyoshigiLoss: 0.0065,
  /** dull knock of the bars' whole mass against the hands */
  hyoshigiKnock: 0.7,
  /** time from the first touch (one end) to the whole face, ms at velocity 0.7 */
  hyoshigiGap: 8,
  /** speed of the first touch re. the second */
  hyoshigiFirst: 0.45,
  mokugyoHz: 290,
  mokugyoRing: 0.22,
  rinHz: 390,
  rinRing: 8,
  /** beat rate of the lowest rin mode, Hz */
  rinBeat: 1.3,
  /** contact time of the stick, ms */
  rinStick: 0.42,
  /** how fast the upper modes fall off */
  rinDark: 0.75,
};
type JP = typeof JPERC & Record<string, number>;

const META: { [K in keyof typeof JPERC]: ParamMeta } = {
  kaneHz: { min: 500, max: 1600, step: 10, effect: "atarigane pitch" },
  kaneRing: { min: 0.3, max: 4, step: 0.1, effect: "longer open chan" },
  hyoshigiLoss: { min: 0.008, max: 0.1, step: 0.002, effect: "loss of the wood and the hands: higher = drier, less ringing" },
  hyoshigiKnock: { min: 0, max: 4, step: 0.1, effect: "more dull knock under the crack" },
  hyoshigiGap: { min: 0, max: 40, step: 0.5, effect: "ms between the first touch and the full clap" },
  hyoshigiFirst: { min: 0, max: 1, step: 0.05, effect: "stronger first touch" },
  mokugyoHz: { min: 120, max: 600, step: 5, effect: "pitch of the largest mokugyo" },
  mokugyoRing: { min: 0.05, max: 0.5, step: 0.01, effect: "longer hollow tone" },
  rinHz: { min: 250, max: 1200, step: 10, effect: "pitch of the large rin" },
  rinRing: { min: 2, max: 20, step: 0.5, effect: "longer rin" },
  rinStick: { min: 0.1, max: 2, step: 0.02, effect: "softer stick, ms: longer = purer, less metal" },
  rinDark: { min: 0, max: 1.5, step: 0.05, effect: "weaker upper partials" },
  rinBeat: { min: 0, max: 4, step: 0.1, effect: "faster beating of the rin" },
};

/** atarigane struck at radius r (0 = centre, 1 = edge) */
function kane(p: JP, r: number, hold: number | undefined, v: number): StruckDef {
  const edge = (m: number) => Math.pow(r, m);
  const circle = (node: number) => 1 - (r / node) ** 2;
  const T: [number, number, number][] = [
    // ratio, nodal diameters, shape at r
    [1, 2, edge(2)],
    [1.73, 0, circle(0.68)],
    [2.328, 3, edge(3)],
    [3.91, 1, 2.2 * r * circle(0.78)],
    [4.11, 4, edge(4)],
    [6.3, 5, edge(5)],
    [6.71, 2, 2.5 * r * r * circle(0.84)],
    [7.34, 0, Math.cos(5.2 * r)],
  ];
  return {
    modes: T.map(([k, m, psi]) => ({ f: p.kaneHz * k, t60: p.kaneRing * Math.pow(k, -0.45), m: m ? 0.09 : 0.14, psi, order: m, split: p.kaneHz * k * 0.004 })),
    striker: { mass: 0.015, alpha: 1.5, tau: 0.00012, vRef: 3 * v, lambda: 0.05, vExp: 1.2 },
    holdT60: hold,
  };
}

/** T60 of a hardwood mode, s: loss factor `loss`, constant to about 1.8 kHz and rising above it. T60 = 2.2 / (loss·f). */
const woodT60 = (f: number, loss: number) => 2.2 / (loss * (1 + Math.max(0, f - 1800) / 2500) * f);

const WOOD = { rho: 800, c: 4100, /** E / (κG): shear is soft across the grain */ shear: 17, cT: 1118 };
/** k·L of the first four free–free bending modes */
const BAR_KL = [4.73, 7.853, 10.996, 14.137];
/** bending mode i of a bar of length L, thickness h (m), lowered by shear and rotation (Timoshenko, first order) */
function barHz(L: number, h: number, i: number): number {
  const thin = (1.028 * WOOD.c * h * FREE_BAR_RATIO[i]) / (L * L);
  return thin / Math.sqrt(1 + (BAR_KL[i] ** 2 / 12) * (1 + WOOD.shear) * (h / L) ** 2);
}

/** a pair of bars, length × width × thickness in m */
function hyoshigi(p: JP, L: number, w: number, h: number): StruckDef {
  const M = WOOD.rho * L * w * h;
  // first touch: one end, where every mode moves most. Second: the far end and the whole face come down, so the pressure is
  // spread and the upper modes get less. Radiation: a bar this wide is no longer small against the wavelength, so struck.ts's
  // f1/f rule is undone, except that the short bending waves of the upper modes cancel in part (estimates)
  const mode = (f: number, psi: number, psi2: number, k = 1) => ({ f, t60: woodT60(f, p.hyoshigiLoss * k), m: M / 4, psi, psi2, out: (f / 420) * Math.min(1, Math.sqrt(1800 / f)) });
  const bar = (k: number) => [
    ...BAR_KL.map((_, i) => mode(k * barHz(L, h, i), [1, 0.9, 0.8, 0.65][i], [0.9, -0.6, 0.42, -0.25][i])),
    ...BAR_KL.slice(0, 3).map((_, i) => mode(k * barHz(L, w, i), [0.55, 0.5, 0.4][i], [0.4, -0.3, 0.2][i])),
    // twisting shears the wood, which loses more
    ...[1, 2, 3].map((n) => mode((k * n * 0.85 * WOOD.cT) / (2 * L), [0.5, 0.45, 0.35][n - 1], [-0.3, 0.25, -0.15][n - 1], 1.8)),
  ];
  // the whole pair stops against the soft hands: a short dull knock, mostly on the second touch (estimate)
  const fh = 420 * Math.sqrt(0.385 / M) ** 0.6;
  const hand = { f: fh, t60: 0.018, m: M / 3, psi: 0.35, psi2: 1, out: (p.hyoshigiKnock * fh) / 420 };
  return { modes: [hand, ...bar(1), ...bar(1.03)], striker: { mass: M / 3, alpha: 1.5, tau: 0.00016 * Math.cbrt(M / 0.385), vRef: 2.5, lambda: 0.25, vExp: 1.2 } };
}

function mokugyo(p: JP, k: number): StruckDef {
  const f = p.mokugyoHz * k;
  const q = (f * p.mokugyoRing) / 2.2; // T60 = 2.2·Q/f
  return {
    modes: [2.7, 4.3, 6.9].map((r, i) => ({ f: f * r, t60: 0.05 / (1 + i * 0.6), m: 0.25 / k, psi: [1, 0.7, 0.5][i] })),
    striker: { mass: 0.06, alpha: 2, tau: 0.0026 / Math.pow(k, 0.7), vRef: 2.5, lambda: 0.3, vExp: 1.2 },
    cavity: [[f, q, 1], [f * 2.35, q * 0.7, 0.015]],
    wall: 0.006,
  };
}

function rin(p: JP, k: number): StruckDef {
  const f1 = p.rinHz * k;
  // radiation: a rim mode with m nodal diameters is a weak source while the bowl is small against the wavelength, so the
  // lowest mode is held back and the upper ones come out fully (estimate); this replaces struck.ts's f1/f rule for thin bars
  const mode = (r: number, m: number, psi: number, ring: number, mass = 0.2) => ({
    f: f1 * r, t60: (p.rinRing / Math.sqrt(k)) * ring, m: mass / k, psi, order: m, split: p.rinBeat * Math.sqrt(k) * Math.pow(r, 0.8),
    out: r * Math.min(1, 0.4 + 0.3 * r) * Math.pow(r, -p.rinDark),
  });
  return {
    modes: [
      // rim modes; the thick wall also shears, so they lie below the thin ring's ratios and die much sooner than the lowest
      ...[2, 3, 4, 5, 6, 7].map((m) => { const r = ringRatio(m); return mode(r * (1 - 0.018 * (m - 2)), m, 1, Math.pow(r, -1.35)); }),
      // modes with a nodal circle between rim and foot: short, between the rim modes (estimate)
      ...([[1.9, 1, 0.5], [4.15, 2, 0.6], [6.6, 3, 0.55], [9.7, 4, 0.5]] as const).map(([r, m, psi]) => mode(r, m, psi, 0.35 * Math.pow(r, -1.2), 0.25)),
    ],
    // a wooden stick with a thin leather skin
    striker: { mass: 0.045, alpha: 1.7, tau: p.rinStick / 1000 / Math.sqrt(k), vRef: 1.8, lambda: 0.3, vExp: 1.2 },
    micTh: 0.65,
  };
}

function pieces(p: JP): Record<number, Piece> {
  const one = (name: string, piece: string, def: StruckDef, level: number, maxSec: number, rollRate: number, th = 0.4, x: Partial<Piece> = {}): Piece => ({
    name, piece, bodies: [{ kind: "struck", def, level, th }], maxSec, rollRate, muteT60: 0.05, ...x,
  });
  const clap = (name: string, L: number, w: number, h: number, level: number): Piece => ({
    name, piece: "hyoshigi", bodies: [{ kind: "struck", def: hyoshigi(p, L, w, h), level, twoTouch: { gap: p.hyoshigiGap / 1000, first: p.hyoshigiFirst } }], maxSec: 0.8, rollRate: 11, muteT60: 0.05,
  });
  return {
    36: one("chan", "atarigane", kane(p, 0.3, undefined, 1), -3, 2.2, 8),
    37: one("chi", "atarigane", kane(p, 0.86, 0.3, 0.8), -8, 0.8, 12, 0.3),
    38: one("ki", "atarigane", kane(p, 0.92, 0.22, 0.9), -7, 0.8, 12, 1.0),
    39: one("kane_muted", "atarigane", kane(p, 0.35, 0.06, 1), -6, 0.4, 10),
    40: clap("hyoshigi_large", 0.33, 0.055, 0.045, -2),
    41: clap("hyoshigi", 0.275, 0.05, 0.035, -3),
    42: clap("hyoshigi_small", 0.21, 0.03, 0.025, -5),
    43: one("mokugyo_large", "mokugyo", mokugyo(p, 1), -2, 0.7, 9),
    45: one("mokugyo_medium", "mokugyo", mokugyo(p, 1.45), -3, 0.6, 9),
    47: one("mokugyo_small", "mokugyo", mokugyo(p, 2.1), -4, 0.5, 9),
    48: one("rin_large", "rin", rin(p, 1), -3, 9, 5, 0.45, { muteT60: 0.2 }),
    50: one("rin_small", "rin", rin(p, 2.2), -5, 7, 5, 0.45, { muteT60: 0.15 }),
  };
}

export const JAPANESE_PERC_PHYS = kitModel<JP>({ name: "japanese_perc", gain: 0.12, accelId: "taiko.oroshi" }, JPERC as JP, META, pieces);
