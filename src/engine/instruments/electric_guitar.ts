import { Biquad } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { velAmp } from "../voices/common.js";
import { karplusStrong } from "../voices/retro.js";

function electricGuitar(ctx: NoteContext): Rendered {
  const t60 = Math.min(5, Math.max(1, 4 * Math.pow(2, -(ctx.midi - 52) / 24)));
  const s = karplusStrong(ctx, { t60, brightness: 1800, maxLen: 5, ringAfterOff: 1.2 });
  const mid = new Biquad("peaking", ctx.sampleRate, 900, 0.8, 4);
  const lp = new Biquad("lowpass", ctx.sampleRate, 4500, 0.7);
  const k = velAmp(ctx.vel);
  for (let i = 0; i < s.length; i++) s[i] = Math.tanh(1.5 * lp.process(mid.process(s[i]))) * k;
  return s;
}

export default {
  name: "electric_guitar",
  family: "guitar",
  percussive: true,
  nativeTremolo: true, // tremolo picking: the model re-picks the ringing string itself
  description:
    "Solid-body electric guitar through a tube amp and a 12\" speaker. model: a physical model (waveguide strings, magnetic pickups read where they sit, pickup coil circuit, tube stages, speaker; no recordings). Clean by default; add-on guitar.drive 0..1 = amp gain, guitar.pickup 0 neck … 1 bridge, guitar.palm_mute, guitar.pick. Techniques: legato = hammer-on/pull-off, harmonics, tremolo picking, bends up to a whole tone (pitch_bend), slides (glide_beats). retro: Karplus-Strong.",
  role: ["melody", "harmony"],
  range: ["E2", "D6"],
  slideCents: 200, // whole-tone string bends; wider glides step fret by fret (a slide)
  slideRuns: true, // a wider glide slides over the frets
  gain: 0.75,
  styles: {
    retro: electricGuitar,
    chip: chip({ wave: "pulse25", a: 0, d: 0.9, s: 0.3, r: 0.05 }),
  },
} satisfies InstrumentDef;
