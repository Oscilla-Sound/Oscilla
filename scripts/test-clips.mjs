#!/usr/bin/env node
/**
 * The everyday sound test: short clips instead of songs. Every instrument plays three short notes in every style, one after
 * the other on one thread, so the computer stays quiet.
 *  - each clip sounds, has no broken samples, no clipping and no warnings
 *  - each clip is compared with the saved ones, sample by sample: which instruments changed? (a report, not a failure)
 *      node scripts/test-clips.mjs                  check, and compare with the saved clips
 *      node scripts/test-clips.mjs --save           save the present sound as the reference (out/test/clips.json)
 *      node scripts/test-clips.mjs piano voice      only these instruments
 *      node scripts/test-clips.mjs --wav            also write the clips to out/test/clips/
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { encodeWav, INSTRUMENT_NAMES, INSTRUMENTS, parseScore, renderScore, STYLES } from "../dist/engine/index.js";
import { parsePitch } from "../dist/engine/pitch.js";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "out", "test");
const REF = join(OUT, "clips.json");
mkdirSync(join(OUT, "clips"), { recursive: true });
const args = process.argv.slice(2), save = args.includes("--save"), wav = args.includes("--wav");
const only = args.filter((a) => !a.startsWith("--"));
for (const n of only) if (!INSTRUMENT_NAMES.includes(n)) { console.error(`unknown instrument "${n}"`); process.exit(1); }

/** strokes instead of pitches */
const STROKES = {
  drum_kit: ["C2", "D2", "F#2"], drum_machine: ["C2", "D2", "F#2"], janggu: ["C2", "D2", "E2"], taiko: ["C1", "C2", "C3"],
  tsuzumi: ["C3", "D3", "F3"], japanese_perc: ["C2", "F2", "C3"], transition_fx: ["C2", "E2", "G2"],
};
const clip = (name, style) => {
  // (the voice: the range of its default singer)
  const [lo, hi] = (name === "voice" ? ["A3", "G5"] : INSTRUMENTS[name].range).map(parsePitch);
  const at = STROKES[name] ?? [0.2, 0.5, 0.8].map((u) => Math.round(lo + (hi - lo) * u));
  const arts = ["normal", "staccato", "accent"];
  return parseScore({ bpm: 120, style, reverb: 0, humanize: 0, normalize: false, seed: 1, tracks: [{ instrument: name, notes: at.map((pitch, i) => ({ pitch, start_beat: i, duration_beats: 0.7, velocity: [0.5, 0.75, 0.95][i], articulation: arts[i] })) }] });
};

const ref = existsSync(REF) ? JSON.parse(readFileSync(REF, "utf8")) : {};
const now = {}, bad = [], changed = [], fresh = [];
const t0 = Date.now();
for (const name of only.length ? only : INSTRUMENT_NAMES)
  for (const style of STYLES) {
    const id = `${name}/${style}`;
    try {
      const r = renderScore(clip(name, style)), h = createHash("sha1");
      let peak = 0, broken = false;
      for (const c of r.channels) {
        h.update(Buffer.from(c.buffer, c.byteOffset, c.byteLength));
        for (const v of c) { if (!Number.isFinite(v)) broken = true; peak = Math.max(peak, Math.abs(v)); }
      }
      now[id] = h.digest("hex").slice(0, 16);
      const why = [broken && "broken samples", peak < 0.003 && "silent", r.stats.clipped_samples > 0 && "clipped", ...r.warnings].filter(Boolean);
      if (why.length) bad.push(`${id}: ${why.join("; ")}`);
      if (wav) writeFileSync(join(OUT, "clips", `${name}_${style}.wav`), encodeWav(r.channels, 44100));
    } catch (e) {
      bad.push(`${id}: ${e.message}`);
      continue;
    }
    if (!ref[id]) fresh.push(id);
    else if (ref[id] !== now[id]) changed.push(id);
  }
const n = Object.keys(now).length;
console.log(`${n} short clips in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
for (const b of bad) console.log(`  ✖ ${b}`);
if (Object.keys(ref).length) {
  console.log(changed.length ? `  changed since the saved sound: ${changed.join(", ")}` : "  ✔ same sound as the saved clips, sample by sample");
  if (fresh.length) console.log(`  not saved yet: ${fresh.join(", ")}`);
} else if (!save) console.log("  nothing saved to compare with (--save)");
if (save && !bad.length) {
  writeFileSync(REF, JSON.stringify({ ...ref, ...now }, null, 1));
  console.log("  saved as the reference");
}
console.log(bad.length ? `✖ ${bad.length} clip(s) failed` : "✔ clips: all passed");
process.exit(bad.length ? 1 : 0);
