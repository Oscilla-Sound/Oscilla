import { adsr, type ADSR, Biquad, cents, Osc, TAU, WhiteNoise } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { choirReal } from "../voices/choir.js";
import { att, velAmp, vibRamp } from "../voices/common.js";

// choir — "aah" ensemble via parallel formant filters (stereo)
// ---------------------------------------------------------------------------
function choir(ctx: NoteContext): Rendered {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const env: ADSR = { attack: att(0.3, ctx), decay: 0.5, sustain: 0.9, release: 0.45 };
  const n = Math.ceil((dur + env.release + 0.06) * sr);
  const amp = adsr(n, sr, dur, env);
  const srcL = new Float32Array(n);
  const srcR = new Float32Array(n);
  const voices: [number, Float32Array][] = [[-12, srcL], [-4, srcL], [6, srcL], [-7, srcR], [3, srcR], [11, srcR]];
  for (const [dc, dst] of voices) {
    const osc = new Osc("saw", sr, rng());
    const rate = 4.8 + rng() * 0.8;
    const ph = rng() * TAU;
    const base = freq * cents(dc);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      dst[i] += osc.next(base * (1 + 0.005 * vibRamp(t, 0.2, 0.5) * Math.sin(TAU * rate * t + ph)));
    }
  }
  // vowel "ah": F1 800, F2 1150, F3 2900, F4 3900 Hz
  const formants: [number, number, number][] = [[800, 6, 1], [1150, 8, 0.55], [2900, 12, 0.14], [3900, 14, 0.1]];
  const noise = new WhiteNoise(rng);
  const bank = () => formants.map(([f, q, g]) => [new Biquad("bandpass", sr, f, q), g] as const);
  const bl = bank();
  const br = bank();
  const hpL = new Biquad("highpass", sr, 100, 0.7);
  const hpR = new Biquad("highpass", sr, 100, 0.7);
  const k = velAmp(vel) * 6.2;
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const breath = noise.next() * 0.15;
    let l = 0;
    let r = 0;
    for (const [f, g] of bl) l += f.process(srcL[i] / 3 + breath) * g;
    for (const [f, g] of br) r += f.process(srcR[i] / 3 + breath) * g;
    L[i] = hpL.process(l) * amp[i] * k;
    R[i] = hpR.process(r) * amp[i] * k;
  }
  return [L, R];
}

export default {
  name: "choir",
  description: "Choir pad \"aah\", stereo: a bed of held chords, a whole chord on one track. Use this for any choir colour; sung words need the beta instrument voice, only if the user asked for them. retro = 6 voices through vowel formant filters; model = 8 detuned additive singers with vowel formants (no physical model yet); chip = one pulse voice. Epic sustained chords, sacred or ominous moods.",
  role: ["pad", "harmony"],
  range: ["C3", "C6"],
  gain: 0.4,
  family: "orchestral",
  styles: {
    retro: choir,
    model: choirReal, // no physical model yet: the additive formant choir
    chip: chip({ wave: "pulse50", a: 0.2, d: 0.3, s: 0.8, r: 0.3, vib: [0.2, 18, 5] }),
  },
} satisfies InstrumentDef;
