// Web Worker: a finished song, rendered from its beginning on with the whole mix (reverb, echo, ducking), as in the file.
//
// in:  { score, gain }   gain: what the finished file is raised by (site/songs/*.json, made by scripts/site-songs.mjs)
// out: { kind: "start" } then { kind: "block", at, L, R } (16-bit samples) ... then { kind: "done", gain } | { kind: "error", error }
import { INSTRUMENTS } from "../../src/engine/instruments/index.js";
import { planScore, playVoice, styleGain } from "../../src/engine/renderer.js";
import { ScoreSchema } from "../../src/schema.js";

const SR = 44100;
const post = (m: unknown, transfer: ArrayBuffer[] = []) => (self as any).postMessage(m, transfer);

self.onmessage = (e: MessageEvent) => {
  try {
    const plan = planScore(ScoreSchema.parse(e.data.score), SR);
    const gain: number = e.data.gain;
    const mix = plan.stream((x) => x * gain);
    let at = 0;
    const to16 = (x: Float32Array) => Int16Array.from(x, (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767));
    const put = (block: Float32Array[]) => {
      if (!block[0].length) return;
      const L = to16(block[0]);
      const R = to16(block[1] ?? block[0]);
      post({ kind: "block", at, L, R }, [L.buffer, R.buffer]);
      at += block[0].length;
    };
    post({ kind: "start" });
    const matched = new Set<string>();
    for (const i of mix.order) {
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
  } catch (err) {
    post({ kind: "error", error: (err as Error).message });
  }
};
