#!/usr/bin/env node
/**
 * Before a release (`npm run test:release`; the everyday test is scripts/test-clips.mjs): render the one showcase score (examples/model_showcase.json) and check it.
 *  - the score has a track for every model instrument (no drum_kit, no janggu, no choir)
 *  - render: no warnings, no clipping, limiter ≤ 3 dB, faster than real time
 *  - the .wav is a valid 44.1 kHz 16-bit stereo PCM file
 *  - every featured section is audible and none is far louder or quieter than the others
 * The old full suite (all examples, every style, MCP round-trip) is `npm run verify:full`.
 */
import { readFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { INSTRUMENT_NAMES, INSTRUMENTS, loadScoreFile, renderMusicToFileAsync } from "../dist/engine/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SCORE = join(root, "examples", "model_showcase.json");
const OUT = join(root, "out", "test");
mkdirSync(OUT, { recursive: true });

let failures = 0;
const check = (cond, msg) => {
  console.log(`  ${cond ? "✔" : "✖"} ${msg}`);
  if (!cond) failures++;
};

// featured sections, 16 beats each after a 16-beat intro (order as written by scripts/gen-showcase.mjs)
const FEATURES = ["violin", "cello", "contrabass", "string_section", "pizzicato", "harp", "flute", "oboe", "clarinet", "french_horn", "trumpet", "trombone", "timpani", "piano", "xylophone", "bell", "organ", "pad_strings", "fm_ep", "lead_8bit", "synth_brass", "bass_synth", "acoustic_guitar", "electric_guitar", "bass_guitar", "gayageum", "geomungo", "taepyeongso", "koto", "shamisen", "shakuhachi", "voice"];

console.log("score");
const score = loadScoreFile(SCORE);
const used = new Set(score.tracks.map((t) => t.instrument));
// janggu: unpitched stroke map like drum_kit, kept out of the pitched showcase (2026-12-20)
// the electronic instruments (`machine`): a score holds 32 tracks and the showcase is full; their guide examples test them
const expected = INSTRUMENT_NAMES.filter((n) => !INSTRUMENTS[n].machine && n !== "drum_kit" && n !== "choir" && n !== "janggu" && !["taiko", "tsuzumi", "japanese_perc"].includes(n));
check(expected.every((n) => used.has(n)), `a track for every model instrument (${expected.length})`);
check((score.style ?? "") === "model", 'score style is "model"');

console.log("\nrender");
const t0 = Date.now();
const res = await renderMusicToFileAsync(score, join(OUT, "model_showcase.wav"), { cache: false });
const secs = (Date.now() - t0) / 1000;
const s = res.stats;
console.log(`  ${s.duration_sec}s of audio in ${secs.toFixed(1)}s · peak ${s.peak_dbfs} dBFS · rms ${s.rms_dbfs} dBFS`);
check(res.warnings.length === 0, `no warnings${res.warnings.length ? ": " + res.warnings.slice(0, 3).join("; ") : ""}`);
check(s.clipped_samples === 0, "zero clipped samples");
check(s.limiter_max_reduction_db <= 3, `limiter ≤ 3 dB (${s.limiter_max_reduction_db} dB)`);
check(secs < s.duration_sec, `faster than real time (${secs.toFixed(1)} s for ${s.duration_sec} s)`);

console.log("\nwav file");
const b = readFileSync(res.output_path);
let o = 12;
while (o < b.length - 8 && b.toString("ascii", o, o + 4) !== "data") o += 8 + b.readUInt32LE(o + 4);
check(b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WAVE" && o < b.length - 8, "RIFF/WAVE with a data chunk");
check(b.readUInt16LE(20) === 1 && b.readUInt16LE(22) === 2 && b.readUInt32LE(24) === 44100 && b.readUInt16LE(34) === 16, "PCM 16-bit 44.1 kHz stereo");
const data = o + 8;
const frames = (b.length - data) / 4;

console.log("\nsections (rms dBFS)");
const spb = 60 / score.bpm;
const rms = (b0, b1) => {
  const i0 = Math.floor(b0 * spb * 44100);
  const i1 = Math.min(frames, Math.floor(b1 * spb * 44100));
  let a = 0;
  for (let i = i0; i < i1; i++) {
    const l = b.readInt16LE(data + i * 4) / 32768;
    const r = b.readInt16LE(data + i * 4 + 2) / 32768;
    a += (l * l + r * r) / 2;
  }
  return 10 * Math.log10(a / Math.max(1, i1 - i0) + 1e-20);
};
const lv = FEATURES.map((n, i) => [n, rms(16 + i * 16, 32 + i * 16)]);
const med = [...lv.map((x) => x[1])].sort((a, b) => a - b)[Math.floor(lv.length / 2)];
console.log("  " + lv.map(([n, v]) => `${n} ${v.toFixed(1)}`).join(" | "));
for (const [n, v] of lv) check(Math.abs(v - med) <= 8, `${n}: within 8 dB of the median section (${(v - med).toFixed(1)} dB)`);
const fin = rms(16 + FEATURES.length * 16, 16 + FEATURES.length * 16 + 32);
check(fin > med, `finale (tutti) is louder than the solo sections (${(fin - med).toFixed(1)} dB)`);

console.log(failures ? `\n✖ ${failures} check(s) failed` : "\n✔ all checks passed");
process.exit(failures ? 1 : 0);
