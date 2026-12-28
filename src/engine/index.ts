/**
 * Public engine API: validate → render → write .wav.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DYNAMIC_MARKS, ScoreSchema, type ScoreInput } from "../schema.js";
import { INSTRUMENTS, INSTRUMENT_NAMES } from "./instruments/index.js";
import { STYLES, type Style, stylesOf } from "./styles.js";
import type { StyleInput } from "./types.js";
import { ARTICULATIONS, type InstrumentDef } from "./types.js";
import { DRUM_MAP } from "./voices/retroDrums.js";
import { ADDONS } from "../model/addons/index.js";
import { RenderAudit, type RenderAuditReport } from "./audit.js";
import { type RenderResult, RenderStats, renderScore } from "./renderer.js";
import { type ParallelOptions, renderScoreAsync } from "./parallel.js";
import { type ScoreStream, type StreamOptions, streamScore } from "./stream.js";
import { SFX_DESCRIPTIONS, SFX_PRESETS, SfxOptions, SfxPreset, generateSfx } from "./sfx.js";
import { SAMPLE_RATE, encodeWav } from "./wav.js";
import { GM_PROGRAM, scoreToMidi } from "./midi.js";
import { partList, scoreToAbc } from "./notation.js";
import { availableGuides } from "../guides.js";

export { renderScore, renderScoreAsync, streamScore, generateSfx, encodeWav, SAMPLE_RATE, INSTRUMENTS, INSTRUMENT_NAMES, DRUM_MAP, SFX_PRESETS };
export type { ParallelOptions, ScoreStream, StreamOptions, RenderStats, SfxPreset, SfxOptions, ScoreInput, Style };
export { STYLES, scoreToMidi, GM_PROGRAM, scoreToAbc, partList };

export function writeWav(path: string, channels: Float32Array[], sampleRate = SAMPLE_RATE): string {
  const abs = resolve(path);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, encodeWav(channels, sampleRate));
  return abs;
}

export interface MusicResult {
  output_path: string;
  stats: RenderStats;
  warnings: string[];
  /** what the render sounds like, measured (only with `audit`) */
  audio_check?: RenderAuditReport;
}

export interface RenderOptions {
  /** force every track to this style (overrides score and track styles) */
  style?: StyleInput;
  /** also measure the rendered sound: `true`, or the section length for its tables */
  audit?: boolean | { section_bars: number };
}

/** Validate a score; throws a readable error listing the problems. */
export function parseScore(score: unknown) {
  const parsed = ScoreSchema.safeParse(score);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .slice(0, 12)
      .map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid score:\n${issues}`);
  }
  // sidechain ducking: the source must be another track of this score
  const bad = parsed.data.tracks.flatMap((t, i) => {
    if (!t.duck) return [];
    const s = t.duck.source;
    const j = typeof s === "number" ? (s < parsed.data.tracks.length ? s : -1) : parsed.data.tracks.findIndex((x) => x.name === s);
    if (j === i) return [`  - tracks.${i}.duck.source: a track can't duck itself`];
    if (j < 0) return [`  - tracks.${i}.duck.source: no track ${typeof s === "number" ? `with index ${s}` : `named "${s}"`} (names: ${parsed.data.tracks.map((x) => x.name).filter(Boolean).map((x) => `"${x}"`).join(", ") || "none; give the source track a name"})`];
    return [];
  });
  if (bad.length) throw new Error(`Invalid score:\n${bad.join("\n")}`);
  return parsed.data;
}

/** Validate a score and write it as a Standard MIDI File (type 1). */
export function writeMidiFile(score: unknown, outputPath: string) {
  const res = scoreToMidi(parseScore(score));
  const abs = resolve(outputPath);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, res.bytes);
  return { output_path: abs, tracks: res.tracks, notes: res.notes, bytes: res.bytes.length, warnings: res.warnings };
}

/** Validate a score (throws a readable error on bad input), render it, write a .wav. */
export function renderMusicToFile(score: unknown, outputPath: string, opts: RenderOptions = {}): MusicResult {
  const { data, listener } = prepare(score, opts);
  return writeMusic(outputPath, renderScore(data, SAMPLE_RATE, undefined, listener));
}

/** The same .wav, faster: on several CPU cores, and only the notes that changed since an earlier render. */
export async function renderMusicToFileAsync(score: unknown, outputPath: string, opts: RenderOptions & Pick<ParallelOptions, "workers" | "cache" | "onProgress"> = {}): Promise<MusicResult> {
  const { data, listener } = prepare(score, opts);
  return writeMusic(outputPath, await renderScoreAsync(data, { audit: listener, workers: opts.workers, cache: opts.cache, onProgress: opts.onProgress }));
}

function prepare(score: unknown, opts: RenderOptions) {
  const data = parseScore(score);
  if (opts.style) {
    data.style = opts.style;
    for (const t of data.tracks) t.style = undefined;
  }
  return { data, listener: opts.audit ? new RenderAudit(opts.audit === true ? undefined : opts.audit.section_bars) : undefined };
}

function writeMusic(outputPath: string, { channels, stats, warnings, audit }: RenderResult): MusicResult {
  const output_path = writeWav(outputPath, channels);
  return { output_path, stats, warnings, ...(audit ? { audio_check: audit } : {}) };
}

export function loadScoreFile(path: string): unknown {
  return JSON.parse(readFileSync(resolve(path), "utf8").replace(/^\uFEFF/, "")); // some Windows programs put a mark in front
}

export function renderSfxToFile(preset: SfxPreset, outputPath: string, opts: SfxOptions = {}) {
  const data = generateSfx(preset, opts);
  const output_path = writeWav(outputPath, [data]);
  return { output_path, preset, seed: opts.seed ?? null, duration_sec: +(data.length / SAMPLE_RATE).toFixed(3) };
}

/** Machine-readable catalog for agents. */
export function instrumentCatalog() {
  const guided = new Set(availableGuides().instruments);
  return {
    sample_rate: SAMPLE_RATE,
    pitch_notation: 'Scientific pitch: C4 = middle C (MIDI 60), A4 = 440 Hz. Sharps "#", flats "b". "R" = rest. Chords: ["C4","E4","G4"].',
    instruments: INSTRUMENT_NAMES.map((n) => {
      const d: InstrumentDef = INSTRUMENTS[n];
      return { name: d.name, family: d.family ?? "retro", styles: stylesOf(d), description: d.description, role: d.role, recommended_range: `${d.range[0]}–${d.range[1]}`, ...(guided.has(d.name) ? { has_guide: true } : {}) };
    }),
    styles: {
      chip: "NES-style 8-bit: 16-step volume, 60 Hz frame envelopes, quantized pitch, pulse/triangle/LFSR noise.",
      retro: "16-bit console synth (default): filtered oscillators, FM, Karplus-Strong.",
      model:
        'Designed acoustic models (new engine): base tone (source × resonance) + time add-ons. Knows the extra techniques below and per-note/track "addons" ({"mute.straight":1, "vibrato":0.5, …}; ids in model_addons). Hall reverb and humanize by default. Choir has no physical model yet (additive formant voices). "real" was removed: it renders as "model".',
      usage: 'score.style sets all tracks; track.style overrides one track. Every instrument keeps the same loudness in every style.',
    },
    articulations: {
      staccato: "short, detached (45% length)",
      legato: "connected, slightly overlapping, softer attack; style \"model\" winds, brass and bowed strings: slurred from the note before it, same breath or bow (write it on every note of a phrase after the first); style \"model\" guitars: hammer-on / pull-off (no new pick stroke, the previous note stops); gayageum / geomungo: re-pressed by the left hand, no new stroke",
      accent: "louder, sharper attack",
      marcato: "hard attack, louder, shortened",
      tremolo: "sustained instruments: bowed tremolo flutter; timpani/drums/mallets/harp: a roll; guitars: tremolo picking (down/up strokes on the ringing string); gayageum / geomungo: repeated strokes",
      pizzicato: 'style "model": plucked strings (violin, cello, contrabass, string_section); other styles: normal',
      choke: 'style "model": damped at the written end (cymbals, bell, xylophone, harp, timpani, piano, guitars, gayageum, geomungo and other ringing instruments; sustained instruments: a very short release); other styles: normal',
      trill: 'style "model": trill with the whole tone above (add-on "trill" params via addons weight); other styles: normal',
      flutter: 'style "model": flutter-tongue (winds, brass); other styles: normal',
      sul_ponticello: 'style "model": bowed near the bridge, glassy (strings); other styles: normal',
      col_legno: 'style "model": struck with the bow stick (strings); other styles: normal',
      harmonics: 'style "model": flageolet, almost pure tone (bowed strings: at the written pitch; harp and pizzicato: sounds an octave above the written pitch; guitars: natural harmonic at the 12th fret, also an octave above the written pitch); other styles: normal',
    } satisfies Record<Exclude<(typeof ARTICULATIONS)[number], "normal">, string>,
    dynamics: { marks: DYNAMIC_MARKS, usage: 'track.dynamics: [{beat, level}] linearly interpolated; "f" (0.8) = track volume as set.' },
    expression: {
      vibrato: 'track.vibrato or note.vibrato: "none" | "subtle" | "normal" | "expressive" | {depth_cents, rate_hz, delay_sec, amp_depth}. Omit to keep the instrument\'s own.',
      glide_beats: "note.glide_beats: portamento from the previous note of the track over N beats (piano, harp, organ, mallets, fm_ep, pizzicato: a white-key glissando, the note struck at the glide's end).",
      pitch_bend: "note.pitch_bend: [{t: 0..1 of the note, cents}] linearly interpolated.",
      dynamics_timbre: "model winds, brass, violin, cello and voice change tone with track.dynamics inside a held note (messa di voce: pp → ff → pp points across one long note).",
    },
    tempo_changes: "score.tempo_changes: [{beat, bpm, ramp}] — ramp:true glides from the previous point (ritardando/accelerando).",
    swing: "score.swing 0.5–0.75 (0.67 ≈ triplet swing) with score.swing_beats (default 0.5 = eighths): write straight, off-beat notes move late.",
    mix_effects: 'track.duck {source, pitch?, amount_db 6, attack_ms 5, release_ms 200}: sidechain ducking by another track\'s hits (pitch "C2" = only the kick). track.filter [{beat, cutoff 0..1 | cutoff_hz, resonance?}]: low-pass automation for build-ups.',
    model_addons: Object.values(ADDONS).map((a) => ({ id: a.id, slot: a.slot, families: a.families ?? "all", ...(a.pieces ? { pieces: a.pieces } : {}), description: a.description })),
    drum_map: Object.entries(DRUM_MAP).map(([midi, v]) => ({ pitch: v.note, midi: Number(midi), sound: v.name })),
    sfx_presets: SFX_PRESETS.map((p) => ({ name: p, description: SFX_DESCRIPTIONS[p] })),
  };
}
