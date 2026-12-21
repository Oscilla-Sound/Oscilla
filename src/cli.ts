#!/usr/bin/env node
/**
 * oscilla CLI
 *
 *   oscilla render <score.json> [-o out.wav]
 *   oscilla midi <score.json> [-o out.mid]
 *   oscilla sfx <preset> [-o out.wav] [--seed N] [--volume 0.85]
 *   oscilla demo [out_dir]
 *   oscilla list
 */
import { readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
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
  oscilla render <score.json> [-o out.wav] [--style chip|retro|model]
                                                 Render a Score JSON to .wav (--style forces one style)
  oscilla midi <score.json> [-o out.mid]         Export a Score JSON as a Standard MIDI File
  oscilla sfx <preset> [-o out.wav] [--seed N] [--volume V]
                                                 Presets: ${SFX_PRESETS.join(", ")}
  oscilla demo [out_dir]                       Render bundled examples + every SFX
  oscilla list                                 Print instruments, drum map and SFX as JSON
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
}

function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  switch (cmd) {
    case "render": {
      const [file] = positional(rest);
      if (!file) throw new Error("render: missing <score.json>");
      const out = flag(rest, "out", "o") ?? file.replace(/\.json$/i, "") + ".wav";
      const style = flag(rest, "style");
      if (style && !["chip", "retro", "model", "real"].includes(style)) throw new Error("--style must be chip, retro or model");
      printMusic(renderMusicToFile(loadScoreFile(file), out, { style: style as "chip" | "retro" | "real" | "model" | undefined }));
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
