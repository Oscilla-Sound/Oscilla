/**
 * Unpitched electronic instruments: drum_machine (a synthesized kit) and transition_fx (risers, falls, impacts).
 *
 * Design values; sources: how analog drum machines make each sound (a sine whose pitch falls = kick and tom; two tones plus
 * filtered noise = snare; a stuttering noise burst = clap; six square waves at unrelated pitches through a high-pass = hats and
 * cymbals). All pitches, times and levels are design values, set by the band balance of our own output (kick: weight at
 * 40–80 Hz, little at 150–600 Hz where it turns boxy) and by ear; no numbers measured from recordings or hardware are used.
 */
import { clamp, CTRL, lerp, Lp4, OS, runVoice, setting, smooth, SquareMetal, Svf, Vco, velLevel } from "../physical/synth.js";
import { EDM_DEFAULTS } from "../addons/edm.js";
import type { InstrumentModel, ModelSpec, NoteInfo, PhysicalVoice, PhysIO } from "../types.js";

const TAU = 2 * Math.PI;
/** the engine scales an own-level voice by 0.1: bring a full-scale stroke back to about 1 */
const FULL = 10;

type Stroke = (n: NoteInfo, io: PhysIO) => Float32Array;

const KNOBS = ["kit.deep", "synth.drive"];

function piece(name: string, stroke: Stroke, level: number, x: Partial<ModelSpec> = {}, kit = !x.ensemble && name !== "sub_drop"): ModelSpec {
  const physical: PhysicalVoice = (n, io) => {
    const y = stroke(n, io);
    // the knobs belong to the whole kit: a piece they do not change has still seen them (else the render warns)
    if (kit) for (const id of KNOBS) void n.addons?.[id];
    const g = FULL * level * velLevel(n.vel) * 0.63;
    // choke: a hand on the pad
    const stop = n.articulation === "choke" ? n.dur : Infinity;
    for (let i = 0; i < y.length; i++) {
      const t = i / io.sr;
      y[i] *= g * io.gainAt(t) * (t > stop ? Math.exp(-(t - stop) / 0.012) : 1);
    }
    return y;
  };
  return {
    name, piece: name, family: "electronic", mono: false, source: () => ({ ratio: [1], db: [0] }), phase: { rule: "random", align: () => 0 },
    addons: [], ownLevel: true, physical, ...x,
  };
}

/** white noise, unit power */
const white = (rng: () => number) => (rng() * 2 - 1) * 1.732;

// ---------------------------------------------------------------------------
// drum_machine. Each value is a pair: [tight club kit, long deep kit]; the setting kit.deep moves between them.
// ---------------------------------------------------------------------------
type Pair = [number, number];
const deep = (n: NoteInfo) => setting(n, "kit.deep", EDM_DEFAULTS.drum_machine["kit.deep"]);
const drive = (n: NoteInfo, def: number) => setting(n, "synth.drive", def);

interface KickDef {
  /** the pitch it rings at, Hz */
  low: Pair;
  /** body sweep: Hz above `low`, time constant */
  sweep: Pair;
  sweepT: Pair;
  /** click sweep on top of it */
  click: Pair;
  clickT: Pair;
  /** full level for `hold` s, then decay by this time constant */
  hold: Pair;
  ring: Pair;
  drive: number;
}
const KICK: KickDef = { low: [47, 43], sweep: [95, 40], sweepT: [0.016, 0.012], click: [900, 420], clickT: [0.0022, 0.0018], hold: [0.05, 0.03], ring: [0.13, 0.42], drive: 0.3 };
/** B1: the same drum pushed far into overdrive */
const HARD_KICK: KickDef = { low: [50, 46], sweep: [150, 90], sweepT: [0.024, 0.02], click: [1500, 900], clickT: [0.003, 0.0025], hold: [0.07, 0.07], ring: [0.13, 0.3], drive: 0.85 };

const kick = (d: KickDef): Stroke => (n, io) => {
  const u = deep(n);
  const at = (p: Pair) => lerp(p[0], p[1], u);
  const srx = io.sr * OS;
  const g = 1 + 7 * Math.pow(drive(n, d.drive), 1.6);
  const [low, sweep, sweepT, clickHz, clickT, hold, ring] = [d.low, d.sweep, d.sweepT, d.click, d.clickT, d.hold, d.ring].map(at);
  const hit = 0.6 + 0.4 * n.h;
  const lp = new Svf(srx, 7000, 0.7);
  let ph = 0;
  let dt = 0;
  let a = 0;
  let da = 0;
  const norm = 1 / Math.tanh(g);
  return runVoice(hold + 7 * ring, io.sr, (t) => {
    dt = (low * (1 + 0.12 * Math.exp(-t / 0.09)) + hit * (sweep * Math.exp(-t / sweepT) + clickHz * Math.exp(-t / clickT))) / srx;
    const next = Math.min(1, (t + CTRL / srx) / 0.0006) * (t < hold ? 1 : Math.exp(-(t - hold) / ring));
    da = (next - a) / CTRL;
  }, () => {
    a += da;
    ph += dt;
    return lp.lp(Math.tanh(g * a * Math.sin(TAU * ph)) * norm);
  });
};

/** two falling tones and a noise burst */
const snare = (tune: number, short: number): Stroke => (n, io) => {
  const u = deep(n);
  const srx = io.sr * OS;
  const f1 = lerp(186, 172, u) * tune;
  const f2 = f1 * lerp(1.78, 1.86, u);
  const toneT = lerp(0.045, 0.06, u) * short;
  const snapT = lerp(0.075, 0.05, u) * short;
  const g = 1 + 3 * drive(n, 0.3);
  const hp = new Svf(srx, lerp(1100, 2200, u) * tune, 0.7);
  const lp = new Svf(srx, lerp(9500, 8000, u), 0.7);
  let p1 = 0;
  let p2 = 0;
  let bend = 1;
  let te = 0;
  let ne = 0;
  const snap = lerp(0.5, 0.36, u) * (0.75 + 0.35 * n.h);
  return runVoice(0.55 * short, io.sr, (t) => {
    bend = 1 + 0.55 * Math.exp(-t / 0.007);
    te = Math.min(1, t / 0.0004) * Math.exp(-t / toneT);
    // a crack, then the rattle
    ne = 0.55 * Math.exp(-t / 0.012) + 0.7 * Math.exp(-t / snapT);
  }, () => {
    p1 += (f1 * bend) / srx;
    p2 += (f2 * bend) / srx;
    const tone = (Math.sin(TAU * p1) + 0.55 * Math.sin(TAU * p2)) * te;
    const noise = lp.lp(hp.hp(white(io.rng))) * ne * snap;
    return Math.tanh(g * (0.62 * tone + noise)) / Math.tanh(g);
  });
};

const clap: Stroke = (n, io) => {
  const u = deep(n);
  const srx = io.sr * OS;
  const bp = new Svf(srx, lerp(1250, 1050, u), 1.3);
  const hp = new Svf(srx, 600, 0.7);
  const hits = [0, 0.0105, 0.0205, 0.0315].map((t, i) => (i ? t * (1 + 0.08 * (io.rng() - 0.5)) : 0));
  const tail = lerp(0.075, 0.1, u);
  let e = 0;
  return runVoice(0.6, io.sr, (t) => {
    e = 0;
    hits.forEach((h, i) => {
      if (t >= h) e = Math.max(e, (i === 3 ? 1 : 0.85) * Math.exp(-(t - h) / (i === 3 ? 0.014 : 0.0045)));
    });
    if (t >= hits[3]) e = Math.max(e, 0.42 * Math.exp(-(t - hits[3]) / tail));
  }, () => {
    const w = white(io.rng);
    return Math.tanh(1.3 * (1.25 * bp.bp(w) + 0.16 * hp.hp(w)) * e);
  });
};

const rim: Stroke = (n, io) => {
  const u = deep(n);
  const srx = io.sr * OS;
  const f1 = lerp(505, 460, u);
  const f2 = lerp(1720, 1660, u);
  let p1 = 0;
  let p2 = 0;
  return runVoice(0.12, io.sr, () => {}, (t) => {
    p1 += f1 / srx;
    p2 += f2 / srx;
    return Math.tanh(2.2 * (Math.sin(TAU * p1) * Math.exp(-t / 0.009) + 0.9 * Math.sin(TAU * p2) * Math.exp(-t / 0.006))) * Math.min(1, t / 0.0002);
  });
};

/** hats and cymbals: square-wave metal and noise through a high-pass */
interface MetalDef {
  base: number;
  /** share of noise */
  noise: Pair;
  hp: Pair;
  /** quick first fall, then the ring; `hit` = share of the first */
  ring: Pair;
  hit: number;
  hitT: number;
}
const metal = (d: MetalDef): Stroke => (n, io) => {
  const u = deep(n);
  const srx = io.sr * OS;
  const m = new SquareMetal(io.rng);
  const ring = lerp(d.ring[0], d.ring[1], u);
  const nz = lerp(d.noise[0], d.noise[1], u);
  const fc = lerp(d.hp[0], d.hp[1], u);
  const h1 = new Svf(srx, fc, 0.9);
  const h2 = new Svf(srx, fc * 0.8, 0.7);
  const lp = new Svf(srx, 11000 + 5000 * n.h, 0.7);
  const dt = d.base / srx;
  let e = 0;
  return runVoice(Math.min(4, 7 * ring), io.sr, (t) => {
    e = Math.min(1, t / 0.0003) * (d.hit * Math.exp(-t / d.hitT) + (1 - d.hit) * Math.exp(-t / ring));
  }, () => lp.lp(h2.hp(h1.hp((1 - nz) * m.next(dt) + nz * white(io.rng)))) * e);
};
const HAT = { base: 640, noise: [0.45, 0.12] as Pair, hp: [7200, 7800] as Pair, hit: 0.5, hitT: 0.006 };

const tom = (f: number): Stroke => (n, io) => {
  const u = deep(n);
  const srx = io.sr * OS;
  const ring = lerp(0.11, 0.2, u) * Math.pow(100 / f, 0.2);
  const lp = new Svf(srx, 2600, 0.7);
  let ph = 0;
  let dt = 0;
  let e = 0;
  return runVoice(7 * ring, io.sr, (t) => {
    dt = (f * (1 + lerp(0.8, 0.25, u) * Math.exp(-t / 0.03) + 3 * Math.exp(-t / 0.002))) / srx;
    e = Math.min(1, t / 0.0006) * Math.exp(-t / ring);
  }, (t) => {
    ph += dt;
    return Math.tanh(1.5 * (Math.sin(TAU * ph) * e + 0.12 * lp.lp(white(io.rng)) * Math.exp(-t / 0.02))) / 0.905;
  });
};

const cowbell: Stroke = (_n, io) => {
  const srx = io.sr * OS;
  const a = new Vco(0);
  const b = new Vco(0.3);
  const bp = new Svf(srx, 930, 1.2);
  const hp = new Svf(srx, 480, 0.7);
  return runVoice(0.5, io.sr, () => {}, (t) => {
    const x = a.pulse(562 / srx, 0.5) + b.pulse(834 / srx, 0.5);
    return hp.hp(0.75 * bp.bp(x) + 0.12 * x) * Math.min(1, t / 0.0004) * (0.6 * Math.exp(-t / 0.012) + 0.45 * Math.exp(-t / 0.085));
  });
};

const TOMS: Record<number, number> = { 41: 78, 43: 94, 45: 116, 47: 139, 48: 166, 50: 198 };
const KIT = { kick: 0.9, snare: 1, clap: 1, hat: 1, tom: 0.8, cymbal: 0.42, rim: 0.45, bell: 0.36 };
const drumMachine: InstrumentModel<typeof KIT> = {
  name: "drum_machine",
  family: "electronic",
  params: KIT,
  meta: Object.fromEntries(Object.keys(KIT).map((k) => [k, { min: 0, max: 2, step: 0.02, effect: `louder ${k}` }])) as InstrumentModel<typeof KIT>["meta"],
  build(p) {
    const cymbal = { hit: 0.3, hitT: 0.03 };
    const map: Record<number, ModelSpec> = {
      35: piece("hard_kick", kick(HARD_KICK), p.kick * 0.85),
      36: piece("kick", kick(KICK), p.kick),
      37: piece("rim", rim, p.rim),
      38: piece("snare", snare(1, 1), p.snare),
      39: piece("clap", clap, p.clap),
      40: piece("snare", snare(1.35, 0.62), p.snare * 0.95),
      42: piece("hat", metal({ ...HAT, ring: [0.022, 0.03] }), p.hat),
      44: piece("hat", metal({ ...HAT, ring: [0.012, 0.016] }), p.hat * 0.8),
      46: piece("hat", metal({ ...HAT, ring: [0.13, 0.2], hit: 0.3 }), p.hat * 0.9),
      49: piece("cymbal", metal({ base: 498, noise: [0.6, 0.4], hp: [3600, 4200], ring: [0.5, 0.6], ...cymbal }), p.cymbal * 1.2),
      51: piece("cymbal", metal({ base: 820, noise: [0.12, 0.08], hp: [5200, 5600], ring: [0.28, 0.34], ...cymbal }), p.cymbal * 1.1),
      56: piece("cowbell", cowbell, p.bell),
    };
    for (const [m, f] of Object.entries(TOMS)) map[Number(m)] = piece("tom", tom(f), p.tom);
    return (midi) => map[Math.round(midi)] ?? null;
  },
};

// ---------------------------------------------------------------------------
// transition_fx: the written length is the length of the gesture
// ---------------------------------------------------------------------------
/** ends in 8 ms at the written end */
const cutEnd = (t: number, dur: number) => (t < dur ? 1 : Math.exp(-(t - dur) / 0.0025));

/** noise swept by a resonant filter. `up`: rises towards the end; else it falls away from the start */
const noiseSweep = (up: boolean): Stroke => (n, io) => {
  const srx = io.sr * OS;
  const D = Math.max(0.1, n.dur);
  const bp = new Svf(srx);
  const lp = new Lp4(srx);
  const hp = new Svf(srx);
  let e = 0;
  return runVoice(D + (up ? 0.03 : 0.25), io.sr, (t) => {
    const u = clamp(t / D, 0, 1);
    const x = up ? u : Math.pow(1 - u, 1.4);
    const fc = 260 * Math.pow(42, up ? Math.pow(x, 0.9) : x);
    bp.set(fc, 1.8);
    lp.set(fc * 1.5, 0.9);
    hp.set(fc * 0.35, 0.7);
    e = up ? (0.04 + 0.96 * Math.pow(u, 2)) * Math.min(1, t / 0.03) * cutEnd(t, D) : Math.min(1, t / 0.004) * (t < D ? Math.pow(1 - u, 1.1) : 0);
  }, () => {
    const w = white(io.rng);
    return hp.hp(0.6 * bp.bp(w) + 0.45 * lp.lp(w)) * e;
  });
};

/** saws that climb two octaves while the filter opens and a gate chops faster and faster */
const synthRiser: Stroke = (n, io) => {
  const srx = io.sr * OS;
  const D = Math.max(0.1, n.dur);
  const beat = n.beat ?? 0.5;
  const o = [-1, -0.45, 0.4, 1.05].map((c) => ({ v: new Vco(io.rng()), r: Math.pow(2, (c * 16) / 1200) }));
  const lp = new Lp4(srx);
  let dt = 0;
  let e = 0;
  let gate = 0;
  return runVoice(D + 0.03, io.sr, (t) => {
    const u = clamp(t / D, 0, 1);
    dt = (147 * Math.pow(4, Math.pow(u, 1.15))) / srx;
    lp.set(350 * Math.pow(26, u), 1.6);
    // eighths, sixteenths in the second half, thirty-seconds in the last quarter
    const step = beat * (u < 0.5 ? 0.5 : u < 0.75 ? 0.25 : 0.125);
    const chop = 0.5 + 0.5 * Math.cos(TAU * ((t / step) % 1));
    gate += (lerp(1, chop, 0.55) - gate) * 0.12;
    e = (0.08 + 0.92 * Math.pow(u, 1.5)) * Math.min(1, t / 0.02) * cutEnd(t, D);
  }, () => {
    let s = 0;
    for (const { v, r } of o) s += v.saw(dt * r);
    return lp.lp(s * 0.55) * e * gate;
  });
};

/** a cymbal played backwards: metal and noise that swell and stop dead */
const reverse: Stroke = (n, io) => {
  const srx = io.sr * OS;
  const D = Math.max(0.1, n.dur);
  const m = new SquareMetal(io.rng);
  const hp = new Svf(srx, 2600, 0.7);
  const lp = new Svf(srx);
  const tau = Math.min(0.9, D / 3.2);
  let e = 0;
  return runVoice(D + 0.03, io.sr, (t) => {
    e = (t < D ? Math.exp((t - D) / tau) - Math.exp(-D / tau) : 1) * cutEnd(t, D);
    lp.set(3500 + 11000 * clamp(t / D, 0, 1), 0.7);
  }, () => lp.lp(hp.hp(0.5 * m.next(505 / srx) + 0.6 * white(io.rng))) * e);
};

/** a deep falling sine, a burst of noise and its long dark tail; rings 3 s whatever the length */
const impact: Stroke = (n, io) => {
  const srx = io.sr * OS;
  const lp = new Lp4(srx);
  let ph = 0;
  let dt = 0;
  let a = 0;
  let nz = 0;
  return runVoice(3.4, io.sr, (t) => {
    dt = (36 + 60 * Math.exp(-t / 0.06) + 420 * Math.exp(-t / 0.006)) / srx;
    a = Math.min(1, t / 0.001) * (t < 0.08 ? 1 : Math.exp(-(t - 0.08) / 0.5));
    nz = Math.min(1, t / 0.0008) * (0.7 * Math.exp(-t / 0.05) + 0.3 * Math.exp(-t / 0.65));
    lp.set(420 + 8500 * Math.exp(-t / 0.11) + 1500 * Math.exp(-t / 0.7), 0.7);
  }, () => {
    ph += dt;
    return Math.tanh(1.9 * (a * Math.sin(TAU * ph) + 0.55 * nz * lp.lp(white(io.rng)))) / 0.956;
  });
};

/** a sine that sinks out of hearing over the written length */
const subDrop: Stroke = (n, io) => {
  const srx = io.sr * OS;
  const D = Math.max(0.1, n.dur);
  let ph = 0;
  let dt = 0;
  let e = 0;
  return runVoice(D + 0.05, io.sr, (t) => {
    const u = clamp(t / D, 0, 1);
    dt = (150 * Math.pow(0.19, Math.pow(u, 0.6))) / srx;
    e = Math.min(1, t / 0.003) * (1 - smooth((u - 0.55) / 0.45));
  }, () => {
    ph += dt;
    return Math.tanh(1.6 * e * Math.sin(TAU * ph)) / 0.92;
  });
};

const FX = { sweep: 1.05, riser: 0.6, reverse: 0.7, impact: 1, drop: 0.7 };
const transitionFx: InstrumentModel<typeof FX> = {
  name: "transition_fx",
  family: "electronic",
  params: FX,
  meta: Object.fromEntries(Object.keys(FX).map((k) => [k, { min: 0, max: 2, step: 0.02, effect: `louder ${k}` }])) as InstrumentModel<typeof FX>["meta"],
  build(p) {
    // different noise and phases left and right; the sines are the same on both sides, so the lows stay in the middle
    const wide = { ensemble: { players: 2, detuneCents: 0, spreadSec: 0, width: 0.9 } };
    const map: Record<number, ModelSpec> = {
      36: piece("noise_riser", noiseSweep(true), p.sweep, wide),
      38: piece("synth_riser", synthRiser, p.riser, wide),
      40: piece("reverse_cymbal", reverse, p.reverse, wide),
      41: piece("downlifter", noiseSweep(false), p.sweep, wide),
      43: piece("impact", impact, p.impact, wide),
      45: piece("sub_drop", subDrop, p.drop),
    };
    return (midi) => map[Math.round(midi)] ?? null;
  },
};

export const EDM_DRUM_MODELS: Record<string, InstrumentModel<any>> = { drum_machine: drumMachine, transition_fx: transitionFx };
