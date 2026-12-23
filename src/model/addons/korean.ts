/**
 * Add-ons for the physical Korean zithers (instruments/korean_phys.ts). Physical setting (`physical: true`): the weight
 * goes to the voice in NoteInfo.addons. `create` is never called.
 *
 * Design values; sources: nonghyeon is the hand pressing the string left of the bridge (anjok; on the geomungo, on the fret)
 * to raise the tension and letting go. Tension only goes up, so the wobble only goes above the written note. Depth = weight
 * × 100 cents (design value, estimate). Rate and start follow the instrument defaults (gayageum 2.8 Hz / 0.3 s, geomungo
 * 2.2 Hz / 0.35 s) or the score's vibrato rate/delay.
 *
 * Geomungo suldae (술대) techniques (design value / estimate, a general description of playing practice — details to be
 * verified): the down-stroke strikes through the string and lands on the daemo (대모) pad; tteul (뜰, up-pluck) hooks the stick tip
 * under the string and plucks upward (no pad contact); jachul (자출) plucks with a left-hand finger and no stick; sweeping several
 * strings at once makes the stick reach each string in turn. The numbers are in physical/zither.ts and instruments/korean_phys.ts.
 */
import type { AddOnDef } from "../types.js";

export const nonghyeon: AddOnDef<Record<string, never>> = {
  id: "korean.nonghyeon",
  slot: "vibrato",
  description:
    "nonghyeon (농현): the left hand presses the string beside the bridge and lets go, so the pitch swings UP from the written note and back (never below). Weight = depth (1 ≈ a semitone up, 0 = none, absent = the instrument's default: gayageum 0.35, geomungo 0.4, on notes long enough). Rate / start follow the score's vibrato if given. gayageum, geomungo only.",
  families: ["plucked"],
  pieces: ["gayageum", "geomungo"],
  physical: true,
  defaults: {},
  create: () => ({}),
};

export const press: AddOnDef<Record<string, never>> = {
  id: "gayageum.press",
  slot: "press",
  description:
    "pressed nonghyeon: after the pluck the left hand presses the string up, holds it there and shakes it, so the pitch rises and then swings to both sides of the pressed note. Weight = how far it is pressed (0.5 = a semitone, 1 = a whole tone, 1.5 = a minor third); write the open string's note as the pitch. korean.nonghyeon sets how wide it shakes (absent = 0.7, about 70 cents each way; 0 = held still), the score's vibrato its rate and depth (absent = 5.8 Hz). For notes of about 0.6 s or longer; replaces chuseong + vibrato written by hand. gayageum only.",
  families: ["plucked"],
  pieces: ["gayageum"],
  physical: true,
  defaults: {},
  create: () => ({}),
};

export const stroke: AddOnDef<Record<string, never>> = {
  id: "geomungo.stroke",
  slot: "suldae",
  description:
    "suldae (술대) stroke: 0 = the normal down-stroke (absent): the stick strikes through the string and lands on the leather pad (daemo, 대모) — the knock grows with how hard you play; 1 = tteul (뜰, up-pluck): the stick's tip hooks under the string and pulls it up, away from the board — no pad knock, lighter, longer and rounder; in between = a glancing stroke (weaker strike and knock). In a chord with geomungo.sweep, tteul crosses the strings the other way (6 → 1). geomungo only.",
  families: ["plucked"],
  pieces: ["geomungo"],
  excludes: ["geomungo.jachul"],
  physical: true,
  defaults: {},
  create: () => ({}),
};

export const jachul: AddOnDef<Record<string, never>> = {
  id: "geomungo.jachul",
  slot: "jachul",
  description:
    "jachul (자출): no stick — a left-hand finger plucks the string near the fret it stops: a small, soft note without strike or pad knock. Weight = how strongly it is plucked (0 = a faint, dark pluck, 1 = a firmer, brighter one). geomungo only.",
  families: ["plucked"],
  pieces: ["geomungo"],
  excludes: ["geomungo.stroke", "geomungo.sweep"],
  physical: true,
  defaults: {},
  create: () => ({}),
};

export const sweep: AddOnDef<Record<string, never>> = {
  id: "geomungo.sweep",
  slot: "sweep",
  description:
    "Chord as one suldae (술대) stroke across the strings (put it on a note whose pitch is an array): the stick reaches the strings in string order (down-stroke 1 → 6, tteul 6 → 1), the pad knock comes once after the last string. Weight = stroke speed: 1 = fast (≈ 5 ms between neighbouring strings), 0 = slow (≈ 80 ms). The pitches choose the strings. Absent = the chord's strings sound together (still one knock). geomungo only.",
  families: ["plucked"],
  pieces: ["geomungo"],
  physical: true,
  defaults: {},
  create: () => ({}),
};

export const KOREAN_ADDONS: AddOnDef<any>[] = [nonghyeon, press, stroke, jachul, sweep];
