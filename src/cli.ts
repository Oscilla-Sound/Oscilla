#!/usr/bin/env node
/**
 * oscilla CLI
 *
 *   oscilla render <score.json> [-o out.wav]
 *   oscilla play <score.json> [-o out.wav] [--style s]
 *   oscilla stream <score.json> [--style s] > (a player)
 *   oscilla check <score.json> [--section-bars N]
 *   oscilla edit <score.json> [edits] [--undo] [--redo] [--show track:bars] [--dry-run]
 *   oscilla midi <score.json> [-o out.mid]
 *   oscilla sfx <preset> [-o out.wav] [--seed N] [--volume 0.85]
 *   oscilla demo [out_dir]
 *   oscilla list
 *   oscilla guide [instrument...] [--mood name]
 */
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { briefCheck, checkScore, formatAudit, formatBrief, formatCheck } from "./check.js";
import { type EditRequest, editScoreFile } from "./edit.js";
import { getBasics, getGuides } from "./guides.js";
import {
  SFX_PRESETS,
  type SfxPreset,
  instrumentCatalog,
  loadScoreFile,
  parseScore,
  renderMusicToFileAsync,
  renderSfxToFile,
  streamScore,
  writeWav,
  writeMidiFile,
} from "./engine/index.js";

import { pcm16, wavHeader } from "./engine/wav.js";
import { openBrowser, startPlayer } from "./player.js";
import { voiceNotice } from "./voiceRule.js";

const HELP = `oscilla — pure-math headless synthesizer

Usage:
  oscilla render <score.json> [-o out.wav] [--style chip|retro|model] [--check [--section-bars N]] [--no-cache]
                                                 Render a Score JSON to .wav and list a few suspect notes
                                                 of the score (all of them: oscilla check; --style forces one style;
                                                 --check measures how it sounds; notes that did not change
                                                 since an earlier render are reused, --no-cache renders all)
  oscilla play <score.json> [-o out.wav] [--style s] [--no-open]
                                                 Listen in the browser while the rest is still rendering
                                                 (-o also saves the finished .wav)
  oscilla stream <score.json> [--style s] | ffplay -nodisp -autoexit -
                                                 The same as a .wav on standard output, for another program
  oscilla check <score.json> [--section-bars N]  Density per section and suspect notes, without rendering
  oscilla edit <score.json> ['<edits>' | edits.json] [--show [track][:bars]] [--dry-run]
  oscilla edit <score.json> --undo [N] | --redo [N]
                                                 Change notes, bars or tracks of a score file. Edits are JSON,
                                                 e.g. '{"op":"change","where":{"track":"flute","bars":9},"transpose":1}'
                                                 (one or a list; see SKILL.md). Alone: an overview
  oscilla midi <score.json> [-o out.mid]         Export a Score JSON as a Standard MIDI File
  oscilla sfx <preset> [-o out.wav] [--seed N] [--volume V]
                                                 Presets: ${SFX_PRESETS.join(", ")}
  oscilla demo [out_dir]                       Render bundled examples + every SFX
  oscilla list                                 Print instruments, drum map and SFX as JSON
  oscilla guide [instrument...] [--mood name] [--basics]
                                                 Print playing guides (no names: list them)
  oscilla-mcp                                  Start the MCP server (stdio)
`;

function flag(args: string[], name: string, short?: string): string | undefined {
  const i = args.findIndex((a) => a === `--${name}` || (short && a === `-${short}`));
  if (i >= 0 && i + 1 < args.length) return args[i + 1];
  return undefined;
}

function positional(args: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("-")) {
      i++;
      continue;
    }
    out.push(args[i]);
  }
  return out;
}

/** Strict: a misspelt --dry-run must not save. */
function editArgs(args: string[]): Omit<EditRequest, "score_path"> & { file: string } {
  const plain: string[] = [];
  const req: Omit<EditRequest, "score_path"> = {};
  for (let i = 0; i < args.length; i++) {
    const [name, given] = /^--[a-z-]+=/.test(args[i]) ? [args[i].slice(0, args[i].indexOf("=")), args[i].slice(args[i].indexOf("=") + 1)] : [args[i], undefined];
    if (name === "--dry-run" && given === undefined) req.dry_run = true;
    else if (name === "--undo" || name === "--redo") {
      const n = given ?? (/^-?\d+$/.test(args[i + 1] ?? "") ? args[++i] : "1");
      if (!/^[1-9]\d*$/.test(n)) throw new Error(`edit: ${name} takes a number of versions, 1 or more`);
      req[name === "--undo" ? "undo" : "redo"] = Number(n);
    } else if (name === "--show") {
      const v = given ?? args[++i];
      if (!v) throw new Error('edit: --show needs a track, bars or both, e.g. --show "flute:5-8"');
      const m = /^(.*?)(?::([\d\s,-]+))?$/.exec(v)!;
      req.show = { ...(m[1] ? { track: m[1] } : {}), ...(m[2] ? { bars: m[2] } : {}) };
    } else if (args[i].startsWith("-")) throw new Error(`edit: unknown option ${args[i]} (known: --undo, --redo, --show, --dry-run). Nothing was changed.`);
    else plain.push(args[i]);
  }
  const [file, text, ...more] = plain;
  if (!file) throw new Error("edit: missing <score.json>");
  if (more.length) throw new Error(`edit: one argument too many: ${more[0].slice(0, 60)} (several edits go in one JSON list). Nothing was changed.`);
  if (text !== undefined) {
    const inline = /^\s*[[{]/.test(text);
    if (!inline && !existsSync(text)) throw new Error(`edit: there is no edits file ${text}`);
    let json: unknown;
    try {
      json = JSON.parse(inline ? text : readFileSync(text, "utf8").replace(/^\uFEFF/, ""));
    } catch (e) {
      throw new Error(`edit: the edits are not valid JSON: ${(e as Error).message}${inline ? " (if your shell changes the quotes, put the edits in a file and give its name)" : ""}`);
    }
    req.edits = (Array.isArray(json) ? json : [json]) as EditRequest["edits"];
  }
  return { file, ...req };
}

const STYLE_NAMES = ["chip", "retro", "model", "real"] as const;
/** A score file as a stream, for `play` and `stream`. */
function openStream(cmd: string, args: string[]) {
  const [file] = positional(args);
  if (!file) throw new Error(`${cmd}: missing <score.json>`);
  const style = flag(args, "style") as (typeof STYLE_NAMES)[number] | undefined;
  if (style && !STYLE_NAMES.includes(style)) throw new Error("--style must be chip, retro or model");
  const score = parseScore(loadScoreFile(file));
  if (style) {
    score.style = style;
    for (const t of score.tracks) t.style = undefined;
  }
  return { file, score, stream: streamScore(score, { remember: `${realpathSync(file)}|${style ?? ""}` }) };
}

/** For agents that use the command line: the beta voice needs the user's request. */
function warnVoice(score: unknown) {
  const notice = voiceNotice(score);
  if (notice) console.error(`  ⚠ ${notice}`);
}

function printMusic(res: Awaited<ReturnType<typeof renderMusicToFileAsync>>, check?: string) {
  const s = res.stats;
  console.log(`✔ ${res.output_path}`);
  console.log(
    `  ${s.duration_sec}s · ${s.bars} bars · ${s.notes_rendered} notes · peak ${s.peak_dbfs} dBFS · rms ${s.rms_dbfs} dBFS · clipped ${s.clipped_samples}`,
  );
  for (const w of res.warnings) console.log(`  ⚠ ${w}`);
  if (check) console.log(check);
  if (res.audio_check) console.log(formatAudit(res.audio_check));
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  switch (cmd) {
    case "render": {
      const audit = rest.includes("--check");
      const args = rest.filter((a) => a !== "--check" && a !== "--no-cache");
      const [file] = positional(args);
      if (!file) throw new Error("render: missing <score.json>");
      const out = flag(rest, "out", "o") ?? file.replace(/\.json$/i, "") + ".wav";
      const style = flag(rest, "style") as (typeof STYLE_NAMES)[number] | undefined;
      if (style && !STYLE_NAMES.includes(style)) throw new Error("--style must be chip, retro or model");
      const score = loadScoreFile(file);
      printMusic(await renderMusicToFileAsync(score, out, { style, cache: !rest.includes("--no-cache"), audit: audit && { section_bars: Number(flag(args, "section-bars") ?? 8) } }), formatBrief(briefCheck(score, style), file));
      warnVoice(score);
      break;
    }
    case "play": {
      const quiet = rest.includes("--no-open");
      const { file, score, stream } = openStream("play", rest.filter((a) => a !== "--no-open"));
      const out = flag(rest, "out", "o");
      const player = await startPlayer(stream, score.title ?? basename(file, ".json"));
      const opened = !quiet && (await openBrowser(player.url));
      console.log(`${opened ? "Playing in your browser" : "Open this address to listen"}: ${player.url}\nClose the page or press Ctrl+C to stop.`);
      const saved = stream.result.then((r) => {
        for (const w of r.warnings) console.log(`  ⚠ ${w}`);
        console.log(formatBrief(briefCheck(score), file));
        if (out) console.log(`✔ ${writeWav(out, r.channels)}`);
      });
      // with -o the file is finished even if the page is closed early
      await (out ? Promise.all([player.closed, saved]) : Promise.race([player.closed, saved.then(() => player.closed)]));
      process.exit(0);
    }
    case "stream": {
      if (process.stdout.isTTY) throw new Error("stream: send the sound to a program or a file, e.g. oscilla stream song.json | ffplay -nodisp -autoexit -");
      const { stream } = openStream("stream", rest);
      let gone = false;
      process.stdout.on("error", () => (gone = true)); // the player was closed
      process.stdout.write(wavHeader(stream.channels, stream.sampleRate));
      for await (const block of stream) {
        if (gone) break;
        await new Promise((done) => process.stdout.write(pcm16(block), done));
      }
      break;
    }
    case "check": {
      const [file] = positional(rest);
      if (!file) throw new Error("check: missing <score.json>");
      const sec = flag(rest, "section-bars");
      const score = loadScoreFile(file);
      console.log(formatCheck(checkScore(score, { section_bars: sec === undefined ? undefined : Number(sec) })));
      warnVoice(score);
      break;
    }
    case "edit": {
      const { file, ...req } = editArgs(rest);
      console.log(JSON.stringify(editScoreFile({ score_path: file, ...req }), null, 2));
      break;
    }
    case "midi": {
      const [file] = positional(rest);
      if (!file) throw new Error("midi: missing <score.json>");
      const out = flag(rest, "out", "o") ?? file.replace(/\.json$/i, "") + ".mid";
      const res = writeMidiFile(loadScoreFile(file), out);
      console.log(`✔ ${res.output_path} (${res.tracks} tracks · ${res.notes} notes · ${res.bytes} bytes)`);
      for (const w of res.warnings) console.log(`  ⚠ ${w}`);
      break;
    }
    case "sfx": {
      const [preset] = positional(rest);
      if (!preset || !(SFX_PRESETS as readonly string[]).includes(preset)) {
        throw new Error(`sfx: preset must be one of ${SFX_PRESETS.join(", ")}`);
      }
      const seedStr = flag(rest, "seed");
      const volStr = flag(rest, "volume");
      const out = flag(rest, "out", "o") ?? `${preset}.wav`;
      const res = renderSfxToFile(preset as SfxPreset, out, {
        seed: seedStr !== undefined ? parseInt(seedStr, 10) : undefined,
        volume: volStr !== undefined ? parseFloat(volStr) : undefined,
      });
      console.log(`✔ ${res.output_path} (${res.duration_sec}s)`);
      break;
    }
    case "demo": {
      const outDir = positional(rest)[0] ?? "out";
      const here = dirname(fileURLToPath(import.meta.url));
      const examples = join(here, "..", "examples");
      for (const f of readdirSync(examples).filter((f) => f.endsWith(".json")).sort()) {
        printMusic(await renderMusicToFileAsync(loadScoreFile(join(examples, f)), join(outDir, basename(f, ".json") + ".wav")));
      }
      for (const style of ["chip", "retro", "model"] as const) {
        printMusic(await renderMusicToFileAsync(loadScoreFile(join(examples, "epic_overture.json")), join(outDir, "styles", `epic_overture_${style}.wav`), { style }));
      }
      for (const p of SFX_PRESETS) {
        const res = renderSfxToFile(p, join(outDir, "sfx", `${p}.wav`));
        console.log(`✔ ${res.output_path} (${res.duration_sec}s)`);
      }
      break;
    }
    case "guide": {
      const withBasics = rest.includes("--basics");
      const args = rest.filter((a) => a !== "--basics");
      const names = positional(args).filter((n) => n !== "basics");
      const onlyBasics = positional(args).includes("basics") && !names.length;
      const mood = flag(args, "mood");
      const res = getGuides({ instruments: names, mood, basics: true });
      if (onlyBasics) {
        console.log(getBasics()?.trimEnd() ?? "(no basics guide)");
        break;
      }
      if (!names.length && !mood) {
        console.log(`Instruments: ${res.available.instruments.join(", ") || "(none)"}`);
        console.log(`Moods: ${res.available.moods.join(", ") || "(none)"}`);
        console.log("Arranging basics: oscilla guide basics (or add --basics to any request)");
        break;
      }
      console.log(res.guides.filter((g) => g.kind !== "basics" || withBasics).map((g) => g.text.trimEnd()).join("\n\n---\n\n"));
      if (res.missing.length) {
        console.error(`⚠ no guide for: ${res.missing.join(", ")} (instruments: ${res.available.instruments.join(", ")}; moods: ${res.available.moods.join(", ")})`);
        if (!res.guides.some((g) => g.kind !== "basics")) process.exitCode = 1;
      }
      break;
    }
    case "list":
      console.log(JSON.stringify(instrumentCatalog(), null, 2));
      break;
    case undefined:
    case "help":
    case "--help":
    case "-h":
      console.log(HELP);
      break;
    default:
      throw new Error(`Unknown command "${cmd}"\n\n${HELP}`);
  }
}

try {
  await main();
} catch (e) {
  console.error(`✖ ${(e as Error).message}`);
  process.exit(1);
}
