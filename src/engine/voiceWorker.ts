/** Worker thread of parallel.ts: renders the voices it is sent, and stores them in the cache. */
import { parentPort } from "node:worker_threads";
import { type VoiceJob, type VoiceResult, playVoice, styleGain } from "./renderer.js";
import { INSTRUMENTS, type InstrumentName } from "./instruments/index.js";
import type { Style } from "./types.js";
import { ENGINE_ID, writeVoice } from "./voiceCache.js";

export type Task = { id: number } & ({ job: VoiceJob; store?: { dir: string; key: string } } | { gain: { instrument: InstrumentName; style: Style; sr: number } });
export type Reply = { engine: string } | { id: number; result: VoiceResult } | { id: number; gain: number } | { id: number; error: string };

const port = parentPort!;
const send = (r: Reply, move: ArrayBuffer[] = []) => port.postMessage(r, move);

port.on("message", (t: Task) => {
  try {
    if ("gain" in t) return send({ id: t.id, gain: styleGain(INSTRUMENTS[t.gain.instrument], t.gain.style, t.gain.sr) });
    const r = playVoice(t.job);
    if (t.store && !r.short) writeVoice(t.store.dir, t.store.key, r);
    // own copies: an instrument may keep or share the arrays it returned, and moving them would empty them
    const voice = r.voice && (Array.isArray(r.voice) ? ([r.voice[0].slice(), r.voice[1].slice()] as [Float32Array, Float32Array]) : r.voice.slice());
    send({ id: t.id, result: { ...r, voice } }, voice ? (Array.isArray(voice) ? voice : [voice]).map((c) => c.buffer as ArrayBuffer) : []);
  } catch (e) {
    send({ id: t.id, error: e instanceof Error ? e.message : String(e) });
  }
});
send({ engine: ENGINE_ID });
