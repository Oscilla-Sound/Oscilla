import { MODELS, modelStyle } from "../../model/index.js";
import type { InstrumentDef } from "../types.js";
import { chip } from "../voices/chip.js";

// The voice is src/model/instruments/edm_synths.ts, the same in style "retro" and "model".
const voice = modelStyle(MODELS.synth_pluck);

export default {
  name: "synth_pluck",
  family: "electronic",
  machine: true,
  description:
    "Synth pluck: a short synth note whose filter snaps shut. Arpeggios, broken chords and hooks in tropical house, future bass and K-pop verses. Settings (add-ons, also in style retro): synth.decay (tick to long), synth.cutoff.",
  role: ["melody", "harmony"],
  range: ["C3", "C7"],
  gain: 0.85,
  styles: { retro: voice, model: voice, chip: chip({ wave: "pulse25", a: 0, d: 0.18, s: 0, r: 0.03, ring: true }) },
} satisfies InstrumentDef;
