import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { brassVoice } from "../voices/retro.js";

const trumpet = (ctx: NoteContext): Rendered =>
  brassVoice(ctx, {
    attack: 0.03, release: 0.16, scoop: 45, scoopTau: 0.025, baseMul: 2.4, sweep: 5000, q: 1.3,
    peaks: [[1400, 1.2, 3]], finalLp: 8000, detune: 3, vibDepth: 0.0025, triMix: 0,
  });

export default {
  name: "trumpet",
  description: "Trumpet: bright, cutting brass with heroic fanfare bite and singing vibrato. model: physical lips driving the bore and bell; louder = brighter; mutes as add-ons. Fanfares, climaxes, triumphant melodies.",
  role: ["melody"],
  range: ["F#3", "D6"],
  slideCents: 0, // no continuous slides: a glide is a slur, a bend moves in semitones (user, 2026-12-19)
  gain: 0.51,
  family: "orchestral",
  styles: {
    retro: trumpet,
    chip: chip({ wave: "pulse25", a: 0.02, d: 0.15, s: 0.75, r: 0.06, slide: 40, vib: [0.35, 10, 5.5] }),
  },
} satisfies InstrumentDef;
