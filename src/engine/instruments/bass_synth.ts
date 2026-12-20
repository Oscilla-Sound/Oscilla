import { adsr, type ADSR, Biquad, Osc } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { buffer, velAmp } from "../voices/common.js";

// 8. bass_synth — triangle + sub square through punchy lowpass
// ---------------------------------------------------------------------------
function bassSynth(ctx: NoteContext): Rendered {
  const { freq, dur, vel, sampleRate: sr } = ctx;
  const env: ADSR = { attack: 0.004, decay: 0.22, sustain: 0.78, release: 0.06 };
  const out = buffer(dur + env.release + 0.03, sr);
  const amp = adsr(out.length, sr, dur, env);
  const tri = new Osc("triangle", sr, 0.25);
  const sub = new Osc("square", sr, 0);
  const lp = new Biquad("lowpass", sr, 400, 1.1);
  const hp = new Biquad("highpass", sr, 28, 0.7);
  const k = velAmp(vel);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    if ((i & 15) === 0) lp.set(400 + 1000 * vel * Math.exp(-t / 0.045), 1.1);
    const s = 0.8 * tri.next(freq) + 0.4 * sub.next(freq * 0.5);
    out[i] = Math.tanh(1.4 * hp.process(lp.process(s))) * amp[i] * k;
  }
  return out;
}

export default {
  name: "bass_synth",
  description: "Retro bass: triangle + octave-down square through a punchy 400 Hz lowpass. Use for all bass lines.",
  role: ["bass"],
  range: ["E1", "G3"],
  gain: 0.53,
  styles: {
    retro: bassSynth,
    chip: chip({ wave: "triangle", a: 0.005, d: 0.1, s: 0.9, r: 0.03 }),
  },
} satisfies InstrumentDef;
