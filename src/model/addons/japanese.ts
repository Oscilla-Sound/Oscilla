/**
 * Add-ons for the physical koto (instruments/japanese_phys.ts). Physical setting (`physical: true`): the weight goes to the
 * voice in NoteInfo.addons. `create` is never called. Depths and times are design values.
 */
import type { AddOnDef } from "../types.js";

const base = { families: ["plucked"], pieces: ["koto"], physical: true, defaults: {}, create: () => ({}) } satisfies Partial<AddOnDef<Record<string, never>>>;

export const sukui: AddOnDef<Record<string, never>> = {
  ...base,
  id: "koto.sukui",
  slot: "tsume",
  description:
    "sukui-zume (すくい爪): the back of the thumb pick scoops the string upward: lighter, thinner, with more pick click. Weight 1 = full scoop, 0 = the normal stroke. Use it on the second of two quick notes on one string. koto only.",
};

export const hikiiro: AddOnDef<Record<string, never>> = {
  ...base,
  id: "koto.hikiiro",
  slot: "iro",
  description:
    "hiki-iro (引き色): after the pluck the left hand pulls the string toward the bridge, so the pitch sinks and comes back. Weight = depth (1 = a semitone down). For notes of about half a second or longer. koto only.",
};

export const tsukiiro: AddOnDef<Record<string, never>> = {
  ...base,
  id: "koto.tsukiiro",
  slot: "iro",
  description:
    "tsuki-iro (突き色): after the pluck the left hand pushes the string down and lets go at once, so the ringing note jumps up and back. Weight = height (0.5 = a semitone, 1 = a whole tone). koto only.",
};

export const JAPANESE_ADDONS: AddOnDef<any>[] = [sukui, hikiiro, tsukiiro];
