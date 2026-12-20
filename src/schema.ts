/**
 * Zod schemas for the Score JSON format and SFX requests.
 * Designed to be forgiving for LLMs: sensible defaults, chords as pitch arrays,
 * MIDI numbers accepted anywhere a pitch name is.
 */
import { z } from "zod";
import { INSTRUMENT_NAMES } from "./engine/instruments/index.js";
import { ARTICULATIONS, STYLE_INPUTS } from "./engine/types.js";
import { parsePitch } from "./engine/pitch.js";
import { SFX_PRESETS } from "./engine/sfx.js";

const validPitch = (p: string | number): boolean => {
  try {
    parsePitch(p);
    return true;
  } catch {
    return false;
  }
};

const PitchValue = z
  .union([z.string(), z.number().int().min(0).max(127)])
  .refine(validPitch, { message: 'Invalid pitch. Use "C4", "F#5", "Bb3", a MIDI number, or "R" for a rest.' });

export const VIBRATO_PRESETS = {
  none: { depth_cents: 0, rate_hz: 5.5, delay_sec: 0, amp_depth: 0 },
  subtle: { depth_cents: 8, rate_hz: 5, delay_sec: 0.35, amp_depth: 0.02 },
  normal: { depth_cents: 16, rate_hz: 5.4, delay_sec: 0.25, amp_depth: 0.04 },
  expressive: { depth_cents: 32, rate_hz: 5.8, delay_sec: 0.15, amp_depth: 0.08 },
} as const;

export const VibratoSchema = z
  .union([
    z.enum(["none", "subtle", "normal", "expressive"]),
    z.object({
      depth_cents: z.number().min(0).max(200).optional().describe("Peak pitch deviation in cents (default 16)."),
      rate_hz: z.number().min(0.5).max(12).optional().describe("Vibrato speed (default 5.4 Hz)."),
      delay_sec: z.number().min(0).max(4).optional().describe("Time before the vibrato starts (default 0.25 s)."),
      amp_depth: z.number().min(0).max(0.5).optional().describe("Amplitude (diaphragm) vibrato 0..0.5 (default 0.04)."),
    }),
  ])
  .describe('"none" | "subtle" | "normal" | "expressive", or {depth_cents, rate_hz, delay_sec, amp_depth}. Omit to keep the instrument\'s own vibrato.');

export const PitchBendPointSchema = z.object({
  t: z.number().min(0).max(1).describe("Position in the note, 0 = start, 1 = end of its duration."),
  cents: z.number().min(-2400).max(2400).describe("Pitch offset in cents (100 = one semitone)."),
});

export const AddOnsSchema = z
  .record(z.string(), z.number().min(0).max(1))
  .describe('"model" style only: add-ons by id with a weight 0..1 (0 = off), e.g. {"mute.straight": 1, "vibrato": 0.5}. See list_instruments / SKILL.md for ids. Other styles ignore it.');

export const VOWELS = ["a", "e", "i", "o", "u", "m"] as const;
export const VowelSchema = z
  .enum(VOWELS)
  .describe('Sung vowel (female_voice; other instruments ignore it): "a" (father), "e" (Korean 에, close to bed), "i" (see), "o" (Korean 오, close to go), "u" (who), "m" = hum with the mouth closed. Legato notes glide from one vowel to the next.');

export const NoteSchema = z.object({
  pitch: z
    .union([PitchValue, z.array(PitchValue).min(1).max(12)])
    .describe('Scientific pitch name ("C4" = middle C, "F#5", "Bb3"), MIDI number, "R" for rest, or an array for a chord: ["C4","E4","G4"]. Drums: "C2" kick, "D2" snare, "F#2" closed hat, "A#2" open hat, "G2" tom, "C#3" crash.'),
  start_beat: z.number().min(0).describe("Absolute start position in beats from the beginning of the song (0 = first downbeat)."),
  duration_beats: z.number().positive().max(256).default(1).describe("Length in beats (0.5 = eighth note in x/4)."),
  velocity: z.number().min(0.05).max(1).default(0.8).describe("Loudness/brightness 0.1–1.0."),
  articulation: z
    .enum(ARTICULATIONS)
    .optional()
    .describe('staccato = short/detached, legato = slightly overlapping, accent = harder attack, marcato = hard + shortened, tremolo = bowed tremolo on sustained instruments / roll on timpani, drums and mallets. Style "model" also knows: pizzicato (strings), choke (cymbals, harp), trill, flutter (flutter-tongue, winds), sul_ponticello, col_legno, harmonics (strings); other styles play these as normal.'),
  vibrato: VibratoSchema.optional().describe("Vibrato for this note; overrides the track's."),
  addons: AddOnsSchema.optional(),
  vowel: VowelSchema.optional().describe("Sung vowel for this note; overrides the track's (female_voice)."),
  glide_beats: z
    .number()
    .positive()
    .max(16)
    .optional()
    .describe("Portamento from the previous note's pitch (same track): the old pitch is held, then shifts quickly (≤ 0.12 s) at the end of this many beats."),
  pitch_bend: z
    .array(PitchBendPointSchema)
    .min(1)
    .max(64)
    .optional()
    .describe('Pitch curve inside the note, linearly interpolated: [{t:0,cents:0},{t:1,cents:-200}] = fall by a whole tone.'),
});

export const DYNAMIC_MARKS = { ppp: 0.15, pp: 0.25, p: 0.38, mp: 0.5, mf: 0.65, f: 0.8, ff: 0.92, fff: 1 } as const;

export const DynamicPointSchema = z.object({
  beat: z.number().min(0),
  level: z
    .union([z.number().min(0).max(1), z.enum(Object.keys(DYNAMIC_MARKS) as [keyof typeof DYNAMIC_MARKS, ...(keyof typeof DYNAMIC_MARKS)[]])])
    .describe('0..1 or a dynamic mark: "ppp","pp","p","mp","mf","f","ff","fff".'),
});

export const TrackSchema = z.object({
  name: z.string().optional(),
  instrument: z.enum(INSTRUMENT_NAMES),
  style: z.enum(STYLE_INPUTS).optional().describe('Override the score style for this track: "chip" (NES 8-bit), "retro" (16-bit synth), "model" (acoustic instruments as physical models, with techniques/add-ons). "real" was removed and renders as "model".'),
  volume: z.number().min(0).max(1).default(0.8),
  pan: z.number().min(-1).max(1).optional().describe('-1 = hard left, 0 = center, 1 = hard right. Omitted: with score seating "auto" (default), "model" tracks take their instrument\'s usual stage seat (violins left, cellos right, …); other styles sit at 0.'),
  row: z
    .union([z.enum(["front", "middle", "back"]), z.number().min(0).max(1)])
    .optional()
    .describe('Distance from the listener (0 = front … 1 = back): farther = a little quieter, wetter (more reverb), slightly later and duller (air). Omitted: the instrument\'s usual seat under seating "auto" (brass, percussion, choir at the back), else front.'),
  transpose: z.number().int().min(-48).max(48).default(0).describe("Semitones added to every pitch (ignored for drum_kit)."),
  reverb_send: z.number().min(0).max(1).optional().describe("0..1 amount sent to reverb. Default: 1 for most instruments, 0.25 for bass_synth/drum_kit."),
  delay_send: z.number().min(0).max(1).optional().describe("0..1 amount sent to the score's delay (only if score.delay is set). Default 0.5 for melodic instruments, 0 otherwise."),
  repeat: z
    .object({
      times: z.number().int().min(1).max(512),
      every_beats: z.number().positive().describe("Offset added to every note on each repetition, usually one bar."),
    })
    .optional()
    .describe("Repeat this track's notes N times, e.g. a 1-bar drum pattern 8 times: {times: 8, every_beats: 4}."),
  dynamics: z
    .array(DynamicPointSchema)
    .max(512)
    .optional()
    .describe('Volume automation: points are linearly interpolated, so [{beat:0,level:"p"},{beat:8,level:"ff"}] is a crescendo. Two points on the same beat = sudden change (subito). "f" = the track volume unchanged.'),
  vibrato: VibratoSchema.optional().describe("Vibrato for every note of this track (notes can override)."),
  addons: AddOnsSchema.optional(),
  vowel: VowelSchema.optional().describe('Default sung vowel of the track (female_voice; default "a"). Notes can override.'),
  notes: z.array(NoteSchema).max(20000),
});

const PedalLane = z.array(z.object({
  beat: z.number().min(0).max(100000),
  value: z.number().min(0).max(1),
})).max(4096).optional();

export const ScoreSchema = z.object({
  pedals: z.object({
    sustain: PedalLane, sostenuto: PedalLane, soft: PedalLane,
  }).optional().describe("Shared model piano pedals. Absolute beat, value 0..1 held until next event. Sostenuto latches at 0.5."),
  title: z.string().optional(),
  bpm: z.number().min(20).max(400).describe("Tempo in beats per minute. One beat = the time signature's denominator note."),
  time_signature: z.string().regex(/^\d{1,2}\/(1|2|4|8|16)$/).default("4/4").describe('e.g. "4/4", "3/4", "7/4", "6/8".'),
  style: z
    .enum(STYLE_INPUTS)
    .default("retro")
    .describe('Sound style for every track: "chip" = NES-style 8-bit, "retro" = 16-bit console synth, "model" = acoustic instruments as physical models, with techniques and add-ons ("real" was removed and renders as "model"). Tracks can override.'),
  humanize: z
    .number()
    .min(0)
    .max(1)
    .optional()
    .describe("0..1 random timing (up to ±12 ms) and velocity (up to ±8%) variation, like a live player. Default: 0.35 for model-style tracks, 0 otherwise."),
  reverb: z.number().min(0).max(1).default(0.2).describe("Global reverb amount 0..1."),
  reverb_type: z
    .enum(["auto", "classic", "room", "hall"])
    .default("auto")
    .describe('"classic" = Schroeder/Freeverb (retro character), "room"/"hall" = convolution with a synthesized real-space impulse response. "auto" = hall if any track uses style "model", else classic.'),
  delay: z
    .object({
      mix: z.number().min(0).max(1).default(0.25),
      time_beats: z.number().positive().max(4).default(0.75),
      feedback: z.number().min(0).max(0.9).default(0.35),
    })
    .optional()
    .describe("Optional tempo-synced ping-pong echo."),
  tempo_changes: z
    .array(
      z.object({
        beat: z.number().min(0),
        bpm: z.number().min(20).max(400),
        ramp: z.boolean().default(false).describe("true = change gradually from the previous tempo point (ritardando/accelerando) arriving at this beat; false = jump here."),
      }),
    )
    .max(256)
    .optional()
    .describe('Tempo map. Example ritardando over the last 2 bars of 4/4: [{beat:56,bpm:120},{beat:64,bpm:80,ramp:true}].'),
  loop: z.boolean().default(false).describe("Seamless game loop: length is rounded up to a whole bar and reverb/release tails wrap around to the start."),
  length_beats: z.number().positive().optional().describe("Force total length in beats (recommended with loop)."),
  seating: z.enum(["auto", "none"]).default("auto").describe('"auto": "model" tracks without pan/row sit at their instrument\'s usual stage seat (left–right and front–back). "none": every track without pan is centred and at the front (the old behaviour).'),
  master_volume: z.number().min(0).max(1).default(0.85),
  normalize: z.boolean().default(true).describe("Raise the final mix so its peak sits at -1 dBFS (never lowers, never clips). Set false to keep quiet pieces quiet."),
  stereo: z.boolean().default(true),
  seed: z.number().int().optional().describe("Seed for the subtle per-note randomness (noise, phases)."),
  tracks: z.array(TrackSchema).min(1).max(32),
});

export type Score = z.output<typeof ScoreSchema>;
export type ScoreInput = z.input<typeof ScoreSchema>;
export type Track = z.output<typeof TrackSchema>;
export type Note = z.output<typeof NoteSchema>;

export const SfxRequestSchema = z.object({
  preset: z.enum(SFX_PRESETS),
  seed: z.number().int().optional().describe("Optional integer; adds slight pitch/timing variation. Same seed = same sound."),
  volume: z.number().min(0).max(1).optional().describe("Peak level 0..1 (default 0.85)."),
  output_path: z.string().min(1).describe("Where to write the .wav file."),
});
