import type { InstrumentDef } from "../types.js";
import { chipStrokes, retroStrokes, type RetroStroke } from "../voices/jp_strokes.js";

// The physical model (style "model") is src/model/instruments/taiko_phys.ts.
const drum = (base: number, f: number, t: number, roll: number, chip: number): Record<number, RetroStroke> => {
  const don: RetroStroke = { p: [[f, 1, t], [f * 1.9, 0.35, t * 0.35]], drop: 0.25, dropT: 0.03, click: 0.5, clickT: 0.006, len: Math.min(3, t * 5 + 0.05), roll, chip };
  const wood: RetroStroke = { p: [[900 + f, 0.5, 0.02], [2100 + f, 0.3, 0.012]], click: 0.4, clickT: 0.003, len: 0.15, roll, chip: 37 };
  return {
    [base]: don,
    [base + 1]: { ...don, p: [[f * 1.01, 0.93, t], [f * 1.95, 0.35, t * 0.35]] },
    [base + 2]: { ...don, p: [[f, 0.35, t * 0.8]], click: 0.08 },
    [base + 3]: { ...don, click: 0.9, p: [...don.p, [900 + f, 0.4, 0.02]] },
    [base + 4]: wood,
    [base + 5]: { ...don, p: [[f, 1, t * 0.25]], len: Math.min(1, t * 1.5 + 0.05) },
  };
};
const MAP = { ...drum(24, 48, 0.5, 7, 36), ...drum(36, 88, 0.25, 10, 41), ...drum(48, 390, 0.06, 14, 50) };

export default {
  name: "taiko",
  family: "japanese",
  percussive: true,
  nativeTremolo: true,
  unpitched: true,
  calNotes: [24, 36, 48],
  strokeMap: "odaiko C1–F1, nagado C2–F2, shime C3–F3; in each octave C don (right hand; shime: ten), C# don left hand, D tsu (soft), D# rim shot, E ka (stick on the wooden rim), F don damped by hand",
  description:
    "taiko (太鼓): three Japanese drums played with sticks. Notes are strokes, one octave per drum: odaiko 大太鼓 (big, deep, long boom) C1–F1, nagado-daiko 長胴太鼓 (medium) C2–F2, shime-daiko 締太鼓 (small, tight, high) C3–F3. In each octave: C don (centre, right hand; on the shime called ten), C# the same with the left hand (a little softer: alternate C and C# in fast figures, 'do-ko'), D tsu (soft), D# rim shot, E ka (stick on the wooden rim), F don damped by the hand. tremolo = even roll with alternating hands; add-on taiko.oroshi on a long note = accelerating roll. staccato / choke = damped, accent / marcato = harder. model: a physical model (thick hide heads coupled by the air inside, wooden sticks; no recordings). retro: decaying sines + click.",
  role: ["percussion"],
  range: ["C1", "F3"],
  gain: 0.7,
  styles: { retro: retroStrokes(MAP), chip: chipStrokes(MAP) },
} satisfies InstrumentDef;
