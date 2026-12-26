/** Retro and chip voices for the Japanese stroke-map instruments (taiko, tsuzumi, japanese_perc). */
import { TAU, WhiteNoise } from "../oscillators.js";
import type { NoteContext, Rendered } from "../types.js";
import { chipDrum } from "./chip.js";
import { buffer, velAmp } from "./common.js";

/** instruments whose notes are strokes or gestures of their own, not pitches and not the General MIDI drum map */
export const JP_STROKES = new Set<string>(["taiko", "tsuzumi", "japanese_perc", "transition_fx"]);
/** kits on the General MIDI drum map */
export const isKit = (instrument: string): boolean => instrument === "drum_kit" || instrument === "drum_machine";

export interface RetroStroke {
  /** sine partials: [Hz, level, decay s] */
  p: [number, number, number][];
  /** relative pitch change at the start and its time, s (drum: falls from 1 + drop) */
  drop?: number;
  dropT?: number;
  /** click level and decay, s */
  click?: number;
  clickT?: number;
  len: number;
  /** strokes per second of a roll */
  roll: number;
  /** drum_kit note this stroke becomes in chip style */
  chip: number;
}

const times = (ctx: NoteContext, rate: number): number[] => {
  const t = [0];
  if (ctx.articulation === "tremolo") for (let x = 1 / rate; x < ctx.dur - 0.3 / rate; x += 1 / rate) t.push(x);
  return t;
};

export const retroStrokes = (map: Record<number, RetroStroke>) => (ctx: NoteContext): Rendered | null => {
  const s = map[Math.round(ctx.midi)];
  if (!s) return null;
  const { sampleRate: sr, rng } = ctx;
  const at = times(ctx, s.roll);
  const short = ctx.articulation === "staccato" || ctx.articulation === "choke" ? 0.35 : 1;
  const out = buffer(at[at.length - 1] + s.len, sr);
  const noise = new WhiteNoise(rng);
  const k = velAmp(ctx.vel);
  const N = Math.round(s.len * sr);
  for (const t0 of at) {
    const i0 = Math.round(t0 * sr);
    const ph = s.p.map(() => rng() * TAU);
    for (let i = 0; i < N && i0 + i < out.length; i++) {
      const t = i / sr;
      const f = 1 + (s.drop ?? 0) * Math.exp(-t / (s.dropT ?? 0.04));
      let y = (s.click ?? 0) * noise.next() * Math.exp(-t / (s.clickT ?? 0.005));
      for (let q = 0; q < s.p.length; q++) {
        ph[q] += (TAU * s.p[q][0] * f) / sr;
        y += s.p[q][1] * Math.sin(ph[q]) * Math.exp(-t / (s.p[q][2] * short));
      }
      out[i0 + i] += k * y * Math.min(1, (N - i) / (0.01 * sr));
    }
  }
  return out;
};

export const chipStrokes = (map: Record<number, RetroStroke>) => (ctx: NoteContext): Rendered | null => {
  const s = map[Math.round(ctx.midi)];
  if (!s) return null;
  const at = times(ctx, s.roll);
  const one = chipDrum({ ...ctx, midi: s.chip }) as Float32Array | null;
  if (!one || at.length === 1) return one;
  const out = buffer(at[at.length - 1] + one.length / ctx.sampleRate, ctx.sampleRate);
  for (const t of at) {
    const i0 = Math.round(t * ctx.sampleRate);
    for (let i = 0; i < one.length && i0 + i < out.length; i++) out[i0 + i] += one[i];
  }
  return out;
};
