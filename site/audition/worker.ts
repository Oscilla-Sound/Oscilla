// Web Worker for the Instrument Test Studio.
// Renders complete dry note buffers (reverb: 0, normalize: false) off the main thread
// and transfers each finished buffer in one shot (no chunk boundaries, zero stutter).
import { renderScore } from "../../src/engine/renderer.js";
import { ScoreSchema } from "../../src/schema.js";

const SR = 44100;
let cancelledId = -1;

self.onmessage = (e: MessageEvent) => {
  const msg = e.data;
  if (msg.kind === "cancel") {
    cancelledId = Math.max(cancelledId, msg.id ?? 0);
    return;
  }

  const { id, items } = msg as {
    id: number;
    items: Array<{
      cacheKey?: string;
      label: string;
      instrument: string;
      style: string;
      offsetSec: number;
      notes: Array<{
        pitch: number | string;
        start_beat: number;
        duration_beats: number;
        velocity: number;
        articulation?: string;
        vibrato?: string;
        addons?: Record<string, number>;
        syllable?: string;
      }>;
      trackAddons?: Record<string, number>;
      syllable?: string;
      /** singer of the voice instrument */
      voice?: string;
    }>;
  };

  const t0 = performance.now();
  try {
    for (const item of items) {
      if (cancelledId >= id) return;
      // the page writes seconds (60 bpm: a beat is a second). A wobble follows the beat, so it gets a dance tempo
      const bpm = item.instrument === "wobble_bass" ? 140 : 60;
      const beats = bpm / 60;
      const track: Record<string, unknown> = {
        instrument: item.instrument,
        volume: 0.9,
        notes: beats === 1 ? item.notes : item.notes.map((n) => ({ ...n, start_beat: n.start_beat * beats, duration_beats: n.duration_beats * beats })),
      };
      if (item.trackAddons && Object.keys(item.trackAddons).length > 0) track.addons = item.trackAddons;
      if (item.syllable) track.syllable = item.syllable;
      if (item.voice) track.voice = item.voice;

      const parsed = ScoreSchema.safeParse({
        bpm,
        style: item.style,
        reverb: 0,
        normalize: false,
        humanize: 0,
        seating: "none",
        tracks: [track],
      });
      if (!parsed.success) {
        throw new Error(parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
      }

      const res = renderScore(parsed.data, SR);
      if (cancelledId >= id) return;
      const L = res.channels[0];
      const R = res.channels.length > 1 ? res.channels[1] : L.slice();
      (self as any).postMessage(
        {
          id,
          kind: "note",
          cacheKey: item.cacheKey,
          chs: [L, R],
          sampleRate: SR,
          offsetSec: item.offsetSec,
          label: item.label,
          warnings: res.warnings,
        },
        [L.buffer, R.buffer],
      );
    }
    const ms = Math.round(performance.now() - t0);
    (self as any).postMessage({ id, kind: "end", ms });
  } catch (err) {
    (self as any).postMessage({ id, kind: "error", error: (err as Error).message });
  }
};
