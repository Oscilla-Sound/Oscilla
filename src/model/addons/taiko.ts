/**
 * Add-ons for the Japanese drums (instruments/taiko_phys.ts, tsuzumi_phys.ts, japanese_perc_phys.ts). Physical settings
 * (`physical: true`): the weight goes to the voice in NoteInfo.addons; `create` is never called. Design values.
 */
import type { AddOnDef } from "../types.js";

const base = { families: ["membrane"], physical: true, defaults: {}, create: () => ({}) } satisfies Partial<AddOnDef<Record<string, never>>>;

export const oroshi: AddOnDef<Record<string, never>> = {
  ...base,
  id: "taiko.oroshi",
  slot: "roll",
  pieces: ["taiko", "atarigane", "hyoshigi", "mokugyo"],
  description:
    "oroshi (颪): one long note becomes an accelerating roll with alternating hands that also grows louder. Weight = how slowly it starts (1 = about 9 times slower than its end, 0.3 = nearly even, 0 = off). Give it 3 seconds or more. taiko and japanese_perc (not the rin); on the hyoshigi it is the opening-curtain clapping.",
};

export const squeeze: AddOnDef<Record<string, never>> = {
  ...base,
  id: "tsuzumi.squeeze",
  slot: "squeeze",
  pieces: ["kotsuzumi"],
  description:
    "cord grip on the kotsuzumi: the hand squeezes the cords as the fingers land and lets go at once, so the pitch falls while the head rings. Weight = depth (0 = none, 1 = about 10 semitones; absent = pon 0.5, the other strokes none). kotsuzumi strokes only.",
  excludes: ["tsuzumi.rise"],
};

export const rise: AddOnDef<Record<string, never>> = {
  ...base,
  id: "tsuzumi.rise",
  slot: "squeeze",
  pieces: ["kotsuzumi"],
  description:
    "the opposite of tsuzumi.squeeze: the cords are squeezed after the stroke, so the pitch slides up. A playful effect, not the traditional pon. Weight = depth (0.6 = about half an octave). kotsuzumi strokes only.",
  excludes: ["tsuzumi.squeeze"],
};

export const TAIKO_ADDONS: AddOnDef<any>[] = [oroshi, squeeze, rise];
