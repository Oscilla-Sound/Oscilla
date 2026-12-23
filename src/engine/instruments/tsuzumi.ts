import type { InstrumentDef } from "../types.js";
import { chipStrokes, retroStrokes, type RetroStroke } from "../voices/jp_strokes.js";

// The physical model (style "model") is src/model/instruments/tsuzumi_phys.ts.
const MAP: Record<number, RetroStroke> = {
  48: { p: [[262, 1, 0.1], [800, 0.2, 0.03]], drop: 0.33, dropT: 0.04, click: 0.3, len: 0.8, roll: 9, chip: 45 },
  49: { p: [[245, 0.45, 0.1]], click: 0.04, len: 0.6, roll: 9, chip: 41 },
  50: { p: [[450, 0.8, 0.05], [980, 0.4, 0.025]], click: 0.4, clickT: 0.004, len: 0.35, roll: 9, chip: 50 },
  51: { p: [[510, 0.35, 0.04], [1150, 0.2, 0.02]], click: 0.15, clickT: 0.003, len: 0.3, roll: 9, chip: 37 },
  53: { p: [[680, 0.8, 0.03], [1500, 0.6, 0.02]], click: 0.8, clickT: 0.004, len: 0.25, roll: 9, chip: 38 },
  54: { p: [[680, 0.35, 0.025]], click: 0.2, clickT: 0.003, len: 0.2, roll: 9, chip: 37 },
};

export default {
  name: "tsuzumi",
  family: "japanese",
  percussive: true,
  nativeTremolo: true,
  unpitched: true,
  calNotes: [48, 53],
  strokeMap: "kotsuzumi: C3 pon (low, the pitch falls), C#3 pu (soft low), D3 ta (high, strong), D#3 chi (high, light); otsuzumi: F3 chon (dry crack), F#3 tsu (light)",
  description:
    "tsuzumi (鼓): the two hand drums of noh and kabuki. Notes are strokes. Kotsuzumi 小鼓 (shoulder drum, struck with the fingers): C3 pon (soft, low, resonant; the hand grips the cords at the stroke and lets go, so the pitch falls while it rings), C#3 pu (soft, low, no slide), D3 ta (cords squeezed: high, strong), D#3 chi (high, light). Otsuzumi 大鼓 (dried tight heads, finger caps): F3 chon (hard, dry, high crack), F#3 tsu (light). Add-on tsuzumi.squeeze = depth of the fall; tsuzumi.rise = a playful upward slide instead. staccato / choke = damped, accent / marcato = harder. Leave space around the strokes. model: a physical model (hide heads, hand or cap contact, head tension that follows the cords; no recordings). retro: sines + click.",
  role: ["percussion"],
  range: ["C3", "F#3"],
  gain: 0.5,
  styles: { retro: retroStrokes(MAP), chip: chipStrokes(MAP) },
} satisfies InstrumentDef;
