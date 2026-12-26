/** Add-on registry: id → definition. */
import type { AddOnDef } from "../types.js";
import { GENERIC_ADDONS } from "./generic.js";
import { WINDS_ADDONS } from "./winds.js";
import { STRINGS_ADDONS } from "./strings.js";
import { PERCUSSION_ADDONS } from "./percussion.js";
import { ELECTRONIC_ADDONS } from "./electronic.js";
import { EDM_ADDONS } from "./edm.js";
import { DRUM_ADDONS } from "./drums.js";
import { GUITAR_ADDONS } from "./guitar.js";
import { KOREAN_ADDONS } from "./korean.js";
import { JAPANESE_ADDONS } from "./japanese.js";
import { SHAMISEN_ADDONS } from "./shamisen.js";
import { TAIKO_ADDONS } from "./taiko.js";
import { SHAKUHACHI_ADDONS } from "./shakuhachi.js";
import { VOICE_ADDONS } from "./voice.js";

export const ADDONS: Record<string, AddOnDef<any>> = {};
for (const a of [...GENERIC_ADDONS, ...WINDS_ADDONS, ...STRINGS_ADDONS, ...PERCUSSION_ADDONS, ...ELECTRONIC_ADDONS, ...EDM_ADDONS, ...DRUM_ADDONS, ...GUITAR_ADDONS, ...KOREAN_ADDONS, ...JAPANESE_ADDONS, ...SHAMISEN_ADDONS, ...TAIKO_ADDONS, ...SHAKUHACHI_ADDONS, ...VOICE_ADDONS]) {
  if (ADDONS[a.id]) throw new Error(`duplicate add-on id "${a.id}"`);
  ADDONS[a.id] = a;
}
