import { Biquad, fadeEdges, Osc } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chip } from "../voices/chip.js";
import { buffer, velAmp } from "../voices/common.js";

// piano (retro) — 16-bit console piano: bright transient, decaying filter
// ---------------------------------------------------------------------------
function pianoRetro(ctx: NoteContext): Rendered {
  const { freq, midi, dur, vel, sampleRate: sr, rng } = ctx;
  const tau = Math.min(4, Math.max(0.4, 2.2 * Math.pow(2, -(midi - 60) / 18)));
  const out = buffer(Math.min(dur, tau * 3) + 0.35, sr);
  const tri = new Osc("triangle", sr, rng());
  const saw = new Osc("saw", sr, rng());
  const lp = new Biquad("lowpass", sr, 4000, 0.8);
  const k = velAmp(vel);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    if ((i & 15) === 0) lp.set(freq * 1.5 + (1500 + 4000 * vel) * Math.exp(-t / 0.25), 0.8);
    const damp = t > dur ? Math.exp(-(t - dur) / 0.08) : 1;
    const a = (0.75 * Math.exp(-t / (tau * 0.3)) + 0.25 * Math.exp(-t / tau)) * damp;
    out[i] = lp.process(0.7 * tri.next(freq) + 0.35 * saw.next(freq * 1.002)) * a * k;
  }
  fadeEdges(out, sr, 0.3, 6);
  return out;
}

export default {
  name: "piano",
  description: "Acoustic piano. model: a physical piano (stiff strings, hammer, damper, soundboard; sustain, soft and sostenuto pedals with the score `pedals`). retro: 16-bit console piano. Chords, arpeggios, melodies.",
  role: ["harmony", "melody"],
  range: ["A0", "C8"],
  slideCents: 0, // fixed pitches: a glissando is a run of notes
  gliss: "white", // a glide is a glissando over the white keys (renderer.ts glissRun)
  gain: 0.45,
  family: "keys",
  percussive: true,
  styles: {
    retro: pianoRetro,
    chip: chip({ wave: "pulse50", a: 0, d: 1.0, s: 0.2, r: 0.1 }),
  },
} satisfies InstrumentDef;
