// Web Worker: progressive time-sliced per-track stem streamer for songs.html.
//
// in:  { id, kind: "stream", score, holdSec } | { id, kind: "go" } | { kind: "cancel", id }
//      The start of the song (holdSec seconds) is rendered at once, before anyone presses play; the rest waits for "go".
// out: { id, kind: "chunk", chunkIndex, totalChunks, startSec, endSec, totalSec, tracks: [{ trackIdx, L, R }] }
//      then { id, kind: "done", totalSec } | { id, kind: "error", error }
//
// Each track's notes are rendered dry (reverb: 0, delay: undefined, normalize: false) into
// progressive bar windows (2 bars first for fast playback start, then 4 bars per chunk).
// The main thread routes each track to its own GainNode + shared procedural ConvolverNode,
// so per-track Mute/Unmute is 0 ms instant and playback begins after the very first chunk.
import { renderScore, TempoMap } from "../../src/engine/renderer.js";
import { DYNAMIC_MARKS, ScoreSchema, type Score } from "../../src/schema.js";

const SR = 44100;
let cancelledId = -1;
let goId = -1;
let wake: (() => void) | null = null;

const dynNum = (l: number | string): number => (typeof l === "number" ? l : (DYNAMIC_MARKS as Record<string, number>)[l] ?? 0.8);

function bpmAtBeat(baseBpm: number, changes: { beat: number; bpm: number; ramp?: boolean }[], beat: number): number {
  const pts = [...changes].sort((a, b) => a.beat - b.beat);
  let curBeat = 0;
  let curBpm = baseBpm;
  for (const p of pts) {
    if (p.beat > curBeat) {
      if (beat <= p.beat) {
        if (p.ramp) {
          const u = (beat - curBeat) / (p.beat - curBeat);
          return curBpm + (p.bpm - curBpm) * u;
        }
        return curBpm;
      }
      curBeat = p.beat;
      curBpm = p.bpm;
    } else if (p.beat === curBeat) {
      curBpm = p.bpm;
    }
  }
  return curBpm;
}

function sliceTempo(baseBpm: number, changes: { beat: number; bpm: number; ramp?: boolean }[] | undefined, b0: number, b1: number) {
  const src = changes ?? [];
  const startBpm = bpmAtBeat(baseBpm, src, b0);
  const out: { beat: number; bpm: number; ramp?: boolean }[] = [];
  for (const p of [...src].sort((a, b) => a.beat - b.beat)) {
    if (p.beat > b0 && p.beat < b1) {
      out.push({ beat: p.beat - b0, bpm: p.bpm, ramp: p.ramp });
    } else if (p.beat >= b1 && p.ramp) {
      // Carry active ramp end clamped to window end
      out.push({ beat: b1 - b0, bpm: bpmAtBeat(baseBpm, src, b1), ramp: true });
      break;
    }
  }
  return { bpm: startBpm, tempo_changes: out.length ? out : undefined };
}

function sliceDynamics(points: { beat: number; level: number | string }[] | undefined, b0: number, b1: number) {
  if (!points || !points.length) return undefined;
  const pts = [...points].sort((a, b) => a.beat - b.beat);
  // Active level at b0
  let level0 = dynNum(pts[0].level);
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.beat <= b0) {
      level0 = dynNum(p.level);
    } else {
      const prev = i > 0 ? pts[i - 1] : null;
      if (prev) {
        const u = (b0 - prev.beat) / Math.max(1e-6, p.beat - prev.beat);
        level0 = dynNum(prev.level) + (dynNum(p.level) - dynNum(prev.level)) * u;
      }
      break;
    }
  }
  const out: { beat: number; level: number | string }[] = [{ beat: 0, level: Math.max(0, Math.min(1, level0)) }];
  for (const p of pts) {
    if (p.beat > b0 && p.beat < b1) out.push({ beat: p.beat - b0, level: p.level });
    else if (p.beat >= b1) {
      const prev = out[out.length - 1];
      const prevOrigBeat = prev.beat + b0;
      const u = (b1 - prevOrigBeat) / Math.max(1e-6, p.beat - prevOrigBeat);
      const endLevel = dynNum(prev.level) + (dynNum(p.level) - dynNum(prev.level)) * Math.max(0, Math.min(1, u));
      out.push({ beat: b1 - b0, level: Math.max(0, Math.min(1, endLevel)) });
      break;
    }
  }
  return out;
}

function slicePedalLane(lane: { beat: number; value: number }[] | undefined, b0: number, b1: number) {
  if (!lane || !lane.length) return undefined;
  const pts = [...lane].sort((a, b) => a.beat - b.beat);
  let val0 = 0;
  for (const p of pts) {
    if (p.beat <= b0) val0 = p.value;
    else break;
  }
  const out: { beat: number; value: number }[] = [{ beat: 0, value: val0 }];
  for (const p of pts) {
    if (p.beat > b0 && p.beat < b1) out.push({ beat: p.beat - b0, value: p.value });
  }
  return out;
}

function expandNotes(track: Score["tracks"][number]) {
  const times = track.repeat?.times ?? 1;
  const every = track.repeat?.every_beats ?? 0;
  const flat: typeof track.notes = [];
  for (let r = 0; r < times; r++) {
    for (const n of track.notes) {
      flat.push({ ...n, start_beat: n.start_beat + r * every });
    }
  }
  return flat;
}

self.onmessage = async (e: MessageEvent) => {
  const msg = e.data;
  if (msg.kind === "go") {
    goId = Math.max(goId, msg.id);
    wake?.();
    return;
  }
  if (msg.kind === "cancel") {
    cancelledId = Math.max(cancelledId, msg.id ?? 0);
    return;
  }

  const { id } = msg;
  try {
    const parsed = ScoreSchema.safeParse(msg.score);
    if (!parsed.success) {
      throw new Error(parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    }
    const score = parsed.data;
    const [tsNum] = score.time_signature.split("/").map(Number);
    const barBeats = Math.max(1, tsNum || 4);

    // Flatten repeated notes per track & find total song end beat
    const flatTracks = score.tracks.map(expandNotes);
    let endBeat = score.length_beats ?? 0;
    for (const notes of flatTracks) {
      for (const n of notes) endBeat = Math.max(endBeat, n.start_beat + n.duration_beats);
    }
    endBeat = Math.max(barBeats, Math.ceil(endBeat / barBeats) * barBeats);

    const tempo = new TempoMap(score.bpm, score.tempo_changes ?? []);
    const totalSec = tempo.sec(endBeat);

    // Build windows: 2 bars first for fast startup, then 4 bars each
    const windows: [number, number][] = [];
    let cur = 0;
    let first = true;
    while (cur < endBeat) {
      const span = (first ? 2 : 4) * barBeats;
      const next = Math.min(endBeat, cur + span);
      windows.push([cur, next]);
      cur = next;
      first = false;
    }

    const totalChunks = windows.length;
    for (let ci = 0; ci < totalChunks; ci++) {
      const startSec = tempo.sec(windows[ci][0]);
      while (startSec >= (msg.holdSec ?? 0) && goId < id) await new Promise<void>((r) => { wake = r; });
      if (cancelledId >= id) return;
      const [b0, b1] = windows[ci];
      const endSec = tempo.sec(b1);
      const slicedTempo = sliceTempo(score.bpm, score.tempo_changes, b0, b1);
      const slicedPedals = score.pedals
        ? {
            sustain: slicePedalLane(score.pedals.sustain, b0, b1),
            sostenuto: slicePedalLane(score.pedals.sostenuto, b0, b1),
            soft: slicePedalLane(score.pedals.soft, b0, b1),
          }
        : undefined;

      const tracksOut: { trackIdx: number; L: Float32Array; R: Float32Array }[] = [];
      const transfers: ArrayBuffer[] = [];

      for (let ti = 0; ti < score.tracks.length; ti++) {
        if (cancelledId >= id) return;
        const winNotes = flatTracks[ti]
          .filter((n) => n.start_beat >= b0 && n.start_beat < b1)
          .map((n) => ({ ...n, start_beat: n.start_beat - b0 }));
        if (!winNotes.length) continue;

        const winTracks = score.tracks.map((tr, j) => {
          const cleanTrack = { ...tr, repeat: undefined };
          if (j === ti) {
            return {
              ...cleanTrack,
              notes: winNotes,
              dynamics: sliceDynamics(tr.dynamics, b0, b1),
            };
          }
          return { ...cleanTrack, notes: [] };
        });

        const winScore: Score = {
          ...score,
          bpm: slicedTempo.bpm,
          tempo_changes: slicedTempo.tempo_changes,
          pedals: slicedPedals,
          reverb: 0,
          delay: undefined,
          normalize: false,
          loop: false,
          length_beats: undefined,
          tracks: winTracks,
        };

        const res = renderScore(winScore, SR);
        const L = res.channels[0];
        const R = res.channels.length > 1 ? res.channels[1] : L.slice();
        tracksOut.push({ trackIdx: ti, L, R });
        transfers.push(L.buffer, R.buffer);
      }

      (self as any).postMessage(
        { id, kind: "chunk", chunkIndex: ci, totalChunks, startSec, endSec, totalSec, tracks: tracksOut },
        transfers,
      );
    }

    (self as any).postMessage({ id, kind: "done", totalSec });
  } catch (err) {
    (self as any).postMessage({ id, kind: "error", error: (err as Error).message });
  }
};
