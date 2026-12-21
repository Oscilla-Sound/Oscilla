/**
 * Core types shared by every voice and instrument.
 */
import type { Rng } from "./oscillators.js";

export interface NoteContext {
  midi: number;
  freq: number;
  /** key-down duration in seconds */
  dur: number;
  pianoControl?: import("../engine/pedals.js").PianoControl;
  /** 0.1 .. 1.0 */
  vel: number;
  sampleRate: number;
  rng: Rng;
  /** articulation chosen in the score (instruments may react to it) */
  articulation?: Articulation;
  /** < 1 sharpens the attack (accent, marcato) */
  attackScale?: number;
  // ---- expression (all optional; a voice that calls one of these handles it itself) ----
  /**
   * Expressive dynamic 0..1 at `t` seconds into the note (velocity × the
   * track's dynamics), for timbre: breath, brightness, attack. Loudness
   * already follows the dynamics in the mixer, so don't scale volume by it.
   * Absent when the dynamic is constant (then use `vel`).
   */
  dynAt?: (t: number) => number;
  /** Frequency multiplier at `t` seconds (glide, pitch bend). Absent = 1. */
  pitchAt?: (t: number) => number;
  /** Vibrato chosen in the score. Absent = the instrument's own vibrato. */
  vibrato?: () => Vibrato;
  /** "model" style: add-on choices from the score (id → weight 0..1, 0 = off) */
  addons?: Record<string, number>;
  /** ids in `addons` that came from the track (not set on the note): kit-piece add-ons skip other pieces */
  addonsFromTrack?: string[];
  /** called with each add-on id from `addons` that the voice could not use (a physical model that never reads it),
   * so the render can warn instead of silently playing the note as normal */
  onIgnoredAddOn?: (id: string) => void;
  /** the sounding pitches (midi) of the chord this note belongs to; absent for a single note. Voices that play a chord
   * as one stroke (geomungo suldae (술대) sweep) read it to find their place in the stroke. */
  chord?: number[];
  /** sung vowel (voices): "a" | "e" | "i" | "o" | "u" | "m" (hum); the previous note's vowel and pitch when this note is
   * slurred from it (legato), so the voice can glide its tract shape and pitch */
  vowel?: string;
  prevVowel?: string;
  prevMidi?: number;
  /** a sung phrase: connected legato notes rendered as one voice (instruments with `phrase`). One entry per note,
   * t = seconds from the phrase start (the first is 0); pitch, dynamics and level already follow them */
  segments?: { t: number; midi: number; vowel?: string }[];
}

/** Score-level vibrato, resolved from a preset or an object. */
export interface Vibrato {
  /** peak pitch deviation, cents */
  depth: number;
  /** Hz */
  rate: number;
  /** seconds before the vibrato starts (it then fades in over ~0.3 s) */
  delay: number;
  /** amplitude (diaphragm) vibrato, 0..1 of the level */
  amp: number;
}

export const ARTICULATIONS = [
  "normal",
  "staccato",
  "legato",
  "accent",
  "marcato",
  "tremolo",
  // techniques the "model" style knows; other styles play them as "normal"
  "pizzicato",
  "choke",
  "trill",
  "flutter",
  "sul_ponticello",
  "col_legno",
  "harmonics",
] as const;
export type Articulation = (typeof ARTICULATIONS)[number];

export type Rendered = Float32Array | [Float32Array, Float32Array];

export type InstrumentRole = "melody" | "harmony" | "bass" | "pad" | "percussion";

/**
 * Sound styles. "retro" (16-bit console voice) is the default and every
 * instrument must provide it; it is also the fallback when a style is missing.
 * To add a style: append it here, then give instruments a renderer for it.
 */
export const STYLES = ["retro", "chip", "model"] as const;
export type Style = (typeof STYLES)[number];
/** What a score may write: the styles, plus "real" (removed; rendered as "model" with a warning, so old scores still play). */
export const STYLE_INPUTS = [...STYLES, "real"] as const;
export type StyleInput = (typeof STYLE_INPUTS)[number];

/** Renders ONE note into a fresh buffer, or null if unrenderable (e.g. unmapped drum pitch). */
export type StyleFn = (ctx: NoteContext) => Rendered | null;

export interface InstrumentDef {
  name: string;
  description: string;
  role: InstrumentRole[];
  /** recommended playable range (scientific pitch names) */
  range: [string, string];
  /** default output gain, used to balance presets against each other */
  gain: number;
  /** struck/plucked: "tremolo" is rendered as a roll of repeated strokes */
  percussive?: boolean;
  /**
   * Notes name strokes, not pitches (drum_kit, janggu): no transpose, glide, pitch bend, vibrato or range warning;
   * an unmapped note is skipped with a warning listing `strokeMap`.
   */
  unpitched?: boolean;
  /** midi notes rendered to calibrate the style loudness (default: the middle of the range) */
  calNotes?: number[];
  /** the note → stroke map, for the unmapped-note warning */
  strokeMap?: string;
  /** the instrument renders "tremolo" itself (e.g. timpani roll) */
  nativeTremolo?: boolean;
  /**
   * Widest continuous pitch slide (cents) the instrument can actually play: glides and pitch bends wider than
   * this become a fast run of semitone steps, the way a player re-fingers (flute, valved brass) or a harp or
   * piano glissando sweeps notes. Absent = slides freely (strings, trombone slide, voice, synths).
   */
  slideCents?: number;
  /**
   * A glide wider than `slideCents` runs over the frets as fast semitone steps (a guitar / geomungo slide). Absent =
   * the pitch changes straight to the new note at the end of the glide (a slur: winds, keyboards, mallets, harp).
   */
  slideRuns?: boolean;
  /**
   * Connected legato notes (and glides) are one phrase sung in one breath: rendered as a single voice whose pitch,
   * vowel and dynamics move from note to note (NoteContext.segments), instead of a new voice per note cross-faded
   * into the last (which clicks). Only in the "model" style. Absent = one voice per note.
   */
  phrase?: boolean | { step: number; lead: number };
  /**
   * A chord is one stroke of the stick / hand across the strings (geomungo suldae, 술대): its pitches share one humanize
   * timing, and the voice staggers them itself in string order (NoteContext.chord). Absent = chord pitches are
   * independent voices.
   */
  chordStroke?: boolean;
  /** family, for documentation */
  family?: "orchestral" | "retro" | "keys" | "percussion" | "guitar" | "korean" | "vocal";
  /** one renderer per style; "retro" is required */
  styles: { retro: StyleFn } & Partial<Record<Exclude<Style, "retro">, StyleFn>>;
}
