import { adsr, type ADSR, Biquad, Osc, TAU } from "../oscillators.js";
import { parseSyllable, syllableLead } from "../../model/physical/syllable.js";
import { voiceBreathIn } from "../../model/instruments/voice_phys.js";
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
  // rounded values for the Korean ㅓ ㅡ ㅐ (design)
  eo: [650, 1050, 2800],
  eu: [400, 1450, 2800],
  ae: [700, 2150, 2950],
  aw: [600, 900, 2700],
  u: [370, 950, 2670],
  m: [280, 1030, 2490],
};

function retroVoice(ctx: NoteContext): Rendered {
  const { freq, dur, vel, sampleRate: sr, rng } = ctx;
  const env: ADSR = { attack: att(0.05, ctx), decay: 0.1, sustain: 0.95, release: 0.08 };
  const out = buffer(dur + env.release + 0.04, sr);
  const amp = adsr(out.length, sr, dur, env);
  const osc = new Osc("saw", sr, rng());
  const [f1, f2, f3] = RETRO_FORMANTS[parseSyllable(ctx.vowel).vowel] ?? RETRO_FORMANTS.a;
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
  name: "voice",
  description:
    'BETA: DO NOT USE unless the user explicitly asked for singing, vocals or sung lyrics (a request for a "song" is not that): words are unclear and it is not optimized yet. Singer or small choir, one melody line, one syllable per note. model: a physical model of the vocal folds, windpipe, throat, mouth and nose, no recordings. Pick the singer with track "voice": solo women, men and in between ("clear_female" default, "warm_male"…), choirs of four ("choir_soprano", "choir_alto", "choir_tenor", "choir_bass", "choir_kids"), pop, children and old voices; each has its own comfortable range (see the schema of `voice`). Set the syllable per note or track with "syllable": a Hangul syllable ("별"), or Latin letters: consonant + vowel + final ("la", "ha", "byeol"); "m" hums. Consonants are sung just before the beat, the vowel lands on it; notes that touch are sung in one breath. Words are only partly understandable: simple open syllables work best. Fine-tune with addons voice.gender, voice.age, voice.depth, voice.throat, voice.larynx, voice.breath, voice.firmness, voice.nasal, voice.vibrato, voice.drift, voice.glide, voice.falsetto, voice.diction, voice.singers (0..1; all but gender, age, depth, throat, larynx and singers can change from note to note); at the edges of a breath voice.onset, voice.scoop, voice.inhale, voice.support (first note) and voice.ending (last note). Slides freely. retro / chip: vowels only, no singers.',
  role: ["melody"],
  range: ["F2", "A5"],
  calNotes: [70],
  leadIn: syllableLead,
  breathIn: voiceBreathIn,
  phrase: true,
  gain: 0.5,
  family: "vocal",
  styles: {
    retro: retroVoice,
    chip: chip({ wave: "pulse25", a: 0.03, d: 0.1, s: 0.9, r: 0.08, vib: [0.35, 18, 5.6] }),
  },
} satisfies InstrumentDef;
