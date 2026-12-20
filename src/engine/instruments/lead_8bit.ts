import { adsr, type ADSR, Biquad, cents, Osc, TAU } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { att, buffer, velAmp, vibRamp } from "../voices/common.js";

// 6. lead_8bit — 25% pulse chiptune lead
// ---------------------------------------------------------------------------
function lead8bit(ctx: NoteContext): Rendered {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const env: ADSR = { attack: att(0.004, ctx), decay: 0.12, sustain: 0.68, release: 0.07 };
  const out = buffer(dur + env.release + 0.03, sr);
  const amp = adsr(out.length, sr, dur, env);
  const osc = new Osc("pulse", sr, 0);
  osc.pulseWidth = 0.25;
  const lp = new Biquad("lowpass", sr, 7500, 0.7);
  const vibPhase = rng() * TAU;
  const k = velAmp(vel);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const glide = cents(-40 * Math.exp(-t / 0.022)); // quick scoop into pitch
    const vib = 1 + 0.003 * vibRamp(t, 0.2, 0.25) * Math.sin(TAU * 6 * t + vibPhase);
    out[i] = lp.process(osc.next(freq * glide * vib)) * amp[i] * k;
  }
  return out;
}

export default {
  name: "lead_8bit",
  description: "Chiptune lead: 25% pulse wave, quick pitch scoop, delayed vibrato, crisp ADSR. Classic NES/Game Boy melody.",
  role: ["melody"],
  range: ["C4", "C7"],
  gain: 0.28,
  styles: {
    retro: lead8bit,
    chip: chip({ wave: "pulse25", a: 0, d: 0.15, s: 0.65, r: 0.05, vib: [0.2, 12, 6], slide: 30 }),
  },
} satisfies InstrumentDef;
