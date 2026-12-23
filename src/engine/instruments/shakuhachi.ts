import { adsr, type ADSR, Biquad, TAU, WhiteNoise } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { att, buffer, velAmp, vibRamp } from "../voices/common.js";

// retro: sine with strong 2nd and 3rd harmonics, a short breath at the start, a wide vibrato that speeds up
// (the physical model is style "model": src/model/instruments/shakuhachi_phys.ts)
function shakuhachi(ctx: NoteContext): Rendered {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const env: ADSR = { attack: att(0.07, ctx), decay: 0.2, sustain: 0.9, release: 0.14 };
  const out = buffer(dur + env.release + 0.05, sr);
  const amp = adsr(out.length, sr, dur, env);
  const noise = new WhiteNoise(rng);
  const bp = new Biquad("bandpass", sr, Math.min(5000, freq * 3), 1.2);
  const k = velAmp(vel);
  let ph = rng(), vp = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const vr = vibRamp(t, 0.35, 0.5);
    vp += (2.6 + 2 * Math.min(1, t / 1.8)) / sr;
    const lfo = -Math.sin(TAU * vp);
    ph += (freq * Math.pow(2, (vr * lfo * 28) / 1200)) / sr;
    if (ph >= 1) ph -= 1;
    const x = TAU * ph;
    const tone = Math.sin(x) + (0.22 + 0.14 * vel) * Math.sin(2 * x) + (0.1 + 0.1 * vel) * Math.sin(3 * x) + 0.03 * Math.sin(4 * x);
    const air = bp.process(noise.next()) * (0.05 + 0.6 * Math.exp(-t / 0.05));
    out[i] = (tone * (1 + 0.15 * vr * lfo) + air) * amp[i] * k;
  }
  return out;
}

export default {
  name: "shakuhachi",
  family: "japanese",
  description:
    "shakuhachi (尺八): Japanese end-blown bamboo flute in D with five holes: calm, breathy, darker and more bending than the flute. model: a physical model (air jet over the open, face-covered end of the bore, five large holes; no recordings). Open notes D F G A C are full; the notes between them are half-holed and covered (meri), so softer and veiled. Default vibrato is yuri (head shake; shaku.yuri). shaku.meri, shaku.kari, shaku.nayashi (rise into the note), shaku.muraiki (explosive breath), shaku.komibuki (breath pulses), shaku.korokoro (rolling fingers), shaku.atari (finger-hit start); slides with glide_beats or pitch_bend; flutter = tamane. retro: sine with strong 2nd/3rd harmonics.",
  role: ["melody"],
  range: ["D4", "F6"],
  slideCents: 300, // head and half-holes slide smoothly up to about a minor third; wider glides step
  gain: 0.31,
  styles: {
    retro: shakuhachi,
    chip: chip({ wave: "triangle", a: 0.04, d: 0.1, s: 0.9, r: 0.1, vib: [0.35, 30, 4.6] }),
  },
} satisfies InstrumentDef;
