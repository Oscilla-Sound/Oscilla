import { MODELS, modelStyle } from "../../model/index.js";
import type { InstrumentDef } from "../types.js";
import { chip } from "../voices/chip.js";

// The voice is src/model/instruments/edm_synths.ts, the same in style "retro" and "model".
const voice = modelStyle(MODELS.wobble_bass);

export default {
  name: "wobble_bass",
  family: "electronic",
  machine: true,
  description:
    "Wobble / reese bass: detuned saws with overdrive, a filter that opens and closes in time with the beat, and a clean sub. Dubstep and drum and bass drops, dark K-pop. One note at a time. Settings (add-ons, also in style retro): wobble.beats (0.5 = eighths, 0.333 = triplets, 0 = steady reese), wobble.depth, synth.cutoff.",
  role: ["bass"],
  range: ["C1", "C3"],
  gain: 1,
  phrase: true,
  styles: { retro: voice, model: voice, chip: chip({ wave: "pulse25", a: 0, d: 0.1, s: 0.85, r: 0.04, vib: [0, 25, 6] }) },
} satisfies InstrumentDef;
