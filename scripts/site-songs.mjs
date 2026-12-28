#!/usr/bin/env node
/**
 * Prepares a finished song for the site: node scripts/site-songs.mjs <score.json> <id> [title]
 * Writes site/songs/<id>.json: the score, the gain of its finished file, and how long this computer took to render up to
 * each 5 s of it (`cost`, seconds). The page renders the song in the browser and compares its own speed with `cost`, so
 * it knows how long to wait before it can play without a gap. Run again when the engine's sound or speed changes.
 */
import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [file, id, title] = process.argv.slice(2);
if (!file || !id) throw new Error("usage: node scripts/site-songs.mjs <score.json> <id> [title]");
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const score = JSON.parse(readFileSync(file, "utf8"));
if (title) score.title = title;

const out = await build({ entryPoints: [join(root, "site/score/song.worker.ts")], bundle: true, format: "iife", platform: "browser", target: "es2020", minify: true, write: false });
globalThis.self = globalThis;
const cost = [];
let gain = 0;
let t0 = 0;
globalThis.postMessage = (m) => {
  if (m.kind === "error") throw new Error(m.error);
  if (m.kind === "done") gain = m.gain;
  if (m.kind !== "block") return;
  const spent = (performance.now() - t0) / 1000;
  while (cost.length * 5 * 44100 < m.at + m.L.length) cost.push(+spent.toFixed(2)); // cost[i]: the sound at 5 s × i is there
};
(0, eval)(out.outputFiles[0].text);
t0 = performance.now();
globalThis.onmessage({ data: { score, gain: 1 } });
mkdirSync(join(root, "site/songs"), { recursive: true });
writeFileSync(join(root, "site/songs", `${id}.json`), JSON.stringify({ gain, cost, score }) + "\n");
const need = Math.max(...cost.slice(1).map((c, i) => c - 5 * i));
console.log(`✔ ${score.title}: rendered in ${cost.at(-1)} s, gain ${gain.toFixed(4)}, waits about ${need.toFixed(1)} s on this computer, peak memory ${(process.resourceUsage().maxRSS / 1024).toFixed(0)} MB`);
