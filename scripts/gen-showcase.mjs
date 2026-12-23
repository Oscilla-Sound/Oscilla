// Regenerate the test score: node scripts/gen-showcase.mjs examples/model_showcase.json
// Generates examples/model_showcase.json: every model instrument (no drums, no choir) gets a 4-bar feature.
// The guitars (VI) and the Korean zithers (VII) come after the electronic section, before the finale; earlier sections are unchanged.
import fs from "node:fs";

const N = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const nm = (m) => N[m % 12] + (Math.floor(m / 12) - 1);
const RANGE = { violin: [55, 93], flute: [60, 96], xylophone: [65, 96], fm_ep: [48, 84], harp: [36, 96], lead_8bit: [60, 96], synth_brass: [53, 84], bass_synth: [28, 55], pad_strings: [48, 84], bell: [72, 108], organ: [36, 84], pizzicato: [43, 81], cello: [36, 76], contrabass: [28, 55], string_section: [48, 93], french_horn: [41, 77], trumpet: [54, 86], trombone: [40, 77], oboe: [58, 91], clarinet: [50, 96], timpani: [38, 60], piano: [21, 108], acoustic_guitar: [40, 83], electric_guitar: [40, 86], bass_guitar: [28, 60], gayageum: [45, 77], geomungo: [39, 68], taepyeongso: [60, 86], koto: [50, 84], shamisen: [48, 84], shakuhachi: [62, 89], voice: [53, 84] };

// D minor. Theme in semitones above D4 (62): [beat, dur, semitone]
const THEME = [
  [0, 1.5, 7], [1.5, 0.5, 3], [2, 1, 7], [3, 1, 12], // Dm: A F A D
  [4, 1.5, 8], [5.5, 0.5, 7], [6, 1, 5], [7, 1, 3], // Bb: Bb A G F
  [8, 1, 7], [9, 1, 10], [10, 1.5, 15], [11.5, 0.5, 14], // F: A C F E
  [12, 2, 14], [14, 1, 11], [15, 1, 7], // A: E C# A
];
// chords per bar (pitch classes as semitones above D), root first
const PROG = [[0, 3, 7], [8, 12, 15], [3, 7, 10], [7, 11, 14]]; // Dm Bb F A
const ROOT_MIDI = [38, 46, 41, 45]; // D2 Bb2 F2 A2

const tracks = {};
const fold = (inst, m) => { const [lo, hi] = RANGE[inst]; while (m > hi) m -= 12; while (m < lo) m += 12; return m; };
const add = (inst, notes) => (tracks[inst] ??= []).push(...notes.map((n) => ({ ...n, pitch: Array.isArray(n.pitch) ? n.pitch : nm(fold(inst, toMidi(n.pitch))) })));
const toMidi = (p) => { const m = p.match(/^([A-G]#?)(-?\d+)$/); return N.indexOf(m[1]) + 12 * (+m[2] + 1); };
const note = (m, b, d, v, art) => ({ pitch: Array.isArray(m) ? m.map(nm) : nm(m), start_beat: +b.toFixed(3), duration_beats: d, velocity: v, ...(art ? { articulation: art } : {}) });

/** octave shift that puts the theme (69..77) near 45% of the instrument's range */
function shiftFor(inst) {
  const [lo, hi] = RANGE[inst];
  const want = lo + 0.45 * (hi - lo);
  let s = Math.round((want - 73) / 12) * 12;
  while (69 + s < lo) s += 12;
  while (77 + s > hi) s -= 12;
  return s;
}

// ---- feature styles --------------------------------------------------------
function lyric(inst, at, v = 0.75, art = "legato") {
  const s = shiftFor(inst);
  add(inst, THEME.map(([b, d, x], i) => note(62 + x + s, at + b, d, v + (i === 3 || i === 10 ? 0.08 : 0), art)));
}
function arp(inst, at, v = 0.7, oct = 0, art) {
  // running eighths through the chord, up and down, plus theme peaks
  const s = shiftFor(inst) + oct;
  for (let bar = 0; bar < 4; bar++) {
    const c = PROG[bar];
    const seq = [c[0], c[1], c[2], c[0] + 12, c[2] + 12, c[0] + 12, c[2], c[1]];
    seq.forEach((x, i) => add(inst, [note(62 - 12 + x + s + 12, at + bar * 4 + i * 0.5, 0.5, v - (i % 2) * 0.1, art)]));
  }
}
function bassLine(inst, at, v = 0.8, art) {
  // walking bass on the theme's harmony; the theme's last bar as a fill
  const s = Math.round((RANGE[inst][0] + 8 - 38) / 12) * 12;
  for (let bar = 0; bar < 4; bar++) {
    const r = ROOT_MIDI[bar] + s;
    const pat = bar < 3 ? [[0, 1, 0], [1, 0.5, 0], [1.5, 0.5, 7], [2, 1, 12], [3, 1, 7]] : [[0, 1, 0], [1, 1, 4], [2, 1, 7], [3, 1, 11]];
    add(inst, pat.map(([b, d, x], i) => note(r + x, at + bar * 4 + b, d, v - (i ? 0.1 : 0), art)));
  }
}
function timpaniFeature(at) {
  // D and A, then Bb/F, building to a roll
  const P = [[0, 38], [1.5, 38], [2, 45], [3, 38], [4, 46], [5.5, 46], [6, 41], [7, 41], [8, 41], [9, 45], [10, 41], [11, 45]];
  P.forEach(([b, m], i) => add("timpani", [note(m, at + b, 1, 0.4 + i * 0.025)]));
  add("timpani", [note(45, at + 12, 3, 0.6, "tremolo"), note(38, at + 15, 1, 0.8, "accent")]);
}
function bellFeature(at) {
  // theme heads, long and sparse, two octaves up
  [[0, 7], [2, 12], [4, 8], [6, 3], [8, 7], [10, 15], [12, 14], [14, 11]].forEach(([b, x]) => add("bell", [note(62 + 12 + x, at + b, 2, 0.9)]));
}
function pianoFeature(at) {
  lyric("piano", at, 0.72, "normal");
  // left hand: broken chords
  for (let bar = 0; bar < 4; bar++) {
    const r = ROOT_MIDI[bar] + 12, c = PROG[bar];
    [[0, r], [1, 50 + c[1]], [2, 50 + c[2]], [3, 50 + c[1]]].forEach(([b, m]) => add("piano", [note(m, at + bar * 4 + b, 1, 0.5)]));
  }
}
function organFeature(at) {
  // chorale: four-part chords, melody on top
  for (let bar = 0; bar < 4; bar++) {
    const c = PROG[bar];
    add("organ", [note([ROOT_MIDI[bar] + 12, 62 + c[0] - 12 + 12, 62 + c[1], 62 + c[2]], at + bar * 4, 4, 0.7)]);
  }
  lyric("organ", at, 0.7);
}

// guitars: hand strums (each string ~20 ms after the one before; up-strokes high → low and softer)
const GTR_CHORDS = [[50, 57, 62, 65], [46, 53, 58, 62], [41, 48, 53, 57, 60, 65], [45, 52, 57, 61, 64]]; // Dm Bb F A (open-position voicings)
function strum(inst, at, v = 0.6, bars = 4) {
  const ms = 0.02 / (60 / 104);
  for (let bar = 0; bar < bars; bar++) {
    const ch = GTR_CHORDS[bar % 4];
    for (const [b, d, down] of [[0, 1, 1], [1, 0.5, 1], [1.5, 1, 0], [2.5, 0.5, 0], [3, 0.5, 1], [3.5, 0.5, 0]]) {
      const ps = down ? ch : [...ch].reverse();
      ps.forEach((m, i) => add(inst, [note(m, at + bar * 4 + b + i * ms, d - i * ms, +((down ? v : v * 0.8) * (1 - 0.03 * i)).toFixed(3))]));
    }
  }
}

// ---- accompaniment beds ----------------------------------------------------
function padBed(inst, at, v = 0.35, bars = 4, art) {
  for (let bar = 0; bar < bars; bar++) {
    const c = PROG[bar % 4];
    add(inst, [note([50 + c[0], 50 + c[1], 50 + c[2]].map((m) => (m < RANGE[inst][0] ? m + 12 : m)), at + bar * 4, 4, v, art)]);
  }
}
function rootBed(inst, at, v = 0.45, bars = 4, pattern = [[0, 2], [2, 2]], art) {
  const s = Math.round((RANGE[inst][0] + 8 - 38) / 12) * 12;
  for (let bar = 0; bar < bars; bar++) for (const [b, d] of pattern) add(inst, [note(ROOT_MIDI[bar % 4] + s, at + bar * 4 + b, d, v, art)]);
}
function harpBed(at, v = 0.4) {
  for (let bar = 0; bar < 4; bar++) {
    const c = PROG[bar];
    [0, 1, 2, 3].forEach((i) => add("harp", [note(50 + [c[0], c[1], c[2], c[0] + 12][i], at + bar * 4 + i, 1.5, v)]));
  }
}
function pizzBed(at, v = 0.45) {
  rootBed("pizzicato", at, v, 4, [[0, 1], [1, 1], [2, 1], [3, 1]]);
}

// ---- the piece -------------------------------------------------------------
let t = 0;
const sections = [];
const mark = (name) => sections.push({ beat: t, name });

// intro: pad + harp + soft timpani roll + bell
mark("Intro");
padBed("pad_strings", t, 0.4);
harpBed(t, 0.45);
add("timpani", [note(38, t, 4, 0.35, "tremolo"), note(45, t + 12, 4, 0.4, "tremolo")]);
add("bell", [note(81, t + 8, 4, 0.5), note(86, t + 12, 4, 0.5)]);
t += 16;

const feature = (name, fn, beds) => {
  mark(name);
  fn(t);
  beds(t);
  t += 16;
};

// I. strings
feature("violin", (a) => lyric("violin", a), (a) => { padBed("piano", a, 0.32); rootBed("contrabass", a, 0.45); });
feature("cello", (a) => lyric("cello", a), (a) => { harpBed(a, 0.38); rootBed("contrabass", a, 0.4); });
feature("contrabass", (a) => bassLine("contrabass", a, 0.85), (a) => padBed("string_section", a, 0.3));
feature("string_section", (a) => lyric("string_section", a, 0.75), (a) => { rootBed("cello", a, 0.5, 4, [[0, 1], [1, 1], [2, 1], [3, 1]]); rootBed("contrabass", a, 0.45); });
feature("pizzicato", (a) => arp("pizzicato", a, 0.9, -12), (a) => padBed("string_section", a, 0.28));
feature("harp", (a) => arp("harp", a, 0.9, 0), (a) => { padBed("string_section", a, 0.25); rootBed("cello", a, 0.35, 4, [[0, 4]]); });
// II. woodwinds
feature("flute", (a) => lyric("flute", a), (a) => { padBed("string_section", a, 0.28); pizzBed(a, 0.4); });
feature("oboe", (a) => lyric("oboe", a), (a) => { harpBed(a, 0.35); rootBed("cello", a, 0.35, 4, [[0, 4]]); });
feature("clarinet", (a) => lyric("clarinet", a), (a) => { padBed("string_section", a, 0.28); pizzBed(a, 0.4); });
// III. brass + timpani
feature("french_horn", (a) => lyric("french_horn", a, 0.7), (a) => { padBed("string_section", a, 0.3); rootBed("contrabass", a, 0.45); });
feature("trumpet", (a) => lyric("trumpet", a, 0.8, "normal"), (a) => { rootBed("trombone", a, 0.5, 4, [[0, 1.5], [1.5, 0.5], [2, 2]]); add("timpani", [0, 4, 8, 12].map((b, i) => note(ROOT_MIDI[i] + (ROOT_MIDI[i] < 40 ? 0 : 0), a + b, 1, 0.5))); });
feature("trombone", (a) => lyric("trombone", a, 0.75), (a) => { padBed("french_horn", a, 0.35); rootBed("contrabass", a, 0.45); });
feature("timpani", (a) => timpaniFeature(a), (a) => padBed("string_section", a, 0.35, 4, "tremolo"));
// IV. keys + mallets
feature("piano", (a) => pianoFeature(a), (a) => rootBed("contrabass", a, 0.35, 4, [[0, 4]], "pizzicato"));
feature("xylophone", (a) => arp("xylophone", a, 0.65, 0), (a) => { pizzBed(a, 0.4); padBed("string_section", a, 0.22); });
feature("bell", (a) => bellFeature(a), (a) => { harpBed(a, 0.35); padBed("pad_strings", a, 0.3); });
feature("organ", (a) => organFeature(a), (a) => rootBed("contrabass", a, 0.4, 4, [[0, 4]]));
// V. electronic
feature("pad_strings", (a) => { padBed("pad_strings", a, 0.5); lyric("pad_strings", a, 0.8); }, (a) => rootBed("bass_synth", a, 0.45, 4, [[0, 4]]));
feature("fm_ep", (a) => { lyric("fm_ep", a, 0.7, "normal"); padBed("fm_ep", a, 0.35); }, (a) => rootBed("bass_synth", a, 0.5, 4, [[0, 1], [1.5, 0.5], [2, 1], [3.5, 0.5]]));
feature("lead_8bit", (a) => lyric("lead_8bit", a, 0.6, "normal"), (a) => { arp("fm_ep", a, 0.35, -12); rootBed("bass_synth", a, 0.5, 4, [[0, 0.5], [1, 0.5], [2, 0.5], [3, 0.5]]); });
feature("synth_brass", (a) => { lyric("synth_brass", a, 0.75, "normal"); }, (a) => { padBed("pad_strings", a, 0.35); rootBed("bass_synth", a, 0.5, 4, [[0, 1.5], [1.5, 0.5], [2, 2]]); });
feature("bass_synth", (a) => bassLine("bass_synth", a, 0.8), (a) => { padBed("synth_brass", a, 0.35); arp("lead_8bit", a, 0.3, 12); });
// VI. guitars (physical models)
feature("acoustic_guitar", (a) => strum("acoustic_guitar", a, 0.7), (a) => { padBed("pad_strings", a, 0.3); rootBed("contrabass", a, 0.35, 4, [[0, 4]], "pizzicato"); });
feature("electric_guitar", (a) => lyric("electric_guitar", a, 0.78, "normal"), (a) => { strum("acoustic_guitar", a, 0.4); rootBed("bass_guitar", a, 0.5, 4, [[0, 1.5], [1.5, 0.5], [2, 2]]); });
feature("bass_guitar", (a) => bassLine("bass_guitar", a, 0.85), (a) => strum("acoustic_guitar", a, 0.45));
// VII. Korean zithers (physical models): the theme's off-scale notes are pressed (gayageum) or fretted (geomungo)
feature("gayageum", (a) => lyric("gayageum", a, 0.78, "normal"), (a) => rootBed("geomungo", a, 0.5, 4, [[0, 2], [2, 2]]));
feature("geomungo", (a) => lyric("geomungo", a, 0.8, "normal"), (a) => rootBed("gayageum", a, 0.4, 4, [[0, 1], [1, 1], [2, 1], [3, 1]]));
// taepyeongso (physical model): the theme over a geomungo bed
feature("taepyeongso", (a) => lyric("taepyeongso", a, 0.72, "normal"), (a) => rootBed("geomungo", a, 0.5, 4, [[0, 2], [2, 2]]));
// koto (physical model): the theme over soft low strings
feature("koto", (a) => lyric("koto", a, 0.8, "normal"), (a) => rootBed("cello", a, 0.3, 4, [[0, 4]]));
// shamisen (physical model): the theme over a koto bed
feature("shamisen", (a) => lyric("shamisen", a, 0.8, "normal"), (a) => rootBed("koto", a, 0.45, 4, [[0, 2], [2, 2]]));
// shakuhachi (physical model): the theme over koto and low strings
feature("shakuhachi", (a) => lyric("shakuhachi", a, 0.75), (a) => { rootBed("koto", a, 0.45, 4, [[0, 2], [2, 2]]); rootBed("cello", a, 0.25, 4, [[0, 4]]); });
// VIII. voice (physical model): the theme sung on "a", slurred
feature("voice", (a) => lyric("voice", a, 0.7), (a) => { padBed("string_section", a, 0.26); harpBed(a, 0.3); });

// finale: tutti, theme twice, then D major
mark("Finale (tutti)");
for (let rep = 0; rep < 2; rep++) {
  const a = t + rep * 16;
  const loud = rep === 1 ? 0.05 : -0.08;
  for (const i of ["violin", "trumpet", "flute", "oboe", "string_section"]) lyric(i, a, 0.72 + loud, i === "trumpet" ? "normal" : "legato");
  for (const i of ["cello", "french_horn", "clarinet"]) lyric(i, a + 2, 0.6 + loud); // canon two beats later
  padBed("organ", a, 0.5 + loud);
  padBed("pad_strings", a, 0.4);
  padBed("synth_brass", a, 0.35 + loud);
  padBed("fm_ep", a, 0.35);
  bassLine("contrabass", a, 0.7 + loud);
  bassLine("bass_synth", a, 0.55);
  rootBed("trombone", a, 0.6 + loud, 4, [[0, 1.5], [1.5, 0.5], [2, 2]]);
  arp("harp", a, 0.5);
  arp("pizzicato", a, 0.5, -12);
  arp("xylophone", a, 0.45 + loud);
  arp("lead_8bit", a, 0.3, 12);
  [0, 4, 8, 12].forEach((b, i) => add("timpani", [note(ROOT_MIDI[i], a + b, 1, 0.6 + loud, "accent")]));
  [0, 8].forEach((b) => add("bell", [note(86, a + b, 4, 0.5 + loud)]));
  pianoFeature(a);
}

t += 32;
// final D major chord
const D = [38, 50, 57, 62, 66, 69, 74];
const END = t;
for (const [inst, ps] of Object.entries({
  violin: [74, 78], flute: [81], oboe: [78], clarinet: [69], trumpet: [74], french_horn: [62, 66], trombone: [50, 57],
  string_section: [62, 66, 69, 74], cello: [50, 57], contrabass: [38], organ: [50, 57, 62, 66], pad_strings: [62, 66, 69], synth_brass: [62, 66, 69],
  fm_ep: [62, 66, 69], piano: [38, 50, 62, 66, 69, 74], harp: [50, 57, 62, 66], bell: [90], xylophone: [78], lead_8bit: [78], bass_synth: [38], pizzicato: [50],
})) add(inst, [note(ps.length > 1 ? ps : ps[0], END, inst === "pizzicato" || inst === "xylophone" ? 1 : 6, 0.85)]);
add("timpani", [note(38, END - 2, 2, 0.7, "tremolo"), note(38, END, 2, 1, "accent")]);
t = END + 8;

// ---- score -----------------------------------------------------------------
const PAN = { violin: -0.35, string_section: -0.2, cello: 0.25, contrabass: 0.35, pizzicato: -0.1, harp: -0.45, flute: -0.15, oboe: 0.1, clarinet: 0.2, french_horn: -0.3, trumpet: 0.15, trombone: 0.35, timpani: 0, piano: 0, xylophone: 0.3, bell: -0.25, organ: 0, pad_strings: 0, fm_ep: -0.2, lead_8bit: 0.25, synth_brass: 0.1, bass_synth: 0, acoustic_guitar: -0.3, electric_guitar: 0.3, bass_guitar: 0, gayageum: -0.25, geomungo: 0.25, taepyeongso: 0, koto: -0.2, shamisen: 0.2, shakuhachi: 0.15, voice: 0 };
const VOL = { acoustic_guitar: 0.7, electric_guitar: 0.7, bass_guitar: 0.9, contrabass: 0.75, bass_synth: 0.7, timpani: 0.55, organ: 0.6, pad_strings: 0.6, lead_8bit: 0.75, xylophone: 0.7, bell: 0.95 };
// physical guitar settings for the whole track (a light overdrive on the electric's lead)
const ADDONS = { electric_guitar: { "guitar.drive": 0.3 }, shamisen: { "shamisen.root": 0.2 } };
const score = {
  title: "Model Showcase: every instrument takes a solo (D minor)",
  bpm: 104,
  time_signature: "4/4",
  style: "model",
  reverb_type: "hall",
  reverb: 0.26,
  humanize: 0.3,
  master_volume: 0.42,
  seed: 11,
  length_beats: t,
  tracks: Object.keys(PAN).filter((k) => tracks[k]).map((k) => ({ name: k, instrument: k, volume: VOL[k] ?? 0.78, pan: PAN[k], ...(ADDONS[k] ? { addons: ADDONS[k] } : {}), notes: tracks[k].sort((a, b) => a.start_beat - b.start_beat) })),
};
fs.writeFileSync(process.argv[2], JSON.stringify(score, null, 1));
const spb = 60 / 104;
console.log(score.tracks.length, "tracks,", t, "beats,", (t * spb).toFixed(0), "s");
for (const s of sections) console.log(`${String(Math.floor((s.beat * spb) / 60)).padStart(1)}:${String(Math.round((s.beat * spb) % 60)).padStart(2, "0")} ${s.name}`);
