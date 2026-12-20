/**
 * Model instruments: percussion (membrane, bar, plate).
 *
 * Design values; sources:
 * - Membranes (timpani, kick, snare, toms, clap): modes j_mn of an ideal circular membrane (Bessel zeros,
 *   1 : 1.59 : 2.14 : 2.30 : 2.65 …), mode shape J_m(j_mn·r) at the strike point, modes with more nodal diameters
 *   radiate less. In the timpani the kettle air load pulls the (m,1) modes to 1 : 1.5 : 2 : 2.5 …
 *   (harmonics 2,3,4,5 of a virtual fundamental), and the (0,1) mode is pushed up by the kettle air and dies fast.
 *   Drums: the harder the stroke, the tighter the membrane, so the pitch starts high and falls (a lot for kick, a little for toms).
 *   Snare wires rattle at 2–8 kHz.
 * - Bars (xylophone, bell): free-free bar 1 : 2.756 : 5.404 : 8.933 (cos βL·cosh βL = 1).
 *   The xylophone is undercut to tune the 2nd mode to 3× the fundamental (a twelfth), and the resonator tube below (closed at one end)
 *   boosts the fundamental and 3rd harmonic. The glockenspiel (bell) is an untuned steel bar that rings long.
 *   In wood the high modes die much faster, in steel less so. Hard mallet = short contact time, more highs.
 * - Metal plates (hi-hat, crash, ride): a thin plate's mode density is nearly constant over frequency →
 *   a dense cloud of inharmonic partials from a fixed seed + sizzle noise + bloom spreading from low to high modes.
 *   The same cymbal always has the same modes (the seed is fixed per cymbal, not per note).
 * Literature for the v2 revision (docs/research/perc.md):
 * - Timpani (m,1) ratios 1 : 1.504 : 2.00 : 2.494 : 2.979 — Benade, Fundamentals of Musical Acoustics ch. 9
 *   (quoted in HyperPhysics "The Timpani") → airLoad 1. Air loading: Christian, Davis, Tubis, Anderson, Mills,
 *   Rossing, JASA 76 (1984). Strike point r/a ≈ 0.5–0.75 (HyperPhysics).
 * - Drum pitch glide: tension change is nearly proportional to vibration energy (Avanzini & Marogna, JASA 2012) →
 *   glide τ = T60 / (2·ln 1000) (design value, computed from that principle).
 * - Xylophone 2nd mode = 3f, the closed tube boosts f and 3f (HyperPhysics "Xylophone and Marimba"); the 3rd mode at 6f is
 *   on some instruments (to be verified). Wood assumed to have a constant loss factor → T60 ∝ 1/f (design value).
 * - bell = keeps the glockenspiel steel bar. Modes 4–6 ≈ 2 : 3 : 4 (Rossing textbook exercise, to be verified).
 *   Tubular bells (Hibbert: P4–P7 ≈ 2:3:4:5, strike tone = an octave below P4) and church bells (hum 0.5, prime 1,
 *   tierce 1.2, quint 1.5, nominal 2) are not used, since they don't suit the C5–C8 range and chord use (see perc.md).
 * - Cymbals: struck hard, energy flows between modes (wave turbulence) into broadband noise; in a crash, because of the taper,
 *   almost at once (Touzé et al.; Chaigne, Touzé & Thomas, Acoust. Sci. Tech. 26, 2005). → denser modes + twin modes
 *   (degenerate modes split asymmetrically) + random per-mode level fluctuation + sizzle that starts low.
 * All numbers are design values: rough values from the principles above, tuned by ear. No numbers measured from recordings are used.
 */
import { freeBarRatio, freeBarShape, membraneModes, midiHz, plateCloud, type ModalSpec, type PlateMode } from "../families/percussion.js";
import { highpassDb, log2, rolloffDb } from "../lib.js";
import { drumPiece } from "../addons/drums.js";
import type { AddOnUse, InstrumentModel, ModelSpec, SourceOut, TechniqueSpec } from "../types.js";

/** drums ignore key-up and ring out on their own decay (choke sets hold 0) */
const LET_RING: AddOnUse = { id: "release", params: { hold: 1, ring: 0, time: 0.07 } };

interface Mode {
  hz: number;
  db: number;
  t60: number;
}

/** Build a ModalSpec from a fixed list of modes (absolute Hz). `tilt(h)` dB/oct above the lowest mode. */
function modalSpec(o: {
  name: string;
  family: ModalSpec["family"];
  modes: Mode[];
  tilt?: (h: number) => number;
  mallet?: (h: number) => number;
  malletSlope?: number;
  levelDb?: number;
  addons: AddOnUse[];
  techniques?: ModelSpec["techniques"];
}): ModalSpec {
  const modes = [...o.modes].sort((a, b) => a.hz - b.hz);
  const top = Math.max(...modes.map((m) => m.db));
  const f1 = modes[0].hz;
  const t60 = modes.map((m) => m.t60);
  return {
    name: o.name,
    family: o.family,
    mono: false,
    source(midi, h): SourceOut {
      const fm = midiHz(midi);
      const tl = o.tilt ? o.tilt(h) : 0;
      return { ratio: modes.map((m) => m.hz / fm), db: modes.map((m) => m.db - top + tl * log2(m.hz / f1)) };
    },
    resonator: o.mallet ? (f, h) => rolloffDb(f, o.mallet!(h), o.malletSlope ?? -12) : undefined,
    phase: { rule: "random", align: () => 0 },
    addons: o.addons,
    techniques: o.techniques,
    modeT60: () => t60,
    levelDb: o.levelDb,
  };
}

/**
 * Ideal membrane drum: modes with j ≤ jMax, `hz` = frequency of the (0,1) mode.
 * T60 of each mode = t60 · (f(0,1) / f)^hiExp.
 */
function membraneDrumModes(hz: number, rs: number, jMax: number, radDb: number, t60: number, hiExp: number): Mode[] {
  const ms = membraneModes(rs, jMax, radDb);
  const j01 = ms.find((m) => m.m === 0 && m.n === 1)!.j;
  return ms.map((m) => {
    const f = (hz * m.j) / j01;
    return { hz: f, db: m.db, t60: t60 * Math.pow(hz / f, hiExp) };
  });
}

const lerp = (a: number, b: number, h: number) => a + (b - a) * h;

// ---------------------------------------------------------------------------
// timpani
// ---------------------------------------------------------------------------
const timpaniParams = {
  /** 0 = ideal membrane ratios (1 : 1.34 : 1.66 …), 1 = fully air-loaded harmonic 1 : 1.5 : 2 : 2.5 : 3 (Benade's measured kettledrum) */
  airLoad: 1,
  /** strike radius, r/a (0 = centre, 1 = rim) */
  strikePos: 0.72,
  /** felt mallet contact cutoff at p / f, Hz */
  malletP: 380,
  malletF: 1500,
  /** T60 of the principal (1,1) mode at D3, s */
  ring: 4,
  /** how much faster upper modes die: T60 ∝ ratio^−hiExp */
  hiExp: 0.7,
  /** (0,1) "thud" mode level change, dB */
  thud: -2,
  /** level of the non-preferred modes (n ≥ 2, inharmonic), dB: the player strikes at the nodes' side that favours (m,1) */
  others: -9,
  /** T60 of the (0,1) mode, s (strong radiation → short) */
  thudT60: 0.3,
  /** kettle air stiffening of the symmetric modes (×) */
  kettle: 1.3,
  /** pitch at the strike above the settled pitch (tension), cents (at f) */
  glide: 22,
  /** felt impact noise, dB */
  strike: -21,
  /** roll strokes per second */
  rollRate: 17,
};

const timpani: InstrumentModel<typeof timpaniParams> = {
  name: "timpani",
  family: "membrane",
  params: timpaniParams,
  meta: {
    airLoad: { min: 0, max: 1, step: 0.01, effect: "higher = clearer pitch (modes pulled into a harmonic series); lower = more drum-like clang" },
    strikePos: { min: 0.3, max: 0.95, step: 0.01, effect: "higher = struck nearer the rim: thinner, more upper modes, less thud" },
    malletP: { min: 150, max: 1500, step: 10, effect: "higher = harder mallet sound in soft notes" },
    malletF: { min: 400, max: 4000, step: 50, effect: "higher = harder, brighter loud notes" },
    ring: { min: 0.8, max: 8, step: 0.1, effect: "longer ring of the main tone" },
    hiExp: { min: 0, max: 2, step: 0.05, effect: "higher = upper modes die sooner (darker tail)" },
    thud: { min: -30, max: 6, step: 0.5, effect: "more = more low 'boom' at the hit" },
    others: { min: -30, max: 6, step: 0.5, effect: "more = more inharmonic 'drum' clang at the hit; less = purer, more singing kettle tone" },
    thudT60: { min: 0.05, max: 1.5, step: 0.01, effect: "longer = boomier hit" },
    kettle: { min: 1, max: 1.6, step: 0.01, effect: "higher = thud mode sits higher (stiffer kettle air)" },
    glide: { min: 0, max: 80, step: 1, effect: "more = audible pitch drop just after loud hits" },
    strike: { min: -50, max: -6, step: 1, effect: "more = more felt impact noise" },
    rollRate: { min: 8, max: 26, step: 0.5, effect: "faster single-stroke roll (tremolo)" },
  },
  build(p) {
    // modes up to j ≈ 20 (≈ 5× the principal): the felt mallet still reaches them in loud hits
    const ms = membraneModes(p.strikePos, 17, 3);
    const j11 = ms.find((m) => m.m === 1 && m.n === 1)!.j;
    const shape = ms.map((m) => {
      const ideal = m.j / j11;
      let ratio: number;
      let t60: number;
      let db = m.db;
      if (m.n === 1 && m.m >= 1) {
        // air loading pulls (m,1) to (m+1)/2 (Benade: 1, 1.504, 2.00, 2.494, 2.979 up to (5,1));
        // higher modes are loaded less (shorter wavelength, smaller mass of moving air), so the pull fades
        const a = p.airLoad * (m.m <= 5 ? 1 : Math.exp(-(m.m - 5) / 2.5));
        ratio = ideal + a * ((m.m + 1) / 2 - ideal);
        t60 = p.ring * Math.pow(1 / ratio, p.hiExp);
      } else if (m.m === 0) {
        ratio = ideal * Math.pow(p.kettle, 1 / m.n);
        t60 = p.thudT60 / m.n;
        db += p.thud;
      } else {
        ratio = ideal * (1 - 0.08 * p.airLoad);
        db += p.others;
        t60 = 0.3 * p.ring * Math.pow(1 / ratio, p.hiExp + 0.5);
      }
      return { ratio, t60, db };
    });
    const top = Math.max(...shape.map((s) => s.db));
    const tech: Partial<Record<string, TechniqueSpec>> = {
      tremolo: { use: [{ id: "membrane.roll", params: { rate: p.rollRate } }], remove: ["perc.modes", "onset_pitch"] },
    };
    const spec: ModalSpec = {
      name: "timpani",
      family: "membrane",
      mono: false,
      source(_midi, _h) {
        return { ratio: shape.map((s) => s.ratio), db: shape.map((s) => s.db - top) };
      },
      resonator: (f, h) => rolloffDb(f, lerp(p.malletP, p.malletF, h), -12) + highpassDb(f, 45, 12),
      phase: { rule: "random", align: () => 0 },
      addons: [
        { id: "perc.modes" },
        { id: "onset_pitch", params: { cents: p.glide, tau: 0.12, spread: 0.2, velScale: 0.8 } },
        { id: "strike", params: { level: p.strike, hz: 550, q: 0.6, tau: 0.008, click: -60, velHz: 0.9 } },
        LET_RING,
      ],
      techniques: tech,
      // bigger (lower) drums ring longer
      modeT60: (midi) => {
        const k = Math.pow(midiHz(50) / midiHz(midi), 0.4);
        return shape.map((s) => s.t60 * k);
      },
    };
    return spec;
  },
};

// ---------------------------------------------------------------------------
// bars: xylophone (tuned rosewood bar + tube), bell (glockenspiel, steel bar)
// ---------------------------------------------------------------------------
interface BarOpts {
  name: string;
  /** ratios of modes 1.. */
  ratios: number[];
  strikePos: number;
  /** T60 of the fundamental at C5 (xylophone) / C6 (bell), s */
  ring: number;
  refMidi: number;
  pitchExp: number;
  hiExp: number;
  malletP: number;
  malletF: number;
  /** tube resonance boost on odd harmonics 1, 3 (dB), xylophone only */
  tube: number;
  /** extra dB per mode index (after the strike-shape), e.g. stiffer mallet on upper modes */
  addons: AddOnUse[];
}

function barSpec(o: BarOpts): ModalSpec {
  const shapeDb = o.ratios.map((r, i) => {
    const s = Math.abs(freeBarShape(i + 1, o.strikePos));
    let d = 20 * Math.log10(Math.max(1e-4, s));
    // closed tube under the bar: resonates at the fundamental and its 3rd harmonic
    if (o.tube && (Math.abs(r - 1) < 0.03 || Math.abs(r - 3) < 0.09)) d += o.tube;
    return d;
  });
  const top = Math.max(...shapeDb);
  return {
    name: o.name,
    family: "bar",
    mono: false,
    source: () => ({ ratio: o.ratios.slice(), db: shapeDb.map((d) => d - top) }),
    resonator: (f, h) => rolloffDb(f, lerp(o.malletP, o.malletF, h), -12),
    phase: { rule: "random", align: () => 0 },
    addons: o.addons,
    modeT60: (midi) => {
      const k = Math.pow(midiHz(o.refMidi) / midiHz(midi), o.pitchExp);
      return o.ratios.map((r) => o.ring * k * Math.pow(1 / r, o.hiExp));
    },
  };
}

const xylophoneParams = {
  /** ratio of the 2nd mode after undercut tuning (3 = a twelfth, standard xylophone) */
  tune2: 3,
  /** ratio of the 3rd mode (6 = tuned to the 6th harmonic as on some xylophones; 0 = leave it where the undercut puts it) */
  tune3: 6,
  /** strike position along the bar (0.5 = centre: mode 2 silent) */
  strikePos: 0.38,
  /** T60 of the fundamental at C5, s */
  ring: 0.9,
  /** higher notes die faster: T60 ∝ f^−pitchExp (1 = constant loss factor) */
  pitchExp: 0.85,
  /** wood damping: T60 ∝ ratio^−hiExp (1 = constant loss factor, every mode rings the same number of cycles) */
  hiExp: 1,
  /** mallet contact cutoff at p / f, Hz (hard rosewood/plastic mallet: short contact) */
  malletP: 2500,
  malletF: 9000,
  /** tube resonator boost on the fundamental and 3rd harmonic, dB */
  tube: 5,
  /** mallet click level, dB */
  click: -13,
};

const xylophone: InstrumentModel<typeof xylophoneParams> = {
  name: "xylophone",
  family: "bar",
  params: xylophoneParams,
  meta: {
    tune2: { min: 2.76, max: 4, step: 0.01, effect: "ratio of the 2nd mode: 3 = xylophone twelfth, 4 = marimba-like double octave, 2.76 = untuned bar" },
    tune3: { min: 0, max: 10, step: 0.05, effect: "ratio of the 3rd mode: 6 = tuned to the 6th harmonic (sweeter, more 'tuned'); 0 = untuned (where the undercut leaves it, ≈ 5.9)" },
    strikePos: { min: 0.3, max: 0.5, step: 0.01, effect: "nearer 0.5 = struck at the centre: rounder, less 2nd mode" },
    ring: { min: 0.2, max: 3, step: 0.05, effect: "longer ring" },
    pitchExp: { min: 0, max: 1.5, step: 0.05, effect: "higher = high notes much shorter than low notes" },
    hiExp: { min: 0, max: 2.5, step: 0.05, effect: "higher = upper modes vanish sooner (woodier)" },
    malletP: { min: 800, max: 6000, step: 100, effect: "harder mallet at soft dynamics" },
    malletF: { min: 2000, max: 14000, step: 100, effect: "harder mallet at loud dynamics" },
    tube: { min: 0, max: 12, step: 0.5, effect: "more = stronger, rounder fundamental and twelfth (resonator tube)" },
    click: { min: -40, max: -4, step: 1, effect: "more = more mallet click" },
  },
  build(p) {
    const s = p.tune2 / freeBarRatio(2);
    // undercut tuning moves mode 2 (and roughly scales the modes above it); mode 3 may be tuned on its own
    const r3 = p.tune3 > 0 ? p.tune3 : freeBarRatio(3) * s;
    const ratios = [1, p.tune2, r3, freeBarRatio(4) * s, freeBarRatio(5) * s];
    return barSpec({
      name: "xylophone",
      ratios,
      strikePos: p.strikePos,
      ring: p.ring,
      refMidi: 72,
      pitchExp: p.pitchExp,
      hiExp: p.hiExp,
      malletP: p.malletP,
      malletF: p.malletF,
      tube: p.tube,
      addons: [
        { id: "perc.modes" },
        // hard mallet on wood: a dry 'knock' centred a few kHz up, over in ~2 ms
        { id: "strike", params: { level: p.click, hz: 3000, q: 0.7, tau: 0.002, click: p.click - 6, velHz: 0.6 } },
        LET_RING,
      ],
    });
  },
};

const bellParams = {
  /** strike position along the bar */
  strikePos: 0.46,
  /** number of bending modes (modes 4–6 lie near 2 : 3 : 4, the glockenspiel's bright 'sparkle') */
  modes: 6,
  /** T60 of the fundamental at C6, s */
  ring: 3.2,
  pitchExp: 0.5,
  /** steel damping: T60 ∝ ratio^−hiExp */
  hiExp: 1,
  malletP: 3500,
  malletF: 12000,
  /** mallet click, dB */
  click: -20,
  /** inharmonic upper modes level change, dB */
  upper: -8,
};

const bell: InstrumentModel<typeof bellParams> = {
  name: "bell",
  family: "bar",
  params: bellParams,
  meta: {
    strikePos: { min: 0.3, max: 0.5, step: 0.01, effect: "nearer 0.5 = purer (2nd mode silent)" },
    modes: { min: 2, max: 6, step: 1, effect: "more = more metallic inharmonic overtones" },
    ring: { min: 0.5, max: 8, step: 0.1, effect: "longer ring" },
    pitchExp: { min: 0, max: 1.5, step: 0.05, effect: "higher = high notes much shorter" },
    hiExp: { min: 0, max: 2, step: 0.05, effect: "higher = overtones die sooner (sweeter tail)" },
    malletP: { min: 1000, max: 10000, step: 100, effect: "harder mallet at soft dynamics" },
    malletF: { min: 3000, max: 18000, step: 100, effect: "harder mallet at loud dynamics" },
    click: { min: -40, max: -6, step: 1, effect: "more = more mallet 'tink'" },
    upper: { min: -20, max: 6, step: 0.5, effect: "more = louder inharmonic overtones (more clangy)" },
  },
  build(p) {
    const n = Math.max(2, Math.min(6, Math.round(p.modes)));
    const ratios = Array.from({ length: n }, (_, i) => freeBarRatio(i + 1));
    const spec = barSpec({
      name: "bell",
      ratios,
      strikePos: p.strikePos,
      ring: p.ring,
      refMidi: 84,
      pitchExp: p.pitchExp,
      hiExp: p.hiExp,
      malletP: p.malletP,
      malletF: p.malletF,
      tube: 0,
      addons: [
        { id: "perc.modes" },
        { id: "strike", params: { level: p.click, hz: 6000, q: 0.9, tau: 0.001, click: p.click - 6, velHz: 0.6 } },
        LET_RING,
      ],
    });
    const src = spec.source;
    spec.source = (m, h) => {
      const s = src(m, h);
      return { ratio: s.ratio, db: s.db.map((d, i) => (i === 0 ? d : d + p.upper)) };
    };
    return spec;
  },
};

// ---------------------------------------------------------------------------
// drum_kit: membranes (kick, snare, toms, side stick, clap) + plates (hats, cymbals)
// ---------------------------------------------------------------------------
const drumParams = {
  /** kick (0,1) mode, Hz */
  kickHz: 55,
  /** kick pitch at the hit above the settled pitch, cents */
  kickDrop: 700,
  /** kick T60, s */
  kickDecay: 0.5,
  /** kick resonant (front) head level re. the batter's (0,1) mode, dB */
  kickReso: -6,
  /** kick beater click level, dB */
  kickClick: -20,
  /** snare (0,1) mode, Hz */
  snareHz: 190,
  /** snare head T60, s */
  snareDecay: 0.32,
  /** snare wires level, dB re. head */
  wires: -8,
  /** snare wires T60, s */
  wireDecay: 0.24,
  /** side stick: fundamental of the stick (free–free hickory rod ≈ 40 cm), Hz */
  stickHz: 420,
  /** lowest floor tom (F2) (0,1) mode, Hz */
  tomLow: 80,
  /** tom tuning: semitones of drum pitch per semitone of note */
  tomSpread: 1.5,
  /** tom T60 (lowest tom), s */
  tomDecay: 0.9,
  /** closed hi-hat T60, s */
  hatDecay: 0.09,
  /** open hi-hat T60, s */
  openDecay: 1.1,
  /** cymbal/hat brightness, dB per octave */
  cymbalBright: 0,
  /** cymbal/hat turbulence: random per-mode level wander (± dB), which smears the mode lines into noise */
  cymbalChaos: 5,
  /** crash T60 of the low modes, s */
  crashDecay: 3.5,
  /** ride T60 of the low modes, s */
  rideDecay: 3,
};

type DrumP = typeof drumParams;

const KIT_SEED = { hat: 0x4a7c01, crash: 0xc4a581, ride: 0x91de07 };

/**
 * Tension modulation (Avanzini & Marogna): the extra tension, and so the pitch rise, is about
 * proportional to the vibration energy, which falls twice as fast as the amplitude.
 * So the glide settles with τ = T60 / (2 · ln 1000).
 */
const glideTau = (t60: number) => t60 / (2 * 6.9078);

function kick(p: DrumP, scaleHz: number, scaleT: number): ModalSpec {
  const hz = p.kickHz * scaleHz;
  const t60 = p.kickDecay * scaleT;
  // beater a little off-centre: mostly the symmetric modes; pillow damps upper modes hard
  const batter = membraneDrumModes(hz, 0.18, 12, 6, t60, 1.6);
  const top = Math.max(...batter.map((m) => m.db));
  // resonant (front) head, driven through the shell air: its own (0,1) mode, tuned a little higher, weaker
  const reso: Mode[] = [
    { hz: hz * 1.12, db: top + p.kickReso, t60: t60 * 0.9 },
    { hz: hz * 1.12 * 1.594, db: top + p.kickReso - 10, t60: t60 * 0.35 },
  ];
  return modalSpec({
    name: "drum_kit:kick",
    family: "membrane",
    modes: batter.concat(reso),
    mallet: (h) => lerp(700, 2200, h),
    levelDb: 0,
    addons: [
      { id: "perc.modes" },
      { id: "onset_pitch", params: { cents: p.kickDrop, tau: glideTau(t60), spread: 0.08, velScale: 0.6 } },
      // felt/plastic beater on the batter head: a short 2–4 kHz 'click' that gives the kick its attack
      { id: "strike", params: { level: p.kickClick, hz: 3200, q: 0.6, tau: 0.004, click: p.kickClick - 8, velHz: 0.6 } },
      LET_RING,
    ],
  });
}

function snare(p: DrumP, o: { rs: number; hzK: number; wires: number; click: number; level: number }): ModalSpec {
  const hz = p.snareHz * o.hzK;
  return modalSpec({
    name: "drum_kit:snare",
    family: "membrane",
    modes: membraneDrumModes(hz, o.rs, 22, 3, p.snareDecay, 0.6),
    mallet: (h) => lerp(2500, 8000, h),
    levelDb: o.level,
    addons: [
      { id: "perc.modes" },
      // wires slap the lower head: a buzz pulsing with the head (not steady hiss), broad 1.2–10 kHz
      { id: "snare.wires", params: { level: p.wires + o.wires, lo: 1200, hi: 9000, t60: p.wireDecay, t60b: p.wireDecay * 2.2, mixDb: -12, buzz: 0.7, headHz: hz } },
      { id: "onset_pitch", params: { cents: 60, tau: glideTau(p.snareDecay), spread: 0.2, velScale: 0.6 } },
      { id: "strike", params: { level: o.click, hz: 2200, q: 0.7, tau: 0.003, click: o.click - 4, velHz: 0.6 } },
      LET_RING,
    ],
  });
}

function sideStick(p: DrumP): ModalSpec {
  // tip resting on the head near the rim: the head rings only a little, at its rim-side modes
  const head = membraneDrumModes(p.snareHz, 0.9, 14, 3, 0.1, 0.6).map((m) => ({ ...m, db: m.db - 4 }));
  const htop = Math.max(...head.map((m) => m.db));
  // the stick knocked on the hoop rings as a free–free rod (hickory, ~40 cm: f1 ≈ 360–450 Hz), very damped by the hand
  const stick: Mode[] = [1, 2, 3, 4].map((n) => ({ hz: p.stickHz * freeBarRatio(n), db: htop + 4 - 3 * (n - 1), t60: 0.07 / Math.sqrt(n) }));
  return modalSpec({
    name: "drum_kit:side_stick",
    family: "membrane",
    modes: head.concat(stick),
    mallet: (h) => lerp(3000, 6000, h),
    levelDb: -11,
    addons: [
      { id: "perc.modes" },
      { id: "snare.wires", params: { level: p.wires - 16, lo: 1500, hi: 7000, t60: 0.08, t60b: 0.16, buzz: 0.6, headHz: p.snareHz } },
      // wood on metal hoop: a short knock, mid-high but not hissy
      { id: "strike", params: { level: -12, hz: 1800, q: 1, tau: 0.002, click: -16, velHz: 0.4 } },
      LET_RING,
    ],
  });
}

function clap(): ModalSpec {
  // the air pocket between cupped palms: one broad cavity resonance (very short T60 = wide peak)
  const modes: Mode[] = [
    { hz: 950, db: 0, t60: 0.025 },
    { hz: 1500, db: -6, t60: 0.02 },
  ];
  return modalSpec({
    name: "drum_kit:clap",
    family: "membrane",
    modes,
    levelDb: -19,
    addons: [{ id: "perc.modes" }, { id: "clap.bursts", params: { level: 4, hz: 1150, q: 0.6, count: 4, gap: 0.0085, tail: 0.055 } }, LET_RING],
  });
}

function tom(p: DrumP, midi: number): ModalSpec {
  const hz = p.tomLow * Math.pow(2, ((midi - 41) * p.tomSpread) / 12);
  const t60 = p.tomDecay * Math.pow(p.tomLow / hz, 0.5);
  return modalSpec({
    name: "drum_kit:tom",
    family: "membrane",
    // modes up to j ≈ 24 (≈ 10× the (0,1) mode) so the stick reaches into the 1–2 kHz 'skin' region
    modes: membraneDrumModes(hz, 0.35, 24, 4, t60, 0.9),
    mallet: (h) => lerp(1500, 5000, h),
    levelDb: -7,
    addons: [
      { id: "perc.modes" },
      { id: "onset_pitch", params: { cents: 150, tau: glideTau(t60), spread: 0.15, velScale: 0.7 } },
      { id: "strike", params: { level: -15, hz: 2200, q: 0.7, tau: 0.003, click: -20, velHz: 0.6 } },
      LET_RING,
    ],
  });
}

/** Plate modes → Mode[] with T60 = t60 · (ref/f)^hiExp · per-mode scatter. */
function plateModes(cloud: PlateMode[], t60: number, hiExp: number, ref = 600): Mode[] {
  return cloud.map((m) => ({ hz: m.hz, db: m.db, t60: t60 * Math.pow(ref / m.hz, hiExp) * m.tFac }));
}

/**
 * Turbulence: thin plates struck hard pass energy between modes (Touzé, Chaigne), so each mode line wanders and
 * smears. Per-mode random level wander, slow for low modes and faster up the cloud (the add-on's rate grows with k).
 */
const chaos = (p: DrumP, k: number, rate: number): AddOnUse => ({ id: "fluctuation", params: { cents: 0, ampDb: 0, specDb: p.cymbalChaos * k, rate } });

const HAT_CLOUD = () => plateCloud({ seed: KIT_SEED.hat, n: 110, lo: 2200, hi: 16000, dome: 5, domeLo: 600, domeHi: 2200, domeDb: -14, scatter: 4, split: 0.006 });

function hat(p: DrumP, kind: "closed" | "pedal" | "open"): ModalSpec {
  const t60 = kind === "closed" ? p.hatDecay : kind === "pedal" ? p.hatDecay * 0.6 : p.openDecay;
  const bright = p.cymbalBright + (kind === "pedal" ? -3 : 0);
  const addons: AddOnUse[] = [
    { id: "perc.modes" },
    { id: "plate.sizzle", params: { level: kind === "pedal" ? -6 : kind === "closed" ? -4 : -3, hz: kind === "pedal" ? 4000 : 5000, lpHz: 12000, t60: t60 * 0.9, bloom: kind === "open" ? 0.006 : 0.001 } },
    kind === "pedal"
      ? { id: "strike", params: { level: -14, hz: 1800, q: 1, tau: 0.004, click: -40, velHz: 0.3 } }
      : { id: "strike", params: { level: -14, hz: 7000, q: 0.7, tau: 0.0012, click: -16, velHz: 0.5 } },
    chaos(p, kind === "open" ? 1 : 0.6, kind === "open" ? 2.5 : 4),
    LET_RING,
  ];
  if (kind === "open") addons.push({ id: "plate.spread", params: { amount: 6, pivot: 6000, span: 1.2, time: 0.012 } });
  return modalSpec({
    name: `drum_kit:${kind}_hat`,
    family: "plate",
    // two plates clamped together: the low (large-area) modes are damped hardest, so a closed hat
    // keeps only its top; the open hat rings more evenly
    modes: plateModes(HAT_CLOUD(), t60, kind === "open" ? 0.15 : -0.3, 6000),
    tilt: (h) => lerp(-5, -2, h) + bright,
    levelDb: kind === "open" ? -19 : kind === "closed" ? -16 : -19,
    addons,
  });
}

function crash(p: DrumP): ModalSpec {
  const cloud = plateCloud({ seed: KIT_SEED.crash, n: 200, lo: 350, hi: 16000, dome: 8, domeLo: 200, domeHi: 800, domeDb: -8, scatter: 5, split: 0.005 });
  return modalSpec({
    name: "drum_kit:crash",
    family: "plate",
    modes: plateModes(cloud, p.crashDecay, 0.2),
    tilt: (h) => lerp(-4.5, -1.5, h) + p.cymbalBright,
    levelDb: -14,
    addons: [
      { id: "perc.modes" },
      // taper makes the crash cascade almost immediate (Touzé): only a short, shallow bloom
      { id: "plate.spread", params: { amount: 8, pivot: 2500, span: 2.5, time: 0.02, velScale: 0.6 } },
      { id: "plate.sizzle", params: { level: -6, hz: 1800, lpHz: 13000, t60: p.crashDecay * 0.75, bloom: 0.01, velScale: 5 } },
      { id: "strike", params: { level: -14, hz: 5000, q: 0.7, tau: 0.002, click: -16, velHz: 0.5 } },
      chaos(p, 1, 3),
      LET_RING,
    ],
  });
}

function ride(p: DrumP): ModalSpec {
  const cloud = plateCloud({ seed: KIT_SEED.ride, n: 110, lo: 400, hi: 13000, dome: 6, domeLo: 320, domeHi: 1300, domeDb: -5, scatter: 4, split: 0.004 });
  return modalSpec({
    name: "drum_kit:ride",
    family: "plate",
    modes: plateModes(cloud, p.rideDecay, 0.2),
    tilt: (h) => lerp(-4.5, -2, h) + p.cymbalBright,
    levelDb: -16,
    addons: [
      { id: "perc.modes" },
      { id: "plate.spread", params: { amount: 6, pivot: 2500, span: 2, time: 0.02, velScale: 0.5 } },
      { id: "plate.sizzle", params: { level: -9, hz: 2200, lpHz: 14000, t60: p.rideDecay * 0.5, bloom: 0.03, velScale: 4 } },
      { id: "strike", params: { level: -10, hz: 5500, q: 0.9, tau: 0.0015, click: -14, velHz: 0.4 } },
      // a thick ride is driven gently: less turbulence, so the stick 'ping' stays defined
      chaos(p, 0.6, 2),
      LET_RING,
    ],
  });
}

const drumKit: InstrumentModel<DrumP> = {
  name: "drum_kit",
  family: "membrane",
  params: drumParams,
  meta: {
    kickHz: { min: 35, max: 90, step: 1, effect: "higher = tighter, higher kick" },
    kickDrop: { min: 0, max: 1500, step: 10, effect: "more = punchier kick (bigger pitch drop at the hit)" },
    kickDecay: { min: 0.1, max: 1.5, step: 0.01, effect: "longer = boomier kick" },
    kickReso: { min: -30, max: 0, step: 0.5, effect: "more = more front-head ring (rounder, longer boom)" },
    kickClick: { min: -30, max: 0, step: 0.5, effect: "more = more beater click (attack that cuts through a mix)" },
    snareHz: { min: 140, max: 300, step: 1, effect: "higher = tighter, higher snare" },
    snareDecay: { min: 0.08, max: 1, step: 0.01, effect: "longer = more ringing snare head" },
    wires: { min: -30, max: 10, step: 0.5, effect: "more = more snare-wire rattle" },
    wireDecay: { min: 0.05, max: 0.8, step: 0.01, effect: "longer = longer wire rattle" },
    stickHz: { min: 250, max: 900, step: 5, effect: "higher = higher, thinner side-stick 'tock'" },
    tomLow: { min: 55, max: 130, step: 1, effect: "pitch of the floor tom (all toms follow)" },
    tomSpread: { min: 0.5, max: 3, step: 0.05, effect: "higher = wider pitch steps between toms" },
    tomDecay: { min: 0.15, max: 2.5, step: 0.05, effect: "longer = more resonant toms" },
    hatDecay: { min: 0.03, max: 0.4, step: 0.005, effect: "longer = looser closed hi-hat" },
    openDecay: { min: 0.3, max: 3, step: 0.05, effect: "longer = longer open hi-hat wash" },
    cymbalBright: { min: -4, max: 4, step: 0.1, effect: "more = brighter hats and cymbals" },
    cymbalChaos: { min: 0, max: 10, step: 0.5, effect: "more = noisier, washier cymbals (mode lines smear); 0 = clean, glassy modes" },
    crashDecay: { min: 0.8, max: 8, step: 0.1, effect: "longer crash" },
    rideDecay: { min: 1, max: 10, step: 0.1, effect: "longer ride wash" },
  },
  build(p) {
    const cache = new Map<number, ModalSpec | null>();
    const make = (midi: number): ModalSpec | null => {
      switch (midi) {
        case 35:
          return kick(p, Math.pow(2, -2 / 12), 1.2);
        case 36:
          return kick(p, 1, 1);
        case 37:
          return sideStick(p);
        case 38:
          return snare(p, { rs: 0.4, hzK: 1, wires: 0, click: -12, level: -15 });
        case 39:
          return clap();
        case 40: // struck nearer the rim, harder: brighter, more stick
          return snare(p, { rs: 0.75, hzK: 1.06, wires: -2, click: -8, level: -15 });
        case 41:
        case 43:
        case 45:
        case 47:
        case 48:
        case 50:
          return tom(p, midi);
        case 42:
          return hat(p, "closed");
        case 44:
          return hat(p, "pedal");
        case 46:
          return hat(p, "open");
        case 49:
          return crash(p);
        case 51:
          return ride(p);
        default:
          return null;
      }
    };
    return (midi: number) => {
      if (!cache.has(midi)) {
        const s = make(midi);
        // kit piece, so drum add-ons (hat.open, snare.off…) validate the same as on the physical kit; this
        // additive kit has no physics for them and plays those notes as normal
        if (s) s.piece = drumPiece(midi);
        cache.set(midi, s);
      }
      return cache.get(midi)!;
    };
  },
};

export const PERCUSSION_MODELS: Record<string, InstrumentModel<any>> = { timpani, drum_kit: drumKit, xylophone, bell };
