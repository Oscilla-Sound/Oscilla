import { Biquad } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { velAmp } from "../voices/common.js";
import { karplusStrong } from "../voices/retro.js";

function acousticGuitar(ctx: NoteContext): Rendered {
  const t60 = Math.min(4, Math.max(0.8, 3.2 * Math.pow(2, -(ctx.midi - 52) / 24)));
  const s = karplusStrong(ctx, { t60, brightness: 2200, maxLen: 4, ringAfterOff: 1.6 });
  const body = new Biquad("peaking", ctx.sampleRate, 200, 1.2, 3);
  const lp = new Biquad("lowpass", ctx.sampleRate, 6000, 0.7);
  const k = velAmp(ctx.vel);
  for (let i = 0; i < s.length; i++) s[i] = lp.process(body.process(s[i])) * k;
  return s;
}

export default {
  name: "acoustic_guitar",
  family: "guitar",
  percussive: true,
  nativeTremolo: true, // tremolo picking: the model re-picks the ringing string itself
  description:
    "Steel-string acoustic guitar, picked. model: a physical model (waveguide strings on frets, pick contact, body modes; no recordings). Strings ring on after the written value; staccato damps with the fretting hand. Strum a chord by staggering start_beat 15–30 ms per string. Techniques: legato = hammer-on/pull-off, harmonics, tremolo picking, bends (pitch_bend), slides (glide_beats). Add-ons: guitar.palm_mute, guitar.pick. retro: Karplus-Strong.",
  role: ["harmony", "melody"],
  range: ["E2", "B5"],
  slideCents: 100, // a bend of up to a semitone; wider glides step fret by fret (a slide)
  slideRuns: true, // a wider glide slides over the frets
  gain: 0.75,
  styles: {
    retro: acousticGuitar,
    chip: chip({ wave: "pulse25", a: 0, d: 0.6, s: 0, r: 0, ring: true }),
  },
} satisfies InstrumentDef;
