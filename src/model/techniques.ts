/**
 * Design values; sources: the principle of each technique (short release, accent = onset level and brightness) + tuned by ear.
 * Global technique table: articulation → add-on changes on top of the instrument's defaults.
 * Instruments can override per articulation (ModelSpec.techniques). Technique add-ons that
 * don't apply to a family are skipped (e.g. "flutter" on a violin plays as normal).
 * Note length, attackScale and the slur cut are applied by the renderer before this.
 */
import type { Articulation } from "../engine/types.js";
import type { TechniqueSpec } from "./types.js";

export const TECHNIQUES: Partial<Record<Articulation, TechniqueSpec>> = {
  normal: {},
  staccato: { use: [{ id: "release", params: { time: 0.09 } }], remove: ["vibrato"] },
  legato: {},
  accent: { use: [{ id: "accent", params: { db: 4, tau: 0.15, bright: 4 } }] },
  marcato: { use: [{ id: "accent", params: { db: 6, tau: 0.12, bright: 6 } }] },
  tremolo: { use: [{ id: "tremolo" }], scale: { vibrato: 0.3 } },
  choke: { use: [{ id: "release", params: { time: 0.07, hold: 0 } }] },
  trill: { use: [{ id: "trill" }], remove: ["vibrato"] },
  flutter: { use: [{ id: "flutter" }] },
  sul_ponticello: { use: [{ id: "sul_ponticello" }] },
  harmonics: { use: [{ id: "harmonics" }], scale: { vibrato: 0.5 } },
  // pizzicato, col_legno: per instrument (bowed models swap to a plucked model)
};
