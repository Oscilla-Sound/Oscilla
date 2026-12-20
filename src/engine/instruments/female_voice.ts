import { adsr, type ADSR, Biquad, Osc, TAU } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { att, buffer, velAmp, vibRamp } from "../voices/common.js";

/** retro: one saw through the vowel's first three formants (the physical model is style "model") */
const RETRO_FORMANTS: Record<string, [number, number, number]> = {
  // Peterson & Barney (1952) female averages (as in the model's vowel targets)
  a: [850, 1220, 2810],
  e: [575, 2520, 3000],
  i: [310, 2790, 3310],
  o: [494, 811, 2700],
  u: [370, 950, 2670],
  m: [280, 1030, 2490],
};

function femaleVoice(ctx: NoteContext): Rendered {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const env: ADSR = { attack: att(0.05, ctx), decay: 0.1, sustain: 0.95, release: 0.08 };
  const out = buffer(dur + env.release + 0.04, sr);
  const amp = adsr(out.length, sr, dur, env);
  const osc = new Osc("saw", sr, rng());
  const [f1, f2, f3] = RETRO_FORMANTS[ctx.vowel ?? "a"] ?? RETRO_FORMANTS.a;
  const b1 = new Biquad("bandpass", sr, Math.max(f1, freq * 1.1), 5);
  const b2 = new Biquad("bandpass", sr, f2, 8);
  const b3 = new Biquad("bandpass", sr, f3, 12);
  const vibPh = rng() * TAU;
  const k = velAmp(vel) * 3;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const f = freq * (1 + 0.025 * vibRamp(t, 0.35, 0.4) * Math.sin(TAU * 5.6 * t + vibPh));
    const s = osc.next(f);
    out[i] = (b1.process(s) + 0.5 * b2.process(s) + 0.15 * b3.process(s)) * amp[i] * k;
  }
  return out;
}

export default {
  name: "female_voice",
  description:
    'Solo female voice (soprano / alto), sung on vowels — no words. Set the vowel per note or per track: "vowel": "a" | "e" (Korean 에) | "i" | "o" (Korean 오) | "u" | "m" (hum, mouth closed). model: a physical model (vocal-fold opening shaped like real folds, airflow and breath noise driven by the lungs, a lossy vocal-tract tube with soft walls, a windpipe below and a nasal branch; no recordings). Soft = breathy and darker, loud = fuller; held notes get a light vibrato after about 0.45 s; a phrase starts with a small slide up into the note ("vibrato": "none" = straight tone). Legato notes (and glides) are one phrase in one breath: one continuous voice whose pitch and vowel move smoothly from note to note; accent/marcato = firmer onset. Slides freely (glide_beats, pitch_bend). On high notes the singer opens the jaw (vowels move toward "a"). retro: saw through vowel formants.',
  role: ["melody"],
  range: ["F3", "C6"],
  // legato steps take 0.1 s and start 40 ms before the beat (design value, v11: slower, more human than 60 ms / 25 ms)
  phrase: { step: 0.1, lead: 0.04 },
  gain: 0.5,
  family: "vocal",
  styles: {
    retro: femaleVoice,
    chip: chip({ wave: "pulse25", a: 0.03, d: 0.1, s: 0.9, r: 0.08, vib: [0.35, 18, 5.6] }),
  },
} satisfies InstrumentDef;
