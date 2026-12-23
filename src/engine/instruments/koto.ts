import { Biquad } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { velAmp } from "../voices/common.js";
import { karplusStrong } from "../voices/retro.js";

function koto(ctx: NoteContext): Rendered {
  const t60 = Math.min(3.5, Math.max(0.7, 2.6 * Math.pow(2, -(ctx.midi - 57) / 24)));
  const s = karplusStrong(ctx, { t60, brightness: 3200, maxLen: 4, ringAfterOff: 1.5 });
  const body = new Biquad("peaking", ctx.sampleRate, 100, 1.2, 3);
  const k = velAmp(ctx.vel);
  for (let i = 0; i < s.length; i++) s[i] = body.process(s[i]) * k;
  return s;
}

export default {
  name: "koto",
  family: "japanese",
  percussive: true,
  nativeTremolo: true, // the model re-plucks the ringing string itself
  description:
    "koto (箏): Japanese 13-string zither, plucked with hard fingerpicks (tsume): brighter, crisper and longer-ringing than the gayageum. model: a physical model (waveguide strings, long paulownia body; no recordings). Tuned to hirajoshi with a low first string: D3 G3 A3 B♭3 D4 E♭4 G4 A4 B♭4 D5 E♭5 G5 A5; other notes are pressed beside the bridge (oshide, slightly shorter and darker). koto.sukui (up-scoop), koto.hikiiro (pitch sinks and returns), koto.tsukiiro (pitch jumps up and back); ato-oshi (press after the pluck) with pitch_bend; vibrato is played as yuri-iro (upward only). retro: Karplus-Strong.",
  role: ["melody", "harmony"],
  range: ["D3", "C6"],
  slideCents: 300, // a press bends continuously up to a minor third; wider glides step
  gain: 1.3,
  styles: {
    retro: koto,
    chip: chip({ wave: "pulse25", a: 0, d: 0.6, s: 0, r: 0, ring: true }),
  },
} satisfies InstrumentDef;
