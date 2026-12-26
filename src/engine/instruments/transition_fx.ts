import { MODELS, modelStyle } from "../../model/index.js";
import type { InstrumentDef } from "../types.js";
import { chipFx } from "../voices/chip.js";

// The voice is src/model/instruments/edm_drums.ts, the same in style "retro" and "model".
const voice = modelStyle(MODELS.transition_fx);

export default {
  name: "transition_fx",
  family: "electronic",
  machine: true,
  unpitched: true,
  calNotes: [36, 43],
  strokeMap: "C2 noise riser, D2 synth riser, E2 reverse cymbal, F2 downlifter (falling noise), G2 impact, A2 sub drop",
  description:
    "Transition effects between sections: C2 noise riser, D2 synth riser (climbs two octaves, chopped faster and faster), E2 reverse cymbal, F2 downlifter (falling noise), G2 impact (boom, rings 3 s), A2 sub drop. The note's length is the length of the gesture: a riser peaks exactly at the end of its note, so end it on the drop's downbeat and put the impact there.",
  role: ["percussion"],
  range: ["C2", "A2"],
  gain: 0.55,
  styles: { retro: voice, model: voice, chip: chipFx },
} satisfies InstrumentDef;
