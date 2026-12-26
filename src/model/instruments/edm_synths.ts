/**
 * Pitched electronic instruments of dance and pop music: supersaw, synth_pluck, bass_808, wobble_bass.
 *
 * Design values; sources: the principles of subtractive synthesis (detuned oscillators → resonant low-pass → amplifier, each
 * with its envelope), and for the basses the usual studio layout: a clean sine carries the low end, the overdriven and
 * filtered part sits above it. All detunings, times and cutoffs are design values, tuned by ear and by measuring our own
 * output; no numbers measured from recordings or from hardware are used.
 */
import { ampEnv, clamp, CTRL, lerp, line, Lp4, OS, runVoice, setting, smooth, Svf, Vco } from "../physical/synth.js";
import { EDM_DEFAULTS } from "../addons/edm.js";
import type { InstrumentModel, ModelSpec, PhysicalVoice } from "../types.js";

/** what a physical voice never uses */
const UNUSED = { source: () => ({ ratio: [1], db: [0] }), phase: { rule: "random" as const, align: () => 0 } };
/** the score's vibrato works; none by default */
const NO_VIBRATO = { id: "vibrato", params: { depth: 0, rate: 5.5, delay: 0.2, fade: 0.25, ampDb: 0, jitter: 0 } };

function spec(name: string, mono: boolean, physical: PhysicalVoice, x: Partial<ModelSpec> = {}): ModelSpec {
  return { name, family: "electronic", mono, ...UNUSED, addons: [NO_VIBRATO], physical, ...x };
}

/** keyboard-tracked cutoff: `oct` octaves above `base` Hz at middle C, following the pitch by `track` */
const cutoffHz = (base: number, oct: number, f: number, track: number) => base * Math.pow(2, oct) * Math.pow(f / 261.6, track);

// ---------------------------------------------------------------------------
// supersaw: seven saws a little out of tune, per side
// ---------------------------------------------------------------------------
/** places of the seven saws in the spread; uneven, so that no two pairs beat together */
const SPREAD = [-1, -0.61, -0.27, 0, 0.31, 0.68, 1.04];
const SUPERSAW = {
  /** level of each side saw re. the middle one */
  side: 0.8,
  /** cutoff at middle C with the filter setting at 0, Hz */
  cutoff: 420,
  /** octaves the filter setting opens it by */
  open: 5.2,
  res: 0.8,
  /** extra octaves at the note's start: the bite */
  bite: 0.9,
  biteTau: 0.09,
  /** level held after the attack, 0..1 */
  sustain: 0.8,
};
const supersawVoice = (p: typeof SUPERSAW): PhysicalVoice => (n, io) => {
  const srx = io.sr * OS;
  const l = line(n, io);
  const spreadCents = 3 + 42 * Math.pow(setting(n, "saw.detune", EDM_DEFAULTS.supersaw["saw.detune"]), 1.5);
  const bright = setting(n, "synth.cutoff", EDM_DEFAULTS.supersaw["synth.cutoff"]);
  const attack = (0.004 + 1.2 * Math.pow(setting(n, "synth.attack", EDM_DEFAULTS.supersaw["synth.attack"]), 1.8)) * Math.max(0.5, n.attackScale);
  const release = 0.12 + 3 * Math.pow(setting(n, "synth.release", EDM_DEFAULTS.supersaw["synth.release"]), 2);
  const env = { attack, decay: 0.25, sustain: p.sustain, release };
  const osc = SPREAD.map(() => new Vco(io.rng()));
  const ratio = SPREAD.map((c) => Math.pow(2, (c * spreadCents) / 1200));
  const amp = SPREAD.map((c) => (c === 0 ? 1 : p.side));
  const norm = 1 / Math.sqrt(amp.reduce((s, a) => s + a * a, 0));
  const lp = new Svf(srx);
  // the saws beat against each other below the note as well: keep that rumble out of the mix
  const hp = new Svf(srx);
  let dt = 0;
  let a = 0;
  let da = 0;
  return runVoice(n.dur + release, io.sr, (t) => {
    const f = l.f(t);
    dt = f / srx;
    const h = n.hAt ? n.hAt(t) : n.h;
    const oct = p.open * bright + 1.3 * (h - 0.7) + p.bite * Math.exp(-t / p.biteTau);
    lp.set(clamp(cutoffHz(p.cutoff, oct, f, 0.35), 60, 19000), p.res);
    hp.set(0.7 * f, 0.7);
    const next = ampEnv(t + CTRL / srx, n.dur, env) * l.level(t) * io.gainAt(t);
    if (t === 0) a = 0;
    da = (next - a) / CTRL;
  }, () => {
    let s = 0;
    for (let j = 0; j < 7; j++) s += osc[j].saw(dt * ratio[j]) * amp[j];
    a += da;
    return lp.lp(hp.hp(s * norm)) * a;
  });
};

const supersaw: InstrumentModel<typeof SUPERSAW> = {
  name: "supersaw",
  family: "electronic",
  params: SUPERSAW,
  meta: {
    side: { min: 0, max: 1.5, step: 0.05, effect: "louder side saws: thicker, less focused" },
    cutoff: { min: 100, max: 2000, step: 10, effect: "brighter at every filter setting" },
    open: { min: 2, max: 6, step: 0.1, effect: "wider range of the filter setting" },
    res: { min: 0.5, max: 4, step: 0.05, effect: "more whistle at the cutoff" },
    bite: { min: 0, max: 3, step: 0.1, effect: "brighter note starts" },
    biteTau: { min: 0.01, max: 0.5, step: 0.01, effect: "the bright start lasts longer" },
    sustain: { min: 0.2, max: 1, step: 0.05, effect: "held notes stay louder" },
  },
  // two stacks with their own phases, left and right: that is where the width comes from
  build: (p) => spec("supersaw", false, supersawVoice(p), { ensemble: { players: 2, detuneCents: 0, spreadSec: 0, width: 0.8 } }),
};

// ---------------------------------------------------------------------------
// synth_pluck: saw + pulse through a filter that snaps shut
// ---------------------------------------------------------------------------
const PLUCK = {
  /** pulse re. saw */
  pulse: 0.6,
  width: 0.32,
  detune: 7,
  cutoff: 260,
  open: 2.2,
  /** octaves the filter falls after the strike */
  snap: 3.6,
  res: 1.5,
};
const pluckVoice = (p: typeof PLUCK): PhysicalVoice => (n, io) => {
  const srx = io.sr * OS;
  const l = line(n, io);
  const len = setting(n, "synth.decay", EDM_DEFAULTS.synth_pluck["synth.decay"]);
  const bright = setting(n, "synth.cutoff", EDM_DEFAULTS.synth_pluck["synth.cutoff"]);
  // high notes die sooner, as on any plucked thing
  const key = Math.pow(261.6 / n.f0, 0.25);
  const fTau = 0.022 * Math.pow(12, len) * key;
  const aTau = 0.06 * Math.pow(14, len) * key;
  const release = 0.12 + 0.5 * len;
  const ring = Math.min(n.dur, 7 * aTau);
  const o = [new Vco(io.rng()), new Vco(io.rng()), new Vco(io.rng())];
  const r = Math.pow(2, p.detune / 1200);
  const lp = new Lp4(srx);
  let dt = 0;
  let a = 0;
  let da = 0;
  return runVoice(ring + release, io.sr, (t) => {
    const f = l.f(t);
    dt = f / srx;
    const h = n.hAt ? n.hAt(t) : n.h;
    const oct = p.open * bright * 2 - 0.6 + 0.9 * (h - 0.7) + p.snap * (0.6 + 0.5 * h) * Math.exp(-t / fTau);
    lp.set(clamp(cutoffHz(p.cutoff, oct, f, 0.55), 50, 19000), p.res);
    const held = Math.exp(-Math.min(t, n.dur) / aTau);
    const next = Math.min(1, (t + CTRL / srx) / 0.0015) * held * (t > n.dur ? Math.exp((-6.9 * (t - n.dur)) / release) : 1) * l.level(t) * io.gainAt(t);
    da = (next - a) / CTRL;
  }, () => {
    a += da;
    return lp.lp((o[0].saw(dt * r) + o[1].saw(dt / r)) * 0.7 + p.pulse * o[2].pulse(dt, p.width)) * a;
  });
};
const synthPluck: InstrumentModel<typeof PLUCK> = {
  name: "synth_pluck",
  family: "electronic",
  params: PLUCK,
  meta: {
    pulse: { min: 0, max: 1.5, step: 0.05, effect: "hollower, woodier" },
    width: { min: 0.1, max: 0.5, step: 0.01, effect: "0.5 = hollow, small = nasal" },
    detune: { min: 0, max: 30, step: 1, effect: "more chorus" },
    cutoff: { min: 80, max: 1000, step: 10, effect: "brighter at every filter setting" },
    open: { min: 0.5, max: 4, step: 0.1, effect: "wider range of the filter setting" },
    snap: { min: 0, max: 6, step: 0.1, effect: "brighter, more percussive start" },
    res: { min: 0.5, max: 6, step: 0.1, effect: "more squelch" },
  },
  build: (p) => spec("synth_pluck", false, pluckVoice(p), { ensemble: { players: 2, detuneCents: 3, spreadSec: 0, width: 0.6 } }),
};

// ---------------------------------------------------------------------------
// bass_808: a long sine with a knock in front, overdriven
// ---------------------------------------------------------------------------
const B808 = {
  /** the knock: how far above the note it starts (× the note), and how fast it falls, s */
  punch: 2.6,
  punchTau: 0.0065,
  /** a little asymmetry of the overdrive: even harmonics, so small speakers hear the octave */
  bias: 0.22,
};
const b808Voice = (p: typeof B808): PhysicalVoice => (n, io) => {
  const srx = io.sr * OS;
  const l = line(n, io, 0.03);
  const drive = setting(n, "synth.drive", EDM_DEFAULTS.bass_808["synth.drive"]);
  const g = 0.9 + 14 * Math.pow(drive, 1.5);
  const len = setting(n, "synth.decay", EDM_DEFAULTS.bass_808["synth.decay"]);
  /** the sine dies by this time constant while the key is down */
  const tau = 0.12 * Math.pow(24, len);
  const release = 0.07;
  const punch = p.punch * (0.4 + 0.8 * n.h);
  const b = p.bias * drive;
  const off = Math.tanh(b);
  // the drive makes the tone louder; take most of it back so the setting changes colour, not level
  const back = 1 / Math.max(0.35, Math.tanh(0.8 * g));
  const tone = new Svf(srx);
  let ph = 0;
  let dt = 0;
  let a = 0;
  let da = 0;
  return runVoice(n.dur + release, io.sr, (t) => {
    const f = l.f(t) * (1 + punch * Math.exp(-t / p.punchTau));
    dt = f / srx;
    // the top of the overdrive closes as the note dies
    tone.set(clamp((500 + 3200 * drive) * (0.5 + 0.5 * Math.exp(-t / (0.5 * tau))) * Math.pow(f / 55, 0.3), 200, 9000), 0.7);
    const next = Math.min(1, (t + CTRL / srx) / 0.002) * Math.exp(-t / tau) * (t > n.dur ? Math.exp((-6.9 * (t - n.dur)) / release) : 1);
    da = (next - a) / CTRL;
  }, (t) => {
    a += da;
    ph += dt;
    if (ph >= 1) ph -= 1;
    return tone.lp((Math.tanh(g * a * Math.sin(2 * Math.PI * ph) + b) - off) * back) * l.level(t) * io.gainAt(t);
  });
};
const bass808: InstrumentModel<typeof B808> = {
  name: "bass_808",
  family: "electronic",
  params: B808,
  meta: {
    punch: { min: 0, max: 8, step: 0.1, effect: "harder knock at the start" },
    punchTau: { min: 0.002, max: 0.05, step: 0.0005, effect: "longer pitch fall: more tom-like" },
    bias: { min: 0, max: 0.8, step: 0.02, effect: "more octave in the overdrive" },
  },
  build: (p) => spec("bass_808", true, b808Voice(p)),
};

// ---------------------------------------------------------------------------
// wobble_bass: detuned saws, overdrive, a filter that opens and closes in time, and a clean sub
// ---------------------------------------------------------------------------
const WOBBLE = {
  detune: 14,
  /** closed cutoff at middle C, Hz */
  cutoff: 330,
  /** octaves a full wobble opens the filter by */
  sweep: 5.5,
  res: 2.4,
  /** clean sine under it, re. the rest */
  sub: 0.6,
  /** the overdriven part */
  mid: 1.7,
  /** overdrive after the filter: warmth, not a snarl */
  drive: 2,
  /** share of a wobble spent opening */
  rise: 0.24,
};
const wobbleVoice = (p: typeof WOBBLE): PhysicalVoice => (n, io) => {
  const srx = io.sr * OS;
  const l = line(n, io, 0.03);
  const beats = setting(n, "wobble.beats", EDM_DEFAULTS.wobble_bass["wobble.beats"]);
  const depth = setting(n, "wobble.depth", EDM_DEFAULTS.wobble_bass["wobble.depth"]);
  const bright = setting(n, "synth.cutoff", EDM_DEFAULTS.wobble_bass["synth.cutoff"]);
  const period = beats * (n.beat ?? 0.5);
  const release = 0.06;
  const o = [new Vco(io.rng()), new Vco(io.rng()), new Vco(io.rng())];
  const r = Math.pow(2, p.detune / 1200);
  const lp = new Lp4(srx);
  const dc = new Svf(srx, 30, 0.7);
  const low = new Svf(srx);
  let ph = 0;
  let dt = 0;
  let a = 0;
  let da = 0;
  let lev = 1;
  let mid = p.mid;
  const g = p.drive;
  const env = { attack: 0.004, decay: 0.2, sustain: 0.88, release };
  return runVoice(n.dur + release, io.sr, (t) => {
    const f = l.f(t);
    dt = f / srx;
    // opens fast, closes slowly: "wow", with its bright moment near the beat
    let w = 0.45;
    if (period > 0.02) {
      const u = (t / period) % 1;
      w = u < p.rise ? smooth(u / p.rise) : 1 - smooth((u - p.rise) / (1 - p.rise));
    }
    const h = n.hAt ? n.hAt(t) : n.h;
    const oct = 3.2 * (bright - 0.5) + 0.8 * (h - 0.7) + p.sweep * (period > 0.02 ? depth * w + (1 - depth) * 0.45 : w);
    lp.set(clamp(cutoffHz(p.cutoff, oct, f, 0.25), 40, 16000), p.res);
    // overdrive evens out the level, so the closed filter also has to get quieter
    mid = p.mid * (period > 0.02 ? lerp(1, 0.22 + 0.9 * w, depth) : 1);
    // the sub owns everything below the second harmonic
    low.set(1.4 * f, 0.7);
    lev = l.level(t) * io.gainAt(t);
    da = (ampEnv(t + CTRL / srx, n.dur, env) - a) / CTRL;
  }, () => {
    a += da;
    ph += dt;
    if (ph >= 1) ph -= 1;
    const saws = (o[0].saw(dt * r) + o[1].saw(dt / r) + 0.7 * o[2].saw(dt * 0.5)) * 0.6;
    const x = lp.lp(Math.tanh(1.5 * saws));
    const y = Math.tanh(g * dc.hp(x)) / Math.tanh(0.6 * g);
    return (mid * low.hp(y) + p.sub * Math.sin(2 * Math.PI * ph)) * a * lev;
  });
};
const wobbleBass: InstrumentModel<typeof WOBBLE> = {
  name: "wobble_bass",
  family: "electronic",
  params: WOBBLE,
  meta: {
    detune: { min: 0, max: 50, step: 1, effect: "faster beating between the saws" },
    cutoff: { min: 60, max: 800, step: 10, effect: "brighter when closed" },
    sweep: { min: 1, max: 7, step: 0.1, effect: "opens further" },
    res: { min: 0.5, max: 8, step: 0.1, effect: "more vocal, whistling sweep" },
    sub: { min: 0, max: 2, step: 0.05, effect: "more clean low end" },
    mid: { min: 0, max: 3, step: 0.05, effect: "more of the overdriven part" },
    drive: { min: 0.5, max: 6, step: 0.1, effect: "rougher" },
    rise: { min: 0.05, max: 0.9, step: 0.01, effect: "later bright moment in each wobble" },
  },
  build: (p) => spec("wobble_bass", true, wobbleVoice(p)),
};

export const EDM_SYNTH_MODELS: Record<string, InstrumentModel<any>> = { supersaw, synth_pluck: synthPluck, bass_808: bass808, wobble_bass: wobbleBass };
