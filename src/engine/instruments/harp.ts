import { Biquad } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { velAmp } from "../voices/common.js";
import { karplusStrong } from "../voices/retro.js";

function harp(ctx: NoteContext): Rendered {
  const t60 = Math.min(4.5, Math.max(0.8, 3.6 * Math.pow(2, -(ctx.midi - 55) / 24)));
  const s = karplusStrong(ctx, { t60, brightness: 1500, maxLen: 4.5, ringAfterOff: 2.0 });
  const lp = new Biquad("lowpass", ctx.sampleRate, 5200, 0.7);
  const warmth = new Biquad("peaking", ctx.sampleRate, 220, 1.0, 2.5);
  const k = velAmp(ctx.vel);
  for (let i = 0; i < s.length; i++) s[i] = lp.process(warmth.process(s[i])) * k;
  return s;
}

export default {
  name: "harp",
  family: "orchestral",
  percussive: true,
  description: "Concert harp. model: physical plucked strings; harmonics and choke. retro: Karplus-Strong. Arpeggios, glissandi and broken chords.",
  role: ["harmony", "melody"],
  range: ["C2", "C7"],
  slideCents: 0, // fixed pitches: a glissando is a run of notes
  gliss: "white", // a glide is a glissando over the white keys (renderer.ts glissRun)
  gain: 0.75,
  styles: {
    retro: harp,
    chip: chip({ wave: "pulse25", a: 0, d: 0.5, s: 0, r: 0, ring: true }),
  },
} satisfies InstrumentDef;
