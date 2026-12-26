#!/usr/bin/env node
// A stream must be the file, sample for sample, and come out while the piece is still being rendered. Also the player's
// server and `oscilla stream`. Needs `npm run build`; about 15 s.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { get } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "oscilla-stream-"));
process.env.OSCILLA_CACHE = join(dir, "cache");
const { encodeWav, parseScore, renderScore, streamScore } = await import("../dist/engine/index.js");
const { startPlayer } = await import("../dist/player.js");

let failed = 0;
const check = (ok, what) => {
  console.log(`  ${ok ? "✔" : "✖"} ${what}`);
  if (!ok) failed++;
};
const bytes = (c) => Buffer.from(c.buffer, c.byteOffset, c.byteLength);
const sound = (channels) => createHash("sha256").update(Buffer.concat(channels.map(bytes))).digest("hex");
const all = (r) => createHash("sha256").update(sound(r.channels)).update(JSON.stringify([r.warnings, r.stats, r.gain])).digest("hex");
const listen = async (score, opts = {}) => {
  const stream = streamScore(parseScore(score), { workers: 3, ...opts });
  const parts = Array.from({ length: stream.channels }, () => []);
  for await (const block of stream) block.forEach((c, k) => parts[k].push(bytes(c)));
  return { stream, result: await stream.result, blocks: parts[0].length, channels: parts.map((p) => new Float32Array(new Uint8Array(Buffer.concat(p)).buffer)) };
};

const line = (ps, extra = {}) => ps.map((pitch, i) => ({ pitch, start_beat: i, duration_beats: 1, velocity: 0.7, ...extra }));
// tracks that start at different times, so the order by time is not the order of the file; rolls, chords, silence, effects
const song = {
  bpm: 140, style: "model", reverb: 0.3, delay: { time_beats: 0.75, feedback: 0.3, mix: 0.1 }, swing: 0.6, master_volume: 0.3,
  tracks: [
    { name: "late", instrument: "trumpet", addons: { "mute.straight": 1 }, notes: line(["C5", "D5", "E5"]).map((n) => ({ ...n, start_beat: n.start_beat + 5 })) },
    { name: "vn", instrument: "violin", dynamics: [{ beat: 0, level: "ff" }, { beat: 6, level: "pp" }], notes: line(["A4", "B4", "C5", "R", "E5"], { articulation: "legato" }) },
    { name: "tm", instrument: "timpani", notes: [{ pitch: "D2", start_beat: 1, duration_beats: 6, articulation: "tremolo" }] },
    { name: "dr", instrument: "drum_kit", notes: line([36, 38, 36, 99, 36, 38]) },
    { name: "pad", instrument: "pad_strings", style: "retro", duck: { source: "dr" }, filter: [{ beat: 0, cutoff: 0.3 }, { beat: 6, cutoff: 0.9 }], notes: line([["A3", "C4"], ["G3", "B3"]]) },
  ],
};

try {
  const file = renderScore(parseScore(song));
  const first = await listen(song);
  check(all(first.result) === all(file), "the result is that of a plain render");
  check(first.stream.gain === 1 && !first.stream.exact && file.gain > 1.05, "first time: the level of the file is not known yet");
  const raised = first.channels.map((c) => c.map((x) => x * file.gain));
  check(sound(raised) === sound(file.channels), "the stream is the file, sample for sample, but for one constant gain");
  const again = await listen(song);
  check(again.stream.exact && sound(again.channels) === sound(file.channels), "second time: the file, sample for sample");
  for (const [name, change] of [["mono", { stereo: false }], ["classic reverb", { reverb_type: "classic" }], ["no effects", { reverb: 0, delay: undefined }], ["not normalized", { normalize: false }], ["chip", { style: "chip" }]]) {
    const s = { ...song, ...change };
    const want = renderScore(parseScore(s));
    const got = await listen(s, { gain: want.gain });
    check(sound(got.channels) === sound(want.channels) && all(got.result) === all(want), `${name}: identical`);
  }
  const loop = { ...song, loop: true };
  const round = await listen(loop);
  check(all(round.result) === all(renderScore(parseScore(loop))), "a loop: its file is identical");
  check(round.channels[0].length > round.result.channels[0].length, "and the stream plays it once and rings out");
  const nothing = { bpm: 120, tracks: [{ instrument: "flute", notes: [{ pitch: "R", start_beat: 0 }] }] };
  check(all((await listen(nothing)).result) === all(renderScore(parseScore(nothing))), "only rests");

  // an edited version starts at the level of the one before, and never clips
  await listen(song, { remember: "song" });
  const louder = structuredClone(song);
  louder.master_volume = 0.6;
  const next = await listen(louder, { remember: "song" });
  check(next.stream.gain === file.gain && !next.stream.exact, "after an edit: the level of the version before");
  check(next.channels[0].every((x) => Math.abs(x) < 0.991), "too loud a guess does not clip");

  // the beginning must not wait for the end
  const long = { bpm: 120, style: "model", tracks: [{ instrument: "flute", notes: line(Array(60).fill("C5")) }, { instrument: "violin", notes: line(Array(60).fill("E4")) }] };
  let done = false;
  const stream = streamScore(parseScore(long), { workers: 2, cache: false });
  void stream.result.then(() => (done = true), () => {});
  let early = false;
  for await (const _ of stream) {
    early = !done;
    break;
  }
  check(early, "the first sound comes before the render ends");
  check((await stream.result.then(() => "", (e) => e.name)) === "AbortError", "leaving the loop stops the render");
  const wrong = structuredClone(song);
  wrong.tracks[0].addons = { "voice.breath": 1 };
  check((await listen(wrong).then(() => "", (e) => e.message)).includes("voice.breath"), "an error in a note reaches the listener");

  // the player
  const ask = (url, headers = {}) => new Promise((ok, no) => get(url, { headers }, (r) => {
    const parts = [];
    r.on("data", (d) => parts.push(d)).on("end", () => ok({ status: r.statusCode, body: Buffer.concat(parts) })).on("error", no);
  }).on("error", no));
  const player = await startPlayer(streamScore(parseScore(song), { workers: 3 }), "<b>Song</b>");
  const audio = await ask(`${player.url}audio`);
  const both = new Float32Array(new Uint8Array(audio.body).buffer);
  check(sound([both.filter((_, i) => i % 2 === 0), both.filter((_, i) => i % 2 === 1)]) === sound(file.channels), "player: the page gets the same samples");
  check((await ask(`${player.url}audio`)).body.equals(audio.body), "player: and again after a reload");
  check(JSON.parse((await ask(`${player.url}result`)).body).gain === file.gain && !(await ask(player.url)).body.includes("<b>Song"), "player: page and level");
  check((await ask(`${player.url}info`, { host: "example.com" })).status === 403, "player: refuses other host names");
  player.close();
  await player.closed;

  // the command
  const path = join(dir, "song.json");
  writeFileSync(path, JSON.stringify(song));
  const run = spawnSync(process.execPath, [join(root, "dist", "cli.js"), "stream", path], { maxBuffer: 1 << 28 });
  check(run.status === 0 && run.stdout.subarray(44).equals(encodeWav(file.channels).subarray(44)), "oscilla stream: the samples of the .wav file");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(failed ? `✖ ${failed} failed` : "✔ stream: all passed");
process.exit(failed ? 1 : 0);
