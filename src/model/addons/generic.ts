/**
 * Generic add-ons (all families). Design values; sources: instrument acoustics + tuned by ear.
 * See docs/SOUND_MODEL_PLAN.md §5. Effects are time functions; weights are applied by the engine.
 */
import { PinkNoise } from "../../engine/oscillators.js";
import { BandNoise, HighNoise, Phase, SmoothNoise, clamp, highpassDb, log2, noiseAmp, peakDb, rolloffDb } from "../lib.js";
import type { AddOnDef, Family, NoteInfo } from "../types.js";

const SUSTAINED: Family[] = ["airjet", "single_reed", "double_reed", "lip", "bowed", "electronic", "voice"];
const WINDS: Family[] = ["airjet", "single_reed", "double_reed", "lip"];

/** Seconds of key-down (end of the sustain). */
const keyUp = (n: NoteInfo) => n.dur;

// ---------------------------------------------------------------------------
// envelope slot: attack
// ---------------------------------------------------------------------------
export const attack: AddOnDef<{ time: number; curve: number; hiLag: number; lagTime: number; softer: number; hiLagVel: number }> = {
  id: "attack",
  slot: "envelope",
  description: "Level rise at note start; upper partials can arrive later (hiLag dB/oct at t=0, gone after lagTime × time). Accent/marcato/slurs shorten it.",
  defaults: { time: 0.04, curve: 0.5, hiLag: 0, lagTime: 1.5, softer: 0.5, hiLagVel: 0 },
  create(n, p) {
    // softer playing speaks more slowly: time × (1 + softer · (1 − h))
    const T = Math.max(0.002, p.time * n.attackScale * (1 + p.softer * (1 - n.h)));
    const L = T * p.lagTime;
    // hiLagVel 0..1: loud notes start brighter (hiLag × (1 − hiLagVel · h))
    const lag = p.hiLag * (1 - p.hiLagVel * n.h);
    return {
      gain(t) {
        if (t >= T) return 1;
        const x = t / T;
        // curve 0 = linear, 1 = fast start (concave)
        return (1 - p.curve) * x + p.curve * Math.sin((Math.PI / 2) * x);
      },
      db: lag
        ? (t, _k, _fk, r) => {
            if (t >= L || r <= 1) return 0;
            return -lag * log2(r) * (1 - t / L);
          }
        : undefined,
    };
  },
};

// ---------------------------------------------------------------------------
// release slot: release / choke
// ---------------------------------------------------------------------------
export const release: AddOnDef<{ time: number; hold: number; ring: number; hiFaster: number }> = {
  id: "release",
  slot: "release",
  description: "What happens at key-up: fall to −60 dB in `time` s (highs fade faster by hiFaster dB/oct over the release). hold=1: key-up is ignored and the note rings for `ring` s (drums, let-ring).",
  defaults: { time: 0.25, hold: 0, ring: 0, hiFaster: 0 },
  create(n, p) {
    const up = keyUp(n);
    const k = 6.9078 / Math.max(0.005, p.time); // ln(1000)
    if (p.hold >= 0.5) return { tail: Math.max(p.ring - n.dur, 0.02) };
    return {
      tail: p.time,
      gain(t) {
        return t <= up ? 1 : Math.exp(-(t - up) * k);
      },
      db: p.hiFaster
        ? (t, _k, _fk, r) => (t <= up || r <= 1 ? 0 : -p.hiFaster * log2(r) * Math.min(1, (t - up) / p.time))
        : undefined,
    };
  },
};

// ---------------------------------------------------------------------------
// decay slot: free decay of struck / plucked sounds
// ---------------------------------------------------------------------------
export const decay: AddOnDef<{ t60: number; t60b: number; mixDb: number; pitchExp: number; hiRate: number; hiRef: number; velHi: number }> = {
  id: "decay",
  slot: "decay",
  description:
    "Free decay after a strike/pluck: two stages (fast t60, then slow t60b at mixDb), shorter for higher notes (pitchExp), upper partials die faster (hiRate dB/s per octave above hiRef Hz).",
  defaults: { t60: 1.5, t60b: 6, mixDb: -14, pitchExp: 0.5, hiRate: 6, hiRef: 500, velHi: 0 },
  create(n, p) {
    const sc = Math.pow(261.6 / n.f0, p.pitchExp);
    const k1 = 6.9078 / Math.max(0.01, p.t60 * sc);
    const k2 = 6.9078 / Math.max(0.01, p.t60b * sc);
    const m = Math.pow(10, p.mixDb / 20);
    const hiRate = p.hiRate * (1 - p.velHi * n.h);
    return {
      tail: p.t60b * sc,
      gain(t) {
        return ((1 - m) * Math.exp(-t * k1) + m * Math.exp(-t * k2));
      },
      db: hiRate ? (t, _k, fk) => (fk <= p.hiRef ? 0 : -hiRate * t * log2(fk / p.hiRef)) : undefined,
    };
  },
};

// ---------------------------------------------------------------------------
// vibrato slot
// ---------------------------------------------------------------------------
export const vibrato: AddOnDef<{ depth: number; rate: number; delay: number; fade: number; ampDb: number; jitter: number }> = {
  id: "vibrato",
  slot: "vibrato",
  description: "Periodic pitch wobble (depth cents, rate Hz) after `delay` s, fading in over `fade` s; ampDb = level wobble. The score's vibrato replaces these values. Resonances stay put, so the timbre shimmers.",
  families: SUSTAINED,
  defaults: { depth: 18, rate: 5.5, delay: 0.25, fade: 0.35, ampDb: 0.6, jitter: 0.15 },
  create(n, p, rng) {
    const v = n.scoreVibrato;
    const depth = v ? v.depth : p.depth;
    const rate = v ? v.rate : p.rate;
    const delay = v ? v.delay : p.delay;
    const ampDb = v ? v.amp * 6 : p.ampDb;
    if (depth <= 0 && ampDb <= 0) return {};
    const jr = new SmoothNoise(rng, 1.3);
    const jd = new SmoothNoise(rng, 0.9);
    const ph = new Phase((t) => rate * (1 + p.jitter * 0.3 * jr.at(t)), rng());
    const phase = (t: number) => ph.at(t);
    const fade = Math.max(0.01, p.fade);
    // a sung phrase: each note starts its own vibrato; the last note's vibrato dies away over 0.12 s (no jump)
    const segT = n.segs && n.segs.length > 1 ? n.segs.map((s) => s.t) : [0];
    const atStart: number[] = [0];
    for (let k = 1; k < segT.length; k++) {
      const d = segT[k] - segT[k - 1];
      atStart.push(Math.max(clamp((d - delay) / fade, 0, 1), atStart[k - 1] * clamp(1 - d / 0.12, 0, 1)));
    }
    const env = (t: number) => {
      let k = 0;
      while (k + 1 < segT.length && t >= segT[k + 1]) k++;
      const d = t - segT[k];
      return Math.max(clamp((d - delay) / fade, 0, 1), atStart[k] * clamp(1 - d / 0.12, 0, 1));
    };
    const val = (t: number) => {
      const e = env(t);
      if (e === 0) return 0;
      return e * Math.sin(2 * Math.PI * phase(t)) * (1 + p.jitter * jd.at(t));
    };
    return {
      cents: depth > 0 ? (t) => depth * val(t) : undefined,
      gain: ampDb > 0 ? (t) => Math.pow(10, (ampDb * val(t)) / 20) : undefined,
    };
  },
};

// ---------------------------------------------------------------------------
// onset slot: different colour at the start (bite / chiff / scratch)
// ---------------------------------------------------------------------------
export const onset: AddOnDef<{ amount: number; pivot: number; span: number; hold: number; fade: number; lowDb: number; velScale: number }> = {
  id: "onset",
  slot: "onset",
  description:
    "Start colour: partials above `pivot` (partial number) get up to `amount` dB (reached `span` octaves higher), held `hold` s, then fading over `fade` s. Negative amount = highs bloom in late. lowDb changes the fundamental meanwhile.",
  defaults: { amount: 6, pivot: 2, span: 3, hold: 0.03, fade: 0.08, lowDb: 0, velScale: 0.5 },
  create(n, p) {
    const amt = p.amount * (1 - p.velScale + p.velScale * n.h);
    const H = p.hold * n.attackScale ** 0.5;
    const F = Math.max(0.005, p.fade);
    const env = (t: number) => (t <= H ? 1 : t >= H + F ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * (t - H)) / F));
    return {
      db(t, k, _fk, r) {
        const e = env(t);
        if (e === 0) return 0;
        if (k === 0) return p.lowDb * e;
        return amt * e * clamp(log2(r / p.pivot) / p.span, 0, 1);
      },
    };
  },
};

// ---------------------------------------------------------------------------
// onset_pitch slot: scoop into the note / pitch drop of drums
// ---------------------------------------------------------------------------
export const onsetPitch: AddOnDef<{ cents: number; tau: number; spread: number; velScale: number }> = {
  id: "onset_pitch",
  slot: "onset_pitch",
  description: "Starts `cents` away from the pitch and settles with time constant tau s (negative = from below). spread = random part (0..1). velScale: harder notes move more.",
  defaults: { cents: -15, tau: 0.04, spread: 0.4, velScale: 0.5 },
  create(n, p, rng) {
    // slurred-into notes (renderer sets attackScale 0.25) scoop much less
    const c0 = p.cents * (1 - p.spread + p.spread * rng() * 2) * (1 - p.velScale + p.velScale * n.h) * (n.attackScale <= 0.25 ? 0.3 : 1);
    const tau = Math.max(0.002, p.tau);
    return { cents: (t) => c0 * Math.exp(-t / tau) };
  },
};

// ---------------------------------------------------------------------------
// fluctuation slot: slow irregular life in long notes
// ---------------------------------------------------------------------------
export const fluctuation: AddOnDef<{ cents: number; ampDb: number; specDb: number; rate: number }> = {
  id: "fluctuation",
  slot: "fluctuation",
  description: "Slow random drift: pitch (± cents), level (± ampDb) and per-partial colour (± specDb), changing about `rate` times per second.",
  defaults: { cents: 3, ampDb: 0.8, specDb: 1.2, rate: 3 },
  create(_n, p, rng) {
    const pc = new SmoothNoise(rng, p.rate * 0.7);
    const pa = new SmoothNoise(rng, p.rate);
    const ps: SmoothNoise[] = [];
    const seeds: number[] = [];
    return {
      cents: p.cents ? (t) => p.cents * pc.at(t) : undefined,
      gain: p.ampDb ? (t) => Math.pow(10, (p.ampDb * pa.at(t)) / 20) : undefined,
      db: p.specDb
        ? (t, k) => {
            while (ps.length <= k) {
              const s = Math.floor(rng() * 4294967296);
              seeds.push(s);
              let x = s;
              ps.push(
                new SmoothNoise(() => {
                  x = (x * 1664525 + 1013904223) >>> 0;
                  return x / 4294967296;
                }, p.rate * (1 + 0.15 * ps.length)),
              );
            }
            return p.specDb * ps[k].at(t);
          }
        : undefined,
    };
  },
};

// ---------------------------------------------------------------------------
// noise slot: breath / air / bow friction
// ---------------------------------------------------------------------------
type NoiseP = { level: number; hz: number; follow: number; q: number; onsetDb: number; onsetTau: number; hiss: number; hissHz: number; pulse: number; velScale: number; sustainDb: number };

function steadyNoise(id: string, description: string, defaults: NoiseP, families: Family[]): AddOnDef<NoiseP> {
  return {
    id,
    slot: "noise",
    description,
    families,
    defaults,
    create(n, p, rng) {
      // centre: fixed Hz, or a multiple of f0 when follow > 0 (follow = multiple)
      const hz = p.follow > 0 ? Math.min(0.4 * n.sr, n.f0 * p.follow) : p.hz;
      const band = new BandNoise(rng, n.sr, hz, p.q);
      const hiss = p.hiss > -90 ? new HighNoise(rng, n.sr, p.hissHz) : null;
      const am = new SmoothNoise(rng, 9);
      const lv = p.level + p.velScale * 6 * (n.h - 0.5);
      const a = noiseAmp(lv);
      const ah = noiseAmp(lv + p.hiss);
      // the onset peak stays at level + onsetDb; after the onset the noise settles `sustainDb` lower
      // (design value: a steady tone carries much less air/bow noise than its start; first listening said "slightly noisy")
      const sus = Math.pow(10, Math.min(0, p.sustainDb) / 20);
      const on = Math.pow(10, p.onsetDb / 20) - sus;
      const tau = Math.max(0.003, p.onsetTau);
      return {
        noise(t, f0) {
          const e = sus + on * Math.exp(-t / tau);
          const pm = p.pulse ? 1 + p.pulse * Math.cos(2 * Math.PI * f0 * t) : 1;
          let x = band.next() * a;
          if (hiss) x += hiss.next() * ah;
          return x * e * pm * (1 + 0.25 * am.at(t));
        },
      };
    },
  };
}

export const breath = steadyNoise(
  "breath",
  "Breath/air noise under the tone: band around `hz` (or follow × f0), level dB re. the tone, extra onsetDb at the start, optional hiss above hissHz.",
  { level: -30, hz: 2500, follow: 0, q: 0.8, onsetDb: 6, onsetTau: 0.05, hiss: -6, hissHz: 5000, pulse: 0, velScale: 0.5, sustainDb: -9 },
  WINDS.concat(["electronic"]),
);

export const bow = steadyNoise(
  "bow",
  "Bow friction noise: band around follow × f0, pulsing once per period (stick-slip, pulse 0..1), stronger at the start (scratch).",
  { level: -32, hz: 3000, follow: 6, q: 0.7, onsetDb: 10, onsetTau: 0.04, hiss: -10, hissHz: 6000, pulse: 0.6, velScale: 0.6, sustainDb: -9 },
  ["bowed"],
);

// ---------------------------------------------------------------------------
// strike slot: hammer / mallet / stick / nail transient
// ---------------------------------------------------------------------------
export const strike: AddOnDef<{ level: number; hz: number; q: number; tau: number; click: number; velHz: number; pink: number }> = {
  id: "strike",
  slot: "strike",
  description: "Impact noise at the start: band around hz (moves up by velHz × velocity), decaying with tau s, plus a click (dB). Has its own envelope (not cut by the release).",
  defaults: { level: -12, hz: 2000, q: 0.9, tau: 0.012, click: -12, velHz: 0.5, pink: 0 },
  create(n, p, rng) {
    const hz = p.hz * (1 + p.velHz * (n.h - 0.5));
    const band = new BandNoise(rng, n.sr, hz, p.q);
    const pink = new PinkNoise(rng);
    const a = noiseAmp(p.level + 6 * (n.h - 0.5));
    const ac = noiseAmp(p.click);
    const tau = Math.max(0.0005, p.tau);
    const end = tau * 9;
    return {
      tail: 0,
      noiseFollowsAmp: false,
      noise(t) {
        if (t > end) return 0;
        const e = Math.exp(-t / tau);
        let x = (p.pink ? (1 - p.pink) * band.next() + p.pink * 3 * pink.next() : band.next()) * a * e;
        if (t < 0.0015) x += ac * (1 - t / 0.0015) * (rng() * 2 - 1) * 2;
        return x;
      },
    };
  },
};

// ---------------------------------------------------------------------------
// beating slot: several strings / players slightly out of tune
// ---------------------------------------------------------------------------
export const beating: AddOnDef<{ rate: number; depthDb: number; spread: number }> = {
  id: "beating",
  slot: "beating",
  description: "Slow level beats per partial (several strings a little out of tune): rate Hz at the fundamental (higher partials beat faster), depthDb, spread = randomness of rates.",
  defaults: { rate: 0.7, depthDb: 3, spread: 0.5 },
  create(_n, p, rng) {
    const r: number[] = [];
    const ph: number[] = [];
    return {
      db(t, k, _fk, ratio) {
        while (r.length <= k) {
          const kk = r.length;
          r.push(p.rate * (1 + kk * 0.5) * (1 + p.spread * (rng() * 2 - 1)) * (ratio > 0 ? 1 : 1));
          ph.push(rng());
        }
        return p.depthDb * (0.5 * Math.cos(2 * Math.PI * (r[k] * t + ph[k])) - 0.5);
      },
    };
  },
};

// ---------------------------------------------------------------------------
// accent slot: extra level at the start
// ---------------------------------------------------------------------------
export const accentAdd: AddOnDef<{ db: number; tau: number; bright: number }> = {
  id: "accent",
  slot: "accent",
  description: "Extra level (db) at the start that falls back over tau s; bright = extra dB on upper partials during it.",
  defaults: { db: 4, tau: 0.15, bright: 4 },
  create(_n, p) {
    const g = Math.pow(10, p.db / 20) - 1;
    return {
      gain: (t) => 1 + g * Math.exp(-t / p.tau),
      db: p.bright ? (t, k, _fk, r) => (k === 0 ? 0 : p.bright * Math.exp(-t / p.tau) * clamp(log2(r) / 3, 0, 1)) : undefined,
    };
  },
};

// ---------------------------------------------------------------------------
// tremolo slot: fast bow strokes
// ---------------------------------------------------------------------------
export const tremolo: AddOnDef<{ rate: number; depth: number; stroke: number }> = {
  id: "tremolo",
  slot: "tremolo",
  description: "Fast repeated strokes: level dips `depth` (0..1) `rate` times per second; each stroke start is brighter by `stroke` dB.",
  families: SUSTAINED,
  defaults: { rate: 12, depth: 0.55, stroke: 4 },
  create(_n, p, rng) {
    const j = new SmoothNoise(rng, 4);
    const ph = new Phase((t) => p.rate * (1 + 0.08 * j.at(t)), rng());
    const phase = (t: number) => {
      const v = ph.at(t);
      return v - Math.floor(v);
    };
    return {
      gain(t) {
        const x = phase(t);
        // dip at each stroke change (x≈0)
        const d = Math.pow(Math.cos(Math.PI * x), 6);
        return 1 - p.depth * d;
      },
      db(t, k, _fk, r) {
        if (k === 0 || !p.stroke) return 0;
        const x = phase(t);
        return p.stroke * Math.exp(-x * 6) * clamp(log2(r) / 3, 0, 1);
      },
    };
  },
};

// ---------------------------------------------------------------------------
// trill slot
// ---------------------------------------------------------------------------
export const trill: AddOnDef<{ semis: number; rate: number; slew: number }> = {
  id: "trill",
  slot: "trill",
  description: "Alternates with the note `semis` semitones above, `rate` notes per second, each change taking `slew` s.",
  defaults: { semis: 2, rate: 12, slew: 0.012 },
  create(_n, p) {
    const per = 1 / Math.max(1, p.rate);
    const c = p.semis * 100;
    return {
      cents(t) {
        const i = Math.floor(t / per);
        const x = t - i * per;
        const up = i % 2 === 1;
        const s = clamp(x / Math.max(0.001, p.slew), 0, 1);
        const w = 0.5 - 0.5 * Math.cos(Math.PI * s);
        return up ? c * w : c * (i === 0 ? 0 : 1 - w);
      },
    };
  },
};

// ---------------------------------------------------------------------------
// flutter slot: flutter-tongue / growl
// ---------------------------------------------------------------------------
export const flutter: AddOnDef<{ rate: number; depth: number; rough: number }> = {
  id: "flutter",
  slot: "flutter",
  description: "Flutter-tongue: level chopped `rate` times per second by `depth` (0..1), with random roughness.",
  families: WINDS,
  defaults: { rate: 24, depth: 0.7, rough: 0.4 },
  create(_n, p, rng) {
    const j = new SmoothNoise(rng, 30);
    return {
      gain(t) {
        const x = 0.5 + 0.5 * Math.sin(2 * Math.PI * p.rate * t);
        return 1 - p.depth * x * (1 - p.rough * 0.5 * (1 + j.at(t)));
      },
      db: (t, k) => (k === 0 ? 0 : 3 * Math.sin(2 * Math.PI * p.rate * t)),
    };
  },
};

// ---------------------------------------------------------------------------
// mute slot (resonators in absolute Hz)
// ---------------------------------------------------------------------------
/**
 * A mute is outside the vibrating system: it changes how the sound gets out (radiation through the gap around a brass
 * mute and its cavity; a weight on a string instrument's bridge). Additive voices take the curve per partial (`db`);
 * physical voices take it as a fixed filter on what they radiate (`transfer`). The curves are design values (estimate);
 * the shapes follow the published descriptions of mutes (the ring between straight mute and bell acting as a high-pass,
 * a resonance of the mute cavity, the harmon having the strongest effect and the cup the mildest of the three — D. M.
 * Campbell, J. Gilbert & A. Myers, "Put a Sock in It! Mutes for Musical Horns", Acoustics Today, Summer 2021 — no
 * numbers taken). Their small effect on the bore's resonances (tens of cents at most) is left out. The constant at the
 * front of each curve is how much quieter the mute makes the instrument overall (design value, estimate).
 */
/**
 * The curves are drawn for a trumpet (and a violin). Bigger instruments take bigger mutes, whose cavities and gaps sit
 * lower: the curve's frequencies are scaled down (design values, estimate: roughly with the bell size, less than in
 * proportion because a horn or trombone mute is not that much larger).
 */
const MUTE_FREQ_SCALE: Record<string, number> = { trombone: 0.65, french_horn: 0.6, cello: 0.7, contrabass: 0.55 };
function mute(id: string, description: string, families: Family[], curve: (f: number) => number): AddOnDef<{ amount: number }> {
  return {
    id,
    slot: "mute",
    description,
    families,
    defaults: { amount: 1 },
    create: (_n, p, _rng, m) => {
      const k = 1 / (MUTE_FREQ_SCALE[m.name] ?? 1);
      return { db: (_t, _k, fk) => p.amount * curve(fk * k), transfer: (f) => p.amount * curve(f * k) };
    },
  };
}
const LIP: Family[] = ["lip"];
export const muteStraight = mute("mute.straight", "Straight mute: thin, bright, lows removed.", LIP, (f) => -6 + highpassDb(f, 700, 12) + peakDb(f, 1800, 6, 1.4) + rolloffDb(f, 6000, -9));
export const muteHarmon = mute("mute.harmon", "Harmon (wah-wah) mute, stem in: hollow, buzzy, narrow peak.", LIP, (f) => -6 + highpassDb(f, 1000, 18) + peakDb(f, 1700, 10, 3) + peakDb(f, 3400, 4, 2) + rolloffDb(f, 5500, -15));
export const muteCup = mute("mute.cup", "Cup mute: soft and covered, highs removed.", LIP, (f) => -8 + highpassDb(f, 200, 6) + peakDb(f, 900, 3, 1.2) + rolloffDb(f, 1500, -12));
/** hand-stopping is structure in the physical brass voice (physical/brass.ts, STOPPED_CLOSE): a physical setting */
export const muteHorn: AddOnDef<Record<string, never>> = {
  id: "mute.horn",
  slot: "mute",
  description: "Stopped (hand) horn: the hand closes the bell throat; brassy, nasal, quiet. Any weight above 0 stops the bell. Physical brass only.",
  families: LIP,
  physical: true,
  defaults: {},
  create: () => ({}),
};
export const muteString = mute("mute.string", "Con sordino: veiled, darker strings.", ["bowed", "plucked"], (f) => -3 + rolloffDb(f, 1000, -6) + peakDb(f, 2500, -4, 1));

// ---------------------------------------------------------------------------
// timbre slot: bowing position / harmonics
// ---------------------------------------------------------------------------
export const sulPonticello: AddOnDef<{ amount: number }> = {
  id: "sul_ponticello",
  slot: "timbre",
  description: "Bowing near the bridge: glassy and thin — fundamental down, high partials up.",
  families: ["bowed"],
  defaults: { amount: 1 },
  create: (_n, p) => ({ db: (_t, k, _fk, r) => p.amount * (k === 0 ? -10 : -4 + 12 * clamp(log2(r) / 3.5, 0, 1)) }),
};

export const harmonics: AddOnDef<{ amount: number }> = {
  id: "harmonics",
  slot: "timbre",
  description: "Flageolet (touched-string harmonic): nearly a pure tone, upper partials much weaker.",
  families: ["bowed", "plucked"],
  defaults: { amount: 1 },
  create: (_n, p) => ({ db: (_t, k, _fk, r) => (k === 0 ? 0 : -p.amount * (16 + 8 * log2(r))) }),
};

export const GENERIC_ADDONS: AddOnDef<any>[] = [
  attack,
  release,
  decay,
  vibrato,
  onset,
  onsetPitch,
  fluctuation,
  breath,
  bow,
  strike,
  beating,
  accentAdd,
  tremolo,
  trill,
  flutter,
  muteStraight,
  muteHarmon,
  muteCup,
  muteHorn,
  muteString,
  sulPonticello,
  harmonics,
];
