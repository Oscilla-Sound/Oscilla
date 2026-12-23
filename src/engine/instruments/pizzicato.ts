import { Biquad } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { velAmp } from "../voices/common.js";
import { karplusStrong } from "../voices/retro.js";

function pizzicato(ctx: NoteContext): Rendered {
  const t60 = Math.min(0.9, Math.max(0.3, 0.6 * Math.pow(2, -(ctx.midi - 55) / 30)));
  const s = karplusStrong(ctx, { t60, brightness: 700, maxLen: 1.0, ringAfterOff: 0.6 });
  const body = new Biquad("peaking", ctx.sampleRate, 320, 1.2, 4);
  const lp = new Biquad("lowpass", ctx.sampleRate, 3200, 0.8);
  const k = velAmp(ctx.vel);
  for (let i = 0; i < s.length; i++) s[i] = lp.process(body.process(s[i])) * k;
  return s;
}

export default {
  name: "pizzicato",
  family: "orchestral",
  percussive: true,
  description: "Plucked orchestral strings (short Karplus-Strong). Sneaky, comedic or playful bass/ostinato lines.",
  role: ["melody", "bass", "harmony"],
  range: ["G2", "A5"],
  slideCents: 0, // fixed pitches: a glissando is a run of notes
  gliss: "white", // a glide is a glissando over the white keys (renderer.ts glissRun)
  gain: 0.75,
  styles: {
    retro: pizzicato,
    chip: chip({ wave: "pulse50", a: 0, d: 0.15, s: 0, r: 0, ring: true }),
  },
} satisfies InstrumentDef;
