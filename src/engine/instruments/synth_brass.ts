import { adsr, type ADSR, Biquad, cents, Osc } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { att, buffer, velAmp } from "../voices/common.js";

// 7. synth_brass — dual saw with swept lowpass
// ---------------------------------------------------------------------------
function synthBrass(ctx: NoteContext): Rendered {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const env: ADSR = { attack: att(0.035, ctx), decay: 0.3, sustain: 0.78, release: 0.16 };
  const out = buffer(dur + env.release + 0.04, sr);
  const amp = adsr(out.length, sr, dur, env);
  const o1 = new Osc("saw", sr, rng());
  const o2 = new Osc("saw", sr, rng());
  const lp = new Biquad("lowpass", sr, freq * 2, 1.6);
  const lp2 = new Biquad("lowpass", sr, 6000, 0.7);
  const k = velAmp(vel);
  const sweep = 1200 + 3800 * vel;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    if ((i & 15) === 0) {
      const fenv = t < 0.07 ? t / 0.07 : 0.45 + 0.55 * Math.exp(-(t - 0.07) / 0.3);
      lp.set(freq * 1.3 + sweep * fenv * amp[i], 1.6);
    }
    const blat = cents(-22 * Math.exp(-t / 0.03));
    const s = 0.5 * (o1.next(freq * blat * cents(-7)) + o2.next(freq * blat * cents(7)));
    out[i] = lp2.process(lp.process(s)) * amp[i] * k;
  }
  return out;
}

export default {
  name: "synth_brass",
  description: "16-bit retro brass: dual saws with a swept lowpass 'blat' on attack. Heroic stabs and fanfares.",
  role: ["melody", "harmony"],
  range: ["F3", "C6"],
  gain: 0.42,
  styles: {
    retro: synthBrass,
    chip: chip({ wave: "pulse25", a: 0.03, d: 0.2, s: 0.7, r: 0.08 }),
  },
} satisfies InstrumentDef;
