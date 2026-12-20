import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { bowedString } from "../voices/retro.js";

// 1. violin
const violin = (ctx: NoteContext): Rendered =>
  bowedString(ctx, {
    attack: 0.18, release: 0.28, detune: 6, vibRate: 5.5, vibDepth: 0.0045, vibDelay: 0.22,
    body: [[290, 1.4, 4], [1100, 2.0, 2.5]], lp: 2400, lpQ: 1.15, hp: 140, noise: 0.04, noiseBp: 3200,
  });

export default {
  name: "violin",
  family: "orchestral",
  description: "Solo violin. model: a physical bowed string (waveguide string, bow stick-slip, body); pizzicato, col legno, sul ponticello, harmonics, con sordino. retro: dual detuned saws, delayed 5.5 Hz vibrato, 2.4 kHz body filter. Expressive lead for epic/emotional melodies.",
  role: ["melody"],
  range: ["G3", "A6"],
  gain: 0.5,
  styles: {
    retro: violin,
    chip: chip({ wave: "pulse50", a: 0.05, d: 0.1, s: 0.8, r: 0.1, vib: [0.25, 15, 6] }),
  },
} satisfies InstrumentDef;
