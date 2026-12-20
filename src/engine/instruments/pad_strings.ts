import { adsr, type ADSR, Biquad, cents, Osc, TAU } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { att, velAmp } from "../voices/common.js";

// 9. pad_strings — warm, wide ensemble pad (stereo)
// ---------------------------------------------------------------------------
function padStrings(ctx: NoteContext): Rendered {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const env: ADSR = { attack: att(0.4, ctx), decay: 0.6, sustain: 0.9, release: 0.5 };
  const n = Math.ceil((dur + env.release + 0.05) * sr);
  const amp = adsr(n, sr, dur, env);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const sL = new Osc("saw", sr, rng());
  const sR = new Osc("saw", sr, rng());
  const tri = new Osc("triangle", sr, rng());
  const lpL = new Biquad("lowpass", sr, 2200, 0.6);
  const lpR = new Biquad("lowpass", sr, 2200, 0.6);
  const hpL = new Biquad("highpass", sr, 110, 0.7);
  const hpR = new Biquad("highpass", sr, 110, 0.7);
  const ph1 = rng() * TAU;
  const ph2 = rng() * TAU;
  const k = velAmp(vel);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    // slow ensemble chorus: detune drifts a few cents
    const dl = cents(-11 + 3 * Math.sin(TAU * 0.31 * t + ph1));
    const dr = cents(11 + 3 * Math.sin(TAU * 0.37 * t + ph2));
    const a = sL.next(freq * dl);
    const b = sR.next(freq * dr);
    const c = tri.next(freq);
    L[i] = hpL.process(lpL.process(0.75 * a + 0.2 * b + 0.55 * c)) * amp[i] * k;
    R[i] = hpR.process(lpR.process(0.2 * a + 0.75 * b + 0.55 * c)) * amp[i] * k;
  }
  return [L, R];
}

export default {
  name: "pad_strings",
  description: "Warm stereo string pad: 3 detuned saw/triangle voices, 0.4 s attack, 0.5 s release, ensemble chorus. Sustained chords.",
  role: ["pad", "harmony"],
  range: ["C3", "C6"],
  gain: 0.22,
  styles: {
    retro: padStrings,
    chip: chip({ wave: "pulse25", a: 0.25, d: 0.3, s: 0.7, r: 0.3, vib: [0.3, 10, 5.5] }),
  },
} satisfies InstrumentDef;
