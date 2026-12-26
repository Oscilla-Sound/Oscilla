/**
 * Which add-ons each instrument really uses in "model" style, for the Instrument Test Studio's add-on panel.
 * Asks the built engine (dist/) instead of keeping a hand-written list: every instrument-specific add-on is
 * rendered on a short note, and it counts only when the score accepts it (no error) and the render does not
 * warn that the model ignored it. Run `npm run build` first.
 */
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const dist = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");

// shared techniques already offered by the Articulation menu or internal/structural shaping controls
const GENERIC_IDS = new Set([
  "attack", "release", "decay", "vibrato", "onset", "onset_pitch", "fluctuation",
  "strike", "beating", "accent", "tremolo", "trill", "sul_ponticello", "harmonics",
  "perc.modes", "membrane.roll", "piano.damper", "breath", "synth.adsr",
]);
// instruments whose notes pick a kit piece or stroke: try each mapped pitch
const PITCHES = {
  drum_kit: ["C2", "D2", "D#2", "F2", "F#2", "A#2", "C#3", "D#3"],
  janggu: ["B1", "C2", "C#2", "D2", "D#2", "E2"],
  taiko: ["C1", "C2", "C3", "E2"],
  tsuzumi: ["C3", "F3"],
  japanese_perc: ["C2", "F2", "F#2", "G2", "C3"],
  timpani: ["C3"],
  drum_machine: ["C2"],
  transition_fx: ["C2"],
  bass_808: ["F1"],
  wobble_bass: ["F1"],
  contrabass: ["C2"],
  bass_guitar: ["C2"],
  cello: ["C3"],
  bell: ["C6"],
  geomungo: ["C3", ["C3", "G3", "C4"]], // a chord, for the suldae sweep across strings
};

export async function instrumentAddOns() {
  if (!existsSync(join(dist, "engine", "renderer.js"))) throw new Error("dist/ is missing: run `npm run build` first");
  const load = (p) => import(pathToFileURL(join(dist, p)).href);
  const { renderScore } = await load("engine/renderer.js");
  const { ScoreSchema } = await load("schema.js");
  const { MODELS } = await load("model/index.js");
  const { ADDONS } = await load("model/addons/index.js");

  const usable = (inst, id) => {
    for (const pitch of PITCHES[inst] ?? ["C4"]) {
      let res;
      try {
        const score = ScoreSchema.parse({
          bpm: 240, style: "model", reverb: 0, normalize: false, humanize: 0, seating: "none",
          tracks: [{ instrument: inst, notes: [{ pitch, start_beat: 0, duration_beats: 1, velocity: 0.8, addons: { [id]: 1 } }] }],
        });
        res = renderScore(score, 44100);
      } catch {
        continue; // not for this family / kit piece
      }
      if (!res.warnings.some((w) => w.includes(`"${id}"`) && w.includes("had no effect"))) return true;
    }
    return false;
  };

  const out = {};
  for (const inst of Object.keys(MODELS).sort()) {
    const ids = Object.keys(ADDONS).filter((id) => !GENERIC_IDS.has(id) && usable(inst, id));
    if (ids.length) out[inst] = ids;
  }
  return out;
}
