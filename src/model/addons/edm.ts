/**
 * Settings of the electronic instruments (instruments/edm_synths.ts, edm_drums.ts). Physical settings: the weight 0..1 is a
 * knob position, 0 included, that the voice reads itself; without it the knob stands at the instrument's default.
 * They also work in style "retro", which is the same voice for these instruments.
 *
 * Design values; what each position means in Hz, seconds or octaves is set in the instrument files.
 */
import type { AddOnDef } from "../types.js";

const knob = (id: string, description: string): AddOnDef<Record<string, never>> => ({
  id, slot: id, description, families: ["electronic"], physical: true, defaults: {}, create: () => ({}),
});

export const EDM_ADDONS: AddOnDef<any>[] = [
  knob("synth.cutoff", "how far the filter is open: 0 = dark and closed, 1 = fully bright. supersaw (default 0.75), synth_pluck (0.5), wobble_bass (0.5)."),
  knob("synth.attack", "how slowly the note swells: 0 = at once (default), 0.5 = about 0.35 s, 1 = 1.2 s (a pad). supersaw."),
  knob("synth.release", "how long the note rings after its end: 0 = 0.1 s, 0.15 = default, 1 = 3 s. supersaw."),
  knob("synth.decay", "how long the note takes to die: 0 = a tick, 1 = long. synth_pluck (default 0.4), bass_808 (0.5 = about 0.6 s to a third of the level; 1 = nearly held)."),
  knob("synth.drive", "overdrive inside the instrument: 0 = clean, 1 = heavily distorted. bass_808 (default 0.4), the kicks and snares of drum_machine (0.3; hard kick 0.85)."),
  knob("saw.detune", "how far the seven saws are out of tune: 0 = nearly one saw, 0.5 = default, 1 = very wide and sour. supersaw."),
  knob("wobble.beats", "length of one wobble in beats: 1 = a quarter, 0.5 = an eighth (default), 0.333 = a triplet eighth, 0.25 = a sixteenth, 0 = no wobble (a steady reese bass). Every new note starts a new wobble; a legato line carries on. wobble_bass."),
  knob("wobble.depth", "how far each wobble opens and closes the filter (default 0.8). wobble_bass."),
  knob("kit.deep", "character of the drum machine: 0 = tight, punchy club kit (default), 1 = long deep kick, snappy small snare and ticking metal hats (trap, hip-hop). In between = a mix. drum_machine."),
];

/** where each knob stands when nothing is written (the voices read this; the website's sliders start here) */
export const EDM_DEFAULTS = {
  supersaw: { "saw.detune": 0.5, "synth.cutoff": 0.75, "synth.attack": 0, "synth.release": 0.15 },
  synth_pluck: { "synth.decay": 0.4, "synth.cutoff": 0.5 },
  bass_808: { "synth.drive": 0.4, "synth.decay": 0.5 },
  wobble_bass: { "wobble.beats": 0.5, "wobble.depth": 0.8, "synth.cutoff": 0.5 },
  /** the hard kick (B1) has more drive of its own */
  drum_machine: { "kit.deep": 0, "synth.drive": 0.3 },
};
