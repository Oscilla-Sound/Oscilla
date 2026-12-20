import { Biquad, fadeEdges, TAU, WhiteNoise } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chipTimpani } from "../voices/chip.js";
import { buffer, velAmp } from "../voices/common.js";

// timpani — modal kettle drum, with a native roll for articulation "tremolo"
// ---------------------------------------------------------------------------
interface TimpaniModes {
  ratios: number[];
  amps: number[];
  taus: number[];
  mallet: number;
}
const TIMPANI_RETRO: TimpaniModes = { ratios: [1, 1.504, 1.742, 2.0, 2.245, 2.494], amps: [1, 0.5, 0.3, 0.25, 0.15, 0.1], taus: [1.4, 0.9, 0.7, 0.6, 0.45, 0.35], mallet: 1200 };

const timpani = (ctx: NoteContext): Rendered => timpaniModal(ctx, TIMPANI_RETRO);

function timpaniModal(ctx: NoteContext, M: TimpaniModes): Rendered {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const { ratios, amps, taus } = M;
  const roll = ctx.articulation === "tremolo";
  const len = roll ? dur + 2.2 : Math.min(3.5, dur + 2.2);
  const out = buffer(len, sr);
  const decays = taus.map((tau) => Math.exp(-1 / (tau * sr)));
  const level = new Float64Array(ratios.length);
  const phases = ratios.map(() => rng());
  const noise = new WhiteNoise(rng);
  const malletLp = new Biquad("lowpass", sr, M.mallet, 0.7);
  const strokeGap = Math.round(sr / 15);
  const strokes = roll ? Math.max(1, Math.floor((dur * sr) / strokeGap)) : 1;
  let mallet = 0;
  let lastStroke = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    if (i % strokeGap === 0 && i / strokeGap < strokes) {
      const sv = roll ? 0.55 + 0.1 * ((i / strokeGap) % 2) + 0.05 * rng() : 1;
      for (let m = 0; m < ratios.length; m++) level[m] += (amps[m] * sv - level[m]) * (roll ? 0.45 : 1);
      mallet = 0.45 * sv;
      lastStroke = i;
    }
    const ts = (i - lastStroke) / sr;
    const tension = 1 + 0.02 * Math.exp(-ts / 0.08); // pitch settles after each hit
    let s = 0;
    for (let m = 0; m < ratios.length; m++) {
      phases[m] += (freq * ratios[m] * tension) / sr;
      phases[m] -= Math.floor(phases[m]);
      s += Math.sin(TAU * phases[m]) * level[m];
      level[m] *= decays[m];
    }
    s += malletLp.process(noise.next()) * mallet * Math.exp(-ts / 0.012);
    out[i] = Math.tanh(1.2 * s) * velAmp(vel);
    if (t > len - 0.15) out[i] *= (len - t) / 0.15;
  }
  fadeEdges(out, sr, 0.1, 5);
  return out;
}

export default {
  name: "timpani",
  description: "Timpani: tuned kettle drum with modal synthesis. Hits on tonic/dominant; articulation \"tremolo\" = roll (combine with track dynamics for a crescendo roll).",
  role: ["percussion", "bass"],
  range: ["D2", "C4"],
  gain: 0.45,
  percussive: true,
  nativeTremolo: true,
  family: "orchestral",
  styles: {
    retro: timpani,
    chip: chipTimpani,
  },
} satisfies InstrumentDef;
