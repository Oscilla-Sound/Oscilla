import { MODELS, modelStyle } from "../../model/index.js";
import type { InstrumentDef } from "../types.js";
import { chipDrum } from "../voices/chip.js";

// The voice is src/model/instruments/edm_drums.ts, the same in style "retro" and "model".
const voice = modelStyle(MODELS.drum_machine);

export default {
  name: "drum_machine",
  family: "electronic",
  machine: true,
  percussive: true,
  unpitched: true,
  calNotes: [36, 38, 42],
  strokeMap: "B1 hard distorted kick, C2 kick, C#2 rim, D2 snare, D#2 clap, E2 tight high snare, F#2 closed hat, G#2 short hat, A#2 open hat, F2/G2/A2/B2/C3/D3 toms, C#3 crash, D#3 ride, G#3 cowbell",
  description:
    "Electronic drum machine on the drum_kit's pitch map: B1 hard kick, C2 kick, C#2 rim, D2 snare, D#2 clap, E2 tight snare, F#2 closed hat, G#2 short hat, A#2 open hat, F2/G2/A2/B2/C3/D3 toms, C#3 crash, D#3 ride, G#3 cowbell. The drums of house, trap, techno and K-pop. Settings (add-ons, also in style retro): kit.deep (0 = tight club kit, 1 = long deep trap kit), synth.drive.",
  role: ["percussion"],
  range: ["B1", "G#3"],
  gain: 0.55,
  styles: { retro: voice, model: voice, chip: (ctx) => chipDrum(Math.round(ctx.midi) === 56 ? { ...ctx, midi: 37 } : ctx) },
} satisfies InstrumentDef;
