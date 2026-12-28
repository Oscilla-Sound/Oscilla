#!/usr/bin/env node
/**
 * Does every note of every instrument sound as written? Each pitch in an instrument's range is played alone in the model
 * style, from soft to loud, and looked at:
 *   octave / twelfth  the overtone is far louder than the note itself, unlike on the notes around it: a sudden beep
 *   pitch             more than 30 cents away
 *   quiet, late       far weaker or slower to speak than the notes around it
 *   noise             little of the sound belongs to the note
 * Then the reeds (clarinet, oboe, taepyeongso), each note 120 times as different performances: none may crack (jump to an
 * overtone). It is rare, so one try per note does not show it.
 * Notes listed in KNOWN are reported, not failed: they wait for a decision by ear. About a minute on six processes (never more
 * than a third of the cores).
 *      node scripts/test-notes.mjs                 every instrument
 *      node scripts/test-notes.mjs clarinet oboe   only these
 */
import { fork } from "node:child_process";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
process.env.OSCILLA_CACHE = "off";
const { INSTRUMENT_NAMES, INSTRUMENTS, parseScore, renderScore, SAMPLE_RATE: sr } = await import("../dist/engine/index.js");
const { FFT } = await import("../dist/engine/convolver.js");
const { midiToName, parsePitch } = await import("../dist/engine/pitch.js");

const VEL = [0.2, 0.44, 0.7, 1];
const N = 8192;
/** strokes, effects, no model of its own, or vowels (a formant may stand on an overtone) */
const SKIP = new Set(["drum_kit", "drum_machine", "janggu", "taiko", "tsuzumi", "japanese_perc", "transition_fx", "choir", "voice"]);
/** partials that are not whole multiples: only level and speed */
const INHARMONIC = new Set(["bell", "timpani", "xylophone"]);
/** found on 2026-12-28 */
const KNOWN = {
  // the instrument's body: a resonance on the octave beside a gap on the note (these bodies were approved by ear)
  string_section: ["A3", "D#6"],
  contrabass: ["F1", "A1"],
  piano: ["F#2", "A#2"],
  // the bottom of the bore: sharp at the softest breath only
  oboe: ["B3"],
  // the buzz (sawari) is part of the sound
  shamisen: ["C3", "C5", "D5"],
  // the moving filter fools a short look: 13 cents over 4 s
  wobble_bass: ["C1", "D1"],
};

const power = (db) => 10 ** (db / 10);
const db = (p) => 10 * Math.log10(p + 1e-30);
const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0;

function measure(instrument, midi, velocity) {
  const { channels: [x] } = renderScore(parseScore({ bpm: 60, style: "model", reverb: 0, humanize: 0, seating: "none", normalize: false, tracks: [{ instrument, notes: [{ pitch: midiToName(midi), start_beat: 0.1, duration_beats: 0.6, velocity, vibrato: "none" }] }] }));
  const f = 440 * 2 ** ((midi - 69) / 12), W = Math.round(0.01 * sr), env = [];
  for (let i = 0; i + W < x.length; i += W) {
    let e = 0;
    for (let j = i; j < i + W; j++) e += x[j] * x[j];
    env.push(e / W);
  }
  const peak = Math.max(...env), re = new Float64Array(N), im = new Float64Array(N), from = Math.round(0.3 * sr), bin = sr / N;
  for (let i = 0; i < N; i++) re[i] = (x[from + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  new FFT(N).run(re, im, false);
  const P = Array.from({ length: N / 2 }, (_, k) => re[k] ** 2 + im[k] ** 2);
  const total = P.reduce((s, p, k) => (k < 4 ? s : s + p), 1e-30);
  const h = [], at = [];
  for (let k = 1; k <= 12 && f * k < 15000; k++) {
    const w = Math.max(12, f * k * 0.03);
    let sum = 0, top = Math.max(1, Math.ceil((f * k - w) / bin));
    for (let b = top; b <= (f * k + w) / bin; b++) { sum += P[b]; if (P[b] > P[top]) top = b; }
    h.push(sum / total);
    at.push(top);
  }
  if (!Number.isFinite(peak) || !Number.isFinite(total)) throw new Error(`${instrument} ${midiToName(midi)}: no numbers to judge`);
  const best = h.slice(0, 6).reduce((m, v, i, a) => (v > a[m] ? i : m), 0), b = at[best];
  const [p, q, r] = [P[b - 1], P[b], P[b + 1]].map((v) => Math.log(v + 1e-30)), d = p - 2 * q + r;
  const hz = ((b + (d ? (0.5 * (p - r)) / d : 0)) * bin) / (best + 1), g = (i) => h[i] ?? 0;
  return {
    instrument, midi, velocity,
    level: db(peak),
    onset: env.findIndex((e) => e > peak / 4) * 10 - 100,
    cents: 1200 * Math.log2(hz / f),
    octave: db((g(1) + g(3) + g(5) + 1e-9) / (g(0) + g(2) + g(4) + 1e-9)),
    second: db((g(1) + 1e-9) / (g(0) + 1e-9)),
    twelfth: db((g(2) + g(5) + 1e-9) / (g(0) + g(1) + g(3) + g(4) + 1e-9)),
    own: db(h.reduce((s, v) => s + v, 0)),
  };
}

/** reeds: the notes with no register hole open, or a weak one, may crack (sounding midi, low to high) */
const REEDS = { clarinet: [50, 69], oboe: [58, 77], taepyeongso: [60, 81] };

/** how many of 120 performances of a note jump to an overtone: far more of it than the same note usually has */
function cracks(instrument, midi) {
  const f = 440 * 2 ** ((midi - 69) / 12), from = Math.round(0.14 * sr), n = Math.round(0.2 * sr);
  let bad = 0;
  for (const velocity of [0.35, 0.6, 0.85]) {
    const tone = [];
    for (let seed = 1; seed <= 8; seed++) {
      const { channels: [x] } = renderScore(parseScore({ bpm: 60, style: "model", reverb: 0, humanize: 0.3, seating: "none", normalize: false, seed, tracks: [{ instrument, notes: Array.from({ length: 5 }, (_, i) => ({ pitch: midiToName(midi), start_beat: 0.1 + 0.8 * i, duration_beats: 0.4, velocity, vibrato: "none" })) }] }));
      for (let i = 0; i < 5; i++) {
        const level = (k) => {
          let re = 0, im = 0;
          for (let j = 0; j < n; j++) {
            const v = x[Math.round((0.1 + 0.8 * i) * sr) + from + j] * (0.5 - 0.5 * Math.cos((2 * Math.PI * j) / n)), w = (2 * Math.PI * f * k * j) / sr;
            re += v * Math.cos(w);
            im += v * Math.sin(w);
          }
          return db(re * re + im * im);
        };
        tone.push(level(1) - Math.max(level(2), level(3), level(4), level(5)));
      }
    }
    const usual = median(tone);
    bad += tone.filter((t) => t < -8 && t < usual - 12).length;
  }
  return bad;
}

function judge(all) {
  const key = (r, d = 0) => `${r.instrument}|${r.midi + d}|${r.velocity}`;
  const by = new Map(all.map((r) => [key(r), r])), found = new Map();
  for (const r of all) {
    const near = [-4, -3, -2, -1, 1, 2, 3, 4].map((d) => by.get(key(r, d))).filter(Boolean);
    const usual = (k) => median(near.map((x) => x[k])), out = [];
    if (r.level < -75 || r.level < usual("level") - 12) out.push(`quiet, ${Math.round(usual("level") - r.level)} dB under its neighbours`);
    if (r.onset > 250 && r.onset > usual("onset") + 200) out.push(`late, ${r.onset} ms`);
    if (!INHARMONIC.has(r.instrument)) {
      if (r.octave > 9 && r.octave > usual("octave") + 6) out.push(`octave, +${Math.round(r.octave)} dB`);
      else if (r.midi >= 72 && r.second > 9 && r.second > usual("second") + 8) out.push(`octave, second partial +${Math.round(r.second)} dB`); // high notes: a beep, even with other partials around
      if (r.twelfth > 10 && r.twelfth > usual("twelfth") + 6) out.push(`twelfth, +${Math.round(r.twelfth)} dB`);
      if (Math.abs(r.cents) > 30) out.push(`pitch, ${Math.round(r.cents)} cents`);
      if (r.own < -4 && r.own < usual("own") - 2) out.push(`noise, ${Math.round(r.own)} dB`);
    }
    if (!out.length) continue;
    const k = `${r.instrument} ${midiToName(r.midi)}`;
    found.set(k, [...(found.get(k) ?? []), `at velocity ${r.velocity}: ${out.join("; ")}`]);
  }
  return found;
}

if (process.send) {
  process.on("message", (job) => (!job ? process.exit(0) : process.send(job[0] === "cracks" ? [{ instrument: job[1], midi: job[2], cracks: cracks(job[1], job[2]) }] : VEL.map((v) => measure(...job, v)))));
  process.send([]);
} else {
  const only = process.argv.slice(2);
  for (const n of only) if (!INSTRUMENT_NAMES.includes(n)) { console.error(`unknown instrument "${n}"`); process.exit(1); }
  const jobs = [], all = [], t0 = Date.now();
  for (const name of INSTRUMENT_NAMES) {
    if (SKIP.has(name) || (only.length && !only.includes(name))) continue;
    const [lo, hi] = INSTRUMENTS[name].range.map(parsePitch);
    for (let m = lo; m <= hi; m++) jobs.push([name, m]);
  }
  for (const [name, [lo, hi]] of Object.entries(REEDS)) if (!only.length || only.includes(name)) for (let m = lo; m <= hi; m++) jobs.push(["cracks", name, m]);
  const workers = Math.max(1, Math.min(6, Math.floor(availableParallelism() / 3)));
  const codes = await Promise.all(Array.from({ length: workers }, () => new Promise((done) => {
    const w = fork(fileURLToPath(import.meta.url));
    w.on("message", (r) => { all.push(...r); w.send(jobs.shift() ?? null); });
    w.on("exit", done);
  })));
  const tried = all.filter((r) => "cracks" in r), notes = all.filter((r) => !("cracks" in r));
  const found = judge(notes), known = [], fresh = [];
  for (const r of tried) if (r.cracks) fresh.push([`${r.instrument} ${midiToName(r.midi)}`, [`cracks to an overtone ${r.cracks} times in 120`]]);
  for (const [k, v] of found) (KNOWN[k.split(" ")[0]]?.includes(k.split(" ")[1]) ? known : fresh).push([k, v]);
  console.log(`${notes.length} notes${tried.length ? ` and ${tried.length * 120} repeats` : ""} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (known.length) console.log(`known, waiting for a decision by ear: ${known.map(([k]) => k).join(", ")}`);
  for (const [k, v] of fresh) console.log(`✖ ${k}: ${v.join(" | ")}`);
  const ok = !fresh.length && codes.every((c) => c === 0);
  console.log(ok ? "✔ notes: every note sounds as written" : `✖ notes: ${fresh.length} to look at`);
  process.exit(ok ? 0 : 1);
}
