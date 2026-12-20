import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { brassVoice } from "../voices/retro.js";

const frenchHorn = (ctx: NoteContext): Rendered =>
  brassVoice(ctx, {
    attack: 0.07, release: 0.28, scoop: 30, scoopTau: 0.05, baseMul: 1.4, sweep: 1500, q: 0.9,
    peaks: [[380, 1.0, 3]], finalLp: 2400, detune: 4, vibDepth: 0.0015, triMix: 0.35,
  });

export default {
  name: "french_horn",
  description: "French horn: warm, noble, rounded brass that blooms into golden heroism when louder; measured sustain (p/mf/f) and crisp tongued staccato.",
  role: ["melody", "harmony"],
  range: ["F2", "F5"],
  slideCents: 0, // no continuous slides: a glide is a slur, a bend moves in semitones (user, 2026-12-19)
  gain: 0.6,
  family: "orchestral",
  styles: {
    retro: frenchHorn,
    chip: chip({ wave: "pulse50", a: 0.05, d: 0.2, s: 0.75, r: 0.1, vib: [0.4, 8, 5] }),
  },
} satisfies InstrumentDef;
