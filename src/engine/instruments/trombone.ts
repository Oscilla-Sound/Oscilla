import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { brassVoice } from "../voices/retro.js";

const trombone = (ctx: NoteContext): Rendered =>
  brassVoice(ctx, {
    attack: 0.05, release: 0.22, scoop: 35, scoopTau: 0.04, baseMul: 2.0, sweep: 2800, q: 1.1,
    peaks: [[550, 1.0, 3]], finalLp: 5000, detune: 4, vibDepth: 0.0012, triMix: 0.15,
  });

export default {
  name: "trombone",
  description: "Trombone: broad, powerful low brass. Chords and stabs under horns/trumpets, ominous low lines.",
  role: ["harmony", "bass"],
  range: ["E2", "F5"],
  gain: 0.53,
  family: "orchestral",
  styles: {
    retro: trombone,
    chip: chip({ wave: "pulse50", a: 0.04, d: 0.2, s: 0.75, r: 0.1 }),
  },
} satisfies InstrumentDef;
