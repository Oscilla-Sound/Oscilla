import { MODELS, modelStyle } from "../../model/index.js";
import type { InstrumentDef } from "../types.js";
import { chip } from "../voices/chip.js";

// The voice is src/model/instruments/edm_synths.ts, the same in style "retro" and "model".
const voice = modelStyle(MODELS.supersaw);

export default {
  name: "supersaw",
  family: "electronic",
  machine: true,
  description:
    "Supersaw: seven detuned sawtooths per side, very wide. The big chord sound of EDM drops, trance and K-pop choruses; also leads, and pads with synth.attack. Write whole chords on one track. Settings (add-ons, also in style retro): saw.detune, synth.cutoff, synth.attack, synth.release.",
  role: ["harmony", "melody", "pad"],
  range: ["C3", "C6"],
  gain: 0.75,
  styles: { retro: voice, model: voice, chip: chip({ wave: "pulse50", a: 0, d: 0.3, s: 0.75, r: 0.08 }) },
} satisfies InstrumentDef;
