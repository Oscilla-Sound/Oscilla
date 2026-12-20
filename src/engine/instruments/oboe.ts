import { adsr, type ADSR, Biquad, Osc, TAU, WhiteNoise } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { att, buffer, velAmp, vibRamp } from "../voices/common.js";

// Reeds (oboe, clarinet)
// ---------------------------------------------------------------------------
function oboe(ctx: NoteContext): Rendered {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const env: ADSR = { attack: att(0.035, ctx), decay: 0.2, sustain: 0.9, release: 0.1 };
  const out = buffer(dur + env.release + 0.04, sr);
  const amp = adsr(out.length, sr, dur, env);
  const osc = new Osc("saw", sr, rng());
  const f1 = new Biquad("peaking", sr, 1100, 2.5, 9); // nasal reed formants
  const f2 = new Biquad("peaking", sr, 2800, 3.0, 6);
  const lp = new Biquad("lowpass", sr, 5000, 0.7);
  const hp = new Biquad("highpass", sr, 250, 0.7);
  const noise = new WhiteNoise(rng);
  const nBp = new Biquad("bandpass", sr, 2500, 1.2);
  const vibPh = rng() * TAU;
  const k = velAmp(vel);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const f = freq * (1 + 0.003 * vibRamp(t, 0.2, 0.3) * Math.sin(TAU * 5.5 * t + vibPh));
    const s = f2.process(f1.process(osc.next(f))) + nBp.process(noise.next()) * 0.04;
    out[i] = hp.process(lp.process(s)) * amp[i] * k;
  }
  return out;
}

export default {
  name: "oboe",
  description: "Oboe: nasal, singing double reed. model: a physical double reed driving a conical bore. Pastoral or plaintive solos.",
  role: ["melody"],
  range: ["Bb3", "G6"],
  slideCents: 0, // no continuous slides: a glide is a slur, a bend moves in semitones (user, 2026-12-19)
  gain: 0.27,
  family: "orchestral",
  styles: {
    retro: oboe,
    chip: chip({ wave: "pulse12", a: 0.02, d: 0.1, s: 0.85, r: 0.06, vib: [0.25, 10, 6] }),
  },
} satisfies InstrumentDef;
