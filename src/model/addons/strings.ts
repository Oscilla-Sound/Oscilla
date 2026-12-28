/**
 * Family add-ons (strings).
 *
 * Design values; sources: how strings vibrate + tuned by ear.
 *  - string.decay: each partial of a string decays on its own. Air viscosity and internal friction make higher partials
 *    die faster, and the bridge drains more energy above the body resonances, so partials on a resonance peak die fast too.
 *    Two-stage decay (fast prompt sound + slow aftersound) comes from coupling of the two polarizations / several strings.
 *  - bowed.scratch: before Helmholtz motion settles, the string slips several times per period and sounds rough
 *    (irregular high harmonics + short rosin noise; the fundamental builds up late).
 *  - piano.hammer: the impact of the hammer felt (high noise) and the dull thump of the key and soundboard.
 *  - piano.unison: 2–3 strings per note, slightly different pitches → per-partial beating, starting in the same phase.
 *  - piano.damper: releasing the key lets the felt press the string. The top octave and a half or so has no dampers.
 * No numbers measured from recordings are used.
 */
import { BandNoise, SmoothNoise, clamp, log2, noiseAmp } from "../lib.js";
import type { AddOnDef } from "../types.js";
import { mulberry32 } from "../../engine/oscillators.js";

const LN1000 = 6.9078;

// ---------------------------------------------------------------------------
// decay slot: per-partial two-stage string decay
// ---------------------------------------------------------------------------
export const stringDecay: AddOnDef<{ t60: number; t60b: number; mixDb: number; pitchExp: number; hiExp: number; couple: number; maxT: number; free: number }> = {
  id: "string.decay",
  slot: "decay",
  description:
    "Free string decay, per partial: fast stage t60 then slow stage t60b (s, at middle C) starting mixDb below; lower notes ring longer (pitchExp); partial n decays n^hiExp times faster; couple = extra loss on partials sitting on body resonances. free=1 renders the ring after key-up (until −60 dB, at most maxT s).",
  families: ["plucked", "struck_string", "bowed"],
  defaults: { t60: 1.5, t60b: 5, mixDb: -12, pitchExp: 0.5, hiExp: 0.7, couple: 0.3, maxT: 8, free: 1 },
  create(n, p, _rng, m) {
    const sc = Math.pow(261.6 / n.f0, p.pitchExp);
    const T1 = Math.min(p.maxT, p.t60 * sc);
    const T2 = Math.min(p.maxT * 1.5, p.t60b * sc);
    const mix = Math.pow(10, p.mixDb / 20);
    const k1: number[] = [];
    const k2: number[] = [];
    const rate = (k: number, ratio: number) => {
      while (k1.length <= k) {
        const kk = k1.length;
        const r = kk === k ? ratio : kk + 1;
        let fac = Math.pow(Math.max(1, r), p.hiExp);
        if (p.couple && m.resonator) fac *= 1 + p.couple * Math.max(0, m.resonator(n.f0 * r, n.h)) / 6;
        k1.push((LN1000 / Math.max(0.01, T1)) * fac);
        k2.push((LN1000 / Math.max(0.01, T2)) * fac);
      }
    };
    const damped = n.articulation === "choke" || n.articulation === "staccato";
    // time until the slow stage of the fundamental is 60 dB below the start
    const ring = Math.min(p.maxT, T2 * (1 + p.mixDb / 60));
    return {
      tail: p.free >= 0.5 && !damped ? Math.max(0, ring - n.dur) : 0,
      db(t, k, _fk, ratio) {
        rate(k, ratio);
        const a = (1 - mix) * Math.exp(-t * k1[k]) + mix * Math.exp(-t * k2[k]);
        return 20 * Math.log10(Math.max(1e-7, a));
      },
    };
  },
};

// ---------------------------------------------------------------------------
// onset slot: bow scratch before Helmholtz motion settles
// ---------------------------------------------------------------------------
export const bowedScratch: AddOnDef<{ amount: number; time: number; jitter: number; fundLag: number; noise: number; hz: number; velScale: number }> = {
  id: "bowed.scratch",
  slot: "onset",
  description:
    "Bow attack before the string settles: upper partials up to `amount` dB brighter and irregular (± jitter dB), fundamental `fundLag` dB late, plus a short rosin noise burst (noise dB around hz), all fading with time constant `time` s. Stronger when played harder; slurred notes get little.",
  families: ["bowed"],
  defaults: { amount: 6, time: 0.05, jitter: 4, fundLag: 6, noise: -20, hz: 3000, velScale: 0.6 },
  create(n, p, rng) {
    let s = 1 - p.velScale + p.velScale * n.h;
    if (n.articulation === "legato") s *= n.attackScale < 0.5 ? 0.25 : 0.6;
    if (n.articulation === "accent" || n.articulation === "marcato") s *= 1.4;
    const tau = Math.max(0.005, p.time * (0.6 + 0.4 * Math.min(1, n.attackScale)));
    const end = tau * 7;
    const env = (t: number) => (t >= end ? 0 : Math.exp(-t / tau));
    const seed = Math.floor(rng() * 4294967296);
    const jit: SmoothNoise[] = [];
    const jAt = (k: number, t: number) => {
      while (jit.length <= k) jit.push(new SmoothNoise(mulberry32(seed + jit.length * 7919), 45));
      return jit[k].at(t);
    };
    const band = new BandNoise(rng, n.sr, Math.min(p.hz, 0.4 * n.sr), 0.8);
    const crackle = new SmoothNoise(rng, 220);
    const a = noiseAmp(p.noise) * s;
    return {
      db(t, k, _fk, r) {
        const e = env(t);
        if (e === 0) return 0;
        if (k === 0) return -p.fundLag * s * e;
        return s * e * (p.amount * clamp(log2(r) / 3, 0, 1) + p.jitter * jAt(k, t));
      },
      noise(t) {
        if (t >= end) return 0;
        const c = crackle.at(t);
        return band.next() * a * env(t) * (0.4 + 1.6 * c * c);
      },
    };
  },
};

// ---------------------------------------------------------------------------
// strike slot: piano hammer knock + key/board thump
// ---------------------------------------------------------------------------
export const pianoHammer: AddOnDef<{ knock: number; knockHz: number; thump: number; thumpHz: number; velDb: number; treble: number }> = {
  id: "piano.hammer",
  slot: "strike",
  description:
    "Hammer noise: a short felt knock around knockHz (knock dB) and a dull key/board thump around thumpHz (thump dB). velDb = extra dB from p to f; treble = extra knock dB toward the top (short strings, little tone to hide it).",
  families: ["struck_string"],
  defaults: { knock: -22, knockHz: 2500, thump: -20, thumpHz: 140, velDb: 14, treble: 8 },
  create(n, p, rng) {
    const v = p.velDb * (n.h - 0.5);
    const tr = p.treble * clamp((n.midi - 60) / 36, 0, 1);
    const kn = new BandNoise(rng, n.sr, p.knockHz * (0.8 + 0.5 * n.h), 0.9);
    const th = new BandNoise(rng, n.sr, p.thumpHz, 0.8);
    const ak = noiseAmp(p.knock + v + tr);
    const at = noiseAmp(p.thump + v * 0.7);
    const tk = 0.003 + 0.002 * (1 - n.h);
    const tt = 0.025;
    const end = tt * 8;
    return {
      tail: 0,
      noiseFollowsAmp: false,
      noise(t) {
        if (t > end) return 0;
        // thump builds over ~2 ms (key travel), knock is immediate
        const rise = Math.min(1, t / 0.002);
        return kn.next() * ak * Math.exp(-t / tk) + th.next() * at * rise * Math.exp(-t / tt);
      },
    };
  },
};

// ---------------------------------------------------------------------------
// beating slot: unison strings slightly out of tune
// ---------------------------------------------------------------------------
export const pianoUnison: AddOnDef<{ cents: number; spread: number; depth: number; one: number; two: number }> = {
  id: "piano.unison",
  slot: "beating",
  description:
    "Unison strings (1 below midi `one`, 2 below `two`, else 3) mistuned by about ±cents, with per-partial spread; all start in phase, then drift → beats that grow faster up the partials. depth 0..1 (bridge coupling keeps them partly locked).",
  families: ["struck_string"],
  defaults: { cents: 0.8, spread: 0.3, depth: 0.6, one: 31, two: 46 },
  create(n, p, rng) {
    const N = n.midi < p.one ? 1 : n.midi < p.two ? 2 : 3;
    if (N === 1) return {};
    const c: number[] = [];
    for (let i = 0; i < N; i++) c.push(((i - (N - 1) / 2) / Math.max(1, (N - 1) / 2)) * p.cents * (0.6 + 0.8 * rng()));
    const off: number[][] = [];
    const seed = Math.floor(rng() * 4294967296);
    const k2hz = (Math.LN2 / 1200) * n.f0;
    return {
      db(t, k, _fk, ratio) {
        while (off.length <= k) {
          const r = mulberry32(seed + off.length * 104729);
          const kk = off.length;
          const rr = kk === k ? ratio : kk + 1;
          off.push(c.map((ci) => 2 * Math.PI * k2hz * rr * ci * (1 + p.spread * (r() * 2 - 1))));
        }
        let re = 0;
        let im = 0;
        for (const w of off[k]) {
          re += Math.cos(w * t);
          im += Math.sin(w * t);
        }
        const a = Math.sqrt(re * re + im * im) / N;
        return p.depth * 20 * Math.log10(Math.max(0.05, a));
      },
    };
  },
};

// ---------------------------------------------------------------------------
// release slot: piano damper
// ---------------------------------------------------------------------------
export const pianoDamper: AddOnDef<{ time: number; hiFaster: number; top: number; ring: number; bassSlower: number }> = {
  id: "piano.damper",
  slot: "release",
  description:
    "Damper felt at key-up: −60 dB in `time` s (bass strings take longer: × (middle C / f0)^bassSlower), highs faster by hiFaster dB/oct. Notes above midi `top` have no damper and ring on for up to `ring` s.",
  families: ["struck_string"],
  defaults: { time: 0.25, hiFaster: 8, top: 89, ring: 4, bassSlower: 0.3 },
  create(n, p) {
    const up = n.dur;
    if (n.midi > p.top && n.articulation !== "staccato") return { tail: Math.max(0.02, p.ring - n.dur) };
    const T = Math.max(0.02, p.time * Math.pow(261.6 / n.f0, p.bassSlower));
    const k = LN1000 / T;
    return {
      tail: T,
      gain: (t) => (t <= up ? 1 : Math.exp(-(t - up) * k)),
      db: p.hiFaster ? (t, _k, _fk, r) => (t <= up || r <= 1 ? 0 : -p.hiFaster * log2(r) * Math.min(1, (t - up) / T)) : undefined,
    };
  },
};

// ---------------------------------------------------------------------------
// jitter slot: the bowed string is never exactly periodic
// ---------------------------------------------------------------------------
/**
 * Design values; sources: stick-slip slips at a slightly different instant every period (irregular hair/rosin friction,
 * "differential slipping"). So a violin tone is not a perfectly periodic waveform: the period jitter grows in proportion
 * to harmonic number and every harmonic gets a rough band (McIntyre, Schumacher & Woodhouse, "Aperiodicity in bowed-string motion",
 * Acustica, 1981 — volume/pages to be verified). Unlike wind breath (a separate band noise added): the noise sits on the harmonics.
 * All numbers (depth, rate) are design values.
 *  - cents: the same fast period jitter on every partial (→ wider rough band on higher harmonics), a new value `rate` times/s
 *  - grain: fast level fluctuation, independent per partial, larger for higher partials
 */
export const bowedJitter: AddOnDef<{ cents: number; rate: number; grain: number; grainRate: number; velScale: number }> = {
  id: "bowed.jitter",
  slot: "jitter",
  description:
    "Stick-slip irregularity of the bowed string: fast common period jitter (± cents, `rate` new values per second; widens upper partials into rough bands) plus fast independent level grain per partial (± grain dB, larger on upper partials).",
  families: ["bowed"],
  defaults: { cents: 4, rate: 140, grain: 2.5, grainRate: 70, velScale: 0.3 },
  create(n, p, rng) {
    const v = 1 + p.velScale * (n.h - 0.5);
    const pc = new SmoothNoise(rng, p.rate);
    const ps: SmoothNoise[] = [];
    return {
      cents: p.cents ? (t) => p.cents * v * pc.at(t) : undefined,
      db: p.grain
        ? (t, k) => {
            while (ps.length <= k) {
              let x = Math.floor(rng() * 4294967296);
              ps.push(
                new SmoothNoise(() => {
                  x = (x * 1664525 + 1013904223) >>> 0;
                  return x / 4294967296;
                }, p.grainRate * (1 + 0.05 * ps.length)),
              );
            }
            return p.grain * v * Math.min(1.6, Math.sqrt((k + 1) / 6)) * ps[k].at(t);
          }
        : undefined,
    };
  },
};

// how the bow leaves and lands: physical settings, the numbers are in physical/bowed.ts (design values)
const bow = { families: ["bowed"], pieces: ["violin", "cello"], physical: true, defaults: {}, create: () => ({}) } satisfies Partial<AddOnDef<Record<string, never>>>;

export const bowFlick: AddOnDef<Record<string, never>> = {
  ...bow,
  id: "bow.flick",
  slot: "bow.flick",
  description:
    "Fast stroke at the end of the note: in the last 0.17 s the bow speeds up, presses a little harder and flies off the string, which rings on. Weight = how much. For the last note of a phrase or piece. Violin and cello, model style.",
};

export const bowLift: AddOnDef<Record<string, never>> = {
  ...bow,
  id: "bow.lift",
  slot: "bow.lift",
  description:
    "The bow lifts off about 0.1 s before the note ends (the string rings by itself) and lands softly at its start: put it on each of several separate notes for a gently detached line (portato). Weight = how much. Violin and cello, model style.",
};

export const STRINGS_ADDONS: AddOnDef<any>[] = [stringDecay, bowedScratch, bowedJitter, pianoHammer, pianoUnison, pianoDamper, bowFlick, bowLift];
