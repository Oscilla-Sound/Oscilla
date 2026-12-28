#!/usr/bin/env node
/**
 * Builds the 3-page Oscilla static demo site for GitHub Pages (or file://):
 *   - site/index.html       (Overview + live 3-style comparison demo)
 *   - site/instruments.html (Instrument Test Studio with streaming Worker + live FX)
 *   - site/songs.html       (Full Songs + Read-Only Score, abcjs, MIDI & WAV export)
 *
 * Also refreshes site/episodes/ from the folder named by OSCILLA_EPISODES_DIR when it is set
 * (one sub-folder per song, each with a score.json); otherwise (and in CI) it reuses the
 * already-committed site/episodes/*.json files.
 */
import { build } from "esbuild";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { instrumentAddOns } from "./site-addons.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const siteDir = join(root, "site");
const episodesOut = join(siteDir, "episodes");
const localEpisodes = process.env.OSCILLA_EPISODES_DIR || "";

const safeInlineJs = (s) => s.replace(/<\/script/gi, "<\\/script");
const safeInlineJson = (s) => s.replace(/</g, "\\u003c");

async function bundle(entry, globalName) {
  const opts = {
    entryPoints: [entry],
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "es2020",
    minify: true,
    write: false,
    legalComments: "none",
  };
  if (globalName) opts.globalName = globalName;
  const res = await build(opts);
  return safeInlineJs(res.outputFiles[0].text);
}

// 0. Sync episodes from OSCILLA_EPISODES_DIR if it is set
mkdirSync(episodesOut, { recursive: true });
const mPath = join(episodesOut, "manifest.json");
let manifest = existsSync(mPath) ? JSON.parse(readFileSync(mPath, "utf8")) : [];
const episodesMap = {}; // copies inside the page, for file:// (without the large ones)

if (localEpisodes && existsSync(localEpisodes)) {
  for (const entry of readdirSync(localEpisodes).sort()) {
    const src = join(localEpisodes, entry, "score.json");
    if (!existsSync(src)) continue;
    const text = readFileSync(src, "utf8");
    const d = JSON.parse(text);
    const file = `${entry}.json`;
    writeFileSync(join(episodesOut, file), text);
    const old = manifest.find((e) => e.id === entry);
    const next = {
      id: entry,
      title: d.title || entry,
      bpm: d.bpm,
      time_signature: d.time_signature || "4/4",
      style: d.style || "model",
      tracks: Array.isArray(d.tracks) ? d.tracks.length : 0,
      file,
    };
    // `gain` and `cost` (scripts/site-songs.mjs) go stale with the score: measure it again
    if (old) manifest[manifest.indexOf(old)] = next;
    else manifest.push(next);
    console.log(`  ${entry}: run node scripts/site-songs.mjs ${entry}`);
  }
  writeFileSync(join(episodesOut, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  console.log(`✔ site/episodes/ (${manifest.length} synced from OSCILLA_EPISODES_DIR)`);
} else {
  if (!manifest.length) throw new Error("site/episodes/manifest.json is missing: set OSCILLA_EPISODES_DIR to a folder of episodes.");
  console.log(`✔ site/episodes/ (${manifest.length} loaded from repo)`);
}

for (const ep of manifest) if (!ep.large) episodesMap[ep.id] = JSON.parse(readFileSync(join(episodesOut, ep.file), "utf8"));

// Compute verified per-instrument add-ons once for both Overview gallery and Instrument Studio
const addons = await instrumentAddOns();
const addonsJson = safeInlineJson(JSON.stringify(addons));
// Korean translation, shared by every page (site/i18n.js): inlined before </body>
const i18nTag = `<script>${safeInlineJs(readFileSync(join(siteDir, "i18n.js"), "utf8"))}</script>`;
const withI18n = (html) => html.replace(/<\/body>/i, () => `${i18nTag}\n</body>`);

// 1. Overview page (site/index.html)
{
  const workerJs = await bundle(join(siteDir, "overview", "worker.ts"));
  const tpl = readFileSync(join(siteDir, "overview", "template.html"), "utf8");
  const html = tpl
    .replace("/*ADDONS*/{}", () => addonsJson)
    .replace("<!--WORKER-->", () => `<script id="worker-src" type="text/plain">${workerJs}</script>`);
  writeFileSync(join(siteDir, "index.html"), withI18n(html));
  console.log(`✔ site/index.html (${(html.length / 1024).toFixed(0)} KB, worker ${(workerJs.length / 1024).toFixed(0)} KB)`);
}

// 2. Instrument Test Studio (site/instruments.html)
{
  const engineJs = await bundle(join(siteDir, "audition", "entry.ts"), "OscillaStudio");
  const workerJs = await bundle(join(siteDir, "audition", "worker.ts"));
  const tpl = readFileSync(join(siteDir, "audition", "template.html"), "utf8");
  const html = tpl
    .replace("/*ADDONS*/{}", () => addonsJson)
    .replace("<!--ENGINE-->", () => `<script>${engineJs}</script>`)
    .replace("<!--WORKER-->", () => `<script id="worker-src" type="text/plain">${workerJs}</script>`);
  writeFileSync(join(siteDir, "instruments.html"), withI18n(html));
  console.log(`✔ site/instruments.html (${(html.length / 1024).toFixed(0)} KB, engine ${(engineJs.length / 1024).toFixed(0)} KB, worker ${(workerJs.length / 1024).toFixed(0)} KB)`);
}

// 3. Full Songs & Read-Only Score (site/songs.html)
{
  const engineJs = await bundle(join(siteDir, "score", "entry.ts"), "ScorePage");
  const workerJs = await bundle(join(siteDir, "score", "worker.ts"));
  const tpl = readFileSync(join(siteDir, "score", "template.html"), "utf8");
  const html = tpl
    .replace("<!--ENGINE-->", () => `<script>/* abcjs (MIT) bundled */${engineJs}</script>`)
    .replace("<!--WORKER-->", () => `<script id="worker-src" type="text/plain">${workerJs}</script>`)
    .replace("<!--MANIFEST-->", () => safeInlineJson(JSON.stringify(manifest)))
    .replace("<!--EPISODES-->", () => safeInlineJson(JSON.stringify(episodesMap)));
  writeFileSync(join(siteDir, "songs.html"), withI18n(html));
  console.log(`✔ site/songs.html (${(html.length / 1024).toFixed(0)} KB, engine ${(engineJs.length / 1024).toFixed(0)} KB, worker ${(workerJs.length / 1024).toFixed(0)} KB)`);
}

// 4. 3D ASCII Violin Prototype (site/violin.html) — zero WAV files in Git, renders cues on demand
{
  const workerJs = await bundle(join(siteDir, "overview", "worker.ts"));
  const tpl = readFileSync(join(siteDir, "ascii", "violin.template.html"), "utf8");
  const violinJson = readFileSync(join(root, "examples", "techniques", "violin.json"), "utf8");
  const html = tpl
    .replace("<!--WORKER-->", () => `<script id="worker-src" type="text/plain">${workerJs}</script>`)
    .replace("<!--SCORE-->", () => safeInlineJson(violinJson));
  writeFileSync(join(siteDir, "violin.html"), withI18n(html));
  console.log(`✔ site/violin.html (${(html.length / 1024).toFixed(0)} KB, worker ${(workerJs.length / 1024).toFixed(0)} KB)`);
}
