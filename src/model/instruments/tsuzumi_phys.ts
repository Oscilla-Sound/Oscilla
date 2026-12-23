/**
 * Physical tsuzumi (鼓): two small hourglass drums of the noh and kabuki stage, played with the bare hand.
 * kotsuzumi (小鼓): held on the shoulder; the other hand squeezes the cords, so the pitch moves while the head rings.
 * otsuzumi (大鼓): dried, very tight heads struck with hard finger caps: a dry, high crack.
 * Drums: physical/drums.ts; the squeeze is its head tension over time (Hit.tension).
 *
 * Design values; sources (no numbers measured from recordings are used):
 *  - Heads: otsuzumi cowhide, kotsuzumi horsehide (from the project's research notes). The hide is laced over a ring much
 *    wider than the body, but only the part over the body's mouth sings: radius 5 cm / 6 cm (estimate).
 *  - Hide 0.6 / 1.0 mm, density 1000 kg/m³; Young's modulus 3.5 GPa as for treated cowhide (Suzuki, Yamaguchi & Izumi
 *    2009, Acoust. Sci. Tech. 30(5) 348), taken for horsehide too (estimate).
 *  - The two bowls are joined by a narrow tube: air coupling 0.3 as for the janggu's neck (estimate).
 *  - Frequencies, ring times, contact times, finger mass and speed: estimates.
 *  - Membrane frequency f ∝ √T, so squeezing the cords raises both heads together. Pon: the hand grips the cords as the
 *    fingers land and lets go at once, so the pitch falls while the head rings ("descending slide by loosening the ropes
 *    while striking", Theatre Nohgaku, "The Look of the Feel" pt. IV; Japanese lesson notes describe the same grip and
 *    release). It ends near middle C (same source). Depth and speed of the fall: design values. tsuzumi.rise is the
 *    opposite movement, not the traditional pon. Ta and chi are played with the cords held squeezed.
 *  - Kotsuzumi body: air resonance near 800 Hz and the wooden body near 1580 Hz (an acoustic study of the kotsuzumi, read
 *    only as a search summary; to be verified). Their Q, the finger's slap and the wood's level: estimates.
 *  - No output processing (lpHz 0).
 */
import type { NoteInfo, ParamMeta } from "../types.js";
import type { DrumDef } from "../physical/drums.js";
import type { StruckDef } from "../physical/struck.js";
import { kitModel, type Piece } from "../physical/drum_pieces.js";

const TSUZUMI = {
  /** kotsuzumi, cords loose: (0,1), Hz */
  koHz: 215,
  /** kotsuzumi with the cords squeezed (ta, chi), Hz */
  koTightHz: 430,
  /** otsuzumi, Hz */
  oHz: 620,
  koRing: 1,
  oRing: 0.16,
  /** the wooden body and the finger bones heard with the stroke, dB re. the head */
  koKnock: -7,
  /** level of the finger's slap (the head's dense upper modes) */
  koSlap: 1.8,
  /** contact time of the finger pads on pon, ms */
  ponTouch: 1.5,
  /** depth of a full squeeze (tsuzumi.squeeze 1), cents */
  squeezeCents: 1000,
  /** the squeeze pon has by itself, 0..1 */
  ponSqueeze: 0.5,
  /** finger speed at velocity 0.7, m/s */
  fingerSpeed: 4,
};
type ZP = typeof TSUZUMI & Record<string, number>;

const META: { [K in keyof typeof TSUZUMI]: ParamMeta } = {
  koHz: { min: 140, max: 350, step: 5, effect: "pitch of pon and pu" },
  koTightHz: { min: 280, max: 700, step: 5, effect: "pitch of ta and chi" },
  oHz: { min: 400, max: 1000, step: 5, effect: "otsuzumi pitch: higher = drier crack" },
  koRing: { min: 0.2, max: 2, step: 0.05, effect: "longer pon" },
  oRing: { min: 0.05, max: 0.6, step: 0.01, effect: "longer otsuzumi ring" },
  koKnock: { min: -30, max: 6, step: 1, effect: "more wood in the stroke" },
  koSlap: { min: 0, max: 5, step: 0.1, effect: "louder slap of the fingers" },
  ponTouch: { min: 0.5, max: 5, step: 0.1, effect: "softer fingers: longer = rounder, less slap" },
  squeezeCents: { min: 0, max: 1200, step: 10, effect: "how far a full squeeze moves the pitch" },
  ponSqueeze: { min: 0, max: 1, step: 0.05, effect: "pon's own squeeze" },
  fingerSpeed: { min: 1, max: 8, step: 0.1, effect: "faster hand: louder, sharper" },
};

const HIDE = 1000;
const COWHIDE = 3.5 / 4;

function ko(p: ZP, f: number, ring: number, strikeR: number, finger: { m: number; tau: number; v: number }): DrumDef {
  const h = 0.6e-3;
  const head = { sigma: HIDE * h, h, t60_01: ring * 0.85, t60: ring, hiExp: 1.9 };
  return {
    a: 0.05, depth: 0.12, f01: f,
    batter: { ...head, jMax: 10 },
    reso: { ...head, jMax: 9, ratio: 1.03, out: 0.8 },
    air: 0.3, airLoad: 1, strikeR, micR: 0.5, micTh: 0.7, near: 0.12,
    beater: { mass: finger.m, alpha: 2, tau: finger.tau, vRef: p.fingerSpeed * finger.v, lambda: 0.15, vExp: 1.2 },
    hiLevel: p.koSlap, hiT60: 0.022,
    shell: [[800, 7, 1], [1580, 12, 0.5]], shellLevel: 1,
    glide: COWHIDE, glideMax: 0.8, glideBlk: 16, lpHz: 0,
  };
}
function otsu(p: ZP, strikeR: number, tauK: number, vK: number): DrumDef {
  const h = 1.0e-3;
  const head = { sigma: HIDE * h, h, t60_01: p.oRing * 0.85, t60: p.oRing, hiExp: 0.7 };
  return {
    a: 0.06, depth: 0.14, f01: p.oHz,
    batter: { ...head, jMax: 12 },
    reso: { ...head, jMax: 9, ratio: 1.04, out: 0.5 },
    air: 0.3, airLoad: 1, strikeR, micR: 0.5, micTh: 0.7, near: 0.15,
    // finger caps of hardened paper: light and hard
    beater: { mass: 0.02, alpha: 1.5, tau: 0.00045 * tauK, vRef: p.fingerSpeed * 1.6 * vK, lambda: 0.2, vExp: 1.25 },
    hiLevel: 0.5, hiT60: 0.03,
    shell: [[1050, 10, 1], [2100, 14, 0.6]], shellLevel: 0.8,
    glide: COWHIDE, glideMax: 0.8, glideBlk: 16, lpHz: 0,
  };
}

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** gripped at the stroke, let go within about 0.12 s (design values, estimate) */
const letGo = (t: number) => 1 - smooth((t - 0.012) / 0.11);
/** tsuzumi.rise: up within the first tenth of a second, held, then eased by 40 % (design values, estimate) */
const pull = (t: number) => smooth((t - 0.012) / 0.08) - 0.4 * smooth((t - 0.2) / 0.2);

/** tension over time for a squeeze of `cents` (f ∝ √T); tremolo and damped strokes keep it too */
const squeeze = (p: ZP, own: number) => (n: NoteInfo) => {
  const rise = n.addons?.["tsuzumi.rise"] ?? 0;
  const w = rise > 0 ? rise : (n.addons?.["tsuzumi.squeeze"] ?? own);
  const cents = w * p.squeezeCents;
  const hand = rise > 0 ? pull : letGo;
  return cents > 0 ? (t: number) => Math.pow(2, (cents * hand(t)) / 600) : undefined;
};

/** the wooden body, knocked through the head's ring by the same stroke */
function wood(tau: number): StruckDef {
  const mode = (f: number, psi: number) => ({ f, t60: 2.2 / (0.035 * f), m: 0.08, psi, out: f / 1580 });
  return { modes: [mode(1580, 1), mode(2270, 0.6), mode(3150, 0.45), { f: 330, t60: 0.03, m: 0.15, psi: 0.7, out: 0.6 }], striker: { mass: 0.02, alpha: 1.8, tau, vRef: 2, lambda: 0.3, vExp: 1.2 } };
}

function pieces(p: ZP): Record<number, Piece> {
  const one = (name: string, def: DrumDef, level: number, x: Partial<Piece> = {}, own = 0): Piece => ({
    name, piece: name === "chon" || name === "tsu" ? "otsuzumi" : "kotsuzumi", bodies: [{ kind: "drum", os: 4, def, level, tension: name === "chon" || name === "tsu" ? undefined : squeeze(p, own) }, ...(name === "chon" || name === "tsu" ? [] : [{ kind: "struck" as const, def: wood(name === "pon" ? 0.0007 : name === "pu" ? 0.0012 : 0.0004), level: level + p.koKnock }])], maxSec: 1.6, rollRate: 9, ...x,
  });
  return {
    // pon: the pads of several fingers on the middle
    48: one("pon", ko(p, p.koHz, p.koRing, 0.15, { m: 0.03, tau: p.ponTouch / 1000, v: 0.7 }), 0, {}, p.ponSqueeze),
    // pu: one finger, softly, cords left alone
    49: one("pu", ko(p, p.koHz * 0.97, p.koRing * 0.85, 0.2, { m: 0.014, tau: 0.003, v: 0.6 }), -8),
    50: one("ta", ko(p, p.koTightHz, p.koRing * 0.34, 0.65, { m: 0.02, tau: 0.0009, v: 1.2 }), -2),
    51: one("chi", ko(p, p.koTightHz * 1.12, p.koRing * 0.27, 0.8, { m: 0.01, tau: 0.0008, v: 0.7 }), -9),
    53: one("chon", otsu(p, 0.35, 1, 1), -2),
    54: one("tsu", otsu(p, 0.55, 1.5, 0.55), -9),
  };
}

export const TSUZUMI_PHYS = kitModel<ZP>({ name: "tsuzumi", gain: 0.12 }, TSUZUMI as ZP, META, pieces);
