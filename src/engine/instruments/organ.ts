import { adsr, type ADSR, Biquad, TAU, WhiteNoise } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { buffer, velAmp } from "../voices/common.js";

// 11. organ — additive drawbar organ with tremolo
// ---------------------------------------------------------------------------
function organ(ctx: NoteContext): Rendered {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const env: ADSR = { attack: 0.012, decay: 0.1, sustain: 1, release: 0.09 };
  const out = buffer(dur + env.release + 0.03, sr);
  const amp = adsr(out.length, sr, dur, env);
  // drawbars 16', 8', 4', 2 2/3', 2'
  const ratios = [0.5, 1, 2, 3, 4];
  const levels = [0.45, 1, 0.55, 0.32, 0.25];
  const phases = ratios.map(() => rng());
  const noise = new WhiteNoise(rng);
  const clickBp = new Biquad("bandpass", sr, 2500, 1.0);
  const lp = new Biquad("lowpass", sr, 5500, 0.7);
  const trPh = rng() * TAU;
  const k = velAmp(vel) * 0.38;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    let s = 0;
    for (let h = 0; h < ratios.length; h++) {
      const f = freq * ratios[h];
      if (f > sr * 0.45) continue;
      phases[h] += f / sr;
      phases[h] -= Math.floor(phases[h]);
      s += levels[h] * Math.sin(TAU * phases[h]);
    }
    const click = clickBp.process(noise.next()) * 0.6 * Math.exp(-t / 0.004);
    const trem = 1 + 0.07 * Math.sin(TAU * 6.2 * t + trPh);
    out[i] = lp.process(s * trem + click) * amp[i] * k;
  }
  return out;
}

export default {
  name: "organ",
  family: "keys",
  description: "Additive drawbar organ (16'/8'/4'/2⅔'/2') with key click and tremolo. Churches, castles, spooky dungeons.",
  role: ["harmony", "pad"],
  range: ["C2", "C6"],
  slideCents: 0, // fixed pitches: a glissando is a run of notes
  gliss: "white", // a glide is a glissando over the white keys (renderer.ts glissRun)
  gain: 0.42,
  styles: {
    retro: organ,
    chip: chip({ wave: "pulse50", a: 0.01, d: 0.05, s: 1, r: 0.04 }),
  },
} satisfies InstrumentDef;
