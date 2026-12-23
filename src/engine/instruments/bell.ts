import { Biquad, fadeEdges, TAU } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { buffer, velAmp } from "../voices/common.js";

// 10. bell — FM celesta / glockenspiel
// ---------------------------------------------------------------------------
function bell(ctx: NoteContext): Rendered {
  const { freq, midi, vel, sampleRate: sr, rng } = ctx;
  const tau = Math.min(1.6, Math.max(0.35, 1.1 * Math.pow(2, -(midi - 72) / 24)));
  const out = buffer(tau * 6, sr);
  const lp = new Biquad("lowpass", sr, 10000, 0.7);
  const k = velAmp(vel);
  let pc = rng();
  let pm = rng();
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    pc += freq / sr;
    pm += (freq * 3.5) / sr;
    pc -= Math.floor(pc);
    pm -= Math.floor(pm);
    const index = (0.8 + 1.6 * vel) * Math.exp(-t / (tau * 0.4)) + 0.2;
    const a = Math.exp(-t / tau);
    out[i] = lp.process(Math.sin(TAU * pc + index * Math.sin(TAU * pm))) * a * k;
  }
  fadeEdges(out, sr, 0.3, 10);
  return out;
}

export default {
  name: "bell",
  family: "percussion",
  percussive: true,
  description: "FM celesta/glockenspiel bell with long shimmering decay. Magic, sparkles, music-box melodies.",
  role: ["melody", "harmony"],
  range: ["C5", "C8"],
  slideCents: 0, // fixed pitches: a glissando is a run of notes
  gliss: "white", // a glide is a glissando over the white keys (renderer.ts glissRun)
  gain: 0.28,
  styles: {
    retro: bell,
    chip: chip({ wave: "pulse12", a: 0, d: 0.6, s: 0, r: 0, ring: true }),
  },
} satisfies InstrumentDef;
