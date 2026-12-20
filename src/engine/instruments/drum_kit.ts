import type { InstrumentDef } from "../types.js";
import { chipDrum } from "../voices/chip.js";
import { drumKit } from "../voices/retroDrums.js";

export default {
  name: "drum_kit",
  family: "percussion",
  percussive: true,
  unpitched: true,
  calNotes: [36, 38, 42],
  strokeMap: "C2 kick, D2 snare, D#2 clap, F#2 closed hat, A#2 open hat, F2/G2/A2/B2/C3/D3 toms, C#3 crash, D#3 ride",
  description: "Synthesized drum kit mapped by pitch (GM-style): C2 kick, D2 snare, D#2 clap, F#2 closed hat, G#2 pedal hat, A#2 open hat, G2/A2/C3 toms, C#3 crash, D#3 ride. model: a physical kit (drum membranes coupled to air and shell, cymbal plates; no recordings), with add-ons such as hat.open, snare.off, drum.flam.",
  role: ["percussion"],
  range: ["B1", "D#3"],
  gain: 0.55,
  styles: {
    retro: drumKit,
    chip: chipDrum,
  },
} satisfies InstrumentDef;
