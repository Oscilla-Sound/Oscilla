// Browser entry for the Instrument Test Studio (instruments.html).
// Exposes metadata, catalogs, procedural IR generator, and SFX generator as window.OscillaStudio.
export { INSTRUMENTS, INSTRUMENT_NAMES } from "../../src/engine/instruments/index.js";
export { STYLES, stylesOf } from "../../src/engine/styles.js";
export { ARTICULATIONS } from "../../src/engine/types.js";
export { DRUM_MAP } from "../../src/engine/voices/retroDrums.js";
export { parsePitch, midiToName } from "../../src/engine/pitch.js";
export { generateSfx, SFX_PRESETS, SFX_DESCRIPTIONS } from "../../src/engine/sfx.js";
export { makeImpulseResponse } from "../../src/engine/convolver.js";
export { MODELS } from "../../src/model/index.js";
export { ADDONS } from "../../src/model/addons/index.js";
export { VOWELS, VIBRATO_PRESETS } from "../../src/schema.js";
export { VOICE_DEFAULTS, VOICE_PRESETS, VOICE_SETTING_IDS } from "../../src/model/instruments/voice_phys.js";
export { isSyllable } from "../../src/model/physical/syllable.js";
export { EDM_DEFAULTS } from "../../src/model/addons/edm.js";
