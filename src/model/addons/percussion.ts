/**
 * Family add-ons (percussion: membrane, bar, plate).
 *
 * Design values; sources: percussion acoustics — each mode decays exponentially on its own (dB falls linearly with time),
 * re-striking (a roll) adds energy to each mode (random phases, so summed as power), the snare wires are 2–8 kHz noise
 * rattling with the motion of the lower head, a clap is a short noise of the air pocket between the palms bursting a few
 * times, and in a cymbal the plate energy spreads from low to high modes (bloom), leaving a dense high noise (sizzle).
 * All numbers are design values tuned by ear. No numbers measured from recordings are used.
 */
import { Biquad } from "../../engine/oscillators.js";
import { isModal } from "../families/percussion.js";
import { BandNoise, HighNoise, clamp, log2, noiseAmp } from "../lib.js";
import type { AddOnDef, Family } from "../types.js";

const PERC: Family[] = ["membrane", "bar", "plate"];
const LN1000 = 6.9078;

// ---------------------------------------------------------------------------
// decay slot: per-mode exponential decay (T60 per mode from the ModalSpec)
// ---------------------------------------------------------------------------
export const percModes: AddOnDef<{ scale: number; velLong: number; t60: number }> = {
  id: "perc.modes",
  slot: "decay",
  description:
    "Each mode dies on its own: −60 dB after its T60 (given by the instrument, higher modes shorter). scale = longer/shorter ring for all modes, velLong = harder hits ring a bit longer. Also applies the drum's kit level.",
  families: PERC,
  defaults: { scale: 1, velLong: 0, t60: 1.5 },
  create(n, p, _rng, m) {
    const s = Math.max(0.01, p.scale * (1 + p.velLong * (n.h - 0.5)));
    const T = isModal(m) ? m.modeT60(n.midi, n.h).map((x) => Math.max(0.005, x * s)) : null;
    const lvl = isModal(m) && m.levelDb ? Math.pow(10, m.levelDb / 20) : 1;
    const t0 = Math.max(0.005, p.t60 * s);
    const rate = T ? T.map((x) => 60 / x) : [];
    // ring until every mode is 60 dB below the strongest one at the strike
    let longest = t0;
    if (T) {
      const src = m.source(n.midi, n.h);
      const d = src.db.map((x, k) => x + (m.resonator ? m.resonator(n.f0 * src.ratio[k], n.h) : 0));
      const top = Math.max(...d);
      longest = Math.max(0.02, ...T.map((x, k) => (x * Math.max(0, 60 + (d[k] ?? -60) - top)) / 60));
    }
    return {
      tail: Math.min(15, longest),
      gain: lvl !== 1 ? () => lvl : undefined,
      db: (t, k) => -t * (T ? (rate[k] ?? 60 / t0) : 60 / t0),
    };
  },
};

// ---------------------------------------------------------------------------
// tremolo slot: a mallet roll that really re-strikes (timpani)
// ---------------------------------------------------------------------------
export const membraneRoll: AddOnDef<{ rate: number; jitter: number; level: number; hand: number; dyn: number; bright: number; thud: number; thudHz: number; cents: number; t60Scale: number }> = {
  id: "membrane.roll",
  slot: "tremolo",
  description:
    "Single-stroke roll: the mallets re-strike `rate` times per second (slightly uneven: jitter, hand = level difference between hands, dB). Every stroke adds energy to each mode, which keeps decaying at its own rate, so a roll is darker than a single hit. level = roll loudness re. a single hit (dB); track dynamics inside the note shape the strokes (dyn dB per unit of dynamic). bright = upper modes flare up by this many dB right after each stroke. thud = felt noise per stroke (dB), cents = small pitch rise per stroke. Replaces perc.modes.",
  families: ["membrane", "bar"],
  excludes: ["perc.modes"],
  defaults: { rate: 17, jitter: 0.12, level: -2, hand: 0.8, dyn: 18, bright: 5, thud: -12, thudHz: 700, cents: 6, t60Scale: 1 },
  create(n, p, rng, m) {
    const T0 = isModal(m) ? m.modeT60(n.midi, n.h) : [1.5];
    const T = T0.map((x) => Math.max(0.01, x * p.t60Scale));
    const lvl = isModal(m) && m.levelDb ? Math.pow(10, m.levelDb / 20) : 1;
    const gap = 1 / Math.max(2, p.rate);
    // strokes while the key is down
    const ts: number[] = [0];
    const as: number[] = [1];
    // per-stroke level so that the steady roll's lowest mode sits at `level` dB re. one hit
    const tau0 = T[0] / LN1000;
    const base = Math.pow(10, p.level / 20) * Math.sqrt(1 - Math.exp((-2 * gap) / tau0));
    for (let s = 1; ; s++) {
      const t = ts[s - 1] + gap * (1 + p.jitter * (rng() * 2 - 1));
      if (t >= n.dur) break;
      const handDb = (s % 2 ? -0.5 : 0.5) * p.hand + (rng() * 2 - 1) * 0.5;
      const dynDb = n.hAt ? p.dyn * (n.hAt(t) - n.h) : 0;
      ts.push(t);
      as.push(base * Math.pow(10, (handDb + dynDb) / 20));
    }
    const S = ts.length;
    // energy of mode k just after stroke s: E(s) = E(s−1)·e^(−2Δ/τ) + a_s²
    const E: Float64Array[] = [];
    const energy = (k: number) => {
      let e = E[k];
      if (!e) {
        e = new Float64Array(S);
        const tau = (T[k] ?? T[T.length - 1]) / LN1000;
        let acc = 0;
        for (let s = 0; s < S; s++) {
          acc = s === 0 ? as[0] ** 2 : acc * Math.exp((-2 * (ts[s] - ts[s - 1])) / tau) + as[s] ** 2;
          e[s] = acc;
        }
        E[k] = e;
      }
      return e;
    };
    const strokeAt = (t: number) => {
      let lo = 0;
      let hi = S - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (ts[mid] <= t) lo = mid;
        else hi = mid - 1;
      }
      return lo;
    };
    const thud = new BandNoise(rng, n.sr, p.thudHz * (1 + 0.5 * n.h), 0.6);
    const thudA = noiseAmp(p.thud + 6 * (n.h - 0.5));
    let cur = 0;
    return {
      tail: Math.min(15, Math.max(...T)),
      noiseFollowsAmp: false,
      gain: lvl !== 1 ? () => lvl : undefined,
      db(t, k, _fk, r) {
        const s = strokeAt(t);
        const tau = (T[k] ?? T[T.length - 1]) / LN1000;
        const e = energy(k)[s] * Math.exp((-2 * (t - ts[s])) / tau);
        const fl = p.bright && s > 0 && r > 1 ? p.bright * clamp(log2(r) / 1.5, 0, 1) * Math.exp(-(t - ts[s]) / 0.018) : 0;
        return e > 1e-20 ? 10 * Math.log10(e) + fl : -200;
      },
      cents: p.cents
        ? (t) => {
            const s = strokeAt(t);
            return p.cents * Math.min(1.5, as[s] / Math.max(1e-6, base)) * Math.exp(-(t - ts[s]) / 0.05);
          }
        : undefined,
      noise(t) {
        while (cur + 1 < S && ts[cur + 1] <= t) cur++;
        const dt = t - ts[cur];
        if (dt > 0.05) return 0;
        return thud.next() * thudA * lvl * Math.min(1.5, as[cur] / Math.max(1e-6, base)) * Math.exp(-dt / 0.006);
      },
    };
  },
};

// ---------------------------------------------------------------------------
// noise slot: snare wires
// ---------------------------------------------------------------------------
export const snareWires: AddOnDef<{ level: number; lo: number; hi: number; t60: number; t60b: number; mixDb: number; attack: number; buzz: number; headHz: number; velScale: number }> = {
  id: "snare.wires",
  slot: "noise",
  description:
    "Snare wires rattling against the lower head: noise between lo and hi Hz, level dB re. the head, decaying to −60 dB in t60 s (then a quieter t60b tail at mixDb). buzz = how much the rattle pulses with the head's motion at headHz.",
  families: ["membrane"],
  defaults: { level: 0, lo: 2000, hi: 8000, t60: 0.22, t60b: 0.45, mixDb: -14, attack: 0.002, buzz: 0.35, headHz: 190, velScale: 0.5 },
  create(n, p, rng) {
    const hp1 = new Biquad("highpass", n.sr, p.lo, 0.7);
    const hp2 = new Biquad("highpass", n.sr, p.lo, 0.7);
    const lp = new Biquad("lowpass", n.sr, Math.min(p.hi, 0.45 * n.sr), 0.7);
    // white noise rms 0.577; keep about the band's share of the spectrum
    const share = Math.max(0.05, (Math.min(p.hi, 0.5 * n.sr) - p.lo) / (0.5 * n.sr));
    const norm = 1 / (0.577 * Math.sqrt(share));
    const a = noiseAmp(p.level + p.velScale * 6 * (n.h - 0.5)) * norm;
    const k1 = LN1000 / Math.max(0.01, p.t60);
    const k2 = LN1000 / Math.max(0.01, p.t60b);
    const mb = Math.pow(10, p.mixDb / 20);
    const att = Math.max(0.0003, p.attack);
    const ph = rng();
    return {
      tail: p.t60b,
      noise(t) {
        const e = (1 - Math.exp(-t / att)) * ((1 - mb) * Math.exp(-t * k1) + mb * Math.exp(-t * k2));
        if (e < 1e-5 && t > 0.01) return 0;
        const am = 1 + p.buzz * Math.sin(2 * Math.PI * (p.headHz * t + ph));
        return lp.process(hp2.process(hp1.process(rng() * 2 - 1))) * a * e * am;
      },
    };
  },
};

// ---------------------------------------------------------------------------
// noise slot: hand clap bursts
// ---------------------------------------------------------------------------
export const clapBursts: AddOnDef<{ level: number; hz: number; q: number; count: number; gap: number; tail: number; velScale: number }> = {
  id: "clap.bursts",
  slot: "noise",
  description:
    "Hand clap: `count` short noise bursts about `gap` s apart (the palms meet a few times), band around hz, the last burst decaying with `tail` s. level dB re. the tone.",
  families: ["membrane"],
  defaults: { level: 4, hz: 1300, q: 0.9, count: 4, gap: 0.009, tail: 0.05, velScale: 0.5 },
  create(n, p, rng) {
    const band = new BandNoise(rng, n.sr, p.hz * (1 + 0.15 * (n.h - 0.5)), p.q);
    const a = noiseAmp(p.level + p.velScale * 6 * (n.h - 0.5));
    const cnt = Math.max(1, Math.round(p.count));
    const starts: number[] = [0];
    for (let i = 1; i < cnt; i++) starts.push(starts[i - 1] + p.gap * (0.7 + 0.6 * rng()));
    const lv = starts.map((_, i) => (i === cnt - 1 ? 1 : 0.6 + 0.3 * rng()));
    const last = starts[cnt - 1];
    const end = last + p.tail * 9;
    return {
      tail: end,
      noise(t) {
        if (t > end) return 0;
        let e = 0;
        for (let i = 0; i < cnt; i++) {
          const d = t - starts[i];
          if (d < 0) break;
          const tau = i === cnt - 1 ? p.tail : 0.0035;
          e = Math.max(e, lv[i] * Math.min(1, d / 0.0004) * Math.exp(-d / tau));
        }
        return band.next() * a * e;
      },
    };
  },
};

// ---------------------------------------------------------------------------
// noise slot: cymbal / hi-hat sizzle
// ---------------------------------------------------------------------------
export const plateSizzle: AddOnDef<{ level: number; hz: number; lpHz: number; t60: number; bloom: number; velScale: number }> = {
  id: "plate.sizzle",
  slot: "noise",
  description:
    "Dense high noise of a vibrating plate (the modes too close to hear apart): highpassed at hz (lowpassed at lpHz, 0 = none), level dB re. the modes, swelling in over `bloom` s and dying in t60 s. Louder for harder hits (velScale dB per step of dynamic).",
  families: ["plate"],
  defaults: { level: -6, hz: 5000, lpHz: 0, t60: 1.2, bloom: 0.004, velScale: 4 },
  create(n, p, rng) {
    const hn = new HighNoise(rng, n.sr, p.hz);
    const lp = p.lpHz > 0 ? new Biquad("lowpass", n.sr, Math.min(p.lpHz, 0.45 * n.sr), 0.7) : null;
    const a = noiseAmp(p.level + p.velScale * (n.h - 0.5));
    const k = LN1000 / Math.max(0.01, p.t60);
    const b = Math.max(0.0003, p.bloom);
    return {
      tail: p.t60,
      noise(t) {
        const e = (1 - Math.exp(-t / b)) * Math.exp(-t * k);
        if (e < 1e-5 && t > 0.05) return 0;
        const x = hn.next();
        return (lp ? lp.process(x) : x) * a * e;
      },
    };
  },
};

// ---------------------------------------------------------------------------
// onset slot: energy spreading from low to high modes after the strike
// ---------------------------------------------------------------------------
export const plateSpread: AddOnDef<{ amount: number; pivot: number; span: number; time: number; velScale: number }> = {
  id: "plate.spread",
  slot: "onset",
  description:
    "Bloom: right after the strike the modes above `pivot` Hz are up to `amount` dB weaker (reached `span` octaves higher) and fill in over `time` s, as the plate's energy spreads upward. Harder hits spread faster and further (velScale 0..1).",
  families: ["plate"],
  defaults: { amount: 10, pivot: 3000, span: 2, time: 0.03, velScale: 0.5 },
  create(n, p) {
    const amt = p.amount * (1 - p.velScale * n.h);
    const tm = Math.max(0.001, p.time * (1 - 0.5 * p.velScale * n.h));
    return {
      db: (t, _k, fk) => (fk <= p.pivot ? 0 : -amt * clamp(log2(fk / p.pivot) / p.span, 0, 1) * Math.exp(-t / tm)),
    };
  },
};

export const PERCUSSION_ADDONS: AddOnDef<any>[] = [percModes, membraneRoll, snareWires, clapBursts, plateSizzle, plateSpread];
