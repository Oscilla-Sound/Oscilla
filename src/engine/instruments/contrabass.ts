import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { bowedString } from "../voices/retro.js";

const contrabass = (ctx: NoteContext): Rendered =>
  bowedString(ctx, {
    attack: 0.13, release: 0.3, detune: 4, vibRate: 4.6, vibDepth: 0.003, vibDelay: 0.3,
    body: [[95, 1.1, 4], [380, 1.5, 2.5]], lp: 950, lpQ: 0.9, hp: 30, noise: 0.02, noiseBp: 1200,
  });

export default {
  name: "contrabass",
  description: "Orchestral double bass: dark bowed foundation. model: a physical bowed string (waveguide string, bow stick-slip, body). Use for the orchestral bass line (sounds where written).",
  role: ["bass"],
  range: ["E1", "G3"],
  gain: 0.64,
  family: "orchestral",
  styles: {
    retro: contrabass,
    chip: chip({ wave: "triangle", a: 0.01, d: 0.1, s: 1, r: 0.05 }),
  },
} satisfies InstrumentDef;
