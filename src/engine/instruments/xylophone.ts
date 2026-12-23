import { Biquad, fadeEdges, TAU, WhiteNoise } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { buffer, velAmp } from "../voices/common.js";

// 3. xylophone — FM mallet
// ---------------------------------------------------------------------------
function xylophone(ctx: NoteContext): Rendered {
  const { freq, midi, vel, sampleRate: sr, rng } = ctx;
  // higher bars ring shorter; ~0.25 s at C5
  const tau = Math.min(0.32, Math.max(0.07, 0.25 * Math.pow(2, -(midi - 72) / 24))) / 3;
  const out = buffer(tau * 7.5 + 0.02, sr);
  const noise = new WhiteNoise(rng);
  const clickHp = new Biquad("highpass", sr, 2500, 0.8);
  const lp = new Biquad("lowpass", sr, 9000, 0.7);
  const k = velAmp(vel);
  let pc = 0; // carrier phase
  let pm = rng(); // modulator phase (ratio 3.5: inharmonic, woody)
  let p3 = 0; // tuned 3rd-harmonic bar mode
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const index = (0.4 + 2.4 * vel) * Math.exp(-t / 0.018) + 0.12;
    pm += (freq * 3.5) / sr;
    pc += freq / sr;
    p3 += (freq * 3) / sr;
    const mod = index * Math.sin(TAU * pm);
    const body = Math.sin(TAU * pc + mod) * Math.exp(-t / tau);
    const overtone = 0.22 * Math.sin(TAU * p3) * Math.exp(-t / (tau * 0.35));
    const click = clickHp.process(noise.next()) * 0.35 * Math.exp(-t / 0.0025);
    out[i] = lp.process(body + overtone + click) * k;
  }
  fadeEdges(out, sr, 0.2, 6);
  return out;
}

export default {
  name: "xylophone",
  family: "percussion",
  percussive: true,
  description: "FM mallet percussion: woody inharmonic strike, instant attack, fast ~0.25 s decay. Bouncy ostinatos and counter-melodies.",
  role: ["melody", "harmony"],
  range: ["F4", "C7"],
  slideCents: 0, // fixed pitches: a glissando is a run of notes
  gliss: "white", // a glide is a glissando over the white keys (renderer.ts glissRun)
  gain: 0.7,
  styles: {
    retro: xylophone,
    chip: chip({ wave: "pulse50", a: 0, d: 0.14, s: 0, r: 0, ring: true }),
  },
} satisfies InstrumentDef;
