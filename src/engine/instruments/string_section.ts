import type { InstrumentDef } from "../types.js";
import { chip } from "../voices/chip.js";
import { stringSection } from "../voices/retro.js";

export default {
  name: "string_section",
  description: "Full string section (stereo-spread players with independent vibrato and timing). model: six physical bowed players (each doubled by a slightly delayed copy), each with its own timing and vibrato; retro: five detuned voices. Sustained chords, lush lines, tremolo.",
  role: ["pad", "harmony", "melody"],
  range: ["C3", "A6"],
  gain: 0.4,
  family: "orchestral",
  styles: {
    retro: stringSection,
    chip: chip({ wave: "pulse25", a: 0.15, d: 0.3, s: 0.8, r: 0.25, vib: [0.3, 10, 5.5] }),
  },
} satisfies InstrumentDef;
