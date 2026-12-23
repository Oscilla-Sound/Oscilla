import { Biquad } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { velAmp } from "../voices/common.js";
import { karplusStrong } from "../voices/retro.js";

function gayageum(ctx: NoteContext): Rendered {
  const t60 = Math.min(3, Math.max(0.6, 2.2 * Math.pow(2, -(ctx.midi - 57) / 24)));
  const s = karplusStrong(ctx, { t60, brightness: 1400, maxLen: 3.5, ringAfterOff: 1.2 });
  const body = new Biquad("peaking", ctx.sampleRate, 150, 1.2, 3);
  const lp = new Biquad("lowpass", ctx.sampleRate, 4000, 0.7);
  const k = velAmp(ctx.vel);
  for (let i = 0; i < s.length; i++) s[i] = lp.process(body.process(s[i])) * k;
  return s;
}

export default {
  name: "gayageum",
  family: "korean",
  percussive: true,
  nativeTremolo: true, // the model re-plucks the ringing string itself
  description:
    "gayageum (가야금): Korean 12-string zither (sanjo type), silk strings on movable bridges, plucked with the fingertip. model: a physical model (silk waveguide strings, long paulownia body; no recordings). Tuned to a pentatonic set A2 D3 E3 G3 A3 B3 D4 E4 G4 A4 B4 D5; other notes are pressed beside the bridge (tension up, slightly shorter and darker). Long notes get nonghyeon (농현; an upward-only, slow vibrato) by default; korean.nonghyeon sets its depth; gayageum.press presses the string up after the pluck and shakes it there. Chuseong (추성) / toeseong (퇴성) / jeonseong (전성) with pitch_bend, glide_beats and vibrato. retro: Karplus-Strong.",
  role: ["melody", "harmony"],
  range: ["A2", "F5"],
  slideCents: 300, // a press bends continuously up to a minor third; wider glides step
  gain: 0.75,
  styles: {
    retro: gayageum,
    chip: chip({ wave: "pulse25", a: 0, d: 0.5, s: 0, r: 0, ring: true }),
  },
} satisfies InstrumentDef;
