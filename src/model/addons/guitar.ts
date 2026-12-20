/**
 * Guitar add-ons for the physical guitars (instruments/guitar_phys.ts). Physical settings (`physical: true`):
 * the engine hands their weights (0..1, 0 included) to the voice in NoteInfo.addons and the voice changes the
 * physics (palm on the strings, what plucks them, amp gain, which pickup is read). `create` is never called.
 *
 * Design values; sources: the physics of playing — palm mute is damping by the palm resting near the bridge (highs damped most), pick/finger is
 * the length and hardness of the releasing contact, slap is the thumb striking the string down onto the frets, pop is pulling the string and letting it snap against the frets, drive is the gain of a tube stage, pickup choice is where the string is read. The numbers are
 * in physical/guitar.ts and instruments/guitar_phys.ts and are all design values (none measured from recordings).
 */
import type { AddOnDef } from "../types.js";

const none = () => ({});
const ALL = ["acoustic_guitar", "electric_guitar", "bass_guitar"];
const AMPED = ["electric_guitar", "bass_guitar"];

export const palmMute: AddOnDef<Record<string, never>> = {
  id: "guitar.palm_mute",
  slot: "palm",
  description:
    'Palm mute: the picking hand rests on the strings near the bridge. Weight = how much (1 = a short, dark "chug"; the highs are damped most). 0 / absent = open strings. Physical guitars only.',
  families: ["plucked"],
  pieces: ALL,
  physical: true,
  defaults: {},
  create: none,
};

export const pick: AddOnDef<Record<string, never>> = {
  id: "guitar.pick",
  slot: "plectrum",
  description:
    "What plucks the string: 0 = fingertip (soft, round release), 1 = hard pick (fast slip off the pick edge, bright, with a pick tick); in between = softer pick or fingernail. Absent = the instrument's default (acoustic 0.7, electric 0.8, bass 0 = fingers). Physical guitars only.",
  families: ["plucked"],
  pieces: ALL,
  physical: true,
  defaults: {},
  create: none,
};

export const drive: AddOnDef<Record<string, never>> = {
  id: "guitar.drive",
  slot: "drive",
  description:
    "Amp gain: 0 = clean (absent = 0), 1 = high-gain overdrive (two tube stages pushed into soft, asymmetric saturation; the master keeps the loudness). Electric guitar (amp + 12\" speaker) and bass guitar (tube DI preamp). Each note is driven on its own: chords don't intermodulate.",
  families: ["plucked"],
  pieces: AMPED,
  physical: true,
  defaults: {},
  create: none,
};

export const pickup: AddOnDef<Record<string, never>> = {
  id: "guitar.pickup",
  slot: "pickup",
  description:
    "Pickup selector / blend: 0 = neck pickup (round, full), 1 = bridge pickup (thin, bright, twangy), 0.5 = both (absent = 0.5). The pickup reads the string where it sits, so the tone follows the physics. Electric and bass guitar.",
  families: ["plucked"],
  pieces: AMPED,
  physical: true,
  defaults: {},
  create: none,
};

export const buzz: AddOnDef<Record<string, never>> = {
  id: "guitar.buzz",
  slot: "setup",
  description:
    "Fret buzz setup (how low the strings sit over the frets): 0 = high action, clean even when played hard; 0.5 = the default setup (absent); 1 = very low action, buzzes easily. The buzz is the vibrating string hitting the frets under it, so it only appears on big swings: hard plucks, low strings, more on the bass. Physical guitars only.",
  families: ["plucked"],
  pieces: ALL,
  physical: true,
  defaults: {},
  create: none,
};

export const slap: AddOnDef<Record<string, never>> = {
  id: "bass.slap",
  slot: "stroke",
  description:
    'Slap (thumb): the thumb strikes the string down near the end of the neck and bounces off; the string is driven into the frets at once — a thumpy "thung" with fret clank. Weight = how hard the thumb comes down (with velocity). Uses a low-action setup (guitar.buzz 0.8) unless guitar.buzz is given. bass_guitar only.',
  families: ["plucked"],
  pieces: ["bass_guitar"],
  excludes: ["bass.pop"],
  physical: true,
  defaults: {},
  create: none,
};

export const pop: AddOnDef<Record<string, never>> = {
  id: "bass.pop",
  slot: "stroke2",
  description:
    'Pop: a finger hooks under the string near the end of the neck, pulls it away from the fretboard and lets go; it snaps back through its rest position into the frets — the bright "snap". Weight = how far it is pulled (with velocity). Uses guitar.buzz 0.8 unless given. bass_guitar only.',
  families: ["plucked"],
  pieces: ["bass_guitar"],
  excludes: ["bass.slap"],
  physical: true,
  defaults: {},
  create: none,
};

export const GUITAR_ADDONS: AddOnDef<any>[] = [palmMute, pick, drive, pickup, buzz, slap, pop];
