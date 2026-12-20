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
import { RenderStats, renderScore } from "./renderer.js";
import { SFX_DESCRIPTIONS, SFX_PRESETS, SfxOptions, SfxPreset, generateSfx } from "./sfx.js";
import { SAMPLE_RATE, encodeWav } from "./wav.js";
import { GM_PROGRAM, scoreToMidi } from "./midi.js";
import { partList, scoreToAbc } from "./notation.js";

export { renderScore, generateSfx, encodeWav, SAMPLE_RATE, INSTRUMENTS, INSTRUMENT_NAMES, DRUM_MAP, SFX_PRESETS };
export type { RenderStats, SfxPreset, SfxOptions, ScoreInput, Style };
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
}

export interface RenderOptions {
  /** force every track to this style (overrides score and track styles) */
  style?: StyleInput;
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
  const data = parseScore(score);
  if (opts.style) {
    data.style = opts.style;
    for (const t of data.tracks) t.style = undefined;
  }
  const { channels, stats, warnings } = renderScore(data);
  const output_path = writeWav(outputPath, channels);
  return { output_path, stats, warnings };
}

export function loadScoreFile(path: string): unknown {
  return JSON.parse(readFileSync(resolve(path), "utf8"));
}

export function renderSfxToFile(preset: SfxPreset, outputPath: string, opts: SfxOptions = {}) {
  const data = generateSfx(preset, opts);
  const output_path = writeWav(outputPath, [data]);
  return { output_path, preset, seed: opts.seed ?? null, duration_sec: +(data.length / SAMPLE_RATE).toFixed(3) };
}

/** Machine-readable catalog for agents. */
export function instrumentCatalog() {
  return {
    sample_rate: SAMPLE_RATE,
    pitch_notation: 'Scientific pitch: C4 = middle C (MIDI 60), A4 = 440 Hz. Sharps "#", flats "b". "R" = rest. Chords: ["C4","E4","G4"].',
    instruments: INSTRUMENT_NAMES.map((n) => {
      const d: InstrumentDef = INSTRUMENTS[n];
      return { name: d.name, family: d.family ?? "retro", styles: stylesOf(d), description: d.description, role: d.role, recommended_range: `${d.range[0]}–${d.range[1]}` };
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
      legato: "connected, slightly overlapping, softer attack; style \"model\" guitars: hammer-on / pull-off (no new pick stroke, the previous note stops); gayageum / geomungo: re-pressed by the left hand, no new stroke",
      accent: "louder, sharper attack",
      marcato: "hard attack, louder, shortened",
      tremolo: "sustained instruments: bowed tremolo flutter; timpani/drums/mallets/harp: a roll; guitars: tremolo picking (down/up strokes on the ringing string); gayageum / geomungo: repeated strokes",
      pizzicato: 'style "model": plucked strings (violin, cello, contrabass, string_section); other styles: normal',
      choke: 'style "model": damped at key-up (cymbals, harp, timpani, guitars, gayageum, geomungo); other styles: normal',
      trill: 'style "model": trill with the whole tone above (add-on "trill" params via addons weight); other styles: normal',
      flutter: 'style "model": flutter-tongue (winds, brass); other styles: normal',
      sul_ponticello: 'style "model": bowed near the bridge, glassy (strings); other styles: normal',
      col_legno: 'style "model": struck with the bow stick (strings); other styles: normal',
      harmonics: 'style "model": flageolet, almost pure tone (strings, harp; guitars: natural harmonic at the 12th fret, written at the sounding pitch); other styles: normal',
    } satisfies Record<Exclude<(typeof ARTICULATIONS)[number], "normal">, string>,
    dynamics: { marks: DYNAMIC_MARKS, usage: 'track.dynamics: [{beat, level}] linearly interpolated; "f" (0.8) = track volume as set.' },
    expression: {
      vibrato: 'track.vibrato or note.vibrato: "none" | "subtle" | "normal" | "expressive" | {depth_cents, rate_hz, delay_sec, amp_depth}. Omit to keep the instrument\'s own.',
      glide_beats: "note.glide_beats: portamento from the previous note of the track over N beats.",
      pitch_bend: "note.pitch_bend: [{t: 0..1 of the note, cents}] linearly interpolated.",
      dynamics_timbre: "model winds, brass, bowed strings and voice change tone with track.dynamics inside a held note (messa di voce: pp → ff → pp points across one long note).",
    },
    tempo_changes: "score.tempo_changes: [{beat, bpm, ramp}] — ramp:true glides from the previous point (ritardando/accelerando).",
    model_addons: Object.values(ADDONS).map((a) => ({ id: a.id, slot: a.slot, families: a.families ?? "all", ...(a.pieces ? { pieces: a.pieces } : {}), description: a.description })),
    drum_map: Object.entries(DRUM_MAP).map(([midi, v]) => ({ pitch: v.note, midi: Number(midi), sound: v.name })),
    sfx_presets: SFX_PRESETS.map((p) => ({ name: p, description: SFX_DESCRIPTIONS[p] })),
  };
}
