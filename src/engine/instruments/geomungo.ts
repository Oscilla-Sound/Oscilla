import { Biquad } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { velAmp } from "../voices/common.js";
import { karplusStrong } from "../voices/retro.js";

function geomungo(ctx: NoteContext): Rendered {
  const t60 = Math.min(3.5, Math.max(0.7, 2.6 * Math.pow(2, -(ctx.midi - 46) / 24)));
  const s = karplusStrong(ctx, { t60, brightness: 900, maxLen: 4, ringAfterOff: 1.4 });
  const body = new Biquad("peaking", ctx.sampleRate, 120, 1.2, 4);
  const lp = new Biquad("lowpass", ctx.sampleRate, 3000, 0.7);
  const k = velAmp(ctx.vel);
  for (let i = 0; i < s.length; i++) s[i] = lp.process(body.process(s[i])) * k;
  return s;
}

export default {
  name: "geomungo",
  family: "korean",
  percussive: true,
  nativeTremolo: true,
  description:
    "geomungo (거문고): Korean 6-string zither, thick silk strings, struck with a bamboo stick (suldae, 술대); strings 2–3 are stopped on 16 frets, 1/5/6 ring open (E♭3, B♭2). Lower and darker than the gayageum; a down-stroke also knocks the stick on the leather pad (a woody body knock that grows with how hard you play: soft strokes are dark and barely knock; marcato = daejeom (대점), a big knock). Add-ons geomungo.stroke (1 = tteul (뜰), up-pluck, no knock), geomungo.jachul (left-hand finger pluck), geomungo.sweep (a chord as one stroke across the strings). model: a physical model (no recordings). Long notes get upward nonghyeon (농현) by default; korean.nonghyeon sets its depth. retro: Karplus-Strong.",
  role: ["melody", "bass"],
  range: ["Eb2", "Ab4"],
  slideCents: 400, // pushing the string across a fret bends it continuously up to a major third
  slideRuns: true, // a wider glide slides over the frets
  chordStroke: true, // a chord is one suldae (술대) stroke across the strings (the voice staggers them)
  gain: 0.75,
  styles: {
    retro: geomungo,
    chip: chip({ wave: "pulse25", a: 0, d: 0.6, s: 0, r: 0, ring: true }),
  },
} satisfies InstrumentDef;
