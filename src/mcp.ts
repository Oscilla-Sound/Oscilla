#!/usr/bin/env node
/**
 * MCP server (stdio) exposing the synthesizer to AI agents.
 *
 * Tools:
 *   list_instruments  – catalog of instruments, ranges, drum map, SFX presets
 *   get_guide         – how to play an instrument / write for a mood
 *   generate_sfx      – procedural retro sound effect → .wav
 *   check_score       – density and suspect notes of a Score JSON, without rendering
 *   edit_score        – change notes, bars, tracks of a Score JSON file, with undo
 *   render_music      – Score JSON → mixed, limited stereo .wav
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { instrumentCatalog, loadScoreFile, renderMusicToFileAsync, renderSfxToFile } from "./engine/index.js";
import { ScoreSchema, SfxRequestSchema } from "./schema.js";
import { getGuides } from "./guides.js";
import { briefCheck, checkScore } from "./check.js";
import { EditRequestSchema, editScoreFile } from "./edit.js";
import { VOICE_RULE, voiceNotice } from "./voiceRule.js";

const INSTRUCTIONS = [
  VOICE_RULE,
  "Oscilla renders JSON scores to WAV. Before writing notes: call list_instruments, pick the mood and instruments, then call get_guide with them and follow it (it starts with the arranging basics).",
  "Plan which tracks play in which bars first: usually one melody, one harmony bed per register, one or two busy layers, one bass; save the full ensemble for one climax.",
  "Call check_score after each section: it is instant and shows density per section and suspect notes by bar (information, not errors).",
  "To change a score that is saved as a file, call edit_score with only the changes (it can undo them) instead of sending the whole score again, then render with score_path.",
  "After rendering, read audio_check: is the melody's heard_pct high in every section (low is normal for accompaniment and percussion: don't turn them up for it), are notes off pitch or barely sounding, does the climax measure louder?",
  "Render at milestones, fix what the render reports, render once more at most, then report each goal as achieved, missed or unverified (you cannot hear the result).",
].join(" ");

const server = new McpServer({ name: "oscilla-mcp", version: "0.1.7" }, { instructions: INSTRUCTIONS });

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
      "Returns every instrument (name, description, role, recommended octave range), the drum_kit pitch mapping, and the SFX presets. Call this once before composing. " + VOICE_RULE,
    inputSchema: {},
  },
  async () => ok(instrumentCatalog()),
);

server.registerTool(
  "get_guide",
  {
    title: "Get playing guides",
    description:
      "Returns guides (Markdown): the arranging basics (roles, density, planning — included by default), playing guides for the instruments you picked (phrasing, note changes, register, speed limits in seconds, exceptions, mapped to score JSON, with a short example score) and an optional mood guide. " +
      "Call it after choosing the instruments and mood and before writing notes. Instruments with a guide have has_guide: true in list_instruments. Call with no arguments to list the guides.",
    inputSchema: {
      instruments: z.array(z.string()).optional().describe('Instrument names, e.g. ["flute", "gayageum"].'),
      mood: z.string().optional().describe("Optional mood guide name (call with no arguments to list them)."),
      basics: z.boolean().optional().describe("Include the arranging basics (default true). Set false if you already read them this session."),
    },
  },
  async (args) => ok(getGuides(args)),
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
  "check_score",
  {
    title: "Check score without rendering",
    description:
      "Analyzes a Score JSON instantly, without rendering. Per track: notes per bar, % of time sounding, rest bars, range. Per section: average active tracks, busy tracks (≥ 4 onsets in a bar), sustained layers per register band; and how often the whole ensemble is silent. " +
      "Also lists suspects with bar numbers: semitone clashes, notes outside the recommended range, wind and brass lines with no rest to breathe in, harp, bell and guitar notes still ringing into another track's next chord, long silences, short staccato that comes out quiet, notes past length_beats, and `bar` tags that don't match start_beat. `note_cache` appears only when the piece is too large for the note cache, so that edits render slowly. " +
      "Information, not pass/fail: compare the density with the mood guide's targets, and look at suspects before changing them. It cannot judge how the music sounds.",
    inputSchema: {
      score: ScoreSchema.optional().describe("The score object. See SKILL.md for the format."),
      score_path: z.string().optional().describe("Alternative to `score`: path to a Score JSON file."),
      section_bars: z.number().int().min(1).default(8).describe("Bars per section in the density table (default 8; use 4 for short loops)."),
    },
  },
  async (args) => {
    try {
      const score = args.score ?? (args.score_path ? loadScoreFile(args.score_path) : undefined);
      if (!score) throw new Error("Provide either `score` or `score_path`.");
      const notice = voiceNotice(score);
      return ok({ ...(notice ? { voice_notice: notice } : {}), ...checkScore(score, { section_bars: args.section_bars }) });
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "edit_score",
  {
    title: "Edit score",
    description:
      "Changes a saved Score JSON file with short edits, instead of rewriting the whole score. Ops: change (transpose, velocity, length, timing or any note field of the notes picked by `where`), add, delete, copy (bars to another place), track (volume, pan, dynamics…), add_track, delete_track, song (bpm, reverb, length…). " +
      'Example, flute bar 9 a semitone up and the chorus copied: edits: [{"op":"change","where":{"track":"flute","bars":9},"transpose":1},{"op":"copy","bars":"5-8","to_bar":13}]. ' +
      "All edits are applied or none. Returns what changed and new_suspects: clashes, out-of-range notes and the like that were not there before (information, not errors). " +
      "`undo` / `redo` go back and forth through the file's versions, `show` lists notes, only score_path gives an overview. Pitches are as written, before a track's transpose. Render again with render_music and score_path: only the changed notes are rendered.",
    inputSchema: EditRequestSchema, // the schema itself, not its shape: a misspelt option must be an error
  },
  async (args) => {
    try {
      return ok(editScoreFile(args));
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
      "Renders a multi-track Score JSON into a stereo 44.1 kHz 16-bit .wav with reverb, optional delay, and a master soft limiter (never clips). Notes that did not change since an earlier render are reused, so rendering again after a small edit is quick. " +
      "Every instrument has sound styles: chip (8-bit), retro (16-bit synth, default) and model (acoustic instruments as physical models) — set score.style, track.style, or the `style` argument. " +
      "Provide either `score` (object) or `score_path` (path to a .json file). Returns duration, loudness stats and warnings (e.g. notes outside an instrument's range), `score_check` (the suspects check_score would list, a few of each kind; nothing is stopped or changed because of them), plus `audio_check`, measured from the sound itself: how well each track is heard per section and what covers it, notes that sound off pitch or barely sound, loudness per section, tonal balance, silent gaps and the loop seam. " +
      "Timing is in beats: start_beat is absolute from song start; one beat = the time signature's denominator note. " +
      "Never put the beta instrument `voice` in a score unless the user explicitly asked for singing or vocals; asking for a \"song\" is not that.",
    inputSchema: {
      score: ScoreSchema.optional().describe("The score object. See SKILL.md for the format."),
      score_path: z.string().optional().describe("Alternative to `score`: path to a Score JSON file."),
      output_path: z.string().min(1).describe("Where to write the .wav file."),
      style: z
        .enum(["chip", "retro", "model", "real"])
        .optional()
        .describe('Optional: force every track to one style — "chip" (NES 8-bit), "retro" (16-bit synth), "model" (acoustic instruments as physical models, with techniques/add-ons; "real" is an old alias of it). Handy for rendering the same score in several styles.'),
      check_audio: z.boolean().default(true).describe("Measure the rendered sound and return `audio_check` (adds little time, never changes the sound). Set false for a shorter result."),
      section_bars: z.number().int().min(1).default(8).describe("Bars per section in `audio_check` (default 8; use 4 for short loops)."),
    },
  },
  async (args) => {
    try {
      const score = args.score ?? (args.score_path ? loadScoreFile(args.score_path) : undefined);
      if (!score) throw new Error("Provide either `score` or `score_path`.");
      const notice = voiceNotice(score);
      const result = await renderMusicToFileAsync(score, args.output_path, { style: args.style, audit: args.check_audio && { section_bars: args.section_bars } });
      return ok({ ...(notice ? { voice_notice: notice } : {}), ...result, score_check: briefCheck(score, args.style) });
    } catch (e) {
      return fail(e);
    }
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("oscilla-mcp ready (stdio)");
