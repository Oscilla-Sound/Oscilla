/**
 * Instrument registry: one file per instrument in this folder.
 *
 * Each file default-exports an InstrumentDef whose `styles` map holds a
 * renderer per style ("retro" is required, "chip" is optional; "model" comes from src/model).
 * A renderer turns ONE note into a fresh buffer (mono, or stereo for wide
 * instruments); the renderer places it on the timeline. Every voice has an
 * envelope and some filtering: no raw, harsh waveforms reach the mix.
 * Order here = listing order.
 */
import type { InstrumentDef } from "../types.js";
import { MODELS, modelStyle } from "../../model/index.js";
import violin from "./violin.js";
import flute from "./flute.js";
import xylophone from "./xylophone.js";
import fm_ep from "./fm_ep.js";
import harp from "./harp.js";
import lead_8bit from "./lead_8bit.js";
import synth_brass from "./synth_brass.js";
import bass_synth from "./bass_synth.js";
import pad_strings from "./pad_strings.js";
import bell from "./bell.js";
import organ from "./organ.js";
import pizzicato from "./pizzicato.js";
import drum_kit from "./drum_kit.js";
import cello from "./cello.js";
import contrabass from "./contrabass.js";
import string_section from "./string_section.js";
import french_horn from "./french_horn.js";
import trumpet from "./trumpet.js";
import trombone from "./trombone.js";
import oboe from "./oboe.js";
import clarinet from "./clarinet.js";
import timpani from "./timpani.js";
import choir from "./choir.js";
import piano from "./piano.js";
import acoustic_guitar from "./acoustic_guitar.js";
import electric_guitar from "./electric_guitar.js";
import bass_guitar from "./bass_guitar.js";
import gayageum from "./gayageum.js";
import geomungo from "./geomungo.js";
import taepyeongso from "./taepyeongso.js";
import koto from "./koto.js";
import shamisen from "./shamisen.js";
import shakuhachi from "./shakuhachi.js";
import voice from "./voice.js";
import taiko from "./taiko.js";
import tsuzumi from "./tsuzumi.js";
import japanese_perc from "./japanese_perc.js";
import janggu from "./janggu.js";
import supersaw from "./supersaw.js";
import synth_pluck from "./synth_pluck.js";
import bass_808 from "./bass_808.js";
import wobble_bass from "./wobble_bass.js";
import drum_machine from "./drum_machine.js";
import transition_fx from "./transition_fx.js";

export const INSTRUMENTS = {
  violin,
  flute,
  xylophone,
  fm_ep,
  harp,
  lead_8bit,
  synth_brass,
  bass_synth,
  pad_strings,
  bell,
  organ,
  pizzicato,
  drum_kit,
  cello,
  contrabass,
  string_section,
  french_horn,
  trumpet,
  trombone,
  oboe,
  clarinet,
  timpani,
  choir,
  piano,
  acoustic_guitar,
  electric_guitar,
  bass_guitar,
  gayageum,
  geomungo,
  taepyeongso,
  janggu,
  koto,
  shamisen,
  taiko,
  tsuzumi,
  japanese_perc,
  shakuhachi,
  voice,
  supersaw,
  synth_pluck,
  bass_808,
  wobble_bass,
  drum_machine,
  transition_fx,
} satisfies Record<string, InstrumentDef>;

// "model" style: attach the designed models (src/model). Choir has none yet and sets its own "model" voice.
for (const def of Object.values(INSTRUMENTS) as InstrumentDef[]) {
  const m = MODELS[def.name];
  if (m && !def.styles.model) def.styles.model = modelStyle(m);
}

export type InstrumentName = keyof typeof INSTRUMENTS;
export const INSTRUMENT_NAMES = Object.keys(INSTRUMENTS) as [InstrumentName, ...InstrumentName[]];
