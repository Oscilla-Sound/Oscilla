/**
 * Add-ons for the physical singing voice (instruments/voice_phys.ts). Physical setting (`physical: true`): the weight
 * goes to the voice in NoteInfo.addons. `create` is never called.
 *
 * Design values; sources: a breathy voice is air leaking all the time through the posterior gap (between the cartilages) because the folds do not
 * fully close. A larger leak area shortens the closed phase, and the leak flow makes turbulence noise at the glottis (the Reynolds-number noise
 * source in physical/voice.ts). The numbers are in physical/voice.ts and instruments/voice_phys.ts and are all design values (none measured from recordings).
 */
import type { AddOnDef } from "../types.js";

export const breath: AddOnDef<Record<string, never>> = {
  id: "voice.breath",
  slot: "breath",
  description:
    "Breathy voice: the vocal folds leave a gap open, so air leaks past them all the time — softer harmonics and an airy hiss made by that flow (no noise is mixed in). Weight = how open (0 = the normal voice, absent = 0; 1 = very breathy). female_voice only.",
  families: ["voice"],
  physical: true,
  defaults: {},
  create: () => ({}),
};

export const VOICE_ADDONS: AddOnDef<any>[] = [breath];
