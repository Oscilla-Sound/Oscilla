// Web Worker of songs.html: a score, rendered from its beginning on with the whole mix (reverb, echo, ducking), as in the file.
//
// in:  { kind: "open", score, gain?, holdSec } | { kind: "go" }
//      gain: what the finished file is raised by (site/episodes/manifest.json); 1 when it is not known.
//      The first holdSec seconds are rendered at once, before anyone presses play; the rest waits for "go".
// out: { kind: "start", seconds, cost } then { kind: "block", at, L, R, spent } (16-bit samples) ... then { kind: "done", gain }
//      | { kind: "error", error }
//      cost[i]: a rough share of the work until the sound at 5 s x i is there; spent: seconds of rendering so far.
import { INSTRUMENTS } from "../../src/engine/instruments/index.js";
import { planScore, playVoice, styleGain, TempoMap } from "../../src/engine/renderer.js";
import { type Score, ScoreSchema } from "../../src/schema.js";

const SR = 44100;
const post = (m: unknown, transfer: ArrayBuffer[] = []) => (self as any).postMessage(m, transfer);
let go = false;
let wake: (() => void) | null = null;

/** the work is mostly the notes: each counts by its length, at the time it starts */
function roughCost(score: Score, seconds: number): number[] {
  const tempo = new TempoMap(score.bpm, score.tempo_changes ?? []);
  const cost = new Array(Math.ceil(seconds / 5) + 2).fill(0);
  for (const tr of score.tracks)
    for (let r = 0; r < (tr.repeat?.times ?? 1); r++)
      for (const n of tr.notes) {
        const at = n.start_beat + r * (tr.repeat?.every_beats ?? 0);
        const t = tempo.sec(at);
        const k = Math.min(cost.length - 1, Math.floor(t / 5) + 1);
        cost[k] += (0.3 + tempo.sec(at + n.duration_beats) - t) * (Array.isArray(n.pitch) ? n.pitch.length : 1);
      }
  cost[0] = 0.001;
  for (let k = 1; k < cost.length; k++) cost[k] += cost[k - 1];
  return cost;
}

async function open(input: unknown, gain: number, holdSec: number) {
  let t0 = performance.now();
  let spent = 0;
  const parsed = ScoreSchema.safeParse(input);
  if (!parsed.success) throw new Error(parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  const plan = planScore(parsed.data, SR);
  const mix = plan.stream((x) => x * gain);
  post({ kind: "start", seconds: plan.seconds, cost: roughCost(parsed.data, plan.seconds) });
  let at = 0;
  const to16 = (x: Float32Array) => Int16Array.from(x, (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767));
  const put = (block: Float32Array[]) => {
    if (!block[0].length) return;
    const L = to16(block[0]);
    const R = to16(block[1] ?? block[0]);
    post({ kind: "block", at, L, R, spent: spent + (performance.now() - t0) / 1000 }, [L.buffer, R.buffer]);
    at += block[0].length;
  };
  const matched = new Set<string>();
  for (const i of mix.order) {
    if (!go && at >= holdSec * SR) {
      spent += (performance.now() - t0) / 1000;
      await new Promise<void>((r) => { wake = r; });
      t0 = performance.now();
    }
    const { jobs } = plan.notes[i];
    if (jobs.length) {
      const { instrument, style } = jobs[0];
      const key = `${instrument}|${style}`;
      if (!matched.has(key)) {
        matched.add(key);
        plan.setGain(instrument, style, styleGain(INSTRUMENTS[instrument], style, SR));
      }
    }
    const block = mix.take(i, jobs.map(playVoice));
    if (block) put(block);
  }
  const { rest, result } = mix.end();
  put(rest);
  post({ kind: "done", gain: result.gain });
}

self.onmessage = (e: MessageEvent) => {
  if (e.data.kind === "go") {
    go = true;
    wake?.();
    return;
  }
  open(e.data.score, e.data.gain ?? 1, e.data.holdSec ?? 1e9).catch((err) => post({ kind: "error", error: (err as Error).message }));
};
