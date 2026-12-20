import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { bowedString } from "../voices/retro.js";

const cello = (ctx: NoteContext): Rendered =>
  bowedString(ctx, {
    attack: 0.16, release: 0.32, detune: 5, vibRate: 5.0, vibDepth: 0.0042, vibDelay: 0.25,
    body: [[180, 1.2, 4], [620, 1.8, 3]], lp: 1700, lpQ: 1.0, hp: 55, noise: 0.03, noiseBp: 2000,
  });

export default {
  name: "cello",
  description: "Orchestral cello: warm bowed tone, delayed vibrato. model: a physical bowed string (waveguide string, bow stick-slip, body). Tenor melodies, countermelodies, ostinatos.",
  role: ["melody", "bass", "harmony"],
  range: ["C2", "E5"],
  gain: 0.44,
  family: "orchestral",
  styles: {
    retro: cello,
    chip: chip({ wave: "pulse50", a: 0.05, d: 0.1, s: 0.8, r: 0.1, vib: [0.3, 12, 5.5] }),
  },
} satisfies InstrumentDef;
