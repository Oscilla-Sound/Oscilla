#!/usr/bin/env node
/**
 * Measures songs of the site: node scripts/site-songs.mjs <id> [<id> ...]   (ids from site/episodes/manifest.json)
 * Writes into the manifest: `sec` (length), `gain` (what the finished file is raised by) and `cost`: seconds this computer
 * needed to render up to each 5 s of the song. The page renders the songs in the browser and compares its own speed with
 * `cost`, so it knows how long to wait before it can play without a gap. Run again when a score, or the engine's sound or
 * speed, changes. Without these numbers a song still plays; the page then goes by a rough estimate.
 */
import { build } from "esbuild";
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ids = process.argv.slice(2);
if (!ids.length) throw new Error("usage: node scripts/site-songs.mjs <id> [<id> ...]");
if (ids.length > 1) {
  // each in a process of its own: the first notes of an instrument cost more
  for (const id of ids) if (spawnSync(process.execPath, [fileURLToPath(import.meta.url), id], { stdio: "inherit" }).status) process.exit(1);
  process.exit(0);
}
const [id] = ids;
const episodes = join(dirname(fileURLToPath(import.meta.url)), "..", "site", "episodes");
const manifest = () => JSON.parse(readFileSync(join(episodes, "manifest.json"), "utf8"));
const entry = manifest().find((e) => e.id === id);
if (!entry) throw new Error(`${id} is not in site/episodes/manifest.json`);
const score = JSON.parse(readFileSync(join(episodes, entry.file), "utf8"));

const out = await build({ entryPoints: [join(episodes, "..", "score", "worker.ts")], bundle: true, format: "iife", platform: "browser", target: "es2020", minify: true, write: false });
globalThis.self = globalThis;
const cost = [];
let end = 0;
globalThis.postMessage = (m) => {
  if (m.kind === "error") throw new Error(m.error);
  if (m.kind === "block") {
    end = m.at + m.L.length;
    while (cost.length * 5 * 44100 < end) cost.push(+m.spent.toFixed(2)); // cost[i]: the sound at 5 s × i is there
  }
  if (m.kind !== "done") return;
  const all = manifest();
  Object.assign(all.find((e) => e.id === id), { sec: Math.round(end / 44100), gain: +m.gain.toFixed(4), cost });
  const text = JSON.stringify(all, null, 2).replace(/"cost": \[[^\]]*\]/g, (x) => x.replace(/\s+/g, " "));
  writeFileSync(join(episodes, "manifest.json"), text + "\n");
  const need = Math.max(...cost.slice(1).map((c, i) => c - 5 * i));
  console.log(`✔ ${entry.title}: ${(end / 44100).toFixed(0)} s, rendered in ${cost.at(-1)} s, gain ${m.gain.toFixed(4)}, waits about ${need.toFixed(1)} s on this computer`);
};
(0, eval)(out.outputFiles[0].text);
globalThis.onmessage({ data: { kind: "open", score, gain: 1 } });
