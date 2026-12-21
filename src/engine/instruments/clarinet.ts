import { adsr, type ADSR, Biquad, Osc, TAU, WhiteNoise } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { att, buffer, velAmp } from "../voices/common.js";

function clarinet(ctx: NoteContext): Rendered {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const env: ADSR = { attack: att(0.04, ctx), decay: 0.2, sustain: 0.92, release: 0.1 };
  const out = buffer(dur + env.release + 0.04, sr);
  const amp = adsr(out.length, sr, dur, env);
  const sq = new Osc("square", sr, rng()); // odd harmonics = hollow clarinet tone
  const saw = new Osc("saw", sr, rng());
  const lp = new Biquad("lowpass", sr, Math.min(4500, freq * 4 + 700 + 1200 * vel), 0.75);
  const pk = new Biquad("peaking", sr, 1500, 1.2, 2);
  const hp = new Biquad("highpass", sr, 120, 0.7);
  const noise = new WhiteNoise(rng);
  const nBp = new Biquad("bandpass", sr, 1800, 1.0);
  const k = velAmp(vel);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const f = freq * (1 + 0.0007 * Math.sin(TAU * 4.5 * t));
    const s = sq.next(f) + 0.08 * saw.next(f) + nBp.process(noise.next()) * 0.03;
    out[i] = hp.process(pk.process(lp.process(s))) * amp[i] * k;
  }
  return out;
}

export default {
  name: "clarinet",
  description: "Clarinet: hollow, woody (odd harmonics in the low register), no vibrato. model: a physical single reed driving a cylindrical bore. Mellow melodies and inner harmony.",
  role: ["melody", "harmony"],
  range: ["D3", "A#6"],
  slideCents: 0, // no continuous slides: a glide is a slur, a bend moves in semitones (user, 2026-12-19)
  gain: 0.21,
  family: "orchestral",
  styles: {
    retro: clarinet,
    chip: chip({ wave: "pulse50", a: 0.02, d: 0.1, s: 0.9, r: 0.05 }),
  },
} satisfies InstrumentDef;
