/**
 * Physical taiko (太鼓): a big odaiko (大太鼓), a medium nagado-daiko (長胴太鼓) and a small shime-daiko (締太鼓).
 * Drums: physical/drums.ts (Bessel membrane modes with air loading, two heads coupled by the enclosed air, Hunt–Crossley
 * contact, tension modulation). Wooden sounds (ka, rim shot): physical/struck.ts.
 *
 * Design values; sources (no numbers measured from recordings are used):
 *  - Nagado size: head 48 cm, body 50 cm long, the drum studied by Suzuki & Hwang 2008, Acoust. Sci. Tech. 29(3) 215. They show
 *    that the two heads couple through the enclosed air: the mode with the heads moving in phase lies below the uncoupled
 *    one, the out-of-phase mode above. The engine's cavity stiffness ρc²/V and air load give the same two modes.
 *  - Head: treated cowhide, Young's modulus about 3.5 GPa, bending stiffness negligible in the lowest modes (Suzuki,
 *    Yamaguchi & Izumi 2009, Acoust. Sci. Tech. 30(5) 348). So the tension modulation uses 3.5/4 of the engine's 4 GPa
 *    film value, with the hide's real thickness: ΔT/T0 = (Eh/2T0)⟨|∇u|²⟩. The hide is far heavier than a drum-kit film,
 *    so the head moves less for the same blow; the pitch drop comes out of both.
 *  - Sizes: chu-daiko heads 48–85 cm, o-daiko up to 180 cm, shime-daiko about 27 cm, thick and very tight (Wikipedia
 *    "Taiko"). Odaiko here 120 cm × 130 cm (design choice).
 *  - Hide thickness 5.5 / 3 / 3.5 mm, density 1000 kg/m³, all mode frequencies and all ring times: not found, estimates.
 *  - Odaiko tuning: heads at 38 Hz, so the out-of-phase ("breathing") mode, which radiates best, is a little below 50 Hz.
 *    Listening place in front of one head but not close: the far head counts 0.95 (estimate).
 *  - Bachi (sticks): odaiko thick, 0.22 kg effective, nagado oak 0.07 kg, shime thin 0.04 kg; contact time and speed are
 *    estimates. The hide is hard, so the contact is shorter than a felt beater's: that is the clear attack.
 *  - Ka: the stick on the wooden rim / tacked edge of a thick carved zelkova body: few, quickly damped wood modes, plus
 *    the stick's own free–free bar modes (estimates).
 *  - Rim shot: the stick meets head and rim together: the head struck further out and harder + the wood.
 *  - Two hands: the left one 7 % softer, on another spot (estimate).
 *  - No output processing (lpHz 0).
 */
import type { ParamMeta } from "../types.js";
import type { Beater, DrumDef } from "../physical/drums.js";
import { FREE_BAR_RATIO, type StruckDef } from "../physical/struck.js";
import { kitModel, type Body, type Piece } from "../physical/drum_pieces.js";

const TAIKO = {
  /** head tuning (0,1), Hz, before the air coupling */
  odaikoHz: 38,
  nagadoHz: 62,
  shimeHz: 380,
  /** low-mode T60, s */
  odaikoRing: 5,
  nagadoRing: 2.3,
  shimeRing: 0.34,
  /** stick speed at velocity 0.7, m/s */
  odaikoSpeed: 9,
  nagadoSpeed: 6.5,
  shimeSpeed: 6,
  /** tension modulation re. cowhide's 3.5 GPa */
  glide: 1,
};
type TP = typeof TAIKO & Record<string, number>;

const META: { [K in keyof typeof TAIKO]: ParamMeta } = {
  odaikoHz: { min: 25, max: 60, step: 1, effect: "odaiko head pitch: lower = deeper" },
  nagadoHz: { min: 50, max: 120, step: 1, effect: "nagado head pitch" },
  shimeHz: { min: 200, max: 600, step: 5, effect: "shime head pitch: higher = tighter" },
  odaikoRing: { min: 0.5, max: 6, step: 0.1, effect: "longer odaiko boom" },
  nagadoRing: { min: 0.3, max: 4, step: 0.05, effect: "longer nagado ring" },
  shimeRing: { min: 0.08, max: 1, step: 0.01, effect: "longer shime ring" },
  odaikoSpeed: { min: 2, max: 14, step: 0.1, effect: "faster odaiko stick: louder, more attack" },
  nagadoSpeed: { min: 2, max: 12, step: 0.1, effect: "faster nagado stick: louder, more attack" },
  shimeSpeed: { min: 2, max: 12, step: 0.1, effect: "faster shime stick: louder, more attack" },
  glide: { min: 0, max: 2, step: 0.05, effect: "deeper pitch drop on hard strokes" },
};

const HIDE = 1000; // kg/m³ (estimate)
const COWHIDE = 3.5 / 4; // Young's modulus re. the engine's 4 GPa

type Drum = "odaiko" | "nagado" | "shime";
interface Size {
  a: number;
  depth: number;
  h: number;
  out: number;
  hiExp: number;
  jMax: number;
  hiLevel: number;
  hiT60: number;
  shell: [number, number, number][];
  shellLevel: number;
  bachi: Omit<Beater, "vRef">;
}
const SIZE: Record<Drum, Size> = {
  odaiko: {
    a: 0.6, depth: 1.3, h: 5.5e-3, out: 0.95, hiExp: 1.2, jMax: 18, hiLevel: 6, hiT60: 0.06,
    shell: [[170, 14, 1], [310, 18, 0.6]], shellLevel: 1,
    bachi: { mass: 0.22, alpha: 2, tau: 0.0022, lambda: 0.15, vExp: 1.25 },
  },
  nagado: {
    a: 0.24, depth: 0.5, h: 3e-3, out: 0.7, hiExp: 1.1, jMax: 17, hiLevel: 5, hiT60: 0.05,
    shell: [[330, 14, 1], [610, 18, 0.6]], shellLevel: 1,
    bachi: { mass: 0.07, alpha: 2, tau: 0.0012, lambda: 0.2, vExp: 1.25 },
  },
  shime: {
    a: 0.135, depth: 0.15, h: 3.5e-3, out: 0.6, hiExp: 0.8, jMax: 16, hiLevel: 2, hiT60: 0.04,
    shell: [[720, 14, 1], [1300, 18, 0.6]], shellLevel: 1,
    bachi: { mass: 0.04, alpha: 1.8, tau: 0.0007, lambda: 0.2, vExp: 1.25 },
  },
};

function drum(p: TP, d: Drum, strikeR: number, soft = false): DrumDef {
  const s = SIZE[d];
  const ring = p[`${d}Ring`];
  const head = { sigma: HIDE * s.h, h: s.h, t60_01: ring * 0.8, t60: ring, hiExp: s.hiExp };
  return {
    a: s.a,
    depth: s.depth,
    f01: p[`${d}Hz`],
    batter: { ...head, jMax: s.jMax },
    reso: { ...head, jMax: 9, ratio: 1.02, out: s.out },
    air: 1,
    airLoad: 1,
    strikeR,
    micR: 0.5,
    micTh: 0.7,
    near: 0.12,
    // tsu: the stick is dropped, held loosely: a longer, slower contact
    beater: { ...s.bachi, vRef: p[`${d}Speed`] * (soft ? 0.45 : 1), tau: s.bachi.tau * (soft ? 1.7 : 1) },
    hiLevel: s.hiLevel,
    hiT60: s.hiT60,
    shell: s.shell,
    shellLevel: s.shellLevel,
    glide: p.glide * COWHIDE,
    glideMax: 1.5,
    glideBlk: 4,
    lpHz: 0,
  };
}

/** stick on the wooden rim: body wood modes + the stick's own bar modes (all estimates) */
const WOOD: Record<Drum, { f: number[]; m: number; stick: number; t60: number }> = {
  odaiko: { f: [330, 560, 880, 1390, 2150], m: 1.6, stick: 620, t60: 0.13 },
  nagado: { f: [540, 910, 1420, 2230, 3300], m: 0.7, stick: 820, t60: 0.1 },
  shime: { f: [980, 1640, 2500, 3700, 5200], m: 0.3, stick: 1150, t60: 0.06 },
};
function wood(p: TP, d: Drum): StruckDef {
  const w = WOOD[d];
  const psi = [0.6, 1, 0.9, 0.8, 0.6];
  return {
    modes: [
      ...w.f.map((f, i) => ({ f, t60: w.t60 * Math.pow(w.f[0] / f, 0.6), m: w.m, psi: psi[i] })),
      ...FREE_BAR_RATIO.map((r, i) => ({ f: w.stick * r, t60: 0.07 / (i + 1), m: 0.05 + SIZE[d].bachi.mass, psi: [0.5, 0.45, 0.4, 0.3][i], out: 0.7 })),
    ],
    striker: { mass: SIZE[d].bachi.mass, alpha: 1.5, tau: 0.00035, vRef: p[`${d}Speed`] * 0.7, lambda: 0.15, vExp: 1.2 },
  };
}

/** level re. the odaiko don at velocity 0.7, dB (design values) */
const LV: Record<Drum, { don: number; tsu: number; rim: number; ka: number }> = {
  odaiko: { don: 5, tsu: -6, rim: 3, ka: -5 },
  nagado: { don: 2.5, tsu: -8, rim: 0.5, ka: -7 },
  shime: { don: -2, tsu: -11, rim: -4, ka: -9 },
};
const BASE: Record<Drum, number> = { odaiko: 24, nagado: 36, shime: 48 };
const MAXSEC: Record<Drum, number> = { odaiko: 6, nagado: 3, shime: 0.9 };
const ROLL: Record<Drum, number> = { odaiko: 7, nagado: 10, shime: 14 };

function pieces(p: TP): Record<number, Piece> {
  const map: Record<number, Piece> = {};
  for (const d of ["odaiko", "nagado", "shime"] as Drum[]) {
    const L = LV[d];
    const b = BASE[d];
    const add = (k: number, name: string, bodies: Body[], x: Partial<Piece> = {}) =>
      (map[b + k] = { name: `${d}_${name}`, piece: "taiko", bodies, maxSec: MAXSEC[d], rollRate: ROLL[d], ...x });
    const c = d === "shime" ? 0.25 : 0.2;
    add(0, "don", [{ kind: "drum", def: drum(p, d, c), level: L.don }]);
    add(1, "don_left", [{ kind: "drum", def: drum(p, d, c), level: L.don }], { left: true });
    add(2, "tsu", [{ kind: "drum", def: drum(p, d, c + 0.1, true), level: L.tsu }]);
    add(3, "rimshot", [
      { kind: "drum", def: drum(p, d, 0.5), level: L.rim, hard: 2.5 },
      { kind: "struck", def: wood(p, d), level: L.rim - 7 },
    ]);
    add(4, "ka", [{ kind: "struck", def: wood(p, d), level: L.ka }], { maxSec: 0.5, muteT60: 0.03 });
    add(5, "damped", [{ kind: "drum", def: drum(p, d, c), level: L.don }], { muteAt: d === "odaiko" ? 0.14 : d === "nagado" ? 0.09 : 0.03 });
  }
  return map;
}

export const TAIKO_PHYS = kitModel<TP>({ name: "taiko", gain: 0.12, accelId: "taiko.oroshi" }, TAIKO as TP, META, pieces);
