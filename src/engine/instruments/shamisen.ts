import { Biquad } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { velAmp } from "../voices/common.js";
import { karplusStrong } from "../voices/retro.js";

function shamisen(ctx: NoteContext): Rendered {
  const t60 = Math.min(1.6, Math.max(0.4, 1.2 * Math.pow(2, -(ctx.midi - 57) / 24)));
  const s = karplusStrong(ctx, { t60, brightness: 5000, maxLen: 2, ringAfterOff: 0.8 });
  const body = new Biquad("peaking", ctx.sampleRate, 900, 1.2, 6);
  const k = velAmp(ctx.vel);
  for (let i = 0; i < s.length; i++) s[i] = body.process(s[i]) * k;
  return s;
}

export default {
  name: "shamisen",
  family: "japanese",
  percussive: true,
  nativeTremolo: true, // the model strikes the ringing string itself
  description:
    "shamisen (三味線): Japanese three-string lute with a fretless neck and a skin-covered body, struck with a large plectrum (bachi) that also hits the skin: a dry snap with a buzzing tail (sawari). model: a physical model (modal strings, skin body, string 1 touching its ridge; no recordings). Open strings C3 F3 C4 (honchoshi); shamisen.root moves them to the song's key so the buzz answers. shamisen.tataki (hard Tsugaru stroke), shamisen.sukui (up-stroke), shamisen.hajiki (left-hand pluck), shamisen.uchi (left-hand hammer; also articulation legato), shamisen.suri (slide up into the note), shamisen.keshi (damp), shamisen.yuri (vibrato), shamisen.sawari (buzz, 0 = none). tremolo = fast down and up strokes. retro: Karplus-Strong.",
  role: ["melody", "bass"],
  range: ["C3", "C6"],
  slideCents: 1200, // fretless: a slide is smooth
  gain: 0.85,
  styles: {
    retro: shamisen,
    chip: chip({ wave: "pulse12", a: 0, d: 0.3, s: 0, r: 0, ring: true }),
  },
} satisfies InstrumentDef;
