/** Score edits (src/edit.ts): each kind of edit, all-or-nothing, repeats, undo/redo, file layout. About a second. */
import { spawn } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "oscilla-edit-"));
process.env.OSCILLA_CACHE = join(dir, "cache");
const { editScore, editScoreFile } = await import("../dist/edit.js");
const { formatScore } = await import("../dist/scoreText.js");
const { parseScore, renderScore } = await import("../dist/engine/index.js");

let failed = 0;
const check = (ok, name) => {
  console.log(`  ${ok ? "✔" : "✖"} ${name}`);
  if (!ok) failed++;
};
const same = (a, b, name) => {
  const ok = JSON.stringify(a) === JSON.stringify(b);
  check(ok, name);
  if (!ok) console.log(`      got ${JSON.stringify(a)}\n      want ${JSON.stringify(b)}`);
};
const throws = (f, re, name) => {
  try {
    f();
    check(false, `${name} (no error)`);
  } catch (e) {
    check(re.test(e.message), re.test(e.message) ? name : `${name}: ${e.message}`);
  }
};

const n = (pitch, start_beat, more = {}) => ({ pitch, start_beat, duration_beats: 1, velocity: 0.7, ...more });
const song = {
  bpm: 120,
  style: "chip",
  tracks: [
    { name: "lead", instrument: "flute", notes: [n("E5", 0), n("Bb5", 4), n("G5", 6)] },
    { name: "chords", instrument: "piano", notes: [n(["C4", "E4", "G4"], 0, { bar: 1 }), n(["C4", "F4", "A4"], 4, { bar: 2 })] },
    { name: "drums", instrument: "drum_kit", repeat: { times: 4, every_beats: 4 }, notes: [n("C2", 0), n("D2", 2)] },
    { name: "bass", instrument: "contrabass", duck: { source: "drums" }, notes: [n("C2", 0)] },
  ],
};
const run = (...edits) => editScore(song, edits).score.tracks;
const was = JSON.stringify(song);

try {
  // --- notes
  same(run({ op: "change", where: { track: "lead", bars: 1 }, transpose: 1 })[0].notes[0].pitch, "F5", "transpose");
  same(run({ op: "change", where: { track: "lead", bars: 2, beat: 3 }, transpose: 1 })[0].notes.map((x) => x.pitch), ["E5", "Bb5", "Ab5"], "only that beat; flats stay flats");
  same(run({ op: "change", where: { track: 1, bars: 1, pitch: "E4" }, transpose: -1 })[1].notes[0].pitch, ["C4", "Eb4", "G4"], "one note of a chord");
  same(run({ op: "change", where: { track: "lead" }, velocity_scale: 2, set: { articulation: "legato" } })[0].notes.map((x) => [x.velocity, x.articulation]), Array(3).fill([1, "legato"]), "velocity is limited, fields are set");
  same(run({ op: "change", where: { track: "chords", bars: 2 }, move_beats: 4 })[1].notes[1], n(["C4", "F4", "A4"], 8, { bar: 3 }), "move, with its bar tag");
  const added = run({ op: "add", track: "chords", notes: [{ pitch: "C5", bar: 3, beat: 2.5 }] })[1].notes;
  same(added[2], { pitch: "C5", start_beat: 9.5, bar: 3 }, "add by bar and beat, at the end of the list");
  same(run({ op: "delete", where: { track: "chords", pitch: "C4" } })[1].notes.map((x) => x.pitch), [["E4", "G4"], ["F4", "A4"]], "delete one note of the chords");
  same(run({ op: "delete", where: { bars: 2 } }).map((t) => t.notes.length), [1, 1, 6, 1], "delete a bar of every track");

  // --- several notes in a bar, notes held over the bar line
  const tied = { bpm: 120, style: "chip", tracks: [
    { name: "flute", instrument: "flute", notes: [n("E5", 0), n("G5", 1), n("C6", 3, { duration_beats: 3 }), n("D6", 6), n("E5", 8)] },
    { name: "pad", instrument: "organ", repeat: { times: 2, every_beats: 8 }, notes: [n("C4", 2, { duration_beats: 4 })] },
  ] };
  const pitches = (...edits) => editScore(tied, edits).score.tracks[0].notes.map((x) => x.pitch).join(" ");
  const bar2 = { track: "flute", bars: 2 };
  same(pitches({ op: "change", where: { track: "flute", bars: 1 }, transpose: 1 }), "F5 G#5 C#6 D6 E5", "every note that starts in the bar");
  same(pitches({ op: "change", where: { track: "flute", bars: 1, beat: 2 }, transpose: 1 }), "E5 G#5 C6 D6 E5", "or one of them");
  const left = editScore(tied, [{ op: "change", where: bar2, transpose: 1 }]);
  same([left.score.tracks[0].notes[2].pitch, left.remarks.length, /C6/.test(left.remarks[0])], ["C6", 1, true], "a note held into the bar is left alone, and named");
  same(pitches({ op: "change", where: { ...bar2, held: true }, transpose: 1 }), "E5 G5 C#6 D#6 E5", "held: true includes it");
  same(pitches({ op: "change", where: { ...bar2, beat: 1, held: true }, transpose: 1 }), "E5 G5 C#6 D6 E5", "what sounds on a beat");
  throws(() => pitches({ op: "delete", where: { ...bar2, beat: 1 } }), /held there from before.*C6/, "nothing starts there: names the held note");
  same(pitches({ op: "delete", where: { ...bar2, held: true } }), "E5 G5 E5", "delete with the held note");
  same(editScore(tied, [{ op: "change", where: { track: "pad", bars: 4, held: true }, transpose: 1 }]).score.tracks[1].notes.map((x) => x.pitch), ["C4", "C#4"], "a held note of one repetition");
  check(editScore(tied, [{ op: "copy", track: "flute", bars: 3, to_bar: 2 }]).remarks.some((x) => /still held into bar 2/.test(x)), "copy warns about a note held into its target");

  // --- repeats
  same(run({ op: "change", where: { track: "drums", pitch: "D2" }, set: { velocity: 1 } })[2].repeat, { times: 4, every_beats: 4 }, "a change to every repetition keeps the repeat");
  const drums = run({ op: "change", where: { track: "drums", pitch: "D2", bars: 4 }, set: { velocity: 1 } })[2];
  same([drums.repeat, drums.notes.map((x) => x.velocity)], [undefined, [0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 1]], "a change in one bar writes the repeat out");
  same(run({ op: "add", track: "drums", every_repeat: true, notes: [n("F#2", 1)] })[2].notes.length, 3, "add to the pattern");

  // --- copy
  same(run({ op: "copy", track: "lead", bars: 2, to_bar: 3, times: 2, transpose: 12 })[0].notes.slice(3).map((x) => [x.pitch, x.start_beat]), [["Bb6", 8], ["G6", 10], ["Bb6", 12], ["G6", 14]], "copy twice, an octave up");
  same(run({ op: "copy", track: "lead", bars: 2, to_bar: 1 })[0].notes.map((x) => x.start_beat), [0, 4, 6, 2], "copy replaces the target bars");
  same(run({ op: "copy", track: "lead", bars: 2, to_bar: 1, replace: false })[0].notes.length, 5, "or adds to them");

  // --- chords, rests, and what must not change silently
  const one = (notes, ...edits) => editScore({ bpm: 120, tracks: [{ name: "p", instrument: "piano", notes }] }, edits);
  const chord = [n(["C4", "E4", "G4"], 0)];
  same(one(chord, { op: "change", where: { pitch: "E4" }, set: { pitch: ["E4", "B4"] } }).score.tracks[0].notes[0].pitch, ["C4", "E4", "B4", "G4"], "one chord note becomes two, the others stay");
  same(one(chord, { op: "change", where: { pitch: "E4" }, transpose: 3 }).score.tracks[0].notes[0].pitch, ["C4", "G4"], "a chord note is not doubled");
  same(one(chord, { op: "change", where: { pitch: "E4" }, set: { pitch: "F4" }, transpose: 12 }).score.tracks[0].notes[0].pitch, ["C4", "F5", "G4"], "set and transpose together");
  check(one(chord, { op: "change", where: { pitch: "E4" }, velocity_add: 0.1 }).remarks.some((x) => /whole chord/.test(x)), "loudness belongs to the whole chord: says so");
  same(one([n("C4", 0), n("R", 1)], { op: "change", where: {}, set: { pitch: "G4" } }).score.tracks[0].notes[1].pitch, "R", "rests stay rests");
  same(one([n("C4", 0, { duration_beats: 4 }), n("E4", 2)], { op: "change", where: { beat: 3, held: true }, transpose: 1 }).score.tracks[0].notes.map((x) => x.pitch), ["C#4", "F4"], "held on a beat, in any bar");
  throws(() => one(chord, { op: "change", where: { beat: 5 }, transpose: 1 }), /not in a bar of 4/, "a beat outside the bar");
  throws(() => one([n("C4", 0), n("D4", 1), n("E4", 2)], { op: "delete", where: { notes: [0] } }, { op: "change", where: { notes: [1] }, transpose: 1 }), /new numbers/, "note numbers from before a delete are refused");
  throws(() => one(chord, { op: "change", where: {}, set: { bar: 3 } }), /only a label/, "the bar tag does not move a note");
  same(one([n("C4", 3, { bar: 1 })], { op: "song", set: { time_signature: "3/4" } }).score.tracks[0].notes[0].bar, 2, "bar tags follow a new time signature");
  const glide = { bpm: 120, tracks: [{ name: "b", instrument: "bass_synth", repeat: { times: 3, every_beats: 4 }, notes: [n("C2", 0, { glide_beats: 1 }), n("G2", 2, { glide_beats: 0.5 })] }] };
  same(editScore(glide, [{ op: "change", where: { bars: 3, beat: 3 }, set: { velocity: 1 } }]).score.tracks[0].notes.map((x) => x.glide_beats ?? 0), [1, 0.5, 0, 0.5, 0, 0.5], "a repeat written out does not glide from one repetition into the next");

  // --- tracks and song
  const ducked = (track, name) => editScore({ ...song, tracks: [...song.tracks.slice(0, 1), ...song.tracks.slice(2)] }, [{ op: "track", track, set: { name } }]).score;
  const source = (s) => (typeof s.tracks[2].duck.source === "number" ? s.tracks[2].duck.source : s.tracks.findIndex((t) => t.name === s.tracks[2].duck.source));
  same([source(ducked("drums", "lead")), source(ducked("lead", "drums"))], [1, 1], "ducking keeps its source when two tracks share a name");
  const renamed = run({ op: "track", track: "drums", set: { name: "kit", volume: 0.5, repeat: null } });
  same([renamed[2].volume, renamed[2].repeat, renamed[3].duck.source], [0.5, undefined, "kit"], "track fields; ducking follows a new name");
  same(run({ op: "add_track", track: { instrument: "bell", notes: [n("C6", 0)] } }).length, 5, "add a track");
  same(run({ op: "delete_track", track: "lead" }).map((t) => t.name), ["chords", "drums", "bass"], "delete a track");
  same(editScore(song, [{ op: "song", set: { bpm: 90 } }]).score.bpm, 90, "song fields");

  // --- refusals
  throws(() => run({ op: "change", where: { track: "lead", bars: 9 }, transpose: 1 }), /No note matches.*bars 1-2/, "nothing matches: says where the notes are");
  throws(() => run({ op: "change", where: { track: "violin" }, transpose: 1 }), /Tracks: 0 "lead"/, "unknown track: lists them");
  throws(() => run({ op: "change", where: { track: "lead" }, set: { volume: 1 } }), /Unknown note field "volume"/, "unknown field");
  throws(() => run({ op: "change", where: { track: "lead", bar: 1 }, transpose: 1 }), /bar/, "misspelt selector");
  throws(() => run({ op: "delete", where: { track: "lead" } }), /delete_track/, "delete without saying which notes");
  throws(() => run({ op: "delete_track", track: "drums" }), /ducked by/, "a track another one needs");
  throws(() => run({ op: "change", where: { track: "drums" }, transpose: 2 }), /Drum tracks/, "drums are not transposed");
  throws(() => run({ op: "change", where: { track: "lead" }, move_beats: -1 }), /before the song/, "before the start");
  throws(() => run({ op: "track", track: "lead", set: { volume: 7 } }), /volume/, "an invalid result");
  throws(() => run({ op: "copy", bars: "1-2", to_bar: 2 }), /overlap/, "copy onto itself");
  same(JSON.stringify(song), was, "the score given is never touched");

  // --- untouched tracks sound the same, sample for sample
  const solo = (s) => Buffer.from(renderScore(parseScore({ ...s, normalize: false, tracks: s.tracks.map((t, i) => (i === 0 ? t : { ...t, volume: 0 })) })).channels[0].buffer);
  check(solo(song).equals(solo(editScore(song, [{ op: "add", track: "chords", notes: [n("C5", 8)] }, { op: "delete", where: { track: "drums", bars: 2 } }]).score)), "other tracks sound the same after an edit");

  // --- the file, undo and redo
  const file = join(dir, "song.json");
  const text = () => readFileSync(file, "utf8");
  const up = { op: "change", where: { track: "lead", bars: 1 }, transpose: 1 };
  same(editScoreFile({ score_path: file, score: song }).saved, true, "save a new score");
  throws(() => editScoreFile({ score_path: file, score: song }), /already exists/, "but never over an existing file");
  const v0 = text();
  editScoreFile({ score_path: file, edits: [up], dry_run: true });
  same(text(), v0, "dry run saves nothing");
  throws(() => editScoreFile({ score_path: file, edits: [up, { op: "delete_track", track: "nobody" }] }), /Edit 2 of 2/, "a bad edit names itself");
  same(text(), v0, "and nothing is saved");
  const r = editScoreFile({ score_path: file, edits: [up] });
  const v1 = text();
  same([r.changed, r.can_undo, v1.split("\n").filter((l, i) => l !== v0.split("\n")[i]).length], [1, 1, 1], "one note changed = one line changed");
  editScoreFile({ score_path: file, edits: [up] });
  const v2 = text();
  editScoreFile({ score_path: file, undo: 2 });
  same(text(), v0, "undo two versions");
  editScoreFile({ score_path: file, redo: 1 });
  same(text(), v1, "redo one");
  editScoreFile({ score_path: file, redo: 1 });
  same(text(), v2, "redo the other");
  throws(() => editScoreFile({ score_path: file, redo: 1 }), /nothing to redo/, "no more to redo");
  writeFileSync(file, v2.replace("120", "100"));
  editScoreFile({ score_path: file, edits: [up] });
  editScoreFile({ score_path: file, undo: 1 });
  same(JSON.parse(text()).bpm, 100, "a change made by hand is a version too");
  const clash = editScoreFile({ score_path: file, edits: [{ op: "add", track: "lead", notes: [n("G#4", 0, { duration_beats: 4 })] }], dry_run: true });
  check(Array.isArray(clash.new_suspects) && clash.new_suspects.some((x) => /G and G#/.test(x)), "a new clash is reported");
  same(editScoreFile({ score_path: file, show: { track: "drums", bars: 3 } }).notes.total, 2, "show finds repeated notes");
  for (const t of [JSON.stringify(song), JSON.stringify(song, null, 4) + "\n", formatScore(song)]) same(formatScore(JSON.parse(t), t), t, "a file keeps its layout");
  // --- an error or a typo never saves
  const before = text();
  throws(() => editScoreFile({ score_path: file, edits: [up], show: { track: "leed" } }), /No track/, "a bad show with good edits");
  throws(() => editScoreFile({ score_path: file, edits: [up], dryRun: true }), /dryRun/, "a misspelt option");
  throws(() => editScoreFile({ score_path: join(dir, "new.json"), score: song, show: { track: "leed" } }), /No track/, "a new score with a bad show");
  same([text(), readdirSync(dir).includes("new.json")], [before, false], "nothing was saved");
  if (process.platform !== "win32") {
    const depth = editScoreFile({ score_path: file, edits: [{ op: "song", set: { seed: 1 } }] }).can_undo;
    chmodSync(file, 0o444);
    throws(() => editScoreFile({ score_path: file, undo: 2 }), /read-only/, "a read-only score is left alone");
    chmodSync(file, 0o644);
    same(editScoreFile({ score_path: file, undo: 1 }).can_undo, depth - 1, "and its history too");
  }
  // --- only what changed is written
  const odd = '\uFEFF{\r\n\t"bpm": 120.0,\r\n\t"id": 12345678901234567890,\r\n\t"tracks": [{"instrument": "flute", "notes": [\r\n\t\t{"pitch": "E5", "start_beat": 0.0},\r\n\t\t{"pitch": "G5", "start_beat": 1.0}]}]\r\n}';
  writeFileSync(file, odd);
  editScoreFile({ score_path: file, edits: [{ op: "change", where: { pitch: "E5" }, transpose: 1 }] });
  same(text(), odd.replace("E5", "F5"), "number spelling, line ends and the byte order mark stay");
  writeFileSync(file, Buffer.from('{"title": "caf\xe9"}', "latin1"));
  throws(() => editScoreFile({ score_path: file, show: {} }), /not UTF-8/, "other encodings are refused, not damaged");
  // --- two processes at once
  const both = join(dir, "both.json");
  editScoreFile({ score_path: both, score: song });
  const add = `const { editScoreFile } = await import(${JSON.stringify(new URL("../dist/edit.js", import.meta.url).href)}); for (let i = 0; i < 10; i++) editScoreFile({ score_path: ${JSON.stringify(both)}, edits: [{ op: "add", track: "lead", notes: [{ pitch: "C5", start_beat: i }] }] });`;
  await Promise.all([1, 2].map(() => new Promise((done) => spawn(process.execPath, ["--input-type=module", "-e", add], { stdio: "inherit" }).on("exit", done))));
  same(JSON.parse(readFileSync(both, "utf8")).tracks[0].notes.length, 23, "two processes: no edit is lost");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(failed ? `✖ ${failed} failed` : "✔ score edits: all passed");
process.exit(failed ? 1 : 0);
