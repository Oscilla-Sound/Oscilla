import { TAU, WhiteNoise } from "../oscillators.js";
import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
import { chipDrum } from "../voices/chip.js";
import { buffer, velAmp } from "../voices/common.js";

// retro janggu: two decaying sines with a falling pitch (gungpyeon low, chaepyeon high) and a short stick click.
// The physical model (style "model") is src/model/instruments/janggu_phys.ts.
const STROKES: Record<number, { gung: number; chae: number; edge?: boolean; grace?: boolean }> = {
  35: { gung: 1, chae: 0.8 }, // deong (덩)
  36: { gung: 1, chae: 0 }, // kung (쿵)
  37: { gung: 0.6, chae: 0 }, // gungpyeon hand (궁편 손)
  38: { gung: 0, chae: 1 }, // deok (덕)
  39: { gung: 0, chae: 1, grace: true }, // gideok (기덕)
  40: { gung: 0, chae: 0.8, edge: true }, // byeonjuk deok (변죽 덕)
};

function hit(out: Float32Array, sr: number, at: number, k: number, s: (typeof STROKES)[number], rng: () => number) {
  const noise = new WhiteNoise(rng);
  let pg = rng() * TAU;
  let pc = rng() * TAU;
  for (let i = 0; at + i < out.length; i++) {
    const t = i / sr;
    const fg = 92 * (1 + 0.15 * Math.exp(-t / 0.04));
    const fc = (s.edge ? 260 : 225) * (1 + 0.08 * Math.exp(-t / 0.02));
    pg += (TAU * fg) / sr;
    pc += (TAU * fc) / sr;
    const g = s.gung * Math.sin(pg) * Math.exp(-t / 0.18);
    const c = s.chae * (Math.sin(pc) * Math.exp(-t / (s.edge ? 0.04 : 0.07)) + 0.5 * noise.next() * Math.exp(-t / 0.006));
    out[at + i] += k * (g + c);
    if (t > 1.2) break;
  }
}

function janggu(ctx: NoteContext): Rendered | null {
  const s = STROKES[Math.round(ctx.midi)];
  if (!s) return null;
  const { sampleRate: sr, rng } = ctx;
  const roll = ctx.articulation === "tremolo";
  const out = buffer((roll ? ctx.dur : 0) + 1.3, sr);
  const k = velAmp(ctx.vel);
  if (s.grace) {
    hit(out, sr, 0, k * 0.4, s, rng);
    hit(out, sr, Math.round(0.085 * sr), k, s, rng);
  } else if (roll) {
    const gap = s.chae ? 1 / 26 : 1 / 14;
    for (let t = 0; t < ctx.dur; t += gap) hit(out, sr, Math.round(t * sr), k * (1 - 0.45 * (t / ctx.dur)), s, rng);
  } else hit(out, sr, 0, k, s, rng);
  return out;
}

export default {
  name: "janggu",
  family: "percussion",
  percussive: true,
  nativeTremolo: true,
  unpitched: true,
  calNotes: [36, 38],
  strokeMap: "B1 deong 덩 (both heads), C2 kung 쿵 (gungpyeon, gungchae), C#2 gungpyeon hand 궁편 손 (palm), D2 deok 덕 (chaepyeon, yeolchae), D#2 gideok 기덕, E2 byeonjuk deok 변죽 덕 (rim-side, thin)",
  description:
    "janggu (장구): Korean hourglass drum, two leather heads joined by a narrow neck. Notes are strokes (gueum, 구음): B1 deong 덩 (both heads), C2 kung 쿵 (gungpyeon 궁편, low head, gungchae 궁채 stick), C#2 gungpyeon with the palm, D2 deok 덕 (chaepyeon 채편, high head, thin yeolchae 열채 stick), D#2 gideok 기덕 (a light grace then deok, the deok lands 85 ms after the note start), E2 byeonjuk deok 변죽 덕 (struck near the rim: thin, sharp). tremolo = deoreoreoreo 더러러러 (yeolchae bounce roll on D2/E2; gungchae roll on C2). staccato / choke = hand damping, accent / marcato = harder. model: a physical model (leather membranes, air coupling through the neck, paulownia bowls; no recordings). retro: decaying sines + click.",
  role: ["percussion"],
  range: ["B1", "E2"],
  gain: 0.5,
  styles: {
    retro: janggu,
    chip: chipDrum,
  },
} satisfies InstrumentDef;
