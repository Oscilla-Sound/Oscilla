/**
 * Model registry: instrument name → InstrumentModel (design parameters + builder).
 * Instruments without a model here keep their other styles (choir sets its own additive "model" voice).
 */
import type { InstrumentModel } from "./types.js";
import { WIND_MODELS } from "./instruments/winds.js";
import { STRING_MODELS } from "./instruments/strings.js";
import { BOWED_MODELS } from "./instruments/bowed.js";
import { PLUCKED_PHYS_MODELS } from "./instruments/plucked_phys.js";
import { PIANO_PHYS_MODELS } from "./instruments/piano_phys.js";
import { DRUM_PHYS_MODELS } from "./instruments/drums_phys.js";
import { WIND_PHYS_MODELS } from "./instruments/winds_phys.js";
import { TIMPANI_PHYS_MODELS } from "./instruments/timpani_phys.js";
import { GUITAR_PHYS_MODELS } from "./instruments/guitar_phys.js";
import { KOREAN_PHYS_MODELS } from "./instruments/korean_phys.js";
import { TAEPYEONGSO_PHYS } from "./instruments/taepyeongso_phys.js";
import { FEMALE_VOICE_PHYS } from "./instruments/voice_phys.js";
import { JANGGU_PHYS_MODELS } from "./instruments/janggu_phys.js";
import { PERCUSSION_MODELS } from "./instruments/percussion.js";
import { ELECTRONIC_MODELS } from "./instruments/electronic.js";

export const MODELS: Record<string, InstrumentModel<any>> = {
  ...WIND_MODELS,
  ...STRING_MODELS,
  // physical bowed strings replace the additive ones
  ...BOWED_MODELS,
  ...PERCUSSION_MODELS,
  ...ELECTRONIC_MODELS,
  // physical models replace the additive ones as they are finished
  ...PLUCKED_PHYS_MODELS,
  ...PIANO_PHYS_MODELS,
  ...DRUM_PHYS_MODELS,
  ...WIND_PHYS_MODELS,
  ...TIMPANI_PHYS_MODELS,
  ...GUITAR_PHYS_MODELS,
  ...KOREAN_PHYS_MODELS,
  taepyeongso: TAEPYEONGSO_PHYS,
  ...JANGGU_PHYS_MODELS,
  female_voice: FEMALE_VOICE_PHYS,
};
export { modelStyle, renderModelNote, resolveAddOns } from "./engine.js";
