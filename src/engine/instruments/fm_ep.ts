import { adsr, type ADSR, Biquad, TAU } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { buffer, velAmp } from "../voices/common.js";

// 4. fm_ep — DX7-style 2-op electric piano with tine transient
// ---------------------------------------------------------------------------
function fmEp(ctx: NoteContext): Rendered {
  const { freq, midi, dur, vel, sampleRate: sr, rng } = ctx;
  const decay = Math.min(3.5, Math.max(0.8, 2.4 * Math.pow(2, -(midi - 60) / 24)));
  const env: ADSR = { attack: 0.002, decay, sustain: 0.18, release: 0.3 };
  const out = buffer(dur + env.release + 0.05, sr);
  const amp = adsr(out.length, sr, dur, env);
  const lp = new Biquad("lowpass", sr, 7500, 0.7);
  const k = velAmp(vel);
  let pc = rng();
  let pm = rng();
  let pt = rng(); // tine modulator (ratio 14)
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    pc += freq / sr;
    pm += freq / sr;
    pt += (freq * 14) / sr;
    pc -= Math.floor(pc);
    pm -= Math.floor(pm);
    pt -= Math.floor(pt);
    // velocity opens the FM index: harder = brighter "bark"
    const index = (0.5 + 2.0 * vel) * Math.exp(-t / 0.35) + 0.35;
    const tone = Math.sin(TAU * pc + index * Math.sin(TAU * pm));
    const tine = 0.22 * vel * Math.exp(-t / 0.045) * Math.sin(TAU * pc + 1.6 * Math.sin(TAU * pt));
    out[i] = lp.process(tone + tine) * amp[i] * k;
  }
  return out;
}

export default {
  name: "fm_ep",
  family: "keys",
  description: "DX7-style 2-operator FM electric piano with a bell-like tine transient and gentle decay. Chords and comping.",
  role: ["harmony", "melody"],
  range: ["C3", "C6"],
  slideCents: 0, // fixed pitches: a glissando is a run of notes
  gliss: "white", // a glide is a glissando over the white keys (renderer.ts glissRun)
  gain: 0.3,
  styles: {
    retro: fmEp,
    chip: chip({ wave: "pulse25", a: 0, d: 0.8, s: 0.25, r: 0.1 }),
  },
} satisfies InstrumentDef;
