import type { InstrumentDef } from "../types.js";
import { chipStrokes, retroStrokes, type RetroStroke } from "../voices/jp_strokes.js";

// The physical model (style "model") is src/model/instruments/japanese_perc_phys.ts.
const kane = (a: number, t: number, chip: number): RetroStroke => ({ p: [[1630, 0.5 * a, t], [2190, 0.35 * a, t * 0.8], [3680, 0.3 * a, t * 0.6], [5920, 0.2 * a, t * 0.4]], click: 0.15 * a, clickT: 0.002, len: Math.min(1.5, t * 5 + 0.03), roll: 12, chip });
const moku = (f: number): RetroStroke => ({ p: [[f, 0.9, 0.035], [f * 2.7, 0.25, 0.012]], click: 0.1, clickT: 0.003, len: 0.25, roll: 9, chip: 37 });
const rin = (f: number, t: number): RetroStroke => ({ p: [[f, 0.5, t], [f * 1.0015, 0.3, t], [f * 2.83, 0.25, t * 0.4], [f * 5.42, 0.1, t * 0.2]], len: t * 4.5, roll: 5, chip: 51 });
const MAP: Record<number, RetroStroke> = {
  36: kane(1, 0.22, 51),
  37: kane(0.6, 0.05, 42),
  38: kane(0.7, 0.04, 42),
  39: kane(0.8, 0.015, 44),
  40: { p: [[1410, 0.8, 0.045], [2900, 0.4, 0.015]], click: 0.4, clickT: 0.001, len: 0.25, roll: 11, chip: 37 },
  41: { p: [[1570, 0.8, 0.04], [3400, 0.35, 0.012]], click: 0.4, clickT: 0.001, len: 0.22, roll: 11, chip: 37 },
  42: { p: [[1960, 0.8, 0.035], [4330, 0.3, 0.01]], click: 0.4, clickT: 0.001, len: 0.2, roll: 11, chip: 37 },
  43: moku(290),
  45: moku(420),
  47: moku(610),
  48: rin(520, 1.4),
  50: rin(1144, 1),
};

export default {
  name: "japanese_perc",
  family: "japanese",
  percussive: true,
  nativeTremolo: true,
  unpitched: true,
  calNotes: [36, 41, 43],
  strokeMap: "atarigane: C2 chan (open), C#2 chi, D2 ki (inner edge), D#2 muted; hyoshigi: E2 large, F2 medium, F#2 small; mokugyo: G2 large, A2 medium, B2 small; rin: C3 large, D3 small",
  description:
    "japanese_perc: small Japanese percussion. Notes are strokes. Atarigane 当り鉦 (hand gong of festival music): C2 chan (open centre stroke), C#2 chi and D2 ki (inner edge, short), D#2 muted. Hyoshigi 拍子木 (two hardwood clappers, one end touches just before the whole face): E2 large, F2 medium, F#2 small. Mokugyo 木魚 (hollow wood block): G2 large, A2 medium, B2 small. Rin 鈴 (bowl bell, rings for seconds, slowly beating): C3 large, D3 small. tremolo = even roll; add-on taiko.oroshi on a long note = accelerating strokes (hyoshigi: the curtain call). staccato / choke = stopped by the hand. model: a physical model (vibration modes of plate, bar, hollow block and bowl struck by a mallet; no recordings). retro: sines + click.",
  role: ["percussion"],
  range: ["C2", "D3"],
  gain: 0.5,
  styles: { retro: retroStrokes(MAP), chip: chipStrokes(MAP) },
} satisfies InstrumentDef;
