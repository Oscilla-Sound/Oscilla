import { adsr, type ADSR, Biquad, TAU, WhiteNoise } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { att, buffer, velAmp, vibRamp } from "../voices/common.js";

// 2. flute — woodwind
// ---------------------------------------------------------------------------
function flute(ctx: NoteContext): Rendered {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const env: ADSR = { attack: att(0.06, ctx), decay: 0.25, sustain: 0.88, release: 0.14 };
  const out = buffer(dur + env.release + 0.05, sr);
  const amp = adsr(out.length, sr, dur, env);
  const noise = new WhiteNoise(rng);
  const breathBp = new Biquad("bandpass", sr, Math.min(7000, 1800 + freq * 1.5), 1.3);
  const lp = new Biquad("lowpass", sr, 6000, 0.7);
  const vibPhase = rng() * TAU;
  const k = velAmp(vel);
  let ph = rng();
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const vr = vibRamp(t, 0.15, 0.35);
    const lfo = Math.sin(TAU * 5.2 * t + vibPhase);
    const f = freq * (1 + 0.0028 * vr * lfo);
    ph += f / sr;
    if (ph >= 1) ph -= 1;
    const x = TAU * ph;
    const tone = Math.sin(x) + 0.12 * Math.sin(2 * x) + 0.04 * Math.sin(3 * x);
    // breath: a chiff burst during the first 60 ms plus a faint continuous air layer
    const chiff = t < 0.06 ? Math.sin((Math.PI * t) / 0.06) : 0;
    const air = breathBp.process(noise.next()) * (0.55 * chiff * (0.5 + vel) + 0.05);
    const tremolo = 1 + 0.08 * vr * lfo;
    out[i] = lp.process(tone * tremolo + air) * amp[i] * k;
  }
  return out;
}

export default {
  name: "flute",
  family: "orchestral",
  description: "Flute. model: a physical air-jet model driving the bore; harder blowing (velocity, dynamics) is brighter, and the breath follows the dynamics inside a note. retro: sine + soft 2nd/3rd harmonics, breathy chiff, 5.2 Hz vibrato. Gentle, pastoral lead.",
  role: ["melody"],
  range: ["C4", "C7"],
  slideCents: 0, // no continuous slides: a glide is a slur, a bend moves in semitones (user, 2026-12-19)
  gain: 0.34,
  styles: {
    retro: flute,
    chip: chip({ wave: "triangle", a: 0.03, d: 0.1, s: 0.9, r: 0.08, vib: [0.2, 12, 5.5] }),
  },
} satisfies InstrumentDef;
