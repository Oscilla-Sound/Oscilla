#!/usr/bin/env node
// Prints a hash of every example song, every instrument × style and every SFX
// preset. Run before and after a refactor that should not change the sound:
//   npm run build && node scripts/fingerprint.mjs > before.json
//   ...change code...
//   npm run build && node scripts/fingerprint.mjs > after.json && diff before.json after.json
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const E = await import(join(root, "dist/engine/index.js"));
const { renderScore } = await import(join(root, "dist/engine/renderer.js"));
const h = (chs) => {
  const g = createHash("sha256");
  for (const c of chs) g.update(Buffer.from(c.buffer, c.byteOffset, c.byteLength));
  return g.digest("hex").slice(0, 16);
};
const out = {};
const ex = join(root, "examples");
for (const f of readdirSync(ex).filter((f) => f.endsWith(".json")).sort())
  out["ex:" + f] = h(renderScore(E.parseScore(JSON.parse(readFileSync(join(ex, f), "utf8")))).channels);
for (const name of E.INSTRUMENT_NAMES) for (const style of E.STYLES) {
  const notes = name === "drum_kit"
    ? [36, 38, 42, 44, 46, 49, 51, 41, 45, 48].map((m, i) => ({ pitch: m, start_beat: i * 0.5, duration_beats: 0.5, velocity: 0.8 }))
    : [0, 1, 2].map((k) => ({ pitch: ["C3", "C4", "C5"][k], start_beat: k, duration_beats: 1, velocity: [0.4, 0.7, 1][k], articulation: ["normal", "staccato", "tremolo"][k] }));
  const r = renderScore(E.parseScore({ bpm: 120, style, tracks: [{ instrument: name, notes }] }));
  out[`${name}:${style}`] = h(r.channels) + " " + r.warnings.length;
}
for (const p of E.SFX_PRESETS) out["sfx:" + p] = h([E.generateSfx(p, { seed: 3 })]);
console.log(JSON.stringify(out, null, 1));
