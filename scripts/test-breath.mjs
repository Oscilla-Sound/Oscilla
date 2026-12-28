#!/usr/bin/env node
/**
 * Where winds and brass breathe, looked up in the plan of a score (nothing is rendered, except two short string notes):
 * written rests, repeats, short rests, two parts on one track, slurs; and bow gestures beside plucked notes.
 *      node scripts/test-breath.mjs
 */
process.env.OSCILLA_CACHE = "off";
const { parseScore, renderScore, SAMPLE_RATE: sr } = await import("../dist/engine/index.js");
const { planScore } = await import("../dist/engine/renderer.js");

const n = (pitch, start_beat, duration_beats, more = {}) => ({ pitch, start_beat, duration_beats, velocity: 0.6, ...more });
/** each note as: b = fades into a breath, t = stopped by the tongue, - = neither; and the seconds since the last breath */
const play = (notes, track = {}, score = {}) => planScore(parseScore({ bpm: 60, style: "model", humanize: 0, seed: 1, ...score, tracks: [{ instrument: "flute", notes, ...track }] }), sr)
  .notes.map(({ jobs: [j] }) => `${j.air?.end ? "b" : j.tongueStop ? "t" : "-"}${j.air?.from.toFixed(2)}/${j.dur.toFixed(3)}`).join(" ");
let bad = 0;
const same = (what, got, want) => {
  if (got !== want) bad++;
  console.log(got === want ? `  ✔ ${what}` : `  ✖ ${what}\n      got  ${got}\n      want ${want}`);
};
const ends = (s) => s.split(" ").map((x) => x[0]).join("");

same("a written rest is the same as an empty place", play([n("D5", 0, 1), n("R", 1, 1), n("E5", 2, 1)]), play([n("D5", 0, 1), n("E5", 2, 1)]));
const bar = (r, len) => [n("D5", r * len, 1), n("E5", r * len + 1, 1)];
for (const len of [2, 2.5])
  same(`a repeat ${len === 2 ? "without" : "with"} a gap is the same as writing it out`, play(bar(0, len), { repeat: { times: 3, every_beats: len } }), play([0, 1, 2].flatMap((r) => bar(r, len))));
for (const [rest, want] of [[0.09, "tb"], [0.1, "bb"], [0.115, "bb"], [0.2, "bb"]]) same(`a rest of ${rest} s ${want === "bb" ? "is a breath" : "is not"}`, ends(play([n("D5", 0, 1), n("E5", 1 + rest, 1)])), want);
let missed = 0;
for (let bpm = 50; bpm < 200; bpm += 7) for (let b = 0; b < 8; b++) if (ends(play([n("D5", b, 1), n("E5", b + 1 + bpm / 600, 1)], {}, { bpm })) !== "bb") missed++;
same("a rest of exactly 0.1 s is a breath at every tempo", `${missed} missed`, "0 missed");
same("a slurred note does not fill the rest", play([n("D5", 0, 3, { articulation: "legato" }), n("E5", 3.1, 1)]).split(" ")[0], "b0.00/3.000");
same("two parts: the note that ends last fades", ends(play([n("C5", 0, 2), n("E5", 0.5, 0.5), n("G5", 3, 1)])), "b-b");
let gaps = 0;
for (let seed = 1; seed <= 20; seed++) {
  const p = planScore(parseScore({ bpm: 60, style: "model", humanize: 1, seed, tracks: [{ instrument: "flute", notes: Array.from({ length: 10 }, (_, k) => n(k % 2 ? "E5" : "D5", 0.3 + k * 0.4, 0.4, k ? { articulation: "legato" } : {})) }] }), sr).notes;
  for (let k = 0; k + 1 < p.length; k++) if (p[k].startSample + p[k].jobs[0].cut < p[k + 1].startSample) gaps++;
}
same("slurred notes leave no gap, even with humanize 1", `${gaps} gaps`, "0 gaps");
for (const instrument of ["violin", "cello"]) for (const articulation of ["pizzicato", "col_legno"]) {
  let got = "plays";
  try {
    renderScore(parseScore({ bpm: 120, style: "model", tracks: [{ instrument, addons: { "bow.flick": 1, "bow.lift": 1 }, notes: [n("D4", 0, 0.5), n("E4", 0.5, 0.5, { articulation })] }] }));
  } catch (e) { got = e.message; }
  same(`${instrument}: bow.flick and bow.lift on a track with ${articulation}`, got, "plays");
}
console.log(bad ? `✖ breath: ${bad} failed` : "✔ breath: all passed");
process.exit(bad ? 1 : 0);
