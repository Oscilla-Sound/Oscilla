#!/usr/bin/env node
// Song render: songs/<name>.json → out/songs/<name>.wav + .mid
// Usage: npm run song -- <name or path> [--style chip|retro|real|model]
//       npm run song -- new <name>      (copy the template to make a new song)
import { existsSync, mkdirSync, copyFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { renderMusicToFile, writeMidiFile, loadScoreFile } from "../dist/engine/index.js";

const root = resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const styleIdx = args.indexOf("--style");
const style = styleIdx >= 0 ? args.splice(styleIdx, 2)[1] : undefined;
const [first, second] = args;

if (!first) {
  console.log("Usage: npm run song -- <name> [--style model]\n       npm run song -- new <name>");
  process.exit(1);
}

if (first === "new") {
  if (!second) throw new Error("new: a song name is required");
  const dst = join(root, "songs", `${second}.json`);
  if (existsSync(dst)) throw new Error(`Already exists: ${dst}`);
  copyFileSync(join(root, "songs", "_template.json"), dst);
  console.log(`✔ Created songs/${second}.json. After editing: npm run song -- ${second}`);
  process.exit(0);
}

const file = existsSync(first) ? first : join(root, "songs", first.endsWith(".json") ? first : `${first}.json`);
if (!existsSync(file)) throw new Error(`Score not found: ${file}`);
const name = basename(file).replace(/\.json$/i, "");
const outDir = join(root, "out", "songs");
mkdirSync(outDir, { recursive: true });

const score = loadScoreFile(file);
const t0 = Date.now();
const res = renderMusicToFile(score, join(outDir, `${name}.wav`), { style });
const mid = writeMidiFile(score, join(outDir, `${name}.mid`));
console.log(`✔ ${res.output_path}`);
console.log(`  ${res.stats.duration_sec}s · peak ${res.stats.peak_dbfs} dBFS · rms ${res.stats.rms_dbfs} dBFS · clipped ${res.stats.clipped_samples} · render ${((Date.now() - t0) / 1000).toFixed(1)}s`);
console.log(`✔ ${mid.output_path}`);
for (const w of [...res.warnings, ...mid.warnings]) console.log(`  ⚠ ${w}`);
