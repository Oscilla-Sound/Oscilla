#!/usr/bin/env node
/**
 * End-to-end verification (run `npm test`):
 *  1. renders both example scores + every SFX preset
 *  2. parses each .wav: valid RIFF/WAVE/fmt/data, 44.1 kHz, 16-bit PCM
 *  3. asserts non-silent output and zero clipped samples
 *  4. asserts deterministic output and readable validation errors
 *  5. drives the real MCP server over stdio with the official client
 */
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { INSTRUMENT_NAMES, SFX_PRESETS, loadScoreFile, renderMusicToFile, renderSfxToFile } from "../dist/engine/index.js";

const INSTRUMENT_COUNT = INSTRUMENT_NAMES.length;

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(root, "out", "verify");
rmSync(OUT, { recursive: true, force: true });

let failures = 0;
const check = (cond, msg) => {
  console.log(`  ${cond ? "✔" : "✖"} ${msg}`);
  if (!cond) failures++;
};

function inspectWav(path) {
  const b = readFileSync(path);
  const info = {
    riff: b.toString("ascii", 0, 4),
    riffSize: b.readUInt32LE(4),
    wave: b.toString("ascii", 8, 12),
    fmt: b.toString("ascii", 12, 16),
    format: b.readUInt16LE(20),
    channels: b.readUInt16LE(22),
    sampleRate: b.readUInt32LE(24),
    byteRate: b.readUInt32LE(28),
    blockAlign: b.readUInt16LE(32),
    bits: b.readUInt16LE(34),
    data: b.toString("ascii", 36, 40),
    dataSize: b.readUInt32LE(40),
    fileSize: b.length,
  };
  const n = info.dataSize / 2;
  let peak = 0;
  let sumSq = 0;
  let clipped = 0;
  for (let i = 0; i < n; i++) {
    const s = b.readInt16LE(44 + i * 2);
    const a = Math.abs(s);
    if (a > peak) peak = a;
    if (a >= 32767) clipped++;
    sumSq += (s / 32768) ** 2;
  }
  info.peak = peak / 32767;
  info.rmsDb = 10 * Math.log10(sumSq / Math.max(1, n) + 1e-20);
  info.clipped = clipped;
  info.seconds = n / info.channels / info.sampleRate;
  return info;
}

function assertWav(path, { channels, minSeconds }) {
  const w = inspectWav(path);
  console.log(`\n${path.replace(root + "/", "")}  (${w.seconds.toFixed(2)}s, peak ${(20 * Math.log10(w.peak)).toFixed(2)} dBFS, rms ${w.rmsDb.toFixed(1)} dBFS)`);
  check(w.riff === "RIFF" && w.wave === "WAVE" && w.fmt === "fmt " && w.data === "data", "RIFF/WAVE/fmt/data chunk ids");
  check(w.riffSize === w.fileSize - 8 && w.dataSize === w.fileSize - 44, "chunk sizes match file size");
  check(w.format === 1 && w.bits === 16 && w.sampleRate === 44100, "PCM 16-bit 44.1 kHz");
  check(w.channels === channels && w.blockAlign === channels * 2 && w.byteRate === 44100 * channels * 2, `${channels} channel(s), consistent byte rate`);
  check(w.seconds >= minSeconds, `duration ≥ ${minSeconds}s`);
  check(w.rmsDb > -45 && w.peak > 0.1, "non-silent");
  check(w.clipped === 0, "zero clipped samples");
  return w;
}

// ---- 1-3. examples + SFX ----
const examples = readdirSync(join(root, "examples")).filter((f) => f.endsWith(".json")).sort();
for (const f of examples) {
  const res = renderMusicToFile(loadScoreFile(join(root, "examples", f)), join(OUT, f.replace(".json", ".wav")));
  assertWav(res.output_path, { channels: 2, minSeconds: 5 });
  check(res.warnings.length === 0, `no render warnings ${res.warnings.length ? JSON.stringify(res.warnings) : ""}`);
}
for (const p of SFX_PRESETS) {
  const res = renderSfxToFile(p, join(OUT, "sfx", `${p}.wav`), { seed: 7 });
  assertWav(res.output_path, { channels: 1, minSeconds: 0.05 });
}

// ---- 4. determinism, stress, validation ----
console.log("\nengine behaviour");
{
  const a = readFileSync(renderSfxToFile("explosion", join(OUT, "det_a.wav"), { seed: 3 }).output_path);
  const b = readFileSync(renderSfxToFile("explosion", join(OUT, "det_b.wav"), { seed: 3 }).output_path);
  const c = readFileSync(renderSfxToFile("explosion", join(OUT, "det_c.wav"), { seed: 4 }).output_path);
  check(a.equals(b), "same seed → byte-identical SFX");
  check(!a.equals(c), "different seed → different SFX");

  // stress: 12 loud simultaneous tracks must still never clip
  const loud = {
    bpm: 120,
    tracks: ["violin", "flute", "lead_8bit", "synth_brass", "bass_synth", "pad_strings", "organ", "fm_ep", "harp", "bell", "pizzicato", "xylophone"].map((instrument) => ({
      instrument,
      volume: 1,
      notes: [{ pitch: ["C3", "E3", "G3", "C4", "E4", "G4"], start_beat: 0, duration_beats: 4, velocity: 1 }],
    })),
  };
  const r = renderMusicToFile(loud, join(OUT, "stress.wav"));
  check(r.stats.clipped_samples === 0 && inspectWav(r.output_path).clipped === 0, `12-track fortissimo stress test: 0 clipped (limiter reduced ${r.stats.limiter_max_reduction_db} dB)`);

  let msg = "";
  try {
    renderMusicToFile({ bpm: 120, tracks: [{ instrument: "kazoo", notes: [{ pitch: "H9", start_beat: 0 }] }] }, join(OUT, "bad.wav"));
  } catch (e) {
    msg = e.message;
  }
  check(/instrument/.test(msg) && /pitch/.test(msg), "invalid score → readable error listing each problem");
}

// ---- 4a. check_score: density and suspects without rendering ----
console.log("\ncheck_score");
{
  const { checkScore, formatCheck, briefCheck, formatBrief } = await import("../dist/check.js");
  const long = (pitch, start_beat, duration_beats = 4, extra = {}) => ({ pitch, start_beat, duration_beats, ...extra });
  const c = checkScore(
    {
      bpm: 120,
      length_beats: 16,
      tracks: [
        { name: "tune", instrument: "flute", transpose: 12, notes: [long("C4", 0, 4, { bar: 1 }), long("E4", 4, 4, { bar: 3 }), long("G4", 14, 4)] },
        { name: "bed", instrument: "pad_strings", notes: [long(["B3", "C4"], 0), long("D#5", 4), long("F5", 6, 0.25)] },
        { name: "low", instrument: "violin", notes: [long("C2", 0, 1)] },
        { name: "beat", instrument: "drum_kit", repeat: { times: 2, every_beats: 4 }, notes: [0, 1, 2, 3].map((b) => long("C2", b, 0.5, { bar: 1 })) },
      ],
    },
    { section_bars: 2 },
  );
  const [tune, , , beat] = c.tracks;
  check(c.bars === 4 && tune.range === "C5–G5" && tune.rest_bars === "3", "bars, transposed range and rest bars");
  check(beat.notes_per_bar === 2 && beat.rest_bars === "3-4" && beat.sounding_pct === 25, "track repeat is expanded");
  // bars 1-2: flute 8 + pad 8 + violin 1 + drums 4 of 8 beats; bars 3-4: flute 2 of 8
  check(c.sections[0].avg_active === 2.6 && c.sections[1].avg_active === 0.3 && c.sections[0].max_busy === 1 && c.sections[1].max_busy === 0, `sections: avg active ${c.sections.map((s) => s.avg_active)}, busy ${c.sections.map((s) => s.max_busy)}`);
  check(c.ensemble_silent_pct === 37.5 && c.sections[0].max_sustained["low(<C3)"] === 1 && c.sections[0].max_sustained["high(>=C5)"] === 2, "ensemble silence and sustained layers per band");
  const s = c.suspects;
  check(s.semitone_clashes.total === 2 && s.semitone_clashes.items.some((x) => x.notes.join() === "D#,E" && x.bar === 2), "clash E5/D#5 found in bar 2; a short passing F5 and the written B3+C4 chord are not reported");
  check(s.out_of_range.items.some((x) => x.pitch === "C2" && x.track.includes("low") && x.bars === "1"), "note outside the range reported with its bar");
  const sung = (voice) => checkScore({ bpm: 90, tracks: [{ instrument: "voice", voice, notes: [long("F2", 0)] }] }).suspects.out_of_range;
  check(sung("choir_bass").total === 0 && sung(undefined).items[0]?.recommended === "A3–G5", "a voice track is checked against its singer's range");
  check(s.past_length.total === 1 && s.past_length.items[0].end_beat === 18, "note past length_beats reported");
  check(s.bar_tag_mismatches.total === 1 && s.bar_tag_mismatches.items[0].actual_bar === 2, "wrong bar tag reported once; repeats of a tagged bar are fine");
  check(formatCheck(c).includes("D# / E"), "text report lists the clash");
  // the numbers quoted in guides/moods/battle.md
  // winds: twenty 1 s notes; the gap before the 11th is a breath only from 0.1 s
  const wind = (gap, extra = {}, instrument = "flute") => checkScore({ bpm: 60, style: "model", tracks: [{ instrument, notes: Array.from({ length: 20 }, (_, b) => long("A4", b, b === 9 ? 1 - gap : 1)), ...extra }] }).suspects.no_breath;
  check(wind(0).total === 1 && wind(0).items[0].bars === "1-5" && wind(0).items[0].seconds === 20 && wind(0.05).total === 1, "a flute line without a rest is listed with its bars and seconds");
  check(wind(0.1).total === 0 && wind(0, { style: "retro" }).total === 0 && wind(0, {}, "violin").total === 0, "a 0.1 s rest is a breath; other styles and strings are not checked");
  const epic = checkScore(loadScoreFile(join(root, "examples", "epic_overture.json")));
  const act = epic.sections.map((x) => x.avg_active);
  check(Math.min(...act) === 6.4 && Math.max(...act) === 8.6 && Math.max(...epic.sections.map((x) => x.max_busy)) === 3, `epic_overture matches the battle guide: active ${act.join(" → ")}, busy 3`);
  // counted in seconds: four notes in a slow 12/8 bar are busy but not fast, a short beat is not a held layer
  const slow = checkScore({ bpm: 132, time_signature: "12/8", tracks: [{ instrument: "gayageum", notes: [0, 3, 6, 9].map((b) => long("D4", b, 3)) }] }).sections[0];
  const quick = checkScore({ bpm: 208, time_signature: "6/8", tracks: [{ instrument: "piano", notes: [0, 1, 2, 3, 4, 5].map((b) => long("D4", b, 1)) }] }).sections[0];
  check(slow.max_busy === 1 && slow.max_fast === 0 && quick.max_fast === 1 && quick.max_sustained["mid(C3-C5)"] === 0, "fast and sustained follow seconds, not the time signature");
  // rings into the next chord, long silences, quiet staccato
  {
    const bed = { instrument: "string_section", notes: [long(["F3", "A3", "C4"], 1, 3)] };
    const harp = (o = {}) => checkScore({ bpm: 60, style: "model", tracks: [{ instrument: "harp", notes: [{ ...long("E3", 0.5, 0.4), ...o }] }, bed] }).suspects.ringing_into_chord;
    check(harp().total === 1 && harp().items[0].notes.join() === "E,F" && harp({ articulation: "choke" }).total === 0, "a harp note ringing into the next chord is listed, a damped one is not");
    const line = checkScore({ bpm: 60, style: "model", tracks: [{ instrument: "harp", notes: [long("E3", 0, 0.5), long("F3", 0.5, 2)] }] });
    check(line.suspects.ringing_into_chord.total === 0, "steps in the harp's own line are not");
    const pause = (sec) => checkScore({ bpm: 60, tracks: [{ instrument: "flute", notes: [long("A4", 0, 1), long("A4", 1 + sec, 1)] }] }).suspects.long_silences;
    check(pause(4).items[0]?.seconds === 4 && pause(2).total === 0, "a silence of 4 s is listed, a pause of 2 s is not");
    const stacc = (bpm, instrument, articulation = "staccato") => checkScore({ bpm, style: "model", tracks: [{ instrument, notes: Array.from({ length: 12 }, (_, i) => ({ ...long("A4", i / 4, 0.25), articulation })) }] }).suspects.quiet_staccato.total;
    check(stacc(140, "string_section") === 1 && stacc(60, "string_section") === 0 && stacc(140, "violin") === 0 && stacc(140, "string_section", "accent") === 0, "short staccato of the string section is listed; long notes, accents and the solo violin are not");
  }
  // seats: a small group as in the table, a large ensemble wider, low end and written pans untouched
  {
    const { resolveSeats } = await import("../dist/engine/seating.js");
    const names = ["string_section", "violin", "cello", "contrabass", "french_horn", "trombone", "timpani", "drum_kit", "flute", "oboe"];
    const pans = (list, style = "model") => Object.fromEntries(resolveSeats(list, list.map(() => style)).map((s, i) => [list[i].instrument, +s.pan.toFixed(3)]));
    const all = names.map((instrument) => ({ instrument })), few = pans(all.slice(0, 4)), many = pans(all);
    check(few.string_section === -0.3 && few.cello === 0.3 && many.string_section === -0.45 && many.cello === 0.45 && many.trombone === 0.48, "seats move apart in a large ensemble only");
    check(["violin", "contrabass", "timpani", "drum_kit"].every((n) => many[n] === { violin: -0.45, contrabass: 0.5, timpani: 0.05, drum_kit: 0 }[n]), "solo violin, basses and drums keep their seats");
    check(pans([...all.slice(1), { instrument: "string_section", pan: -0.1 }]).string_section === -0.1 && Object.values(pans(all, "retro")).every((p) => p === 0), "a written pan is kept, other styles stay centred");
  }
  // what a render adds: only the suspects, a few of each kind
  {
    const low = { bpm: 60, style: "model", tracks: [{ instrument: "trombone", notes: ["C2", "Db2", "D2", "Eb2"].map((p, i) => long(p, i * 2)) }] };
    const b = briefCheck(low), text = formatBrief(b, "my song.json");
    check(b.out_of_range.total === 4 && b.out_of_range.items.length === 3 && !b.no_breath && /outside the recommended range: 4[\s\S]*… 1 more/.test(text) && text.includes('oscilla check "my song.json"') && !text.includes("none"), "after a render: found kinds only, three of each, and the command for the rest");
    const fine = briefCheck({ bpm: 60, style: "model", tracks: [{ instrument: "trombone", notes: [long("C3", 0)] }] });
    check(Object.keys(fine).join() === "note" && formatBrief(fine, "a.json").trim() === "Score check: no suspects", "after a render of a clean score: one line");
    const other = { bpm: 60, style: "model", tracks: [{ instrument: "flute", style: "model", notes: Array.from({ length: 20 }, (_, i) => long("A4", i)) }] };
    check(briefCheck(other).no_breath?.total === 1 && other.tracks[0].style === "model" && JSON.stringify(briefCheck(other, "chip")) === JSON.stringify(briefCheck({ ...other, style: "chip", tracks: [{ ...other.tracks[0], style: "chip" }] })), "the check follows the style given to the render and leaves the score alone");
  }
  // rendered notes against the note cache's limit
  {
    const was = { dir: process.env.OSCILLA_CACHE, mb: process.env.OSCILLA_CACHE_MB };
    const put = (dir, mb) => { for (const [k, v] of [["OSCILLA_CACHE", dir], ["OSCILLA_CACHE_MB", mb]]) v === undefined ? delete process.env[k] : (process.env[k] = v); };
    const harp = (n, style = "model") => checkScore({ bpm: 120, style, tracks: [{ instrument: "harp", notes: Array.from({ length: n }, (_, b) => long("A4", b, 0.5)) }] });
    put(tmpdir(), "1024");
    const big = harp(900), text = formatCheck(big);
    check(big.note_cache?.estimated_gb === 1.2 && big.note_cache.kept_gb === 0.8 && big.note_cache.largest[0].track.includes("harp") && text.includes("Slow edits"), "a piece whose rendered notes outgrow the note cache is pointed out");
    check(!harp(100).note_cache && !harp(900, "retro").note_cache && !formatCheck(harp(100)).includes("Slow edits"), "a piece that fits, or one in a style that is not cached, is not");
    put(tmpdir(), "4096");
    const roomy = harp(900).note_cache;
    put("off", "1024");
    check(!roomy && !harp(900).note_cache, "no notice with a larger limit or with the cache off");
    put(was.dir, was.mb);
  }
  const guides = readdirSync(join(root, "guides", "moods")).map((f) => readFileSync(join(root, "guides", "moods", f), "utf8")).join("");
  check(!/density tool/i.test(guides) && guides.includes("check_score"), "mood guides point to check_score");
}

// ---- 4a2. audio check: planted faults must be found, a clean render must stay clean ----
console.log("\naudio check");
{
  const { RenderAudit } = await import("../dist/engine/audit.js");
  const { renderScore } = await import("../dist/engine/renderer.js");
  const { parseScore } = await import("../dist/engine/index.js");
  const sr = 44100;
  const tone = (hz, sec, amp) => Float32Array.from({ length: Math.round(sec * sr) }, (_, i) => amp * Math.sin((2 * Math.PI * hz * i) / sr));
  const listen = (loop = false) => {
    const a = new RenderAudit(1);
    a.begin({ tracks: [{ name: "x", instrument: "flute", unpitched: false }], sampleRate: sr, beatsPerBar: 4, endBeats: 8, sec: (b) => b / 2, loop });
    return a;
  };
  const a = listen();
  const n = (start, x) => a.note({ track: 0, midi: 69, start, dur: 1, steady: true }, x);
  n(0, tone(440, 1, 0.3));
  n(1, tone(440, 1, 0.3));
  n(4, tone(440 * 2 ** (60 / 1200), 1, 0.3));
  n(6, tone(440, 1, 0.003));
  n(7, new Float32Array(sr));
  // 1 kHz stereo sine at -23 dBFS peak = -23 LUFS (EBU Tech 3341), with 1 s of silence in bar 2
  const ref = tone(1000, 4, 10 ** (-23 / 20));
  ref.fill(0, 2.5 * sr, 3.5 * sr);
  const r = a.report([ref, ref]);
  check(r.sections[0].loudness_lufs === -23, `loudness: reference tone at ${r.sections[0].loudness_lufs} LUFS (expected -23)`);
  check(r.notes.off_pitch.total === 1 && Math.abs(r.notes.off_pitch.items[0].cents - 60) <= 2 && r.notes.off_pitch.items[0].bars[0] === 2, `a note 60 cents sharp is found (${r.notes.off_pitch.items[0]?.cents} cents, bar 2)`);
  {
    const mixed = (own, up) => { const x = tone(440, 1, own), y = tone(880, 1, up); return x.map((v, i) => v + y[i]); };
    const up = (x) => { const b = listen(); b.note({ track: 0, midi: 69, start: 0, dur: 1, steady: true }, x); return b.report([ref, ref]).notes.octave_up.total; };
    check(up(mixed(0.03, 0.3)) === 1 && up(mixed(0.2, 0.2)) === 0 && up(mixed(0.3, 0)) === 0, "a note drowned by its octave is found, a strong second partial is not");
  }
  check(r.notes.barely_sounding.total === 2 && r.notes.barely_sounding.items[1].db_below_usual === null, "a very weak and a silent note are found");
  check(r.silent_gaps.length === 1 && r.silent_gaps[0].bar === 2 && r.silent_gaps[0].seconds === 1, "a 1 s hole is found in bar 2");
  const seam = (x) => listen(true).report([x, x]).loop_seam;
  check(seam(tone(441.1, 4 - 0.0006, 0.5)).click && !seam(tone(440, 4, 0.5)).click, "loop seam: a cut wave clicks, a whole number of waves does not");

  const score = loadScoreFile(join(root, "examples", "cozy_village.json"));
  const plain = renderScore(parseScore(score));
  const heard = renderScore(parseScore(score), sr, undefined, new RenderAudit(4));
  check(plain.channels.every((ch, i) => Buffer.from(ch.buffer).equals(Buffer.from(heard.channels[i].buffer))), "the audit does not change the sound");
  check(heard.audit.tracks[0].heard_pct >= 90 && heard.audit.notes.off_pitch.total === 0 && heard.audit.notes.barely_sounding.total === 0, `cozy_village: flute melody heard ${heard.audit.tracks[0].heard_pct}% of the time, no bad notes`);
  const seamOf = (sc) => renderScore(parseScore(sc), sr, undefined, new RenderAudit(4)).audit.loop_seam;
  const holed = seamOf({ ...score, length_beats: 36 }); // an empty bar before the loop point
  check(!heard.audit.loop_seam.level_step_unusual && !heard.audit.loop_seam.click, `cozy_village: its ${heard.audit.loop_seam.level_step_db} dB seam step is normal (other barlines ${heard.audit.loop_seam.other_barlines_db})`);
  check(holed.level_step_unusual, `an empty bar before the loop point is flagged (${holed.level_step_db} dB)`);
  const buried = structuredClone(score);
  buried.tracks[0].volume = 0.02;
  const b = renderScore(parseScore(buried), sr, undefined, new RenderAudit(4)).audit.tracks[0];
  check(b.heard_pct <= heard.audit.tracks[0].heard_pct - 40 && b.covered_in?.length > 0, `the same melody turned down to 0.02: heard ${b.heard_pct}%, covered by ${b.covered_in?.[0]?.covered_by.join(", ")}`);
}

// ---- 4b. orchestral features: tempo map, dynamics, articulations ----
console.log("\norchestral features");
{
  const { TempoMap } = await import("../dist/engine/renderer.js");
  const tm = new TempoMap(120, [{ beat: 8, bpm: 120 }, { beat: 16, bpm: 60, ramp: true }]);
  const expected = 4 + (60 / -7.5) * Math.log(60 / 120); // 4 s + analytic integral of the ramp
  check(Math.abs(tm.sec(8) - 4) < 1e-9 && Math.abs(tm.sec(16) - expected) < 1e-6, `tempo map: ritardando 120→60 bpm over 8 beats = ${(tm.sec(16) - 4).toFixed(3)} s`);
  const jump = new TempoMap(120, [{ beat: 4, bpm: 60 }]);
  check(Math.abs(jump.sec(8) - 6) < 1e-9, "tempo map: sudden change 120→60 bpm");

  const rms = (path, a, b) => {
    const buf = readFileSync(path);
    let ss = 0;
    for (let i = Math.floor(a * 44100); i < Math.floor(b * 44100); i++) ss += (buf.readInt16LE(44 + i * 4) / 32768) ** 2;
    return 10 * Math.log10(ss / ((b - a) * 44100) + 1e-20);
  };
  const cresc = renderMusicToFile(
    { bpm: 60, reverb: 0, normalize: false, tracks: [{ instrument: "string_section", dynamics: [{ beat: 0, level: "pp" }, { beat: 8, level: "ff" }], notes: [{ pitch: ["D4", "A4"], start_beat: 0, duration_beats: 8 }] }] },
    join(OUT, "cresc.wav"),
  );
  const early = rms(cresc.output_path, 1, 2);
  const late = rms(cresc.output_path, 6.5, 7.5);
  check(late - early > 6, `crescendo pp→ff: +${(late - early).toFixed(1)} dB`);

  const len = (art) => {
    const r = renderMusicToFile({ bpm: 60, reverb: 0, normalize: false, tracks: [{ instrument: "trumpet", notes: [{ pitch: "C5", start_beat: 0, duration_beats: 2, articulation: art }] }] }, join(OUT, `art_${art}.wav`));
    return rms(r.output_path, 1.3, 1.9);
  };
  const [stacc, normal] = [len("staccato"), len("normal")];
  check(normal - stacc > 30, `staccato note is silent where a normal note still sounds (${(normal - stacc).toFixed(0)} dB quieter)`);

  const roll = renderMusicToFile(
    { bpm: 60, reverb: 0, normalize: false, tracks: [{ instrument: "timpani", notes: [{ pitch: "D2", start_beat: 0, duration_beats: 3, articulation: "tremolo" }] }, { instrument: "drum_kit", notes: [{ pitch: "D2", start_beat: 0, duration_beats: 1, articulation: "tremolo" }] }] },
    join(OUT, "roll.wav"),
  );
  check(rms(roll.output_path, 2, 2.9) > -40 && roll.stats.clipped_samples === 0, "timpani roll sustains through the note, snare roll renders");

  const ov = renderMusicToFile(loadScoreFile(join(root, "examples", "epic_overture.json")), join(OUT, "epic_overture_check.wav"));
  check(ov.stats.duration_sec > 35 && ov.stats.duration_sec < 42, `epic_overture: ritardando stretches 12 bars to ${ov.stats.duration_sec}s`);
  check(rms(ov.output_path, 20, 27) - rms(ov.output_path, 0.5, 5) > 6, "epic_overture: tutti is ≥ 6 dB louder than the intro");
}

// ---- 4b2. MIDI export + notation ----
console.log("\nMIDI + notation");
{
  const { parseScore, scoreToMidi, scoreToAbc, writeMidiFile } = await import("../dist/engine/index.js");
  const abcjs = (await import("abcjs")).default;
  for (const f of examples) {
    const score = parseScore(loadScoreFile(join(root, "examples", f)));
    const { bytes, tracks, notes } = scoreToMidi(score);
    // walk every chunk: header, track lengths, balanced note on/off
    const b = Buffer.from(bytes);
    let o = 14;
    let ons = 0;
    let offs = 0;
    let ok = b.toString("latin1", 0, 4) === "MThd" && b.readUInt16BE(8) === 1 && b.readUInt16BE(10) === tracks;
    for (let t = 0; t < tracks && ok; t++) {
      ok = b.toString("latin1", o, o + 4) === "MTrk";
      const end = o + 8 + b.readUInt32BE(o + 4);
      o += 8;
      let run = 0;
      while (o < end) {
        while (b[o++] & 0x80);
        const st = b[o++];
        if (st === 0xff) {
          o++;
          let l = 0;
          let c;
          do {
            c = b[o++];
            l = (l << 7) | (c & 127);
          } while (c & 128);
          o += l;
        } else if ((st & 0xf0) === 0xc0) o++;
        else {
          if ((st & 0xf0) === 0x90 && b[o + 1] > 0) ons++;
          else if ((st & 0xf0) === 0x80) offs++;
          o += 2;
          run++;
        }
      }
      ok &&= o === end;
    }
    ok &&= o === b.length;
    check(ok && ons === notes && offs === notes, `${f}: MIDI type 1 · ${tracks} tracks · ${notes} notes, chunks well-formed, every note-on has a note-off`);
    const abc = scoreToAbc(score);
    const warn = abcjs.parseOnly(abc)[0].warnings ?? [];
    let partWarn = 0;
    score.tracks.forEach((_, i) => (partWarn += (abcjs.parseOnly(scoreToAbc(score, { tracks: [i], multiRest: true }))[0].warnings ?? []).length));
    check(warn.length === 0 && partWarn === 0, `${f}: full score + ${score.tracks.length} parts → ABC with 0 parser warnings`);
  }
  const m = writeMidiFile(loadScoreFile(join(root, "examples", "cozy_village.json")), join(OUT, "cozy_village.mid"));
  check(readFileSync(m.output_path).length === m.bytes, "writeMidiFile writes the .mid");
}

// ---- 4c. sound styles: chip / retro / model ----
console.log("\nsound styles");
{
  const song = (style, extra = {}) => ({
    bpm: 100,
    style,
    ...extra,
    tracks: [
      { instrument: "piano", notes: [{ pitch: ["C4", "E4", "G4"], start_beat: 0, duration_beats: 2 }, { pitch: "C5", start_beat: 2, duration_beats: 2 }] },
      { instrument: "violin", notes: [{ pitch: "E5", start_beat: 0, duration_beats: 4 }] },
      { instrument: "drum_kit", notes: [{ pitch: "C2", start_beat: 0 }, { pitch: "D2", start_beat: 1 }, { pitch: "F#2", start_beat: 1.5 }, { pitch: "C#3", start_beat: 2 }] },
    ],
  });
  const loud = {};
  const bytes = {};
  for (const st of ["chip", "retro", "model"]) {
    const r = renderMusicToFile(song(st, { normalize: false }), join(OUT, `style_${st}.wav`));
    const w = inspectWav(r.output_path);
    loud[st] = w.rmsDb;
    bytes[st] = readFileSync(r.output_path);
    check(w.rmsDb > -45 && w.clipped === 0 && r.warnings.length === 0, `${st}: renders cleanly (rms ${w.rmsDb.toFixed(1)} dBFS)`);
  }
  check(!bytes.chip.equals(bytes.retro) && !bytes.model.equals(bytes.retro) && !bytes.model.equals(bytes.chip), "the three styles produce different audio");
  const spread = Math.max(...Object.values(loud)) - Math.min(...Object.values(loud));
  check(spread < 4, `styles are loudness-matched (spread ${spread.toFixed(1)} dB)`);

  const a = readFileSync(renderMusicToFile(song("model"), join(OUT, "model_a.wav")).output_path);
  const b = readFileSync(renderMusicToFile(song("model"), join(OUT, "model_b.wav")).output_path);
  check(a.equals(b), "model style with humanize + hall reverb is deterministic");

  const mixed = renderMusicToFile(
    { bpm: 120, style: "real", tracks: [{ instrument: "lead_8bit", notes: [{ pitch: "C5", start_beat: 0 }] }, { instrument: "cello", style: "chip", notes: [{ pitch: "C3", start_beat: 0 }] }] },
    join(OUT, "mixed.wav"),
  );
  check(mixed.warnings.length === 1 && /"real" was removed/.test(mixed.warnings[0]) && mixed.stats.clipped_samples === 0, 'old style "real" renders as model with one warning; per-track style override works');

  for (const st of ["chip", "model"]) {
    const r = renderMusicToFile(loadScoreFile(join(root, "examples", "epic_overture.json")), join(OUT, `overture_${st}.wav`), { style: st });
    check(r.stats.clipped_samples === 0 && r.stats.rms_dbfs > -30, `epic_overture forced to ${st}: clean (rms ${r.stats.rms_dbfs} dBFS)`);
  }
}

// ---- 4c1. model style: techniques, add-ons, validation, speed ----
console.log("\nmodel style");
{
  const { MODELS } = await import("../dist/model/index.js");
  const { ARTICULATIONS } = await import("../dist/engine/types.js");
  const names = Object.keys(MODELS).sort();
  check(names.length >= 23 && !names.includes("choir"), `${names.length} instruments have a designed model (choir keeps its additive voice)`);
  // every model × every articulation inside a score
  const bad = [];
  for (const name of names) {
    // drum_kit and janggu map strokes to pitches, so they play mapped pitches instead of C4
    const strokes = { drum_kit: ["C2", "D2", "F#2", "C#3"], janggu: ["B1", "C2", "D2", "D#2", "E2", "C#2"], taiko: ["C1", "D#1", "C2", "E2", "C3"], tsuzumi: ["C3", "D3", "F3"], japanese_perc: ["C2", "C#2", "E2", "F2", "F#2", "G2", "C3"], drum_machine: ["C2", "D2", "F#2", "C#3", "G#3"], transition_fx: ["C2", "D2", "E2", "F2", "G2", "A2"] }[name];
    const notes = ARTICULATIONS.map((a, i) => ({ pitch: strokes ? strokes[i % strokes.length] : "C4", start_beat: i * 0.5, duration_beats: 0.5, velocity: 0.4 + (i % 3) * 0.25, articulation: a }));
    try {
      const r = renderMusicToFile({ bpm: 120, style: "model", tracks: [{ instrument: name, transpose: name === "contrabass" ? -12 : name === "bell" ? 24 : 0, notes }] }, join(OUT, `model_${name}.wav`));
      if (r.stats.clipped_samples || r.stats.rms_dbfs < -45) bad.push(`${name}: clipped ${r.stats.clipped_samples}, rms ${r.stats.rms_dbfs}`);
    } catch (e) {
      bad.push(`${name}: ${e.message}`);
    }
  }
  check(bad.length === 0, `every model plays all ${ARTICULATIONS.length} articulations${bad.length ? " — " + bad.slice(0, 3).join("; ") : ""}`);

  const tp = (addons, art) => ({ bpm: 100, style: "model", tracks: [{ instrument: "trumpet", notes: [{ pitch: "C5", start_beat: 0, duration_beats: 2, addons, articulation: art }] }] });
  const plain = readFileSync(renderMusicToFile(tp(), join(OUT, "model_tp_a.wav")).output_path);
  check(plain.equals(readFileSync(renderMusicToFile(tp(), join(OUT, "model_tp_b.wav")).output_path)), "model style is deterministic");
  const muted = readFileSync(renderMusicToFile(tp({ "mute.harmon": 1 }), join(OUT, "model_tp_harmon.wav")).output_path);
  check(!muted.equals(plain), "note add-on (mute.harmon) changes the sound");
  const err = (score) => {
    try {
      renderMusicToFile(score, join(OUT, "model_err.wav"));
      return "";
    } catch (e) {
      return e.message;
    }
  };
  check(/mute\.straight/.test(err(tp({ "mute.straight": 1, "mute.cup": 1 }))) , "two add-ons in one slot → error naming them");
  check(/unknown add-on "nope"/.test(err(tp({ nope: 1 }))), "unknown add-on → error listing known ids");
  check(/not available/.test(err({ bpm: 100, style: "model", tracks: [{ instrument: "violin", notes: [{ pitch: "C5", start_beat: 0, addons: { "mute.straight": 1 } }] }] })), "add-on for another family → error");
  check(/clashes/.test(err({ bpm: 100, style: "model", tracks: [{ instrument: "violin", notes: [{ pitch: "C5", start_beat: 0, articulation: "sul_ponticello", addons: { harmonics: 1 } }] }] })), "add-on clashing with the technique's choice → error");

  // speed: 20 tracks, 8 bars
  const inst = names.filter((n) => n !== "drum_kit");
  const tracks = Array.from({ length: 20 }, (_, i) => {
    const name = inst[i % inst.length];
    const notes = [];
    for (let b = 0; b < 32; b++) notes.push({ pitch: 48 + ((i * 7 + b * 5) % 24), start_beat: b, duration_beats: 1, velocity: 0.7 });
    return { instrument: name, volume: 0.4, notes };
  });
  const t0 = Date.now();
  const big = renderMusicToFile({ bpm: 120, style: "model", tracks }, join(OUT, "model_20tracks.wav"));
  const secs = (Date.now() - t0) / 1000;
  check(big.stats.clipped_samples === 0 && secs < big.stats.duration_sec, `20-track model render: ${secs.toFixed(1)} s for ${big.stats.duration_sec} s of audio (faster than real time), limiter ${big.stats.limiter_max_reduction_db} dB`);
}

// ---- 4c2. expression: dynamic timbre, vibrato, glide, pitch bend ----
console.log("\nexpression");
{
  const { INSTRUMENTS, parseScore } = await import("../dist/engine/index.js");
  const { renderScore } = await import("../dist/engine/renderer.js");
  const { mulberry32 } = await import("../dist/engine/oscillators.js");
  const { mag, pitch, centsOf, riseTime, mono, db } = await import("./lib/measure.mjs");
  const sr = 44100;
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const noVib = { depth: 0, rate: 5, delay: 0, amp: 0 };

  const r = (v) => v.toFixed(1);

  // messa di voce: brightness follows the track dynamics inside one note
  {
    const sc = parseScore({ bpm: 60, style: "model", humanize: 0, reverb: 0, normalize: false, tracks: [{ instrument: "flute", vibrato: "none",
      dynamics: [{ beat: 0, level: "pp" }, { beat: 3, level: "ff" }, { beat: 6, level: "pp" }], notes: [{ pitch: "D5", start_beat: 0, duration_beats: 6 }] }] });
    const res = renderScore(sc);
    const x = res.channels[0];
    const bright = (t) => {
      const s = Math.round(t * sr), f = pitch(x, sr, s, hz(74), 4096);
      return db(Math.hypot(...[4, 5, 6, 7, 8].map((n) => mag(x, sr, s, 8192, f * n))), mag(x, sr, s, 8192, f));
    };
    const [a, b, c] = [0.6, 3, 5.4].map(bright);
    check(b > a + 10 && b > c + 10 && res.warnings.length === 0, `messa di voce pp→ff→pp: harmonics 4–8 at ${r(a)} → ${r(b)} → ${r(c)} dB`);
  }

  // glide (portamento) and pitch bend
  {
    const sc = parseScore({ bpm: 60, style: "model", humanize: 0, reverb: 0, normalize: false, tracks: [{ instrument: "violin", vibrato: "none", notes: [
      { pitch: "D5", start_beat: 0, duration_beats: 1 },
      { pitch: "A5", start_beat: 1, duration_beats: 2, glide_beats: 0.5 },
    ] }] });
    const x = renderScore(sc).channels[0];
    const at = (t, guess = 78) => centsOf(pitch(x, sr, Math.round(t * sr), hz(guess), 2048), hz(81));
    // the player holds the old pitch, then shifts in the last ≤ 0.12 s of the glide
    const hold = at(1.2, 74), mid = at(1.42), end = at(2.2, 81);
    check(hold < -600 && mid > -650 && mid < -50 && Math.abs(end) < 10, `violin glide D5→A5 over 0.5 beat: ${r(hold)} c at 0.2 s in (held), ${r(mid)} c at 0.42 s (sliding), ${r(end)} c after`);
  }
  for (const inst of ["violin", "piano"]) {
    const sc = parseScore({ bpm: 60, style: "model", humanize: 0, reverb: 0, normalize: false, tracks: [{ instrument: inst, vibrato: "none", notes: [
      { pitch: "A4", start_beat: 0, duration_beats: 2, pitch_bend: [{ t: 0, cents: 0 }, { t: 0.25, cents: 0 }, { t: 0.75, cents: 200 }, { t: 1, cents: 200 }] },
    ] }] });
    const res = renderScore(sc);
    const x = res.channels[0];
    const a = centsOf(pitch(x, sr, Math.round(0.25 * sr), 440, 2048), 440);
    const b = centsOf(pitch(x, sr, Math.round(1.65 * sr), 494, 2048), 440);
    check(Math.abs(a) < 12 && Math.abs(b - 200) < 15 && res.warnings.length === 0, `pitch_bend on ${inst}${inst === "piano" ? " (resampled)" : ""}: ${r(a)} c → ${r(b)} c (target 0 → 200)`);
  }

  // the listening demo: every section, clean
  const demo = renderMusicToFile(loadScoreFile(join(root, "examples", "flute_expression_demo.json")), join(OUT, "flute_expression_demo.wav"));
  check(demo.warnings.length === 0 && demo.stats.clipped_samples === 0 && demo.stats.limiter_max_reduction_db < 6,
    `flute_expression_demo.wav: ${demo.stats.duration_sec}s, warnings ${demo.warnings.length}, clipped ${demo.stats.clipped_samples}, limiter ${demo.stats.limiter_max_reduction_db} dB`);
}

// ---- 4c3. score features: glissando, tonguing, swing, sidechain ducking, filter automation ----
console.log("\nscore features");
{
  const { parseScore } = await import("../dist/engine/index.js");
  const { renderScore, glissRun, TempoMap } = await import("../dist/engine/renderer.js");
  const sr = 44100;
  const render = (sc) => renderScore(parseScore({ bpm: 60, humanize: 0, reverb: 0, normalize: false, ...sc }));
  /** onsets: 4 ms frames of the first difference (strikes), a frame ≥ 4 dB above the quietest of the previous 20 ms */
  const onsets = (x, t0, t1) => {
    const w = Math.round(0.004 * sr), a = Math.round(t0 * sr), b = Math.round(t1 * sr), e = [];
    for (let i = a; i + w <= b; i += w) { let q = 0; for (let j = i; j < i + w; j++) q += (x[j] - x[j - 1]) ** 2; e.push(10 * Math.log10(q / w + 1e-20)); }
    let n = 0, last = -1e9;
    for (let k = 5; k < e.length; k++) if (e[k] - Math.min(...e.slice(k - 5, k)) >= 4 && k - last > 6) { n++; last = k; }
    return n;
  };
  const rmsDb = (x, t0, t1) => { const a = Math.round(t0 * sr), b = Math.round(t1 * sr); let q = 0; for (let i = a; i < b; i++) q += x[i] * x[i]; return 10 * Math.log10(q / Math.max(1, b - a) + 1e-20); };

  // glissando: a glide on a fixed-pitch instrument is a run of re-struck white keys, then the note
  {
    const run = glissRun(60, 72, 1, 0.5, 2, new TempoMap(60));
    check(run.steps.map((x) => x.midi).join() === "62,64,65,67,69,71" && Math.abs(run.shift - 0.5) < 1e-9 && run.steps.every((x, i) => i === 0 || x.start - run.steps[i - 1].start >= 1 / 24 - 1e-9),
      `glissRun C4→C5 in 0.5 s: ${run.steps.map((x) => x.midi).join(" ")}, note struck ${run.shift} beat later`);
    const down = glissRun(72, 48, 0, 0.25, 1, new TempoMap(60));
    check(down.steps.length === 6 && down.steps[0].midi < 72 && down.steps.at(-1).midi > 48, `glissRun C5→C3 in 0.25 s: thinned to ${down.steps.length} steps (24/s cap)`);
    for (const inst of ["piano", "harp"]) {
      const mk = (glide) => render({ style: "model", tracks: [{ instrument: inst, notes: [{ pitch: "C4", start_beat: 0 }, { pitch: "C5", start_beat: 1, duration_beats: 2, ...(glide ? { glide_beats: 0.5 } : {}) }] }] });
      const g = mk(true), p = mk(false);
      const a = onsets(g.channels[0], 0.9, 1.7), b = onsets(p.channels[0], 0.9, 1.7);
      check(a >= 5 && b <= 2 && g.warnings.length === 0, `${inst} glide C4→C5: ${a} onsets in the glide (plain note: ${b})`);
    }
  }

  // tonguing: a tongued note stops the one before it (a dip at the boundary); a slurred run has none
  {
    const dip = (x, bounds, step) => {
      const w = Math.round(0.003 * sr), v = [];
      for (const t of bounds) {
        const ref = Math.sqrt(10 ** (rmsDb(x, t - step * 0.7, t - step * 0.3) / 10) * 10 ** (rmsDb(x, t + step * 0.3, t + step * 0.7) / 10));
        let mn = Infinity;
        for (let q = Math.round((t - 0.04) * sr); q < Math.round((t + 0.04) * sr); q += w) mn = Math.min(mn, rmsDb(x, q / sr, (q + w) / sr));
        v.push(mn - 10 * Math.log10(ref + 1e-20));
      }
      return v.reduce((a, b) => a + b, 0) / v.length;
    };
    // the clarinet's altissimo sounds the written note, not its octave (D6 used to beep on D7)
    const beeps = [["D6", 86], ["E6", 88], ["F6", 89], ["G6", 91]].filter(([pitch, midi]) => {
      const x = render({ style: "model", seating: "none", tracks: [{ instrument: "clarinet", notes: [{ pitch, start_beat: 0, duration_beats: 0.9, velocity: 0.44 }] }] }).channels[0];
      const level = (f) => {
        let best = 0;
        for (let c = -30; c <= 30; c += 10) {
          let re = 0, im = 0;
          for (let i = 0; i < 11025; i++) {
            const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 11025), ph = (2 * Math.PI * f * 2 ** (c / 1200) * i) / sr;
            re += x[17640 + i] * w * Math.cos(ph);
            im += x[17640 + i] * w * Math.sin(ph);
          }
          best = Math.max(best, Math.hypot(re, im));
        }
        return best;
      };
      const f = 440 * 2 ** ((midi - 69) / 12);
      return level(f) < 0.9 * level(2 * f);
    });
    check(beeps.length === 0, `clarinet D6–G6 sound the note, not its octave${beeps.length ? `: ${beeps.map((b) => b[0])}` : ""}`);
    for (const [inst, run, want] of [["flute", ["D5", "E5", "F#5", "G5", "A5", "B5", "C#6", "D6"], -12], ["clarinet", ["G4", "A4", "B4", "C5", "D5", "E5", "F#5", "G5"], -20], ["trumpet", ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"], -10]]) {
      const step = 0.25;
      const mk = (slur) => render({ style: "model", seating: "none", tracks: [{ instrument: inst, notes: run.map((p, i) => ({ pitch: p, start_beat: 0.5 + i * step, duration_beats: step, velocity: 0.75, ...(slur && i ? { articulation: "legato" } : {}) })) }] });
      const bounds = run.slice(1).map((_, i) => 0.5 + (i + 1) * step);
      const t = dip(mk(false).channels[0], bounds, step), l = dip(mk(true).channels[0], bounds, step);
      check(t < want && l > -11, `${inst} tongued run dips ${t.toFixed(1)} dB at the note boundaries (slurred ${l.toFixed(1)} dB)`);
    }
  }

  // swing: the off-beat eighth moves to the swing position, on-beats stay; MIDI export moves it too
  {
    const { swingWarp } = await import("../dist/engine/swing.js");
    const { scoreToMidi } = await import("../dist/engine/index.js");
    const w = swingWarp(2 / 3, 0.5);
    check(w(0) === 0 && Math.abs(w(0.5) - 2 / 3) < 1e-9 && Math.abs(w(1) - 1) < 1e-9 && Math.abs(w(1.75) - (1 + 2 / 3 + 1 / 6)) < 1e-9 && swingWarp(undefined)(0.5) === 0.5, "swingWarp: off-beat 0.5 → 0.667, on-beats fixed, straight without swing");
    const sc = (swing) => ({ style: "chip", swing, tracks: [{ instrument: "lead_8bit", notes: [0, 0.5, 1, 1.5].map((b) => ({ pitch: "A4", start_beat: b, duration_beats: 0.2 })) }] });
    const first = (x, t0) => { for (let i = Math.round(t0 * sr); i < x.length; i++) if (Math.abs(x[i]) > 0.02) return i / sr; return NaN; };
    const st = render(sc(undefined)).channels[0], sw = render(sc(2 / 3));
    const a = first(st, 0.35), b = first(sw.channels[0], 0.35), c = first(sw.channels[0], 0.9);
    check(Math.abs(a - 0.5) < 0.01 && Math.abs(b - 2 / 3) < 0.01 && Math.abs(c - 1) < 0.01 && sw.warnings.length === 0, `swing 0.67 at 60 bpm: off-beat note at ${b.toFixed(3)} s (straight ${a.toFixed(3)} s), next on-beat at ${c.toFixed(3)} s`);
    const mid = scoreToMidi(parseScore({ bpm: 60, ...sc(2 / 3) })), mst = scoreToMidi(parseScore({ bpm: 60, ...sc(undefined) }));
    check(mid.notes === 4 && !Buffer.from(mid.bytes).equals(Buffer.from(mst.bytes)), "swung score exports to MIDI with moved notes");
    check(/swing/.test(JSON.stringify((() => { try { parseScore({ bpm: 60, swing: 0.9, tracks: sc().tracks }); return ""; } catch (e) { return String(e.message); } })())), "swing outside 0.5–0.75 → readable error");
  }

  // sidechain ducking: the pad drops on each kick (C2) of a silent drum track, not on the hats, and recovers
  {
    const sc = (duck) => ({ style: "retro", tracks: [
      { name: "drums", instrument: "drum_kit", volume: 0, notes: [0, 1, 2, 3].flatMap((b) => [{ pitch: "C2", start_beat: b }, { pitch: "F#2", start_beat: b + 0.5, duration_beats: 0.25 }]) },
      { instrument: "pad_strings", notes: [{ pitch: ["C4", "E4", "G4"], start_beat: 0, duration_beats: 4.5 }], ...(duck ? { duck } : {}) }] });
    const plain = render(sc()).channels[0], ducked = render(sc({ source: "drums", pitch: "C2", amount_db: 8 })).channels[0];
    const at = (x, t) => rmsDb(x, t, t + 0.03);
    const dHit = at(ducked, 2.005) - at(plain, 2.005), dHat = at(ducked, 2.5) - at(plain, 2.5), dLate = at(ducked, 2.4) - at(plain, 2.4);
    check(dHit < -6.5 && dHit > -9 && Math.abs(dHat) < 0.5 && Math.abs(dLate) < 0.5, `duck by the kick, 8 dB: ${dHit.toFixed(1)} dB on the kick, ${dLate.toFixed(1)} dB 0.4 s later, ${dHat.toFixed(1)} dB on a hat`);
    const err = (() => { try { parseScore({ bpm: 60, ...sc({ source: "nope" }) }); return ""; } catch (e) { return e.message; } })();
    check(/duck\.source: no track named "nope"/.test(err) && /"drums"/.test(err), "duck source that isn't a track → readable error listing the names");
  }

  // filter automation: a low-pass sweep from closed to open on a held synth chord
  {
    const sc = (filter) => ({ style: "retro", tracks: [{ instrument: "synth_brass", notes: [{ pitch: ["C3", "G3", "E4"], start_beat: 0, duration_beats: 4 }], ...(filter ? { filter } : {}) }] });
    // brightness: energy of the first difference (≈ the band above ~2 kHz) relative to the whole, dB
    const bright = (x, t) => { const a = Math.round(t * sr), b = a + Math.round(0.2 * sr); let d = 0, e = 0; for (let i = a; i < b; i++) { d += (x[i] - x[i - 1]) ** 2; e += x[i] * x[i]; } return 10 * Math.log10(d / e); };
    const open = render(sc()).channels[0], swept = render(sc([{ beat: 0.5, cutoff: 0.3 }, { beat: 3.5, cutoff_hz: 20000 }]));
    const x = swept.channels[0];
    const early = bright(x, 0.5) - bright(open, 0.5), late = bright(x, 3.6) - bright(open, 3.6);
    check(early < -10 && Math.abs(late) < 1.5 && swept.warnings.length === 0, `filter sweep 0.3 (160 Hz) → 20 kHz: high band ${early.toFixed(1)} dB at the start, ${late.toFixed(1)} dB once open`);
    const err = (() => { try { parseScore({ bpm: 60, ...sc([{ beat: 0 }]) }); return ""; } catch (e) { return e.message; } })();
    check(/cutoff/.test(err), "filter point without a cutoff → readable error");
  }
}

// ---- 4d. every instrument × style (registry contract) ----
// Runs on whatever is registered, so a new instrument or style is covered
// automatically: each voice must render finite, non-silent buffers of a
// plausible length at the bottom, middle and top of its range, and at full
// velocity sit in the mix without clipping or leaning on the limiter.
// (Raw voice scale is free: the renderer loudness-matches styles.)
console.log("\ninstrument × style");
{
  const { INSTRUMENTS, INSTRUMENT_NAMES, STYLES, DRUM_MAP } = await import("../dist/engine/index.js");
  const { parsePitch } = await import("../dist/engine/pitch.js");
  const { renderScore } = await import("../dist/engine/renderer.js");
  const { GM_PROGRAM } = await import("../dist/engine/midi.js");
  const { PART_NAMES } = await import("../dist/engine/notation.js");
  const { parseScore } = await import("../dist/engine/index.js");
  const { mulberry32 } = await import("../dist/engine/oscillators.js");
  const sr = 44100;
  for (const key of INSTRUMENT_NAMES) {
    const def = INSTRUMENTS[key];
    const problems = [];
    if (def.name !== key) problems.push(`name "${def.name}" ≠ registry key`);
    if (typeof def.styles?.retro !== "function") problems.push("missing required retro style");
    for (const s of Object.keys(def.styles ?? {})) if (!STYLES.includes(s)) problems.push(`unknown style "${s}"`);
    const lo = parsePitch(def.range[0]), hi = parsePitch(def.range[1]);
    if (lo === null || hi === null || lo > hi) problems.push(`bad range ${def.range}`);
    if (key !== "drum_kit" && !Number.isInteger(GM_PROGRAM[key])) problems.push("no General MIDI program in midi.ts GM_PROGRAM");
    if (!PART_NAMES[key]) problems.push("no score part name in notation.ts PART_NAMES");
    const notes = key === "drum_kit" ? Object.keys(DRUM_MAP).map(Number) : [lo, Math.round((lo + hi) / 2), hi];
    const styles = STYLES.filter((s) => typeof def.styles?.[s] === "function");
    for (const st of styles) {
      for (const midi of notes) for (const vel of [0.3, 1]) for (const articulation of ["normal", "staccato", "tremolo"]) {
        const dur = 0.6;
        let y;
        try {
          y = def.styles[st]({ midi, freq: 440 * 2 ** ((midi - 69) / 12), dur, vel, sampleRate: sr, rng: mulberry32(midi), articulation });
        } catch (e) {
          problems.push(`${st} ${midi}: threw ${e.message}`);
          continue;
        }
        if (y === null) { if (key !== "drum_kit") problems.push(`${st} ${midi}: returned null`); continue; }
        const chans = Array.isArray(y) ? y : [y];
        let peak = 0, finite = true;
        for (const c of chans) for (const v of c) { if (!Number.isFinite(v)) finite = false; else if (Math.abs(v) > peak) peak = Math.abs(v); }
        const secs = chans[0].length / sr;
        const tag = `${st} midi ${midi} vel ${vel} ${articulation}`;
        if (!finite) problems.push(`${tag}: non-finite samples`);
        if (chans.some((c) => c.length !== chans[0].length)) problems.push(`${tag}: stereo channels differ in length`);
        if (peak < 1e-3) problems.push(`${tag}: silent (peak ${peak.toExponential(1)})`);
        if (peak > 50) problems.push(`${tag}: peak ${peak.toFixed(1)}, runaway level`);
        if (secs < 0.02 || secs > dur + 15) problems.push(`${tag}: length ${secs.toFixed(2)} s`);
      }
      const ff = key === "drum_kit"
        ? notes.map((m, i) => ({ pitch: m, start_beat: i * 0.25, duration_beats: 0.25, velocity: 1 }))
        // the voice's range covers all singers together; the mix is sung by the default one, inside her own range (A3–G5)
        : (key === "voice" ? [57, 68, 79] : notes).map((m, i) => ({ pitch: m, start_beat: i, duration_beats: 1, velocity: 1 }));
      const r = renderScore(parseScore({ bpm: 120, style: st, normalize: false, tracks: [{ instrument: key, notes: ff }] }));
      const s = r.stats;
      // drum_kit plays all 17 pieces at full velocity within 4 beats, and the measured toms and kick
      // ring for 1–2 s, so their tails pile up; allow it more limiting (still well under the 6 dB project limit)
      // the guitars at velocity 1 drive the upper strings into the frets (fret buzz, by design at the default setup), and
      // the collision's bright attack adds peak; allow the same 3 dB
      const maxLim = key === "drum_kit" || key.endsWith("guitar") ? 3 : 1;
      if (s.clipped_samples > 0 || s.limiter_max_reduction_db > maxLim || s.peak_dbfs < -40 || r.warnings.length)
        problems.push(`${st} ff in mix: peak ${s.peak_dbfs} dBFS, limiter ${s.limiter_max_reduction_db} dB, clipped ${s.clipped_samples}${r.warnings.length ? ", " + r.warnings[0] : ""}`);
    }
    check(problems.length === 0, `${key}: ${styles.join(", ")}${problems.length ? " — " + problems.slice(0, 3).join("; ") : ""}`);
  }
}

// ---- 4e. guides: every example renders cleanly ----
console.log("\nGuides");
{
  check(existsSync(join(root, "guides", "basics.md")), "guides/basics.md exists");
  for (const kind of ["instruments", "moods"]) {
    const dir = join(root, "guides", kind);
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".md")).sort() : [];
    if (kind === "instruments") check(INSTRUMENT_NAMES.every((n) => files.includes(`${n}.md`)), `every instrument has a guide (${files.length})`);
    for (const f of files) {
      const name = f.slice(0, -3);
      const label = kind === "moods" ? `mood ${name}` : `guide ${name}`;
      if (kind === "instruments") check(INSTRUMENT_NAMES.includes(name), `${label}: names a real instrument`);
      const md = readFileSync(join(dir, f), "utf8");
      const blocks = [...md.matchAll(/```json\n([\s\S]*?)\n```/g)].map((m) => m[1]);
      check(blocks.length >= 1, `${label}: has a json example`);
      blocks.forEach((b, i) => {
        const score = JSON.parse(b);
        if (kind === "instruments") check(score.tracks.some((t) => t.instrument === name), `${label} example ${i + 1}: plays ${name}`);
        const r = renderMusicToFile(score, join(OUT, `guide_${kind}_${name}_${i + 1}.wav`));
        check(r.warnings.length === 0 && r.stats.clipped_samples === 0 && r.stats.limiter_max_reduction_db < 6,
          `${label} example ${i + 1}: no warnings, 0 clipped, limiter ${r.stats.limiter_max_reduction_db} dB`);
      });
    }
  }
}

{
  const { getGuides, availableGuides } = await import("../dist/guides.js");
  const got = getGuides({ instruments: ["Female Voice", "no_such"], mood: "Hip-Hop", basics: false });
  check(got.guides.map((g) => g.name).join() === "voice,hiphop" && got.missing.join() === "no_such", "guide lookup accepts loose names, reports unknown ones");
  const skill = readFileSync(join(root, "SKILL.md"), "utf8");
  const unlisted = availableGuides().moods.filter((m) => !skill.includes("`" + m + "`"));
  check(unlisted.length === 0, `SKILL.md lists every mood guide${unlisted.length ? " — missing " + unlisted.join(", ") : ""}`);
}

// ---- 5. MCP stdio round-trip ----
console.log("\nMCP server (stdio)");
{
  const transport = new StdioClientTransport({ command: process.execPath, args: [join(root, "dist", "mcp.js")], stderr: "ignore" });
  const client = new Client({ name: "verify", version: "0.0.0" });
  await client.connect(transport);
  const { tools } = await client.listTools();
  const names = tools.map((t) => t.name).sort();
  check(JSON.stringify(names) === JSON.stringify(["check_score", "edit_score", "generate_sfx", "get_guide", "list_instruments", "render_music"]), `tools: ${names.join(", ")}`);

  check(/get_guide/.test(client.getInstructions() ?? ""), "server instructions point agents to get_guide");
  check((client.getInstructions() ?? "").startsWith("NEVER use the instrument `voice` unless"), "server instructions start with the rule for the beta voice");
  const guide = await client.callTool({ name: "get_guide", arguments: { instruments: ["flute", "nope"] } });
  const g = JSON.parse(guide.content[0].text);
  check(g.guides.length === 2 && g.guides[0].kind === "basics" && /^# flute/.test(g.guides[1].text) && g.missing[0] === "nope" && g.available.instruments.includes("gayageum"),
    "get_guide → basics + flute guide, unknown name in missing, available list");

  const list = await client.callTool({ name: "list_instruments", arguments: {} });
  const catalog = JSON.parse(list.content[0].text);
  check(catalog.instruments.length === INSTRUMENT_COUNT && catalog.drum_map.length > 5, `list_instruments → ${catalog.instruments.length} instruments, ${catalog.drum_map.length} drum sounds`);

  const sfx = await client.callTool({ name: "generate_sfx", arguments: { preset: "coin", seed: 1, output_path: join(OUT, "mcp_coin.wav") } });
  check(!sfx.isError, "generate_sfx succeeded");
  assertWav(join(OUT, "mcp_coin.wav"), { channels: 1, minSeconds: 0.1 });

  const music = await client.callTool({
    name: "render_music",
    arguments: {
      output_path: join(OUT, "mcp_song.wav"),
      score: {
        bpm: 110,
        tracks: [
          { instrument: "lead_8bit", notes: [{ pitch: "C5", start_beat: 0, duration_beats: 1 }, { pitch: "E5", start_beat: 1 }, { pitch: "G5", start_beat: 2, duration_beats: 2 }] },
          { instrument: "drum_kit", repeat: { times: 2, every_beats: 2 }, notes: [{ pitch: "C2", start_beat: 0 }, { pitch: "D2", start_beat: 1 }] },
        ],
      },
    },
  });
  check(!music.isError && JSON.parse(music.content[0].text).audio_check.tracks.length === 2, "render_music (inline score) succeeded, with audio_check");
  check(/No suspects/.test(JSON.parse(music.content[0].text).score_check?.note), "render_music returns score_check");
  assertWav(join(OUT, "mcp_song.wav"), { channels: 2, minSeconds: 2 });

  const checked = await client.callTool({ name: "check_score", arguments: { score: { bpm: 100, tracks: [{ instrument: "flute", notes: [{ pitch: "C5", start_beat: 4, bar: 1 }] }] }, section_bars: 4 } });
  check(!checked.isError && JSON.parse(checked.content[0].text).suspects.bar_tag_mismatches.total === 1, "check_score (inline score) succeeded and sees the bar tags");
  const noticeOf = async (instrument) => JSON.parse((await client.callTool({ name: "check_score", arguments: { score: { bpm: 100, tracks: [{ instrument, notes: [{ pitch: "A4", start_beat: 1 }] }] } } })).content[0].text).voice_notice;
  check(/^STOP/.test(await noticeOf("voice")) && (await noticeOf("choir")) === undefined, "a score with the beta voice gets a notice, others don't");
  check((await client.callTool({ name: "check_score", arguments: {} })).isError === true, "check_score without a score → isError");

  const viaPath = await client.callTool({ name: "render_music", arguments: { score_path: join(root, "examples", "cozy_village.json"), output_path: join(OUT, "mcp_village.wav") } });
  check(!viaPath.isError, "render_music (score_path) succeeded");

  const bad = await client.callTool({ name: "render_music", arguments: { output_path: join(OUT, "x.wav") } });
  check(bad.isError === true, "render_music without a score → isError");

  const styled = await client.callTool({ name: "render_music", arguments: { score_path: join(root, "examples", "cozy_village.json"), output_path: join(OUT, "mcp_village_chip.wav"), style: "chip" } });
  check(!styled.isError && !readFileSync(join(OUT, "mcp_village_chip.wav")).equals(readFileSync(join(OUT, "mcp_village.wav"))), "render_music `style` argument re-renders the same score as chip");
  await client.close();
}

console.log(failures ? `\n✖ ${failures} check(s) failed` : "\n✔ all checks passed");
process.exit(failures ? 1 : 0);
