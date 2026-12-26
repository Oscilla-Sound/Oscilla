#!/usr/bin/env node
// The faster render (several cores + note cache) must give exactly the sound, warnings, stats and audio check of the
// plain one, whatever happens to its threads and files. Needs `npm run build`; about 40 s.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "oscilla-test-"));
process.env.OSCILLA_CACHE = dir;
const { INSTRUMENTS, INSTRUMENT_NAMES, parseScore, renderScore, renderScoreAsync } = await import("../dist/engine/index.js");
const { RenderAudit } = await import("../dist/engine/audit.js");

let failed = 0;
const check = (ok, what) => {
  console.log(`  ${ok ? "✔" : "✖"} ${what}`);
  if (!ok) failed++;
};
const hash = (r) => {
  const h = createHash("sha256");
  for (const c of r.channels) h.update(Buffer.from(c.buffer, c.byteOffset, c.byteLength));
  return h.update(JSON.stringify([r.warnings, r.stats, r.audit])).digest("hex");
};
const plain = (s) => hash(renderScore(parseScore(s), undefined, undefined, new RenderAudit(4)));
const fast = async (s, o = {}) => hash(await renderScoreAsync(parseScore(s), { audit: new RenderAudit(4), workers: 3, ...o }));
const files = () => readdirSync(dir).filter((f) => f.endsWith(".voice"));

const line = (ps, extra = {}) => ps.map((pitch, i) => ({ pitch, start_beat: i, duration_beats: 1, velocity: 0.7, ...extra }));
/** everything a note can depend on: phrases, slurs, bends, dynamics, pedals, rolls, add-ons, chords, swing, ducking, filter */
const song = {
  bpm: 132, style: "model", time_signature: "4/4", swing: 0.6, reverb: 0.3, delay: { time_beats: 0.75, feedback: 0.3, mix: 0.1 },
  tempo_changes: [{ beat: 4, bpm: 110, ramp: true }],
  pedals: { sustain: [{ beat: 0, value: 1 }, { beat: 3.5, value: 0 }] },
  tracks: [
    { name: "vox", instrument: "voice", voice: "warm_female", dynamics: [{ beat: 0, level: "p" }, { beat: 6, level: "ff" }], notes: ["라", "별", "m", "na"].map((syllable, i) => ({ pitch: ["A3", "C4", "E4", "D4"][i], start_beat: 0.5 + i, duration_beats: 1, velocity: 0.7, syllable, ...(i === 3 ? { glide_beats: 0.5, articulation: "legato" } : {}) })) },
    { name: "vn", instrument: "violin", dynamics: [{ beat: 0, level: "ff" }, { beat: 4, level: "pp" }], notes: [...line(["A4", "B4"], { articulation: "legato" }), { pitch: "E5", start_beat: 2, duration_beats: 2, velocity: 0.8, pitch_bend: [{ t: 0, cents: -100 }, { t: 0.3, cents: 0 }], vibrato: "expressive" }] },
    { name: "tp", instrument: "trumpet", addons: { "mute.straight": 1 }, notes: line(["C5", "D5", "E5", "C5"]) },
    { name: "pf", instrument: "piano", notes: line([["C4", "E4", "G4"], "C5", "G3"]) },
    { name: "hp", instrument: "harp", notes: [{ pitch: "C4", start_beat: 0, duration_beats: 1 }, { pitch: "C5", start_beat: 1, duration_beats: 2, glide_beats: 1 }] },
    { name: "tm", instrument: "timpani", dynamics: [{ beat: 0, level: "pp" }, { beat: 3, level: "f" }], notes: [{ pitch: "D2", start_beat: 0, duration_beats: 3, articulation: "tremolo" }] },
    { name: "dr", instrument: "drum_kit", notes: line([36, 38, 36, 99]) },
    { name: "pad", instrument: "pad_strings", style: "retro", duck: { source: "dr" }, filter: [{ beat: 0, cutoff: 0.3 }, { beat: 4, cutoff: 0.9 }], addons: { "mute.straight": 1 }, notes: line([["A3", "C4"], ["G3", "B3"]], { vibrato: "normal", articulation: "tremolo" }) },
    { name: "ld", instrument: "lead_8bit", style: "chip", notes: line(["C5", "C9"], { glide_beats: 0.3 }) },
  ],
};
const copy = () => structuredClone(song);

/** every instrument: a note must not depend on the notes its process rendered before it (threads see other orders) */
const everyone = (names) => ({
  bpm: 240, style: "model", reverb: 0, swing: 0.5,
  tracks: names.map((instrument) => ({ instrument, notes: line(INSTRUMENTS[instrument].unpitched ? [36, 38, 42, 60, 36, 38] : [0, 1, 4, 7, 2, 0].map((k) => (instrument.includes("bass") ? 40 : 62) + k)) })),
});

try {
  // first, while the threads are new
  for (const names of [INSTRUMENT_NAMES.slice(0, 20), INSTRUMENT_NAMES.slice(20)]) {
    const s = everyone(names);
    check((await fast(s, { cache: false, workers: 4 })) === plain(s), `the order of rendering does not matter: ${names.join(", ")}`);
  }
  const want = plain(song);
  check((await fast(song, { cache: false })) === want, "threads, no cache: identical to the plain render");
  check(files().length === 0, "cache off: no files");
  check((await fast(song, { workers: 0 })) === want, "no threads, writing the cache: identical");
  const n = files().length;
  check(n > 10, `voices stored (${n})`);
  const seen = new Set(files());
  check((await fast(song)) === want, "everything from the cache: identical");
  check(files().length === n, "nothing rendered twice");

  const edit = copy();
  edit.tracks[2].notes[1].pitch = "F5";
  check((await fast(edit)) === plain(edit), "one trumpet note changed: identical to a plain render of the new score");
  const added = files().filter((f) => !seen.has(f)).length;
  check(added >= 1 && added <= 2, `only that note was rendered (${added})`);

  const late = copy();
  late.tracks[1].dynamics[1].level = "ff";
  check((await fast(late)) === plain(late), "dynamics changed: identical");

  for (const [i, f] of files().entries()) {
    const b = readFileSync(join(dir, f));
    if (i % 3 === 0) writeFileSync(join(dir, f), b.subarray(0, b.length >> 1));
    else if (i % 3 === 1) writeFileSync(join(dir, f), Buffer.concat([b.subarray(0, 30), Buffer.from([b[30] ^ 64]), b.subarray(31)]));
  }
  check((await fast(song)) === want, "damaged cache files are not played");

  const together = await Promise.all([fast(song, { cache: false }), fast(edit, { cache: false }), fast(song)]);
  check(together[0] === want && together[1] === plain(edit) && together[2] === want, "three renders at the same time: identical");

  // a thread that dies in the middle of a render
  const post = Worker.prototype.postMessage;
  let sent = 0;
  Worker.prototype.postMessage = function (...a) {
    post.apply(this, a);
    if (++sent === 3) void this.terminate();
  };
  check((await fast(song, { cache: false })) === want && sent >= 3, "a thread dies: its note is rendered anyway, identical");
  Worker.prototype.postMessage = post;

  const wrong = copy();
  wrong.tracks[2].notes[3].addons = { "voice.breath": 0.5 };
  const message = (f) => f().then(() => "none", (e) => e.message);
  const [m1, m2] = [await message(async () => plain(wrong)), await message(() => fast(wrong, { cache: false }))];
  check(m1 === m2 && m1.includes("voice.breath"), "a score that can't be played gives the same error");
  check((await fast(song, { cache: false })) === want, "and the next render works");

  // a long piece, edited in front of and after a long unchanged part: the mix must move on past the kept notes
  const run = (count, pitch, beats) => Array.from({ length: count }, (_, i) => ({ pitch: pitch + 2 * (i % 2), start_beat: i * beats, duration_beats: beats }));
  const long = (up) => ({ bpm: 240, style: "model", reverb: 0, tracks: [{ instrument: "violin", notes: run(40, 69 + up, 0.5) }, { instrument: "xylophone", notes: run(600, 72, 0.25) }, { instrument: "trumpet", notes: run(8, 72 + up, 1) }] });
  await fast(long(0));
  const ended = await Promise.race([fast(long(1)), new Promise((r) => setTimeout(r, 60e3, "still waiting after 60 s").unref())]);
  check(ended === plain(long(1)), "a long piece edited at both ends: finishes, identical");

  // a level measured at one sample rate must not be used, or kept, for another
  const two = { bpm: 240, style: "model", tracks: [{ instrument: "bell", dynamics: [{ beat: 0, level: "p" }, { beat: 60, level: "f" }], notes: line([48, 72]) }] };
  await renderScoreAsync(parseScore(two), { sampleRate: 22050, workers: 0 });
  const kept = files().length;
  check((await fast(two)) === plain(two), "after a render at another sample rate: identical");
  check(files().length === kept + 2, "long ringing notes under a dynamics curve are kept too");
  const live = parseScore(song);
  const going = renderScoreAsync(live, { audit: new RenderAudit(4), workers: 3 });
  live.tracks[1].volume = 0;
  check(hash(await going) === want, "changing the score while it renders has no effect");

  // the folder may hold other files
  const old = new Date(Date.now() - 7200e3);
  writeFileSync(join(dir, "thesis.tmp"), "mine");
  mkdirSync(join(dir, `${"0".repeat(40)}.old.tmp`));
  for (const f of ["thesis.tmp", `${"0".repeat(40)}.old.tmp`]) utimesSync(join(dir, f), old, old);
  process.env.OSCILLA_CACHE_MB = "2";
  await fast(late, { workers: 0 });
  const other = copy();
  other.seed = 99;
  check((await fast(other)) === plain(other), "another seed: identical");
  check(existsSync(join(dir, "thesis.tmp")), "files that are not ours are left alone");
  const size = readdirSync(dir).reduce((a, f) => a + statSync(join(dir, f)).size, 0);
  check(size <= 2 * 2 ** 20, `cache kept under its limit (${(size / 2 ** 20).toFixed(1)} of 2 MB)`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(failed ? `✖ ${failed} failed` : "✔ parallel render: all passed");
process.exit(failed ? 1 : 0);
