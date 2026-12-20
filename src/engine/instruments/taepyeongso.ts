import { adsr, type ADSR, Biquad, Osc, TAU } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { att, buffer, velAmp, vibRamp } from "../voices/common.js";

// retro: a bright, nasal saw through reed-like peaks (the physical model is style "model")
function taepyeongso(ctx: NoteContext): Rendered {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const env: ADSR = { attack: att(0.02, ctx), decay: 0.15, sustain: 0.95, release: 0.08 };
  const out = buffer(dur + env.release + 0.04, sr);
  const amp = adsr(out.length, sr, dur, env);
  const osc = new Osc("saw", sr, rng());
  const f1 = new Biquad("peaking", sr, 1400, 2, 10);
  const f2 = new Biquad("peaking", sr, 3200, 2.5, 7);
  const hp = new Biquad("highpass", sr, 300, 0.7);
  const vibPh = rng() * TAU;
  const k = velAmp(vel);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const f = freq * (1 + 0.012 * vibRamp(t, 0.45, 0.5) * Math.sin(TAU * 4.6 * t + vibPh));
    out[i] = hp.process(f2.process(f1.process(osc.next(f)))) * amp[i] * k;
  }
  return out;
}

export default {
  name: "taepyeongso",
  description:
    "taepyeongso (태평소): Korean conical double-reed shawm with a flared metal bell — piercing, brassy and very loud; the outdoor horn of daechwita (대취타) and nongak (농악). model: a physical model (free double reed in the mouth, wide cone with finger holes, metal bell; no recordings). Held notes get a wide vibrato that starts late; bends and falls (kkeokneun sori 꺾는 소리, sigimsae 시김새) with pitch_bend / glide_beats up to 200 cents, wider ones step. Upper octave by overblowing. retro: saw with reed peaks.",
  role: ["melody"],
  range: ["C4", "D6"],
  slideCents: 200, // breath and lip bend the pitch continuously up to a whole tone (design value)
  gain: 0.27,
  family: "korean",
  styles: {
    retro: taepyeongso,
    chip: chip({ wave: "pulse12", a: 0.01, d: 0.1, s: 0.9, r: 0.05, vib: [0.45, 12, 4.6] }),
  },
} satisfies InstrumentDef;
