#!/usr/bin/env node
/**
 * End-to-end verification (run `npm test`):
 *  1. renders both example scores + every SFX preset
 *  2. parses each .wav: valid RIFF/WAVE/fmt/data, 44.1 kHz, 16-bit PCM
 *  3. asserts non-silent output and zero clipped samples
 *  4. asserts deterministic output and readable validation errors
 *  5. drives the real MCP server over stdio with the official client
 */
import { readFileSync, readdirSync, rmSync } from "node:fs";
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
    const strokes = { drum_kit: ["C2", "D2", "F#2", "C#3"], janggu: ["B1", "C2", "D2", "D#2", "E2", "C#2"] }[name];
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
        : notes.map((m, i) => ({ pitch: m, start_beat: i, duration_beats: 1, velocity: 1 }));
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

// ---- 5. MCP stdio round-trip ----
console.log("\nMCP server (stdio)");
{
  const transport = new StdioClientTransport({ command: process.execPath, args: [join(root, "dist", "mcp.js")], stderr: "ignore" });
  const client = new Client({ name: "verify", version: "0.0.0" });
  await client.connect(transport);
  const { tools } = await client.listTools();
  const names = tools.map((t) => t.name).sort();
  check(JSON.stringify(names) === JSON.stringify(["generate_sfx", "list_instruments", "render_music"]), `tools: ${names.join(", ")}`);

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
  check(!music.isError, "render_music (inline score) succeeded");
  assertWav(join(OUT, "mcp_song.wav"), { channels: 2, minSeconds: 2 });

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
