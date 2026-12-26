import { MODELS, modelStyle } from "../../model/index.js";
import type { InstrumentDef } from "../types.js";
import { chip } from "../voices/chip.js";

// The voice is src/model/instruments/edm_synths.ts, the same in style "retro" and "model".
const voice = modelStyle(MODELS.bass_808);

export default {
  name: "bass_808",
  family: "electronic",
  machine: true,
  description:
    "808 bass: a long, deep sine with a knock at the start and warm overdrive; it dies away slowly while held. The bass of trap, hip-hop and K-pop. One note at a time; articulation legato with glide_beats slides into a note without a new knock. Settings (add-ons, also in style retro): synth.drive, synth.decay.",
  role: ["bass"],
  range: ["C1", "C3"],
  gain: 1,
  phrase: true,
  styles: { retro: voice, model: voice, chip: chip({ wave: "triangle", a: 0, d: 0.9, s: 0.2, r: 0.05, sweep: [2, 0.02] }) },
} satisfies InstrumentDef;
