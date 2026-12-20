import { Biquad } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { velAmp } from "../voices/common.js";
import { karplusStrong } from "../voices/retro.js";

function bassGuitar(ctx: NoteContext): Rendered {
  const t60 = Math.min(4, Math.max(1, 3.5 * Math.pow(2, -(ctx.midi - 33) / 24)));
  const s = karplusStrong(ctx, { t60, brightness: 600, maxLen: 4, ringAfterOff: 0.4 });
  const lp = new Biquad("lowpass", ctx.sampleRate, 2500, 0.7);
  const k = velAmp(ctx.vel);
  for (let i = 0; i < s.length; i++) s[i] = lp.process(s[i]) * k;
  return s;
}

export default {
  name: "bass_guitar",
  family: "guitar",
  percussive: true,
  nativeTremolo: true,
  description:
    "4-string electric bass, played with the fingers, pickups into a DI. model: a physical model (long stiff waveguide strings, finger contact, magnetic pickups, coil circuit, tube DI preamp; no recordings). Add-ons: guitar.pick (1 = played with a pick), guitar.pickup 0 neck … 1 bridge, guitar.palm_mute, guitar.drive. legato = hammer-on, slides with glide_beats. retro: Karplus-Strong.",
  role: ["bass"],
  range: ["E1", "C4"],
  slideCents: 100, // small bends; wider glides step fret by fret (a slide)
  slideRuns: true, // a wider glide slides over the frets
  gain: 0.7,
  styles: {
    retro: bassGuitar,
    chip: chip({ wave: "triangle", a: 0.003, d: 0.5, s: 0.4, r: 0.04 }),
  },
} satisfies InstrumentDef;
