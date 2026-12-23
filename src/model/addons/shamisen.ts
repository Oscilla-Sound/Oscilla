/**
 * Add-ons for the physical shamisen (instruments/shamisen_phys.ts). Physical settings (`physical: true`): the weight goes to
 * the voice in NoteInfo.addons. `create` is never called. Depths and times are design values.
 */
import type { AddOnDef } from "../types.js";

const base = { families: ["plucked"], pieces: ["shamisen"], physical: true, defaults: {}, create: () => ({}) } satisfies Partial<AddOnDef<Record<string, never>>>;
const def = (id: string, slot: string, description: string, excludes?: string[]): AddOnDef<Record<string, never>> => ({ ...base, id: `shamisen.${id}`, slot, description: description + " shamisen only.", ...(excludes ? { excludes } : {}) });

export const SHAMISEN_ADDONS: AddOnDef<any>[] = [
  def("sawari", "sawari", "sawari (さわり): how closely the open string 1 grazes its ridge near the nut: the buzzing tail. 1 = closest, 0 = none, absent = 0.85. It sounds on string 1 itself and in sympathy when a note matches string 1's harmonics (with root C: C, G, E above it)."),
  def("root", "root", "Tuning of the three open strings, weight = semitones above C ÷ 10: 0 = C3 F3 C4 (absent), 0.2 = D, 0.4 = E, 0.5 = F, 0.7 = G. Set it on the track to the song's key note, so the sawari string answers the melody. The written pitches do not change."),
  def("sukui", "bachi", "sukui (スクイ): up-stroke, the bachi's tip scoops the string: lighter, no skin hit. Weight 1 = full scoop. Use it on the second of two quick notes.", ["shamisen.tataki"]),
  def("tataki", "bachi", "Tsugaru-style hard percussive stroke: faster bachi, nearer the bridge, landing hard on the skin. Weight = how hard (1 = a drum-like snap). For accents.", ["shamisen.sukui"]),
  def("hajiki", "left", "hajiki (ハジキ): a left-hand finger plucks the string, no bachi: small and soft. Weight 0 = a faint, dark pluck, 1 = a firmer one. For a falling note after a bachi stroke."),
  def("uchi", "left", "uchi (ウチ): a left-hand finger hammers the string onto the neck, no bachi: quiet and round. Weight = how hard. For a rising note after a bachi stroke; articulation legato does the same."),
  def("suri", "suri", "suri (スリ): struck below the note, then the finger slides up into it while it is loud. Weight = distance (0.5 = a semitone, 1 = a whole tone). For a downward slide use pitch_bend."),
  def("keshi", "keshi", "keshi (消し): the string is stopped by hand soon after the stroke. Weight 1 = after 0.04 s (almost only the snap), 0 = after 0.34 s."),
  def("yuri", "yuri", "yuri (ユリ): the left finger rocks on the string, so the pitch swings to both sides from the start of the note. Weight = depth (1 = 70 cents each way). Replaces the score's vibrato."),
];
