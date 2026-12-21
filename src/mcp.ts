#!/usr/bin/env node
/**
 * MCP server (stdio) exposing the synthesizer to AI agents.
 *
 * Tools:
 *   list_instruments  – catalog of instruments, ranges, drum map, SFX presets
 *   generate_sfx      – procedural retro sound effect → .wav
 *   render_music      – Score JSON → mixed, limited stereo .wav
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { instrumentCatalog, loadScoreFile, renderMusicToFile, renderSfxToFile } from "./engine/index.js";
import { ScoreSchema, SfxRequestSchema } from "./schema.js";

const server = new McpServer({ name: "oscilla-mcp", version: "0.1.3" });

const ok = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] });
const fail = (e: unknown) => ({
  isError: true,
  content: [{ type: "text" as const, text: e instanceof Error ? e.message : String(e) }],
});

server.registerTool(
  "list_instruments",
  {
    title: "List instruments",
    description:
      "Returns every instrument (name, description, role, recommended octave range), the drum_kit pitch mapping, and the SFX presets. Call this once before composing.",
    inputSchema: {},
  },
  async () => ok(instrumentCatalog()),
);

server.registerTool(
  "generate_sfx",
  {
    title: "Generate retro sound effect",
    description:
      "Synthesizes a retro game sound effect (coin, jump, laser, explosion, hit, powerup, select, heal) and writes a mono 44.1 kHz 16-bit .wav. Pass different `seed` values to get subtle variations of the same effect.",
    inputSchema: SfxRequestSchema.shape,
  },
  async (args) => {
    try {
      return ok(renderSfxToFile(args.preset, args.output_path, { seed: args.seed, volume: args.volume }));
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "render_music",
  {
    title: "Render music score",
    description:
      "Renders a multi-track Score JSON into a stereo 44.1 kHz 16-bit .wav with reverb, optional delay, and a master soft limiter (never clips). " +
      "Every instrument has sound styles: chip (8-bit), retro (16-bit synth, default) and model (acoustic instruments as physical models) — set score.style, track.style, or the `style` argument. " +
      "Provide either `score` (object) or `score_path` (path to a .json file). Returns duration, loudness stats and warnings (e.g. notes outside an instrument's range). " +
      "Timing is in beats: start_beat is absolute from song start; one beat = the time signature's denominator note.",
    inputSchema: {
      score: ScoreSchema.optional().describe("The score object. See SKILL.md for the format."),
      score_path: z.string().optional().describe("Alternative to `score`: path to a Score JSON file."),
      output_path: z.string().min(1).describe("Where to write the .wav file."),
      style: z
        .enum(["chip", "retro", "model", "real"])
        .optional()
        .describe('Optional: force every track to one style — "chip" (NES 8-bit), "retro" (16-bit synth), "model" (acoustic instruments as physical models, with techniques/add-ons; "real" is an old alias of it). Handy for rendering the same score in several styles.'),
    },
  },
  async (args) => {
    try {
      const score = args.score ?? (args.score_path ? loadScoreFile(args.score_path) : undefined);
      if (!score) throw new Error("Provide either `score` or `score_path`.");
      return ok(renderMusicToFile(score, args.output_path, { style: args.style }));
    } catch (e) {
      return fail(e);
    }
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("oscilla-mcp ready (stdio)");
