/**
 * Add-ons for the physical shakuhachi (physical/shakuhachi.ts). Physical settings: the weight goes to the voice in
 * NoteInfo.addons, `create` is never called. Depths, rates and times are design values (estimate).
 */
import type { AddOnDef } from "../types.js";

const base = { families: ["airjet"], pieces: ["shakuhachi"], physical: true, defaults: {}, create: () => ({}) } satisfies Partial<AddOnDef<Record<string, never>>>;
const def = (id: string, slot: string, description: string): AddOnDef<Record<string, never>> => ({ ...base, id: `shaku.${id}`, slot, description: `${description} shakuhachi only.` });

export const SHAKUHACHI_ADDONS: AddOnDef<any>[] = [
  def("yuri", "vibrato", "yuri (ユリ): vibrato by shaking the head, so pitch, loudness and colour move together; starts slowly and speeds up. Weight = depth (1 = about 80 cents each way, absent = 0.5, 0 = none). The score's vibrato replaces depth, rate and delay."),
  def("meri", "shaku.head", "meri (メリ): the chin goes down and covers the opening: the note sinks and gets softer and darker. Weight = how far (0.5 = chu-meri, a semitone; 1 = o-meri, a whole tone below the written note)."),
  def("kari", "shaku.head", "kari (カリ): the chin goes up and opens the flute: slightly sharp, brighter, more open. Weight 1 = about 40 cents above the written note."),
  def("nayashi", "shaku.start", "nayashi (ナヤシ): the note starts in meri, below its pitch, and the head slowly lifts it into place. Weight 1 = from a whole tone below, 0.5 = a semitone. For notes of about 0.6 s or longer."),
  def("muraiki", "shaku.breath", "muraiki (ムライキ): an explosive, rough breath at the start of the note that settles into the tone. Weight = strength. Use it rarely, on loud notes."),
  def("komibuki", "shaku.breath", "komibuki (コミ吹き): breath pulses from the belly, about four a second. Weight = depth."),
  def("korokoro", "shaku.fingers", "korokoro (コロコロ): the fingers of the two lowest holes roll, one down as the other comes up: a bubbling trill of colour and pitch. Weight = how fully the holes are covered."),
  def("atari", "shaku.hit", "atari (アタリ): the note is started by a finger slapping a hole instead of the breath: a short pitch flick, then the note at once. Weight = how firmly. Use it for repeated notes."),
];
