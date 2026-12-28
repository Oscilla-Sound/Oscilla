/**
 * Sound model ("model" style): every note = base tone (source × resonator, static)
 * shaped by add-ons (time functions). See docs/SOUND_MODEL_PLAN.md.
 *
 * All values in this folder are DESIGN values (acoustic principles + tuning by ear).
 * No numbers measured from recordings go into src/model.
 */
import type { Rng } from "../engine/oscillators.js";
import type { Articulation, SungNote, Vibrato } from "../engine/types.js";

/** Sound-production families (11; voice is on hold). */
export const FAMILIES = [
  "airjet", // flute, organ (flue pipes)
  "single_reed", // clarinet
  "double_reed", // oboe
  "lip", // trumpet, horn, trombone
  "bowed", // violin, cello, contrabass, sections
  "plucked", // harp, pizzicato
  "struck_string", // piano
  "membrane", // timpani, kick, snare, toms
  "bar", // xylophone, glockenspiel
  "plate", // cymbals, hi-hats
  "electronic", // synths
  "voice", // singing voice (vocal folds + vocal tract)
] as const;
export type Family = (typeof FAMILIES)[number];

/** How partial phases are set at note start (they never change inside a note). */
export type PhaseRule = "random" | "saw" | "pulse" | "square";

/** What one note looks like to the model. */
/**
 * Tongue stop (winds, brass): when the next note is tongued, the tongue meets the reed / lips / teeth and the breath
 * pressure falls to nothing in this many seconds (design value: the tongue closes in 5–10 ms), instead of the slower
 * breath release. The bore then rings down on its own losses.
 */
export const TONGUE_STOP = 0.008;

export type { SungNote };
export interface NoteInfo {
  midi: number;
  /** nominal fundamental, Hz */
  f0: number;
  /** key-down seconds */
  dur: number;
  pianoControl?: import("../engine/pedals.js").PianoControl;
  vel: number;
  /** 0 (p) .. 1 (f) from velocity */
  h: number;
  /** time-varying h (track dynamics inside the note); absent = constant h */
  hAt?: (t: number) => number;
  sr: number;
  articulation: Articulation;
  /** < 1 = sharper attack (accent, marcato, slurred legato) */
  attackScale: number;
  /** score vibrato (overrides the instrument's own), if given */
  scoreVibrato?: Vibrato;
  /**
   * physical settings chosen in the score for this note (add-ons with `physical: true`, track + note merged):
   * id → weight 0..1, where 0 is a value (e.g. hat.open 0 = closed), not "off". Absent = none chosen.
   * Only physical models read it (drum kit: hat.open, snare.off, snare.buzz, drum.flam/drag, kick.mute).
   */
  addons?: Record<string, number>;
  /** the sounding pitches (midi) of the chord this note belongs to (absent for a single note): a stroke across the
   * strings (geomungo) staggers the strings by their place in it */
  chord?: number[];
  /** sung vowel ("a" | "e" | "i" | "o" | "u" | "m"), the previous note's vowel and pitch (voices: legato glides) */
  vowel?: string;
  prevVowel?: string;
  prevMidi?: number;
  /** the track's singer */
  voice?: string;
  /** a sung phrase: its notes, as one voice that moves its own pitch between them */
  segs?: SungNote[];
  /** the dynamic (velocity × track dynamics, 0..1) at t, before it becomes `hAt` */
  velAt?: (t: number) => number;
  /** the next note is tongued: the tongue stops this one at `dur` (pressure off in TONGUE_STOP s, not the breath release) */
  tongueStop?: boolean;
  /** winds and brass ("model"): `from` = seconds since the player's last breath at the note's start; `end` = a breath (a rest
   * of 0.1 s or more) follows, so the air fades over the last part of the note */
  air?: { from: number; end?: boolean };
  /** seconds per beat where the note starts (instruments that move in time with the music: wobble_bass, transition_fx) */
  beat?: number;
  /** seconds this voice was started before its beat (onsetLead), for techniques that must fall on the beat */
  lead?: number;
}

/** Stage 2: the source, relative to partial number. Pure function of (midi, h). */
export interface SourceOut {
  /** frequency ratio to f0 for each partial (1, 2, 3… for harmonic sources) */
  ratio: number[];
  /** level in dB (any reference; the engine normalises power) */
  db: number[];
  /** optional start phase per partial, in cycles (overrides the phase rule; e.g. negative pulse/FM coefficients = 0.5) */
  phase?: number[];
}

/** Per-note running add-on (created once per note). All optional. */
export interface AddOnRun {
  /** seconds needed after key-up (release tail, ring) */
  tail?: number;
  /** stage 3: pitch offset in cents for all partials */
  cents?(t: number): number;
  /** stage 4: dB offset for partial k (0-based), at its instantaneous frequency fk */
  db?(t: number, k: number, fk: number, ratio: number): number;
  /** stage 5: noise sample (already shaped), level re. the harmonic sum (~0.25 rms) */
  noise?(t: number, f0: number): number;
  /** if false, stage-6 gain does not apply to this add-on's noise (own envelope) */
  noiseFollowsAmp?: boolean;
  /** stage 6: linear gain 0..∞ */
  gain?(t: number): number;
  /**
   * physical voices only: a fixed change, in dB at f Hz, to what the instrument radiates — something put in the sound's
   * path outside the vibrating system (a mute in front of the bell, a mute on the bridge). Applied to the voice's output.
   */
  transfer?(f: number): number;
}

export interface AddOnDef<P extends object = Record<string, number>> {
  id: string;
  /** one add-on per slot */
  slot: string;
  description: string;
  /** families allowed (absent = all) */
  families?: Family[];
  /** ids that may not be used together with this one */
  excludes?: string[];
  /** ids that must also be present */
  requires?: string[];
  /**
   * physical setting, not a time function: the weight (0..1, 0 included) is handed to the physical model in
   * NoteInfo.addons and `create` is never called. Models without a physical voice play the note as normal.
   */
  physical?: boolean;
  /**
   * only for these pieces of a kit (ModelSpec.piece, e.g. "snare", "hat"). A note-level choice on another piece
   * (or on an instrument without pieces) is an error; a track-level choice simply skips the other pieces.
   */
  pieces?: string[];
  defaults: P;
  create(n: NoteInfo, p: P, rng: Rng, m: ModelSpec): AddOnRun;
}

/** An add-on as chosen by an instrument, technique or score. */
export interface AddOnUse {
  id: string;
  /** 0..1 (default 1): scales the effect (cents, dB, noise; gain in dB) */
  weight?: number;
  params?: Record<string, number>;
}

/** Technique (articulation) = add-on changes on top of the instrument defaults. */
export interface TechniqueSpec {
  /** add or update (same id = merge params, set weight; same slot = replace) */
  use?: AddOnUse[];
  /** remove these ids */
  remove?: string[];
  /** multiply the weight of these ids if present (e.g. less vibrato in tremolo) */
  scale?: Record<string, number>;
  /** play a different model instead (e.g. bowed → pizzicato) */
  model?: () => ModelSpec;
}

/**
 * What the engine hands a physical model for one note. Pitch already includes the add-ons' cents
 * (vibrato, fluctuation, onset scoop…), glide and pitch bend; gain is the product of the add-ons' gains
 * (tremolo, staccato release…) and is the model's to use (e.g. as bow speed or breath pressure), not an output gain.
 */
export interface PhysIO {
  sr: number;
  /** instantaneous fundamental, Hz */
  f0At(t: number): number;
  /** product of add-on gains (1 when none) */
  gainAt(t: number): number;
  /** the add-ons' share of the pitch, cents (already in f0At; for a voice that moves its pitch itself) */
  centsAt?(t: number): number;
  rng: Rng;
  /** slurred from the previous note (legato): no fresh attack */
  slurred: boolean;
}

/**
 * A physical model (waveguide, modal…) renders the whole note itself, ring included, from design values.
 * The engine only scales its level: a reference note (velocity 0.7) is rendered once per register and set
 * to the same loudness as the additive models; dynamics come from the physics (bow speed, hammer force…).
 */
export type PhysicalVoice = (n: NoteInfo, io: PhysIO) => Float32Array;

export interface ModelSpec {
  /** instrument name (for messages) */
  name: string;
  family: Family;
  /** kit piece this spec plays (drum kits: "kick", "snare", "hat"…), for add-ons limited to pieces */
  piece?: string;
  /** plays one pitch at a time (slurs cut the previous note in the renderer) */
  mono: boolean;
  /** stage 2 */
  source(midi: number, h: number): SourceOut;
  /** stage 4 fixed resonance: dB at absolute frequency f (looked up at fk(t)) */
  resonator?(f: number, h: number): number;
  phase: { rule: PhaseRule; align(h: number): number };
  /** default add-ons (for a physical model only their cents and gains are used) */
  addons: AddOnUse[];
  /** physical model: replaces stages 2–6 (source/resonator/phase are then unused) */
  physical?: PhysicalVoice;
  /**
   * physical model sets its own level (no per-register calibration): its output is taken as already scaled,
   * unit rms = the common loudness reference. For sets of pieces that keep a balance between them (drum kit).
   */
  ownLevel?: boolean;
  /**
   * the tone takes a while to build (a wind or brass player's breath sets the air column going): start the voice
   * early by the measured build-up so the note is heard on its beat, as a player blows slightly ahead of it
   */
  onsetLead?: boolean;
  /** semitones that share one level-calibration note (default 3); 1 for a voice blown differently from note to note */
  levelStep?: number;
  /**
   * seconds skipped at the start of the level-calibration note (default 0): for a voice whose tone takes a while to
   * build (the horn's low notes), so the slow onset does not count as a quiet note and get turned up
   */
  levelSkip?: number;
  /**
   * the softest dynamic (h, 0..1) at which a pitch still speaks at once, by midi, where the voice needs more breath than
   * h = 0 gives: a player blows such a note at least this hard. Written dynamics below it sound at it.
   */
  softest?: Record<number, number>;
  /** instrument-specific technique overrides (merged over the global table) */
  techniques?: Partial<Record<Articulation, TechniqueSpec>>;
  /** physical settings already worked into this spec (InstrumentModel.variant), so they count as used */
  builtIn?: string[];
  /** level does not follow velocity (organ: regulated wind) */
  fixedLevel?: boolean;
  /** partial ceiling, Hz (default 0.45 · sr) */
  maxFreq?: number;
  /** several players (sections): mono voices spread in stereo */
  ensemble?: {
    players: number;
    detuneCents: number;
    spreadSec: number;
    width: number;
    /**
     * extra players made from each rendered player (cheap): a copy read through a slowly wandering delay
     * (pitch drift ≈ copyCents, timing offset up to copyMs), at copyDb, panned near its source.
     * Thickens a section without rendering more voices. 0/absent = none.
     */
    copies?: number;
    copyCents?: number;
    copyMs?: number;
    copyDb?: number;
  };
}

/** A tunable parameter, for docs and the studio sliders. */
export interface ParamMeta {
  min: number;
  max: number;
  step?: number;
  /** what raising it does, in words */
  effect: string;
}

/** An instrument file: design parameters + a builder. */
export interface InstrumentModel<P extends Record<string, number> = Record<string, number>> {
  name: string;
  family: Family;
  params: P;
  meta: { [K in keyof P]: ParamMeta };
  /** one spec for every note, or a picker per midi note (drum kits; null = unmapped note) */
  /** design parameters that depend on the score's choices for the note (voice preset, settings): one spec is built and kept per
   * distinct result, with its own loudness calibration */
  variant?(ctx: { voice?: string; addons?: Record<string, number> }): Partial<P>;
  build(p: P): ModelSpec | ((midi: number) => ModelSpec | null);
}
