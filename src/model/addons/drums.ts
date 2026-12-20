/**
 * Drum-kit add-ons for the physical kit (instruments/drums_phys.ts). They are physical settings
 * (`physical: true`): the engine hands their weights (0..1, 0 included) to the kit in NoteInfo.addons, and the
 * kit changes the physics of the stroke (plate gap, strainer, stick bounces, grace strokes, pillow damping).
 * `create` is never called; the additive kit plays these notes as normal.
 *
 * Design values; sources: the physics of playing — the hi-hat foot sets the gap between the two plates, the snare strainer
 * sets the force pressing the wires onto the head, a buzz stroke presses the stick into the head so it bounces many times,
 * flam/drag are grace strokes by the other hand, and the kick muffle is the damping of a pillow leaning on the batter. The numbers are
 * in drums_phys.ts and are all design values (no numbers measured from recordings).
 */
import type { AddOnDef } from "../types.js";

const none = () => ({});

export const hatOpen: AddOnDef<Record<string, never>> = {
  id: "hat.open",
  slot: "hat",
  description:
    'Hi-hat openness for the stick-played hats (F#2 closed, A#2 open): 0 = closed (top plate pressed onto the bottom one by the foot), 1 = fully open; in between = half-open (the plates touch and sizzle). Sets the rest gap between the plates. Without it F#2 is closed and A#2 open; with it both play the same opening. Physical drum kit only.',
  families: ["plate"],
  pieces: ["hat"],
  physical: true,
  defaults: {},
  create: none,
};

export const snareOff: AddOnDef<Record<string, never>> = {
  id: "snare.off",
  slot: "strainer",
  description:
    "Snare strainer released (snare, rimshot, side stick): 1 = wires off (a dry, tom-like snare), in between = looser wires (less pressing force, longer and looser buzz). Physical drum kit only.",
  families: ["membrane"],
  pieces: ["snare", "side_stick"],
  physical: true,
  defaults: {},
  create: none,
};

export const snareBuzz: AddOnDef<Record<string, never>> = {
  id: "snare.buzz",
  slot: "stroke",
  description:
    'Press (buzz) stroke: the stick is pressed into the head and bounces several times, closer and softer each time. Weight = how hard it is pressed (more, faster bounces). With articulation "tremolo" every roll stroke is a buzz stroke = buzz (press) roll. Physical drum kit only.',
  families: ["membrane"],
  pieces: ["snare"],
  physical: true,
  defaults: {},
  create: none,
};

export const drumFlam: AddOnDef<Record<string, never>> = {
  id: "drum.flam",
  slot: "grace",
  description:
    "Flam: one soft grace stroke by the other hand ~30 ms before the main stroke. Weight = grace loudness. The grace sits on the note start and the main stroke comes ~30 ms later. Snare and toms, physical drum kit only.",
  families: ["membrane"],
  pieces: ["snare", "tom"],
  physical: true,
  defaults: {},
  create: none,
};

export const drumDrag: AddOnDef<Record<string, never>> = {
  id: "drum.drag",
  slot: "grace",
  description:
    "Drag (ruff): two soft grace strokes (a bounced double) before the main stroke. Weight = grace loudness. The graces sit on the note start and the main stroke comes ~60 ms later. Snare and toms, physical drum kit only.",
  families: ["membrane"],
  pieces: ["snare", "tom"],
  physical: true,
  defaults: {},
  create: none,
};

export const kickMute: AddOnDef<Record<string, never>> = {
  id: "kick.mute",
  slot: "muffle",
  description:
    'Pillow pressed against the kick heads: weight = how hard (more damping of the head modes = shorter, deader "thud"). 0 / absent = the open club kick. Physical drum kit only.',
  families: ["membrane"],
  pieces: ["kick"],
  physical: true,
  defaults: {},
  create: none,
};

export const DRUM_ADDONS: AddOnDef<any>[] = [hatOpen, snareOff, snareBuzz, drumFlam, drumDrag, kickMute];

/** kit piece of a General MIDI drum note (both drum kits), for the add-ons' `pieces` */
export function drumPiece(midi: number): string | undefined {
  switch (midi) {
    case 35:
    case 36:
      return "kick";
    case 37:
      return "side_stick";
    case 38:
    case 40:
      return "snare";
    case 39:
      return "clap";
    case 41:
    case 43:
    case 45:
    case 47:
    case 48:
    case 50:
      return "tom";
    case 42:
    case 46:
      return "hat";
    case 44:
      return "pedal_hat";
    case 49:
      return "crash";
    case 51:
      return "ride";
    default:
      return undefined;
  }
}
