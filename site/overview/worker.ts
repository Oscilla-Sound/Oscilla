import { MODELS, modelStyle } from "../../src/model/index.js";
import { INSTRUMENTS } from "../../src/engine/instruments/index.js";
// Web Worker for the Overview page's interactive 3-style comparison demo.
// Renders the demo score off the main thread and returns stereo PCM + stats.
import { renderScore } from "../../src/engine/renderer.js";
import { ScoreSchema } from "../../src/schema.js";

self.onmessage = (e: MessageEvent) => {
  const { id, score, style } = e.data;
  try {
    const parsed = ScoreSchema.safeParse({ ...score, style });
    if (!parsed.success) {
      throw new Error(parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    }
    const sc = parsed.data;
    if (sc.reverb_type === "auto") {
      sc.reverb_type = sc.tracks.some((t) => (t.style ?? sc.style) === "model" || (t.style ?? sc.style) === "real") ? "hall" : "classic";
    }
    const t0 = performance.now();
    const name = sc.tracks[0]?.instrument;
    const tune = e.data.tune;
    const res = (() => {
      if (!Number.isFinite(tune) || (name !== "harp" && name !== "violin" && name !== "piano"))
        return renderScore(sc, 44100);
      const model = MODELS[name];
      const key = name === "piano" ? "strike" : "beta";
      const styles = INSTRUMENTS[name].styles;
      const original = styles.model;
      try {
        styles.model = modelStyle({ ...model, params: { ...model.params, [key]: tune } });
        return renderScore(sc, 44100);
      } finally {
        styles.model = original;
      }
    })();
    const ms = Math.round(performance.now() - t0);
    const chs = res.channels.length === 1 ? [res.channels[0], res.channels[0].slice()] : res.channels;
    (self as any).postMessage(
      { id, style, chs, sampleRate: 44100, stats: res.stats, warnings: res.warnings, ms },
      chs.map((c) => c.buffer),
    );
  } catch (err) {
    (self as any).postMessage({ id, style, error: (err as Error).message });
  }
};
