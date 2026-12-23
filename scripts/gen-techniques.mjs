// Technique tour scores: one score per instrument, every technique it knows, one labelled section at a time.
//   node scripts/gen-techniques.mjs            → examples/techniques/<instrument>.json + <instrument>.cues.txt
// Render one:  node dist/cli.js render examples/techniques/violin.json -o out/techniques/violin.wav
// bpm 60, so a beat is a second and the cue times are the section start times in the score (humanize moves notes a few ms).
// Not included: choir (on hold).
import fs from "node:fs";
import path from "node:path";
import { INSTRUMENTS } from "../dist/engine/index.js";

const OUT = "examples/techniques";
const BPM = 60;
const N = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const nm = (m) => N[m % 12] + (Math.floor(m / 12) - 1);
const toMidi = (p) => {
  const m = p.match(/^([A-G])([#b]?)(-?\d+)$/);
  return N.indexOf(m[1]) + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + 12 * (+m[3] + 1);
};
const r3 = (x) => Math.round(x * 1000) / 1000;
const P = (p) => (Array.isArray(p) ? p.map(P) : typeof p === "number" ? nm(p) : p);
/** a note at relative beat b */
const n = (p, b, d, v = 0.75, x = {}) => ({ pitch: P(p), start_beat: r3(b), duration_beats: r3(d), velocity: v, ...x });
const S = (label, notes, o = {}) => ({ label, notes, ...o });
const seq = (pitches, step, d, v, x) => pitches.map((p, i) => n(p, i * step, d ?? step, typeof v === "function" ? v(i) : v ?? 0.75, typeof x === "function" ? x(i) : x));

const MAJ = [0, 2, 4, 5, 7, 9, 11, 12];
/** the little tune every melodic instrument plays first */
const TUNE = [[0, 0.5, 0], [0.5, 0.5, 2], [1, 0.5, 4], [1.5, 0.5, 5], [2, 1, 7], [3, 0.5, 9], [3.5, 0.5, 7], [4, 1, 5], [5, 0.5, 4], [5.5, 0.5, 2], [6, 2, 0]];
const tune = (t, v = 0.72, x = () => ({})) => TUNE.map(([b, d, s], i) => n(t + s, b, d, v + (i === 4 ? 0.08 : 0), x(i)));
// the voice tour is sung by the default singer (clear_female), not over the whole range of all singers
const rangeOf = (inst) => (inst === "voice" ? ["A3", "G5"] : INSTRUMENTS[inst].range).map(toMidi);
/** a tonic with this pitch class near 35% up the range */
function tonicOf(inst, pc = 2, at = 0.35) {
  const [lo, hi] = rangeOf(inst);
  const want = lo + at * (hi - lo);
  let best = lo;
  for (let m = lo; m <= hi; m++) if (m % 12 === pc && Math.abs(m - want) < Math.abs(best - want)) best = m;
  return best;
}
/** major-triad notes from the bottom of the range to the top */
function rangeSweep(inst, pc = 2) {
  const [lo, hi] = rangeOf(inst);
  const out = [];
  for (let m = lo; m <= hi; m++) if ([0, 4, 7].includes((m - pc + 120) % 12)) out.push(m);
  return S(`Range: lowest → highest (${nm(out[0])}–${nm(out[out.length - 1])})`, out.map((m, i) => n(m, i * 0.5, i === out.length - 1 ? 2 : 0.5, 0.72)));
}

// ---- shared section sets ---------------------------------------------------
function core(t, { legato = true, slur = "legato" } = {}) {
  return [
    S("Phrase (normal)", tune(t)),
    ...(legato ? [S(`Legato (${slur})`, tune(t, 0.72, (i) => (i ? { articulation: "legato" } : {})))] : []),
    S("Staccato", seq([0, 2, 4, 5, 7, 5, 4, 2, 0].map((s) => t + s), 0.5, 0.5, 0.75, { articulation: "staccato" })),
    S("Accent", seq([0, 4, 7, 12].map((s) => t + s), 1, 1, 0.75, { articulation: "accent" })),
    S("Marcato", seq([12, 7, 4, 0].map((s) => t + s), 1, 1, 0.75, { articulation: "marcato" })),
    S("Velocity pp → ff (same note)", seq([0.2, 0.35, 0.5, 0.65, 0.8, 0.95].map(() => t + 7), 1, 0.9, (i) => [0.2, 0.35, 0.5, 0.65, 0.8, 0.95][i])),
  ];
}
const sustained = (t) => [
  S("Crescendo pp → ff on one note (dynamics)", [n(t + 4, 0, 4, 0.75)], { dyn: [[0, "pp"], [4, "ff"]] }),
  S("Messa di voce pp → ff → pp", [n(t + 7, 0, 6, 0.75)], { dyn: [[0, "pp"], [3, "ff"], [6, "pp"]] }),
];
const vibratos = (t) => [
  S('Vibrato "none" (straight tone)', [n(t + 5, 0, 3, 0.72, { vibrato: "none" })]),
  S("Vibrato: the instrument's own", [n(t + 5, 0, 3, 0.72)]),
  S('Vibrato "expressive"', [n(t + 5, 0, 3, 0.75, { vibrato: "expressive" })]),
];
const tremTrill = (t, { trill = true } = {}) => [
  S("Tremolo", [n(t + 4, 0, 3, 0.72, { articulation: "tremolo" })]),
  ...(trill ? [S("Trill (whole tone above)", [n(t + 2, 0, 3, 0.72, { articulation: "trill" })])] : []),
];
const run = (t, step = 0.125, label = "Fast run (sixteenths at 120 bpm)") => {
  const up = [...MAJ, 14, 16].map((s) => t + s);
  const ps = [...up, ...up.slice(0, -1).reverse()];
  return S(label, ps.map((m, i) => n(m, i * step, i === ps.length - 1 ? 1.5 : step, 0.7 + (i % 4 === 0 ? 0.08 : 0))));
};
const slides = (t) => [
  S("Glide (portamento between notes)", [n(t, 0, 1.5, 0.72), n(t + 7, 1.5, 1.5, 0.75, { glide_beats: 0.5 }), n(t + 4, 3, 1.5, 0.72, { glide_beats: 0.5 }), n(t, 4.5, 2, 0.7, { glide_beats: 1 })]),
  S("Pitch bend: scoop up into the note, then fall off", [
    n(t + 4, 0, 2, 0.75, { pitch_bend: [{ t: 0, cents: -200 }, { t: 0.25, cents: 0 }] }),
    n(t + 7, 2.5, 2, 0.75, { pitch_bend: [{ t: 0, cents: 0 }, { t: 0.55, cents: 0 }, { t: 1, cents: -400 }] }),
  ]),
];

// ---- per instrument ----------------------------------------------------------
const melodic = (inst, extra = [], o = {}) => {
  const t = o.t ?? tonicOf(inst);
  return [
    ...core(t, o),
    ...(o.sustain === false ? [] : sustained(t)),
    ...(o.vib === false ? [] : vibratos(t)),
    ...tremTrill(t, o),
    run(t),
    ...(o.slide ? slides(t) : []),
    ...extra(t),
    rangeSweep(inst),
  ];
};
const winds = (inst) => melodic(inst, (t) => [S("Flutter-tongue", [n(t + 4, 0, 3, 0.8, { articulation: "flutter" })])]);
const brass = (inst, mutes, o = {}) =>
  melodic(inst, (t) => [
    S("Flutter-tongue", [n(t + 4, 0, 3, 0.8, { articulation: "flutter" })]),
    S("Loud attacks (brass bite): fanfare at ff", seq([0, 0, 0, 4, 7].map((s) => t + s), 0.5, 0.45, 0.95, (i) => (i === 4 ? { duration_beats: 2 } : {}))),
    ...mutes.map(([id, label]) => S(label, tune(t, 0.72, () => ({ addons: { [id]: 1 } })))),
  ], o);
const bowed = (inst, o = {}) =>
  melodic(inst, (t) => [
    S("Pizzicato (plucked)", seq([0, 4, 7, 12, 7, 4, 0].map((s) => t + s), 0.5, 0.5, 0.75, { articulation: "pizzicato" })),
    S("Col legno (struck with the bow stick)", seq([0, 0, 7, 7, 4, 4, 0].map((s) => t + s), 0.5, 0.5, 0.8, { articulation: "col_legno" })),
    S("Sul ponticello (near the bridge, glassy)", [n(t + 4, 0, 3, 0.7, { articulation: "sul_ponticello" })]),
    S("Sul ponticello tremolo", [n(t + 4, 0, 3, 0.7, { articulation: "sul_ponticello", addons: { tremolo: 1 } })]),
    S("Harmonics (flageolet)", [n(t + 12, 0, 1.5, 0.7, { articulation: "harmonics" }), n(t + 19, 1.5, 2, 0.7, { articulation: "harmonics" })]),
    S("Con sordino (mute.string)", tune(t, 0.72, () => ({ addons: { "mute.string": 1 } }))),
    S("Rough, scratchy bow (bowed.jitter)", [n(t + 4, 0, 3, 0.85, { addons: { "bowed.jitter": 1 } })]),
    ...(o.chords ? [S("Chords", [n([t, t + 4, t + 7], 0, 2, 0.7), n([t - 3, t + 2, t + 5, t + 9], 2, 2, 0.7), n([t - 5, t + 2, t + 7, t + 11], 4, 3, 0.72)])] : []),
  ], { slide: true, ...o });
// sound-design add-ons of the synth voices: each on the same short phrase, so they can be compared
const synthDesign = (t) => [
  S("Filter pluck (synth.filter: low cutoff, short decay)", seq([0, 7, 12, 7, 0, 7, 12, 19].map((s) => t + s), 0.5, 0.45, 0.85, { addons: { "synth.filter": 1 } })),
  S("Detuned unison (synth.unison)", [n(t, 0, 2, 0.75, { addons: { "synth.unison": 1 } }), n(t + 7, 2, 3, 0.75, { addons: { "synth.unison": 1 } })]),
  S("FM brightness (synth.fm)", seq([0, 4, 7, 12].map((s) => t + s), 1, 0.9, 0.85, { addons: { "synth.fm": 1 } })),
  S("Slow amp envelope (synth.adsr)", [n(t, 0, 3, 0.75, { addons: { "synth.adsr": 1 } })]),
];
const synth = (inst, o = {}) =>
  melodic(inst, (t) => [...(o.chords ? [S("Chords", [n([t, t + 4, t + 7], 0, 2, 0.72), n([t + 5, t + 9, t + 12], 2, 2, 0.72), n([t + 7, t + 11, t + 14], 4, 3, 0.75)])] : []), ...synthDesign(t)], { slide: true, ...o });
const keys = (inst, extra = () => [], o = {}) => {
  const t = o.t ?? tonicOf(inst, 0);
  return [
    ...core(t, { slur: "legato" }),
    S("Chords", [n([t, t + 4, t + 7], 0, 1.5, 0.7), n([t - 3, t, t + 4, t + 9], 1.5, 1.5, 0.7), n([t - 7, t + 2, t + 5, t + 9], 3, 1.5, 0.72), n([t - 5, t + 2, t + 7, t + 11], 4.5, 2.5, 0.75)]),
    S("Arpeggio", [0, 4, 7, 12, 16, 12, 7, 4].concat([-3, 4, 9, 12, 16, 12, 9, 4]).map((s, i) => n(t + s, i * 0.25, 0.25, 0.65 + (i % 4 === 0 ? 0.1 : 0))).concat([n([t, t + 4, t + 7, t + 12], 4, 2.5, 0.7)])),
    run(t),
    S("Tremolo (repeated strokes)", [n(t + 7, 0, 2.5, 0.65, { articulation: "tremolo" })]),
    ...extra(t),
    rangeSweep(inst, 0),
  ];
};

// guitars ---------------------------------------------------------------------
const G = { G: [43, 47, 50, 55, 59, 67], C: [48, 52, 55, 60, 64], D: [50, 57, 62, 66], Em: [40, 47, 52, 55, 59, 64] };
/** a hand strum: one note per string, 25 ms apart; up-strums high → low and softer */
const strum = (ch, b, d, v = 0.75, up = false, x = {}) => (up ? [...ch].reverse() : ch).map((m, i) => n(m, b + i * 0.025, d - i * 0.025, up ? v * 0.8 : v, x));
const strums = (x = {}) => [...strum(G.G, 0, 1, 0.8, false, x), ...strum(G.C, 1, 1, 0.8, false, x), ...strum(G.D, 2, 1, 0.8, false, x), ...strum(G.G, 3, 2, 0.85, false, x)];
const pattern = () => {
  const out = [];
  // D D U U D U per 2 beats
  for (const [ch, b0] of [[G.Em, 0], [G.C, 2], [G.G, 4], [G.D, 6]])
    for (const [b, up] of [[0, false], [0.5, false], [0.75, true], [1.25, true], [1.5, false], [1.75, true]]) out.push(...strum(ch, b0 + b, 0.5, up ? 0.6 : 0.78, up));
  return out;
};
const pickArp = (x = {}) => {
  // thumb on the bass, fingers above (C, G, Am-ish shapes)
  const P = [[48, 60, 64, 55], [43, 59, 62, 55], [45, 60, 64, 57], [41, 57, 60, 53]];
  const out = [];
  P.forEach((c, k) => c.concat([c[1], c[2]]).concat(c.slice(1, 3)).forEach((m, i) => out.push(n(m, k * 2 + i * 0.25, 0.5, i ? 0.6 : 0.72, x))));
  return out;
};
const gtrCommon = (t, maxBend) => [
  S("Melody (single notes)", tune(t)),
  S("Hammer-on / pull-off (legato: no new pick stroke)", [n(t, 0, 0.5, 0.8), n(t + 2, 0.5, 0.5, 0.75, { articulation: "legato" }), n(t + 4, 1, 0.5, 0.75, { articulation: "legato" }), n(t + 2, 1.5, 0.5, 0.75, { articulation: "legato" }), n(t, 2, 1.5, 0.7, { articulation: "legato" })]),
  S("Slide: one fret, then a long fret slide", [n(t, 0, 1, 0.8), n(t + 1, 1, 1, 0.75, { glide_beats: 0.25, articulation: "legato" }), n(t + 7, 2, 2, 0.75, { glide_beats: 0.5, articulation: "legato" })]),
  S(`String bend up ${maxBend} cents and back`, [n(t + 7, 0, 3, 0.85, { pitch_bend: [{ t: 0, cents: 0 }, { t: 0.2, cents: maxBend }, { t: 0.7, cents: maxBend }, { t: 0.9, cents: 0 }] })]),
  S('Vibrato "expressive" (finger vibrato)', [n(t + 7, 0, 3, 0.8, { vibrato: "expressive" })]),
  S("Staccato (fretting hand damps)", seq([0, 0, 2, 4, 4, 2, 0].map((s) => t + s), 0.5, 0.5, 0.8, { articulation: "staccato" })),
  S("Choke (damped at note-off)", seq([0, 4, 7].map((s) => t + s), 1, 0.5, 0.85, { articulation: "choke" })),
  S("Tremolo picking", [n(t + 7, 0, 3, 0.75, { articulation: "tremolo" })]),
  S("Palm mute: off → half → full", [0, 0.5, 1].flatMap((w, k) => seq([t, t, t, t].map((m) => m - 12 >= 40 ? m - 12 : m), 0.5, 0.45, 0.85, w ? { addons: { "guitar.palm_mute": w } } : {}).map((x) => ({ ...x, start_beat: r3(x.start_beat + k * 2.5) })))),
  S("Velocity pp → ff (same note)", seq([0.2, 0.35, 0.5, 0.65, 0.8, 0.95].map(() => t + 4), 1, 0.9, (i) => [0.2, 0.35, 0.5, 0.65, 0.8, 0.95][i])),
  S("Accent", seq([0, 4, 7, 12].map((s) => t + s), 1, 1, 0.75, { articulation: "accent" })),
];
const harmonicsAt12 = (open) => S("Natural harmonics at the 12th fret", open.map((m, i) => n(m + 12, i * 0.75, 2, 0.75, { articulation: "harmonics" })));
const buzzDemo = (low) => S("Fret buzz: high action (0) vs low action (1), played hard", [0, 1].flatMap((w, k) => seq([low, low, low + 2, low], 0.5, 0.5, 0.95, { addons: { "guitar.buzz": w } }).map((x) => ({ ...x, start_beat: r3(x.start_beat + k * 2.5) }))));

function acoustic() {
  const t = 55;
  return [
    S("Down strums: G C D G", strums()),
    S("Strum pattern (down/up): Em C G D", pattern()),
    S("Chord as one note (all strings at once)", [n(G.G, 0, 2, 0.8), n(G.C, 2, 2, 0.8)]),
    S("Fingerpicking (guitar.pick 0: fingertip)", pickArp({ addons: { "guitar.pick": 0 } })),
    S("Same pattern with a hard pick (guitar.pick 1)", pickArp({ addons: { "guitar.pick": 1 } })),
    ...gtrCommon(t, 100),
    harmonicsAt12([40, 45, 50, 55, 59, 64]),
    buzzDemo(40),
    rangeSweep("acoustic_guitar", 7),
  ];
}
function electric() {
  const t = 57;
  const pc = (r) => [r, r + 7, r + 12]; // power chord
  const riff = (x) => [0, 0.5, 1, 1.5, 2, 2.25, 2.5, 3].map((b, i) => n(pc(i < 5 ? 40 : i < 7 ? 43 : 45), b, i === 7 ? 1 : 0.4, 0.85, x));
  return [
    S("Clean, neck pickup (guitar.pickup 0)", tune(t, 0.72, () => ({ addons: { "guitar.pickup": 0 } }))),
    S("Clean, bridge pickup (guitar.pickup 1)", tune(t, 0.72, () => ({ addons: { "guitar.pickup": 1 } }))),
    S("Fingers (guitar.pick 0) then a hard pick (guitar.pick 1)", [0, 1].flatMap((w, k) => tune(t, 0.72, () => ({ addons: { "guitar.pick": w } })).map((x) => ({ ...x, start_beat: r3(x.start_beat + k * 4.5) })))),
    S("Clean chords: G C D G", strums()),
    S("Power-chord riff, drive 0 → 0.5 → 1", [0, 0.5, 1].flatMap((w, k) => riff({ addons: { "guitar.drive": w } }).map((x) => ({ ...x, start_beat: r3(x.start_beat + k * 4.5) })))),
    S("Palm-muted chug riff, high gain", [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75].map((b) => n(pc(40), b, 0.22, 0.9, { addons: { "guitar.drive": 1, "guitar.palm_mute": 1 } })).concat([n(pc(43), 2, 0.5, 0.9, { addons: { "guitar.drive": 1 } }), n(pc(45), 2.5, 1.5, 0.95, { addons: { "guitar.drive": 1 } })])),
    S("Lead with drive: bend, vibrato", [n(t + 4, 0, 0.5, 0.85, { addons: { "guitar.drive": 0.8 } }), n(t + 7, 0.5, 2, 0.9, { addons: { "guitar.drive": 0.8 }, pitch_bend: [{ t: 0, cents: -200 }, { t: 0.2, cents: 0 }], vibrato: "expressive" })]),
    ...gtrCommon(t, 200),
    harmonicsAt12([40, 45, 50, 55, 59, 64]),
    buzzDemo(40),
    rangeSweep("electric_guitar", 9),
  ];
}
function bass() {
  const t = 33; // A1
  const groove = (x) => [[0, 0.75, 28], [1, 0.5, 28], [1.5, 0.5, 31], [2, 0.75, 33], [3, 0.5, 35], [3.5, 0.5, 26]].map(([b, d, m]) => n(m, b, d, 0.8, x));
  return [
    S("Fingers (default)", groove()),
    S("Picked (guitar.pick 1)", groove({ addons: { "guitar.pick": 1 } })),
    S("Neck pickup (0) vs bridge pickup (1)", [...groove({ addons: { "guitar.pickup": 0 } }), ...groove({ addons: { "guitar.pickup": 1 } }).map((x) => ({ ...x, start_beat: r3(x.start_beat + 4.5) }))]),
    S("Slap (bass.slap)", seq([28, 28, 31, 33], 0.5, 0.45, 0.95, { addons: { "bass.slap": 1 } })),
    S("Pop (bass.pop)", seq([40, 43, 45, 40], 0.5, 0.25, 0.9, { addons: { "bass.pop": 1 } })),
    S("Slap groove: thumb, ghost notes, pop, hammer-on", [
      n(28, 0, 0.45, 0.95, { addons: { "bass.slap": 1 } }), n(28, 0.5, 0.2, 0.35, { articulation: "staccato", addons: { "bass.slap": 0.3 } }), n(40, 0.75, 0.25, 0.85, { addons: { "bass.pop": 1 } }),
      n(28, 1, 0.45, 0.9, { addons: { "bass.slap": 1 } }), n(40, 1.5, 0.25, 0.85, { addons: { "bass.pop": 1 } }), n(38, 2, 0.25, 0.8, { addons: { "bass.slap": 1 } }), n(40, 2.25, 0.4, 0.75, { articulation: "legato" }),
      n(31, 3, 0.45, 0.9, { addons: { "bass.slap": 1 } }), n(43, 3.5, 0.25, 0.85, { addons: { "bass.pop": 1 } }), n(28, 4, 1, 0.95, { addons: { "bass.slap": 1 } }),
    ]),
    S("Drive (guitar.drive 0.7)", groove({ addons: { "guitar.drive": 0.7 } })),
    ...gtrCommon(t, 100).filter((s) => !/Tremolo picking|Melody/.test(s.label)),
    S("Melody line", tune(t)),
    harmonicsAt12([28, 33, 38, 43]),
    buzzDemo(28),
    rangeSweep("bass_guitar", 4),
  ];
}

// Korean ----------------------------------------------------------------------
const BEND = {
  chuseong: [{ t: 0, cents: 0 }, { t: 0.35, cents: 0 }, { t: 0.6, cents: 200 }, { t: 1, cents: 200 }],
  toeseong: [{ t: 0, cents: 200 }, { t: 0.3, cents: 200 }, { t: 0.55, cents: 0 }],
  kkeok: [{ t: 0, cents: 0 }, { t: 0.12, cents: 100 }, { t: 0.3, cents: 0 }],
};
const korean = (inst, open, t, x) => [
  S(`Open strings, low → high`, open.map((m, i) => n(m, i * 0.4, 1, 0.7))),
  S("Phrase (normal)", [[0, 1, 0], [1, 0.5, 2], [1.5, 0.5, 3], [2, 1.5, 4], [3.5, 0.5, 3], [4, 2, 2], [6, 2, 0]].map(([b, d, i]) => n(open[open.indexOf(t) + i] ?? t, b, d, 0.72))),
  S("Nonghyeon (농현) default: upward vibrato on a long note", [n(t, 0, 4, 0.75)]),
  S("Nonghyeon deep (korean.nonghyeon 0.8)", [n(t, 0, 4, 0.75, { addons: { "korean.nonghyeon": 0.8 } })]),
  S('No nonghyeon (vibrato "none")', [n(t, 0, 3, 0.75, { vibrato: "none" })]),
  S("Chuseong (추성): rise after the stroke", [n(t, 0, 3, 0.75, { pitch_bend: BEND.chuseong, vibrato: "none" })]),
  S("Toeseong (퇴성): pressed, then let go (falls)", [n(t, 0, 3, 0.75, { pitch_bend: BEND.toeseong, vibrato: "none" })]),
  S("Jeonseong (전성): quick tremble", [n(t, 0, 3, 0.75, { vibrato: { depth_cents: 30, rate_hz: 7, delay_sec: 0.1 } })]),
  S("Kkeongneun sori (꺾는 소리): flick up and back", [n(t, 0, 2, 0.75, { pitch_bend: BEND.kkeok, vibrato: "none" }), n(open[open.indexOf(t) + 1], 2, 2, 0.75, { pitch_bend: BEND.kkeok, vibrato: "none" })]),
  S("Slide between notes, no new stroke (glide + legato)", [n(t, 0, 1.5, 0.75), n(open[open.indexOf(t) + 1], 1.5, 2, 0.75, { glide_beats: 0.5, articulation: "legato" }), n(t, 3.5, 2, 0.7, { glide_beats: 0.5, articulation: "legato" })]),
  S("Staccato (hand damping)", seq(open.slice(open.indexOf(t), open.indexOf(t) + 4), 0.5, 0.5, 0.75, { articulation: "staccato" })),
  S("Choke (damped at note-off)", seq(open.slice(open.indexOf(t), open.indexOf(t) + 3), 1, 0.5, 0.8, { articulation: "choke" })),
  S("Accent", seq(open.slice(open.indexOf(t), open.indexOf(t) + 4), 1, 1, 0.75, { articulation: "accent" })),
  S("Tremolo (repeated strokes)", [n(t, 0, 3, 0.7, { articulation: "tremolo" })]),
  S("Velocity pp → ff (same string)", seq([0.2, 0.35, 0.5, 0.65, 0.8, 0.95].map(() => t), 1, 0.9, (i) => [0.2, 0.35, 0.5, 0.65, 0.8, 0.95][i], { vibrato: "none" })),
  ...x(t),
];
function gayageum() {
  const open = [45, 50, 52, 55, 57, 59, 62, 64, 67, 69, 71, 74]; // A2 D3 E3 G3 A3 B3 D4 E4 G4 A4 B4 D5
  return korean("gayageum", open, 57, (t) => [
    S("Pressed up a whole tone and shaken there (gayageum.press 1)", [n(t, 0, 4, 0.75, { addons: { "gayageum.press": 1 } })]),
    S("Pressed up a semitone, wide shake (gayageum.press 0.5 + korean.nonghyeon 1)", [n(59, 0, 4, 0.75, { addons: { "gayageum.press": 0.5, "korean.nonghyeon": 1 } })]),
    S("Pressed notes beside the bridge (not open strings): C4, F#4, C5", [n(60, 0, 1.5, 0.72), n(66, 1.5, 1.5, 0.72), n(72, 3, 2, 0.72)]),
    S("Fast run over the strings", open.slice(3).concat(open.slice(3, -1).reverse()).map((m, i, a) => n(m, i * 0.15, i === a.length - 1 ? 1.5 : 0.3, 0.68))),
    S("Range: open strings A2 → pressed F5", [45, 50, 57, 62, 69, 74, 77].map((m, i) => n(m, i * 0.5, i === 6 ? 2 : 0.5, 0.72))),
  ]);
}
function geomungo() {
  const open = [39, 41, 44, 46, 48, 51, 53, 56, 58, 60, 63]; // Eb pentatonic, Eb2 → Eb4
  return korean("geomungo", open, 51, (t) => [
    S("Down-stroke (the stick knocks the board), soft → hard", seq([0.3, 0.5, 0.7, 0.9].map(() => t), 1, 0.9, (i) => [0.3, 0.5, 0.7, 0.9][i])),
    S("Tteul (뜰): up-pluck, no knock (geomungo.stroke 1)", seq([t, t + 2, t + 5], 1, 1, 0.75, { addons: { "geomungo.stroke": 1 } })),
    S("Glancing stroke (geomungo.stroke 0.5)", seq([t, t + 2, t + 5], 1, 1, 0.75, { addons: { "geomungo.stroke": 0.5 } })),
    S("Jachul (자출): left-hand finger pluck, no stick", seq([t, t + 2, t + 5], 1, 1, 0.7, { addons: { "geomungo.jachul": 0.5 } })),
    S("Daejeom (대점): big stroke, loud knock (marcato)", [n(39, 0, 2, 0.95, { articulation: "marcato" }), n(46, 2, 2, 0.95, { articulation: "marcato" })]),
    S("One stroke across strings (geomungo.sweep), fast then slow", [n([39, 46, 51], 0, 2, 0.85, { addons: { "geomungo.sweep": 0.8 } }), n([39, 46, 51], 2.5, 2, 0.8, { addons: { "geomungo.sweep": 0.1 } })]),
    S("Upward sweep, no knock (geomungo.sweep + stroke 1)", [n([39, 46, 51], 0, 2.5, 0.8, { addons: { "geomungo.sweep": 0.6, "geomungo.stroke": 1 } })]),
    S("Range: Eb2 → Ab4", [39, 44, 51, 56, 63, 68].map((m, i) => n(m, i * 0.5, i === 5 ? 2 : 0.5, 0.75))),
  ]);
}

// Japanese --------------------------------------------------------------------
function koto() {
  const open = [50, 55, 57, 58, 62, 63, 67, 69, 70, 74, 75, 79, 81]; // D3 G3 A3 Bb3 D4 Eb4 G4 A4 Bb4 D5 Eb5 G5 A5 (hirajoshi)
  const t = 62;
  return [
    S("Open strings, low → high (hirajoshi)", open.map((m, i) => n(m, i * 0.4, 1, 0.7))),
    S("Phrase (normal)", [[0, 1, 69], [1, 1, 70], [2, 1.5, 74], [3.5, 0.5, 70], [4, 1, 69], [5, 0.5, 67], [5.5, 0.5, 63], [6, 2.5, 62]].map(([b, d, m]) => n(m, b, d, 0.72))),
    S("Sukui-zume (すくい爪): normal, scoop, normal, scoop (koto.sukui 1)", [0, 1, 2, 3, 4, 5].map((i) => n([69, 69, 70, 70, 74, 74][i], i * 0.35, i === 5 ? 1.5 : 0.35, 0.72, i % 2 ? { addons: { "koto.sukui": 1 } } : {}))),
    S("Hiki-iro (引き色): the pitch sinks and comes back (koto.hikiiro 1)", [n(69, 0, 2, 0.75, { addons: { "koto.hikiiro": 1 } }), n(t, 2, 2, 0.75, { addons: { "koto.hikiiro": 1 } })]),
    S("Tsuki-iro (突き色): the pitch jumps up and back (koto.tsukiiro 1)", [n(69, 0, 2, 0.75, { addons: { "koto.tsukiiro": 1 } }), n(t, 2, 2, 0.75, { addons: { "koto.tsukiiro": 1 } })]),
    S("Ato-oshi (後押し): pressed up after the pluck", [n(67, 0, 3, 0.75, { pitch_bend: [{ t: 0, cents: 0 }, { t: 0.04, cents: 0 }, { t: 0.12, cents: 200 }, { t: 1, cents: 200 }], vibrato: "none" })]),
    S("Yuri-iro (揺り色): left-hand vibrato", [n(t, 0, 3, 0.75, { vibrato: { depth_cents: 45, rate_hz: 5, delay_sec: 0.05 } })]),
    S("Pressed notes (oshide 押し手): C4, F4, C5", [n(60, 0, 1.5, 0.72), n(65, 1.5, 1.5, 0.72), n(72, 3, 2, 0.72)]),
    S("Awase-zume (合せ爪): octaves together", [[62, 74], [57, 69], [55, 67]].map((p, i) => n(p, i, i === 2 ? 2 : 1, 0.72))),
    S("Glissando down and up", open.slice(1).reverse().concat(open.slice(2)).map((m, i, a) => n(m, i * 0.09, i === a.length - 1 ? 2 : 0.6, 0.5 + 0.01 * i))),
    S("Tremolo", [n(69, 0, 3, 0.7, { articulation: "tremolo" })]),
    S("Staccato (hand damping)", seq([62, 63, 67, 69], 0.5, 0.5, 0.75, { articulation: "staccato" })),
    S("Velocity pp → ff (same string)", seq([0.2, 0.35, 0.5, 0.65, 0.8, 0.95].map(() => t), 1, 0.9, (i) => [0.2, 0.35, 0.5, 0.65, 0.8, 0.95][i])),
    S("Range: D3 → pressed C6", [50, 57, 62, 69, 74, 81, 84].map((m, i) => n(m, i * 0.5, i === 6 ? 2 : 0.5, 0.72))),
  ];
}

function shamisen() {
  const A = (o) => ({ addons: Object.fromEntries(Object.entries(o).map(([k, v]) => [`shamisen.${k}`, v])) });
  return [
    S("Open strings (honchoshi C3 F3 C4): string 1 buzzes on its ridge", [n(48, 0, 1.5, 0.75), n(53, 1.5, 1.5, 0.75), n(60, 3, 2, 0.75)]),
    S("Sawari on string 1: none, half, default, closest (shamisen.sawari 0, 0.5, absent, 1)", [A({ sawari: 0 }), A({ sawari: 0.5 }), {}, A({ sawari: 1 })].map((x, i) => n(48, i * 1.5, 1.5, 0.75, x))),
    S("Sympathy: C5 G4 answered by string 1, then the same without sawari", [n(72, 0, 1, 0.75), n(67, 1, 1.5, 0.75), n(72, 2.5, 1, 0.75, A({ sawari: 0 })), n(67, 3.5, 1.5, 0.75, A({ sawari: 0 }))]),
    S("Phrase (normal)", [[0, 0.5, 60], [0.5, 0.5, 63], [1, 1, 65], [2, 0.5, 67], [2.5, 0.5, 65], [3, 0.5, 63], [3.5, 0.5, 60], [4, 2, 58]].map(([b, d, m]) => n(m, b, d, 0.72))),
    S("Sukui (スクイ): down, up, down, up (shamisen.sukui 1)", [60, 60, 63, 63, 65, 65].map((m, i) => n(m, i * 0.25, i === 5 ? 1.5 : 0.25, 0.75, i % 2 ? A({ sukui: 1 }) : {}))),
    S("Tsugaru stroke: normal, then shamisen.tataki 0.5, 1", [n(60, 0, 1, 0.8), n(60, 1, 1, 0.8, A({ tataki: 0.5 })), n(60, 2, 1.5, 0.8, A({ tataki: 1 }))]),
    S("Hajiki (ハジキ): left-hand pluck on the falling note", [n(67, 0, 0.4, 0.8), n(65, 0.4, 0.4, 0.8, A({ hajiki: 0.8 })), n(63, 0.8, 0.4, 0.8), n(60, 1.2, 1.2, 0.8, A({ hajiki: 0.8 }))]),
    S("Uchi (ウチ): left-hand hammer on the rising note", [n(60, 0, 0.4, 0.8), n(63, 0.4, 0.4, 0.8, A({ uchi: 0.8 })), n(65, 0.8, 0.4, 0.8), n(67, 1.2, 1.2, 0.8, A({ uchi: 0.8 }))]),
    S("Suri (スリ): slide up into the note (shamisen.suri 0.5, 1)", [n(65, 0, 1.2, 0.8, A({ suri: 0.5 })), n(67, 1.2, 2, 0.8, A({ suri: 1 }))]),
    S("Slide between two notes (glide_beats, legato)", [n(63, 0, 0.6, 0.8), n(67, 0.6, 1.5, 0.8, { articulation: "legato", glide_beats: 0.3 })]),
    S("Keshi (消し): stopped by hand (shamisen.keshi 1, 0.5, 0)", [1, 0.5, 0].map((k, i) => n(60, i * 0.8, 0.8, 0.8, A({ keshi: k })))),
    S("Yuri (ユリ): left-hand vibrato (shamisen.yuri 0.5, 1)", [n(67, 0, 1.5, 0.8, A({ yuri: 0.5 })), n(67, 1.5, 2, 0.8, A({ yuri: 1 }))]),
    S("Legato (uchi)", [60, 62, 63, 65].map((m, i) => n(m, i * 0.4, i === 3 ? 1.5 : 0.4, 0.8, i ? { articulation: "legato" } : {}))),
    S("Tremolo (down and up strokes)", [n(65, 0, 2.5, 0.7, { articulation: "tremolo" })]),
    S("Staccato", seq([60, 63, 65, 67], 0.4, 0.2, 0.75, { articulation: "staccato" })),
    S("Harmonics", seq([72, 79], 1, 1, 0.75, { articulation: "harmonics" })),
    S("Tuned up a whole tone: D minor (shamisen.root 0.2)", [n(50, 0, 1, 0.75, A({ root: 0.2 })), n(69, 1, 1, 0.75, A({ root: 0.2 })), n(74, 2, 2, 0.75, A({ root: 0.2 }))]),
    S("Velocity pp → ff (same string)", seq([0.2, 0.35, 0.5, 0.65, 0.8, 0.95].map(() => 60), 1, 0.9, (i) => [0.2, 0.35, 0.5, 0.65, 0.8, 0.95][i])),
    S("Range: C3 → C6", [48, 53, 60, 65, 72, 79, 84].map((m, i) => n(m, i * 0.5, i === 6 ? 1.5 : 0.5, 0.75))),
  ];
}

function shakuhachi() {
  const a = (id, w = 1) => ({ addons: { [`shaku.${id}`]: w } });
  const still = (id, w = 1) => ({ addons: { [`shaku.${id}`]: w, "shaku.yuri": 0 } });
  return [
    S("Open notes D F G A C D (full)", seq([62, 65, 67, 69, 72, 74], 1, 1, 0.7)),
    S("In-between notes, half-holed and meri (veiled): Eb E F# G# Bb B", seq([63, 64, 66, 68, 70, 71], 1, 1, 0.7)),
    S("Phrase (own tune, D minyo scale)", [[0, 2, 69], [2, 1, 72], [3, 1, 74], [4, 1.5, 72], [5.5, 0.5, 69], [6, 2, 67], [8, 1, 65], [9, 3, 62]].map(([b, d, m]) => n(m, b, d, 0.68, b && b !== 6 ? { articulation: "legato" } : {}))),
    S("Velocity pp → ff (same note)", seq([0.2, 0.35, 0.5, 0.65, 0.8, 0.95].map(() => 69), 1.2, 1.1, (i) => [0.2, 0.35, 0.5, 0.65, 0.8, 0.95][i])),
    S("Swell pp → ff → pp", [n(67, 0, 6, 0.75)], { dyn: [[0, "pp"], [3, "ff"], [6, "pp"]] }),
    S("Yuri (ユリ): none, default, full (shaku.yuri 0 / absent / 1)", [n(69, 0, 3, 0.7, a("yuri", 0)), n(69, 3.5, 3, 0.7), n(69, 7, 3, 0.7, a("yuri"))]),
    S("Meri (メリ): open, chu-meri (0.5), o-meri (1)", [n(69, 0, 2, 0.7, a("yuri", 0)), n(69, 2, 2, 0.7, still("meri", 0.5)), n(69, 4, 2, 0.7, still("meri"))]),
    S("Kari (カリ): normal, then kari (1)", [n(67, 0, 2, 0.7, a("yuri", 0)), n(67, 2, 2, 0.7, still("kari"))]),
    S("Nayashi (ナヤシ): rises into the note (shaku.nayashi 1)", [n(69, 0, 3, 0.72, a("nayashi")), n(74, 3.5, 3, 0.72, a("nayashi"))]),
    S("Suri (スリ): slides with glide_beats", [n(67, 0, 1.5, 0.7), n(69, 1.5, 1.5, 0.72, { glide_beats: 0.5 }), n(72, 3, 2, 0.75, { glide_beats: 0.5 }), n(69, 5, 2, 0.7, { glide_beats: 0.8 })]),
    S("Fall at the end of the note (pitch_bend −200)", [n(69, 0, 3, 0.72, { vibrato: "none", pitch_bend: [{ t: 0, cents: 0 }, { t: 0.5, cents: 0 }, { t: 1, cents: -200 }] })]),
    S("Muraiki (ムライキ): explosive breath, 0.5 then 1", [n(62, 0, 3, 0.85, a("muraiki", 0.5)), n(69, 3.5, 3.5, 0.9, a("muraiki"))]),
    S("Komibuki (コミ吹き): breath pulses", [n(67, 0, 4, 0.7, still("komibuki"))]),
    S("Korokoro (コロコロ): rolling fingers", [n(69, 0, 3, 0.7, still("korokoro")), n(79, 3.5, 3, 0.7, still("korokoro"))]),
    S("Atari (アタリ): repeated notes, by breath then by finger", [0, 1, 2, 3, 4, 5, 6, 7].map((i) => n(69, i * 0.5, i % 4 === 3 ? 0.5 : 0.5, 0.7, i < 4 ? {} : a("atari")))),
    S("Tamane (玉音): flutter", [n(69, 0, 3, 0.75, { articulation: "flutter" })]),
    S("Trill (whole tone above) and tremolo (breath)", [n(67, 0, 2.5, 0.7, { articulation: "trill" }), n(67, 3, 2.5, 0.7, { articulation: "tremolo" })]),
    S("Staccato, accent, marcato", [...seq([62, 65, 67, 69], 0.5, 0.5, 0.75, { articulation: "staccato" }), n(72, 2.5, 1, 0.75, { articulation: "accent" }), n(74, 3.5, 1.5, 0.8, { articulation: "marcato" })]),
    S("Range: D4 → F6", [62, 67, 72, 74, 79, 84, 86, 89].map((m, i) => n(m, i * 0.75, i === 7 ? 2 : 0.75, 0.7))),
  ];
}

// percussion ------------------------------------------------------------------
const hits = (p, vels, step = 0.6, x = {}) => vels.map((v, i) => n(p, i * step, 0.4, v, x));
const ramp = [0.3, 0.5, 0.7, 0.95];
function drums() {
  const g = (x) => x; // readability
  const rock = [];
  for (let bar = 0; bar < 2; bar++) {
    const o = bar * 4;
    for (let i = 0; i < 8; i++) rock.push(n("F#2", o + i * 0.5, 0.4, i % 2 ? 0.55 : 0.75));
    rock.push(n("C2", o, 0.4, 0.9), n("C2", o + 2.5, 0.4, 0.75), n("C2", o + 2, 0.4, 0.85), n("D2", o + 1, 0.4, 0.9), n("D2", o + 3, 0.4, 0.9));
  }
  rock.push(n("C#3", 8, 2, 0.9), n("C2", 8, 0.4, 0.95));
  const ghost = [];
  for (let bar = 0; bar < 2; bar++) {
    const o = bar * 4;
    for (let i = 0; i < 16; i++) ghost.push(n(i % 4 === 2 ? "A#2" : "F#2", o + i * 0.25, 0.2, i % 2 ? 0.4 : 0.6));
    ghost.push(n("C2", o, 0.4, 0.9), n("C2", o + 1.75, 0.4, 0.7), n("D2", o + 2, 0.4, 0.95));
    [0.75, 1.25, 2.75, 3.5].forEach((b) => ghost.push(n("D2", o + b, 0.2, 0.25)));
  }
  return [
    S("Kick: soft → hard", hits("C2", ramp)),
    S("Kick muted with a pillow (kick.mute 1)", hits("C2", ramp, 0.6, { addons: { "kick.mute": 1 } })),
    S("Snare: soft → hard", hits("D2", ramp)),
    S("Snare wires off (snare.off 1)", hits("D2", ramp, 0.6, { addons: { "snare.off": 1 } })),
    S("Rimshot / side stick (C#2)", hits("C#2", ramp)),
    S("Clap (D#2)", hits("D#2", [0.6, 0.8, 0.95])),
    S("Press stroke (snare.buzz)", hits("D2", [0.5, 0.7, 0.9], 0.8, { addons: { "snare.buzz": 1 } })),
    S("Buzz roll (tremolo + snare.buzz), crescendo", [n("D2", 0, 3, 0.75, { articulation: "tremolo", addons: { "snare.buzz": 1 } })], { dyn: [[0, "pp"], [3, "ff"]] }),
    S("Single-stroke roll (tremolo), crescendo", [n("D2", 0, 3, 0.75, { articulation: "tremolo" })], { dyn: [[0, "pp"], [3, "ff"]] }),
    S("Flam (drum.flam)", hits("D2", [0.8, 0.8, 0.9], 0.8, { addons: { "drum.flam": 0.6 } })),
    S("Drag (drum.drag)", hits("D2", [0.8, 0.8, 0.9], 0.8, { addons: { "drum.drag": 0.6 } })),
    S("Hi-hat closed (F#2), eighths with accents", seq(Array(8).fill("F#2"), 0.5, 0.4, (i) => (i % 2 ? 0.5 : 0.8))),
    S("Pedal hi-hat (G#2)", seq(Array(4).fill("G#2"), 0.5, 0.4, 0.75)),
    S("Open hi-hat (A#2)", hits("A#2", [0.6, 0.85], 1.2)),
    S("Hi-hat openness 0 → 0.25 → 0.5 → 0.75 → 1 (hat.open)", [0, 0.25, 0.5, 0.75, 1].map((w, i) => n("F#2", i * 0.8, 0.6, 0.75, { addons: { "hat.open": w } }))),
    S("Toms low → high (F2 G2 A2 B2 C3 D3)", ["F2", "G2", "A2", "B2", "C3", "D3"].map((p, i) => n(p, i * 0.5, 0.45, 0.8))),
    S("Tom fill high → low", ["D3", "D3", "C3", "C3", "A2", "A2", "G2", "F2"].map((p, i) => n(p, i * 0.25, 0.25, 0.7 + (i % 2) * 0.1)).concat([n("C2", 2, 0.4, 0.95), n("C#3", 2, 2, 0.9)])),
    S("Tom flams", ["C3", "A2", "F2"].map((p, i) => n(p, i * 0.6, 0.45, 0.85, { addons: { "drum.flam": 0.6 } }))),
    S("Crash (C#3)", [n("C#3", 0, 3, 0.9)]),
    S("Crash choke (choke)", [n("C#3", 0, 0.5, 0.95, { articulation: "choke" }), n("C#3", 1, 0.25, 0.95, { articulation: "choke" })]),
    S("Ride (D#3)", seq(Array(8).fill("D#3"), 0.5, 0.4, (i) => (i % 2 ? 0.55 : 0.75))),
    S("Rock groove", rock),
    S("Groove with ghost notes and an open hat", ghost),
  ];
}
function janggu() {
  const pat = [[0, "B1", 0.9], [1, "D2", 0.7], [1.5, "D2", 0.6], [2, "C2", 0.8], [3, "D#2", 0.75], [4, "B1", 0.85], [5, "D2", 0.7], [5.5, "C2", 0.6], [6, "C2", 0.75], [7, "D2", 0.65], [7.5, "D2", 0.55]];
  return [
    S("Deong (덩, B1): both heads", hits("B1", ramp, 0.8)),
    S("Kung (쿵, C2): low head, gungchae stick", hits("C2", ramp, 0.8)),
    S("Gung (궁, C#2): low head, palm", hits("C#2", ramp, 0.8)),
    S("Deok (덕, D2): high head, yeolchae stick", hits("D2", ramp, 0.6)),
    S("Gideok (기덕, D#2): grace, then deok", hits("D#2", [0.6, 0.8, 0.95], 0.8)),
    S("Deok at the rim (E2, byeonjuk 변죽)", hits("E2", ramp, 0.6)),
    S("Deoreoreoreo (더러러러, tremolo): yeolchae on D2", [n("D2", 0, 2, 0.75, { articulation: "tremolo" })]),
    S("Tremolo at the rim (E2)", [n("E2", 0, 2, 0.75, { articulation: "tremolo" })]),
    S("Tremolo on the low head (C2)", [n("C2", 0, 2, 0.75, { articulation: "tremolo" })]),
    S("Damped (staccato) vs open", [n("C2", 0, 0.5, 0.8, { articulation: "staccato" }), n("C2", 1, 1, 0.8), n("D2", 2, 0.5, 0.8, { articulation: "staccato" }), n("D2", 3, 1, 0.8)]),
    S("Accent", hits("B1", [0.75, 0.75, 0.75], 0.8, { articulation: "accent" })),
    S("A short pattern", pat.map(([b, p, v]) => n(p, b * 0.5, 0.4, v)).concat(pat.map(([b, p, v]) => n(p, 4 + b * 0.5, 0.4, v)))),
  ];
}
function taiko() {
  const alt = (c, k, step, v) => Array.from({ length: k }, (_, i) => n(i % 2 ? c + 1 : c, i * step, step, v * (i % 4 === 0 ? 1.1 : 0.9)));
  return [
    S("Odaiko don (C1): soft to hard", hits("C1", ramp, 1.6)),
    S("Odaiko tsu (D1), rim shot (D#1), ka (E1), damped don (F1)", [n("D1", 0, 1, 0.7), n("D#1", 1.5, 1, 0.9), n("E1", 3, 0.5, 0.8), n("F1", 4, 0.5, 0.85)]),
    S("Nagado don (C2): soft to hard", hits("C2", ramp, 0.9)),
    S("Nagado do-ko do-ko: right and left hand (C2, C#2)", alt(36, 12, 0.2, 0.75)),
    S("Nagado tsu (D2), rim shot (D#2), ka (E2), damped don (F2)", [n("D2", 0, 1, 0.7), n("D#2", 1, 1, 0.9), n("E2", 2, 0.5, 0.8), n("F2", 3, 0.5, 0.85)]),
    S("Shime ten (C3): soft to hard", hits("C3", ramp, 0.6)),
    S("Shime ten-ke ten-ke, two hands (C3, C#3), then tsu (D3)", [...alt(48, 12, 0.14, 0.7), ...[0, 1, 2, 3].map((i) => n("D3", 1.9 + i * 0.28, 0.2, 0.6))]),
    S("Shime rim shot (D#3), ka (E3), damped (F3)", [n("D#3", 0, 0.5, 0.9), n("E3", 0.8, 0.5, 0.8), n("F3", 1.6, 0.5, 0.8)]),
    S("Even roll (tremolo): odaiko, nagado, shime", [n("C1", 0, 2.5, 0.65, { articulation: "tremolo" }), n("C2", 3.5, 2, 0.65, { articulation: "tremolo" }), n("C3", 6, 2, 0.65, { articulation: "tremolo" })]),
    S("Oroshi (taiko.oroshi 1): accelerating roll on the nagado, then one don", [n("C2", 0, 6, 0.8, { addons: { "taiko.oroshi": 1 } }), n(["C1", "C2"], 6.2, 2, 0.95)]),
    S("Oroshi on the odaiko (taiko.oroshi 0.7)", [n("C1", 0, 6, 0.75, { addons: { "taiko.oroshi": 0.7 } })]),
    S("Staccato, accent, marcato", [n("C2", 0, 0.15, 0.8, { articulation: "staccato" }), n("C2", 1, 1, 0.75, { articulation: "accent" }), n("C2", 2, 1, 0.75, { articulation: "marcato" })]),
    S("Groove: all three drums", [0, 1, 2, 3].flatMap((b) => { const t = b * 1.6; return [n("C1", t, 0.4, 0.85), n("C2", t + 0.4, 0.2, 0.7), n("C#2", t + 0.6, 0.2, 0.6), n("C2", t + 0.8, 0.4, 0.8), n("E2", t + 1.2, 0.2, 0.7), n("E2", t + 1.4, 0.2, 0.6), ...Array.from({ length: 8 }, (_, i) => n(i % 2 ? "C#3" : "C3", t + i * 0.2, 0.2, i % 2 ? 0.45 : 0.6))]; })),
  ];
}
function tsuzumi() {
  return [
    S("Kotsuzumi pon (C3): the cords are gripped and let go, the pitch falls", hits("C3", ramp, 1.3)),
    S("Pon with squeeze 0, 0.5, 1 (tsuzumi.squeeze)", [0, 0.5, 1].map((w, i) => n("C3", i * 1.5, 1, 0.75, { addons: { "tsuzumi.squeeze": w } }))),
    S("Playful pon: the pitch slides up (tsuzumi.rise 0.3, 0.6, 1)", [0.3, 0.6, 1].map((w, i) => n("C3", i * 1.5, 1, 0.6, { addons: { "tsuzumi.rise": w } }))),
    S("Pu (C#3): soft, one finger", hits("C#3", [0.5, 0.7, 0.9], 0.9)),
    S("Ta (D3): cords tight", hits("D3", ramp, 0.7)),
    S("Chi (D#3): high and light", hits("D#3", ramp, 0.7)),
    S("Otsuzumi chon (F3)", hits("F3", ramp, 0.8)),
    S("Otsuzumi tsu (F#3)", hits("F#3", ramp, 0.7)),
    S("Damped (staccato) vs open pon", [n("C3", 0, 0.1, 0.75, { articulation: "staccato" }), n("C3", 1, 1, 0.75)]),
    S("Accent, marcato", [n("F3", 0, 0.5, 0.75, { articulation: "accent" }), n("F3", 1, 0.5, 0.75, { articulation: "marcato" })]),
    S("Quickening strokes on ta (tremolo)", [n("D3", 0, 1.5, 0.6, { articulation: "tremolo" })]),
    S("The two drums answer each other", [[0, "F3", 0.85], [1.2, "C3", 0.75], [2.4, "F#3", 0.6], [3, "F3", 0.85], [4.2, "D#3", 0.6], [4.8, "D#3", 0.6], [5.4, "C3", 0.8], [7.2, "F3", 0.95], [7.2, "D3", 0.85]].map(([b, p, v]) => n(p, b, 0.5, v))),
  ];
}
function japanesePerc() {
  return [
    S("Atarigane chan (C2): open", hits("C2", ramp, 1)),
    S("Chi and ki (C#2, D2): inner edge", [0, 1, 2, 3, 4, 5].map((i) => n(i % 2 ? "D2" : "C#2", i * 0.25, 0.2, 0.7))),
    S("Muted (D#2)", hits("D#2", [0.6, 0.8, 0.95], 0.5)),
    S("Chan-chiki chan-chiki", [0, 1, 2, 3].flatMap((i) => [n("C2", i * 0.6, 0.3, 0.75), n("C#2", i * 0.6 + 0.3, 0.15, 0.55), n("D2", i * 0.6 + 0.45, 0.15, 0.6)])),
    S("Rubbing roll (tremolo on C#2)", [n("C#2", 0, 2, 0.6, { articulation: "tremolo" })]),
    S("Hyoshigi (F2)", hits("F2", ramp, 0.8)),
    S("Hyoshigi large, medium, small (E2, F2, F#2)", ["E2", "F2", "F#2"].flatMap((p, i) => hits(p, [0.7, 0.95], 0.6).map((x) => ({ ...x, start_beat: r3(x.start_beat + i * 1.5) })))),
    S("Hyoshigi, quickening (taiko.oroshi 1), then two claps", [n("F2", 0, 6, 0.8, { addons: { "taiko.oroshi": 1 } }), n("F2", 6.6, 0.5, 0.9), n("F2", 7.6, 0.5, 0.9)]),
    S("Mokugyo large, medium, small (G2, A2, B2)", ["G2", "A2", "B2"].flatMap((p, i) => hits(p, [0.6, 0.85], 0.5).map((x) => ({ ...x, start_beat: r3(x.start_beat + i * 1.2) })))),
    S("Mokugyo pulse", Array.from({ length: 12 }, (_, i) => n("G2", i * 0.4, 0.3, 0.65))),
    S("Rin large (C3), ringing out", [n("C3", 0, 7, 0.75)]),
    S("Rin small (D3), ringing out", [n("D3", 0, 5, 0.75)]),
    S("Rin stopped by the hand (choke)", [n("C3", 0, 1, 0.8, { articulation: "choke" })]),
  ];
}
function timpani() {
  return [
    S("Single strokes, D2 and A2", [n("D2", 0, 1, 0.8), n("A2", 1, 1, 0.8), n("D2", 2, 1.5, 0.85)]),
    S("Velocity pp → ff", hits("D2", [0.2, 0.35, 0.5, 0.65, 0.8, 0.95], 0.9)),
    S("Accent / marcato", [n("A2", 0, 1, 0.75, { articulation: "accent" }), n("D2", 1, 1, 0.8, { articulation: "marcato" })]),
    S("Roll (tremolo) with crescendo pp → ff", [n("A2", 0, 4, 0.75, { articulation: "tremolo" }), n("D2", 4, 1.5, 0.95, { articulation: "accent" })], { dyn: [[0, "pp"], [4, "ff"]] }),
    S("Roll with diminuendo ff → pp", [n("D2", 0, 4, 0.75, { articulation: "tremolo" })], { dyn: [[0, "ff"], [4, "pp"]] }),
    S("Choke (damped by hand)", [n("D2", 0, 0.5, 0.9, { articulation: "choke" }), n("A2", 1, 0.5, 0.9, { articulation: "choke" })]),
    S("Pedal glissando (glide) D2 → A2 → D2", [n("D2", 0, 1, 0.9), n("A2", 1, 1.5, 0.8, { glide_beats: 1 }), n("D2", 2.5, 1.5, 0.7, { glide_beats: 1 })]),
    S("Pattern", [[0, "D2", 0.9], [0.75, "D2", 0.6], [1, "A2", 0.75], [2, "D2", 0.85], [2.5, "A2", 0.65], [3, "A2", 0.9]].map(([b, p, v]) => n(p, b, 0.5, v))),
    rangeSweep("timpani"),
  ];
}
function voice() {
  const t = 62; // D4
  const V = ["a", "e", "i", "o", "u", "m"];
  return [
    S("Vowels a e i o u m (one note each)", V.map((v, i) => n(t + 7, i * 1.25, 1.1, 0.7, { vowel: v, vibrato: "none" }))),
    S("Phrase (each note a new onset)", tune(t)),
    S("Syllables ba na da la sa za ga ma", ["ba", "na", "da", "la", "sa", "za", "ga", "ma"].map((v, i) => n(t + 4, i * 0.75 + 0.2, 0.7, 0.7, { syllable: v }))),
    S("Korean syllables 나 의 노 래 하 나 별 강", [..."나의노래하나별강"].map((v, i) => n(t + [0, 2, 4, 5, 7, 5, 4, 0][i], i * 0.75 + 0.2, 0.74, 0.7, { syllable: v }))),
    S("Legato phrase in one breath, vowels gliding", tune(t, 0.7, (i) => ({ ...(i ? { articulation: "legato" } : {}), vowel: ["a", "a", "o", "o", "e", "e", "a", "u", "o", "a", "a"][i] }))),
    S("Staccato", seq([0, 2, 4, 5, 7, 5, 4, 2, 0].map((s) => t + s), 0.5, 0.5, 0.75, { articulation: "staccato" })),
    S("Accent / marcato (firmer onset)", seq([0, 4, 7, 12].map((s) => t + s), 1, 1, 0.75, (i) => ({ articulation: i < 2 ? "accent" : "marcato" }))),
    S("Velocity pp → ff (soft = breathy, loud = full)", seq([0.2, 0.35, 0.5, 0.65, 0.8, 0.95].map(() => t + 7), 1.2, 1.1, (i) => [0.2, 0.35, 0.5, 0.65, 0.8, 0.95][i])),
    ...sustained(t),
    ...vibratos(t),
    S("Breathy voice: voice.breath 0 → 0.5 → 1", [0, 0.5, 1].map((w, i) => n(t + 4, i * 2.5, 2.2, 0.65, w ? { addons: { "voice.breath": w } } : {}))),
    S("Hum (m) legato line", tune(t, 0.65, (i) => ({ vowel: "m", ...(i ? { articulation: "legato" } : {}) }))),
    S("Trill", [n(t + 4, 0, 3, 0.72, { articulation: "trill" })]),
    ...slides(t),
    S("Melisma (fast legato run)", run(t, 0.15).notes.map((x, i) => ({ ...x, ...(i ? { articulation: "legato" } : {}) }))),
    rangeSweep("voice"),
  ];
}

const DEFS = {
  violin: () => bowed("violin"),
  cello: () => bowed("cello"),
  contrabass: () => bowed("contrabass"),
  string_section: () => bowed("string_section", { chords: true }),
  flute: () => winds("flute"),
  oboe: () => winds("oboe"),
  clarinet: () => winds("clarinet"),
  trumpet: () => brass("trumpet", [["mute.straight", "Straight mute"], ["mute.cup", "Cup mute"], ["mute.harmon", "Harmon mute"]]),
  french_horn: () => brass("french_horn", [["mute.straight", "Straight mute"], ["mute.horn", "Stopped (hand) horn"]]),
  trombone: () => brass("trombone", [["mute.straight", "Straight mute"], ["mute.cup", "Cup mute"], ["mute.harmon", "Harmon mute"]], { slide: true }),
  taepyeongso: () =>
    melodic("taepyeongso", (t) => [
      S("Flutter-tongue", [n(t + 4, 0, 3, 0.8, { articulation: "flutter" })]),
      S("Kkeongneun sori (꺾는 소리): flick up and back", [n(t + 7, 0, 2, 0.8, { pitch_bend: BEND.kkeok }), n(t + 5, 2, 2, 0.8, { pitch_bend: BEND.kkeok })]),
      S("Rise after the attack (up a whole tone)", [n(t + 5, 0, 3, 0.8, { pitch_bend: BEND.chuseong, vibrato: "none" })]),
      S("Fall at the end of the note", [n(t + 7, 0, 3, 0.8, { pitch_bend: [{ t: 0, cents: 0 }, { t: 0.6, cents: 0 }, { t: 1, cents: -200 }] })]),
      S("Glide between notes (a whole tone, then wider = steps)", [n(t + 5, 0, 1.5, 0.78), n(t + 7, 1.5, 1.5, 0.8, { glide_beats: 0.5 }), n(t + 12, 3, 2, 0.85, { glide_beats: 0.5 })]),
    ]),
  voice: voice,
  piano: () =>
    keys("piano", (t) => {
      const arp = (x = {}) => [0, 7, 12, 16, 19, 16, 12, 7, -3, 4, 9, 12, 16, 12, 9, 4].map((s, i) => n(t - 12 + s + (i >= 8 ? 0 : 0), i * 0.25, 0.25, 0.62 + (i % 4 === 0 ? 0.08 : 0), x));
      return [
        S("Arpeggio, no pedal", arp()),
        S("Same with the sustain pedal", arp(), { pedals: { sustain: [[0, 1], [1.95, 0], [2, 1], [4, 0]] } }),
        S("Half pedal (sustain 0.5)", arp(), { pedals: { sustain: [[0, 0.5], [4, 0]] } }),
        S("Soft pedal (una corda)", tune(t), { pedals: { soft: [[0, 1], [8, 0]] } }),
        S("Sostenuto: low chord held, staccato melody stays dry", [n([t - 24, t - 17, t - 12], 0, 0.5, 0.75), ...seq([0, 4, 7, 12, 7, 4, 0].map((s) => t + 12 + s), 0.5, 0.5, 0.7, { articulation: "staccato" }).map((x) => ({ ...x, start_beat: r3(x.start_beat + 0.5) }))], { pedals: { sostenuto: [[0.25, 1], [4.5, 0]] } }),
        S("Low register (A0 – C2)", [21, 28, 33, 36].map((m, i) => n(m, i, 1, 0.75))),
        S("High register (C7 – C8)", [96, 100, 103, 108].map((m, i) => n(m, i * 0.5, 0.5, 0.75))),
      ];
    }),
  fm_ep: () => keys("fm_ep"),
  organ: () => keys("organ", (t) => [S("Sustained chord", [n([t - 12, t, t + 4, t + 7], 0, 4, 0.75)])]),
  harp: () =>
    keys("harp", (t) => [
      S("Glissando up and down (fast scale)", [...Array(15).keys()].map((i) => t - 12 + [0, 2, 4, 5, 7, 9, 11][i % 7] + 12 * Math.floor(i / 7)).flatMap((m, i, a) => [n(m, i * 0.0625, 1.5, 0.65)]).concat([...Array(14).keys()].map((i) => n(t + 12 + 12 - [0, 1, 3, 5, 7, 8, 10][i % 7] - 12 * Math.floor(i / 7), 1 + i * 0.0625, 1.5, 0.6)))),
      S("Harmonics", seq([t, t + 4, t + 7, t + 12], 0.75, 2, 0.7, { articulation: "harmonics" })),
      S("Choke (damped)", seq([t, t + 4, t + 7], 1, 0.4, 0.8, { articulation: "choke" })),
    ]),
  pizzicato: () => keys("pizzicato", (t) => [S("Harmonics", seq([t + 12, t + 19], 0.75, 1, 0.7, { articulation: "harmonics" }))]),
  xylophone: () => keys("xylophone", (t) => [S("Roll (tremolo) with crescendo", [n(t + 7, 0, 3, 0.75, { articulation: "tremolo" })], { dyn: [[0, "pp"], [3, "ff"]] })]),
  bell: () => keys("bell", (t) => [S("Long ring", [n(t, 0, 5, 0.85)])]),
  timpani,
  lead_8bit: () => synth("lead_8bit"),
  synth_brass: () => synth("synth_brass", { chords: true }),
  bass_synth: () => synth("bass_synth"),
  pad_strings: () => synth("pad_strings", { chords: true }),
  acoustic_guitar: acoustic,
  electric_guitar: electric,
  bass_guitar: bass,
  gayageum,
  geomungo,
  koto,
  shamisen,
  shakuhachi,
  janggu,
  taiko,
  tsuzumi,
  japanese_perc: japanesePerc,
  drum_kit: drums,
};
const LONG_RING = new Set(["bell", "harp", "piano", "gayageum", "geomungo", "koto", "shamisen", "timpani", "acoustic_guitar", "electric_guitar", "pizzicato", "fm_ep", "taiko", "tsuzumi"]);

// ---- assemble ----------------------------------------------------------------
const fmt = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
fs.mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);
for (const [inst, make] of Object.entries(DEFS)) {
  if (only.length && !only.includes(inst)) continue;
  const gap = LONG_RING.has(inst) ? 2.5 : 1.5;
  const notes = [], dyn = [], pedals = {}, cues = [];
  let at = 0.5;
  for (const s of make()) {
    let len = 0;
    for (const x of s.notes) {
      notes.push({ ...x, start_beat: r3(x.start_beat + at) });
      len = Math.max(len, x.start_beat + x.duration_beats);
    }
    if (s.dyn) {
      len = Math.max(len, s.dyn[s.dyn.length - 1][0]);
      dyn.push({ beat: r3(at), level: "f" }, ...s.dyn.map(([b, l]) => ({ beat: r3(at + b), level: l })), { beat: r3(at + len + 0.5), level: s.dyn[s.dyn.length - 1][1] }, { beat: r3(at + len + 0.5), level: "f" });
    }
    for (const [k, pts] of Object.entries(s.pedals ?? {})) (pedals[k] ??= []).push(...pts.map(([b, v]) => ({ beat: r3(at + b), value: v })));
    cues.push({ t: at * (60 / BPM), end: (at + len) * (60 / BPM), label: s.label });
    at += len + gap;
  }
  const score = {
    title: `${inst}: technique tour`,
    bpm: BPM,
    time_signature: "4/4",
    style: "model",
    reverb: 0.2,
    seating: "none",
    length_beats: Math.ceil(at),
    ...(Object.keys(pedals).length ? { pedals } : {}),
    tracks: [{ name: inst, instrument: inst, pan: 0, ...(inst === "voice" ? { vowel: "a" } : {}), ...(dyn.length ? { dynamics: [{ beat: 0, level: "f" }, ...dyn] } : {}), notes: notes.sort((a, b) => a.start_beat - b.start_beat) }],
  };
  fs.writeFileSync(path.join(OUT, `${inst}.json`), JSON.stringify(score, null, 1) + "\n");
  fs.writeFileSync(path.join(OUT, `${inst}.cues.txt`), `${inst}: technique tour (${fmt(at)})\n` + cues.map((c) => `${fmt(c.t)}  ${c.label}`).join("\n") + "\n");
  console.log(`${inst.padEnd(16)} ${cues.length} sections, ${fmt(at)}`);
}
