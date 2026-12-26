/**
 * Settings of the physical singing voice (instruments/voice_phys.ts), chosen in the score on top of the track's voice preset.
 * `physical: true`: the weight is a value that replaces the preset's, not a time function; `create` is never called.
 * Design values; what each one changes in the singer's body is in voiceParams.
 */
import type { AddOnDef } from "../types.js";

const setting = (id: string, description: string): AddOnDef<Record<string, never>> => ({
  id: `voice.${id}`,
  slot: `voice.${id}`,
  description: `${description} Replaces the voice preset's value (absent = the preset's). voice only.`,
  families: ["voice"],
  physical: true,
  defaults: {},
  create: () => ({}),
});

export const VOICE_ADDONS: AddOnDef<any>[] = [
  setting("gender", "Singer's build: 0 = man, 1 = woman, 0.5 = in between (length of the vocal tract and vocal folds)."),
  setting("age", "Age ÷ 100: 0.08 = 8 years, 0.25 = 25, 0.8 = 80. Children have a small tract and folds; from about 55 the voice trembles, leaks and weakens."),
  setting("depth", "Size of the sound: 0 = small and bright, 0.5 = normal, 1 = big and dark (length of the resonating tube, ± 11 %)."),
  setting("throat", "How the vocal tract is shared out: 0 = narrow throat, big mouth (open, forward), 0.5 = average, 1 = wide throat, small mouth (hollow, covered). Two singers of one age and build differ mostly in this."),
  setting("larynx", "Height of the larynx: 0 = low (dark and round, opera), 0.5 = resting, 1 = high (bright, close to speech, pop)."),
  setting("breath", "Breath: the vocal folds stay apart, so air leaks and hisses and the tone gets softer. 0 = clear, 0.4 = airy, 1 = very breathy."),
  setting("firmness", "How firmly the folds close: 0 = soft and round, 0.45 = normal, 1 = strong, bright, carries over a band."),
  setting("nasal", "Nasal voice: the soft palate stays open, so part of every vowel goes through the nose. 0 = none, 1 = strong."),
  setting("vibrato", "Vibrato depth: 0 = straight tone, 0.35 = light (about 20 cents), 1 = wide (60 cents)."),
  setting("drift", "How far notes miss their pitch by chance: 0 = exact, 0.1 = natural, 0.35 = shaky, 1 = out of tune."),
  setting("glide", "How long the pitch takes to the next connected note: 0 = 10 ms (jumps), 0.3 = 64 ms (natural), 0.5 = 120 ms, 1 = 300 ms (long slide). Can be set on single notes: it is the move into that note."),
  setting("falsetto", "Where chest voice turns into head voice: 0 = late (belting), 0.45 = natural, 1 = early, light head voice."),
  setting("diction", "How slowly jaw, tongue and lips move: 0 = crisp, 0.2 = clear, 1 = sounds melt into each other."),
  setting("onset", "How a phrase begins: 0 = breath first, then tone, 0.25 = soft, 0.45 = natural, 1 = firm, the folds shut before the tone. Louder notes begin a little firmer by themselves. First note of a breath."),
  setting("scoop", "A phrase starts below its first note and rises into it: 0 = straight on the pitch, 0.1 = hardly heard, natural, 0.5 = a semitone, 1 = two. First note of a breath."),
  setting("inhale", "The breath heard before a phrase, where there is silence for it: 0 = none, 0.3 = quiet, 1 = close to the microphone. First note of a breath."),
  setting("support", "How long a breath lasts: 0 = long phrases soon get weaker and airy, 0.6 = natural, 1 = even to the end. First note of a breath."),
  setting("ending", "How a phrase ends: 0 = cut off, 0.3 = natural, 0.65 = fades away, 1 = dissolves into breath. Last note of a breath."),
  setting("singers", "Number of singers: 0 = one, 0.2 = two, 0.4 = three, 0.6 = four, 0.8 = five, 1 = six; each with their own body, timing and tuning, spread in stereo."),
];
