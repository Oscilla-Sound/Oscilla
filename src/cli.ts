#!/usr/bin/env node
/**
 * oscilla CLI
 *
 *   oscilla render <score.json> [-o out.wav]
 *   oscilla check <score.json> [--section-bars N]
 *   oscilla midi <score.json> [-o out.mid]
 *   oscilla sfx <preset> [-o out.wav] [--seed N] [--volume 0.85]
 *   oscilla demo [out_dir]
 *   oscilla list
 *   oscilla guide [instrument...] [--mood name]
 */
import { readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkScore, formatAudit, formatCheck } from "./check.js";
import { getBasics, getGuides } from "./guides.js";
import {
  SFX_PRESETS,
  type SfxPreset,
  instrumentCatalog,
  loadScoreFile,
  renderMusicToFile,
  renderSfxToFile,
  writeMidiFile,
} from "./engine/index.js";

const HELP = `oscilla — pure-math headless synthesizer

Usage:
  oscilla render <score.json> [-o out.wav] [--style chip|retro|model] [--check [--section-bars N]]
                                                 Render a Score JSON to .wav (--style forces one style;
                                                 --check measures how it sounds)
  oscilla check <score.json> [--section-bars N]  Density per section and suspect notes, without rendering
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

function printMusic(res: ReturnType<typeof renderMusicToFile>) {
  const s = res.stats;
  console.log(`✔ ${res.output_path}`);
  console.log(
    `  ${s.duration_sec}s · ${s.bars} bars · ${s.notes_rendered} notes · peak ${s.peak_dbfs} dBFS · rms ${s.rms_dbfs} dBFS · clipped ${s.clipped_samples}`,
  );
  for (const w of res.warnings) console.log(`  ⚠ ${w}`);
  if (res.audio_check) console.log(formatAudit(res.audio_check));
}

function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  switch (cmd) {
    case "render": {
      const audit = rest.includes("--check");
      const args = rest.filter((a) => a !== "--check");
      const [file] = positional(args);
      if (!file) throw new Error("render: missing <score.json>");
      const out = flag(rest, "out", "o") ?? file.replace(/\.json$/i, "") + ".wav";
      const style = flag(rest, "style");
      if (style && !["chip", "retro", "model", "real"].includes(style)) throw new Error("--style must be chip, retro or model");
      printMusic(renderMusicToFile(loadScoreFile(file), out, { style: style as "chip" | "retro" | "real" | "model" | undefined, audit: audit && { section_bars: Number(flag(args, "section-bars") ?? 8) } }));
      break;
    }
    case "check": {
      const [file] = positional(rest);
      if (!file) throw new Error("check: missing <score.json>");
      const sec = flag(rest, "section-bars");
      console.log(formatCheck(checkScore(loadScoreFile(file), { section_bars: sec === undefined ? undefined : Number(sec) })));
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
        printMusic(renderMusicToFile(loadScoreFile(join(examples, f)), join(outDir, basename(f, ".json") + ".wav")));
      }
      for (const style of ["chip", "retro", "model"] as const) {
        printMusic(renderMusicToFile(loadScoreFile(join(examples, "epic_overture.json")), join(outDir, "styles", `epic_overture_${style}.wav`), { style }));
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
  main();
} catch (e) {
  console.error(`✖ ${(e as Error).message}`);
  process.exit(1);
}
