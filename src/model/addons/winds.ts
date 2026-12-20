/**
 * Family add-ons (winds). Design values; sources: instrument acoustics + tuned by ear.
 *
 * - airjet.chiff: before an air jet locks onto the pipe/flute resonance, the edge tone
 *   wanders and the jet noise is filtered by the bore's upper modes → a short pitched
 *   noise burst near a low multiple of f0, while an upper partial speaks before the
 *   fundamental (the fundamental needs more cycles to build up).
 * - brass.bite: loud lip notes start with a non-periodic, rough lip motion and an
 *   over-bright spectrum (the pressure pulse steepens before the bore regime settles).
 *   Effect grows with dynamic (nonlinear → roughly h²).
 * Add AddOnDef objects to the list; ids must be unique across all add-on files.
 */
import { BandNoise, SmoothNoise, clamp, log2, noiseAmp } from "../lib.js";
import type { AddOnDef } from "../types.js";

// ---------------------------------------------------------------------------
// airjet.chiff (slot "chiff")
// ---------------------------------------------------------------------------
type ChiffP = { level: number; harm: number; q: number; rise: number; tau: number; lift: number; lowDb: number; velScale: number; maxHz: number };

export const airjetChiff: AddOnDef<ChiffP> = {
  id: "airjet.chiff",
  slot: "chiff",
  description:
    "Air-jet speech transient: a short pitched noise burst around harm × f0 (q = how pitched), rising in `rise` s and decaying with `tau` s, while partials 2..4 speak `lift` dB early and the fundamental starts `lowDb` lower. Own envelope (not scaled by the attack).",
  families: ["airjet"],
  defaults: { level: -12, harm: 3, q: 2, rise: 0.004, tau: 0.025, lift: 5, lowDb: -6, velScale: 0.5, maxHz: 9000 },
  create(n, p, rng) {
    const hz = Math.min(p.maxHz, n.f0 * p.harm, 0.4 * n.sr);
    const band = new BandNoise(rng, n.sr, hz, p.q);
    // harder tonguing (and accents, attackScale < 1) = louder, faster chiff
    const vs = 1 - p.velScale + p.velScale * n.h;
    const a = noiseAmp(p.level) * vs * Math.pow(1 / Math.max(0.3, n.attackScale), 0.5);
    const tau = Math.max(0.002, p.tau * Math.sqrt(n.attackScale));
    const rise = Math.max(0.0005, p.rise);
    const end = rise + tau * 9;
    const env = (t: number) => (t < rise ? t / rise : Math.exp(-(t - rise) / tau));
    // spectral part lasts a little longer than the noise (the regime settles slowly)
    const sEnv = (t: number) => Math.exp(-t / (tau * 2.5));
    return {
      tail: 0,
      noiseFollowsAmp: false,
      noise(t) {
        if (t > end) return 0;
        return band.next() * a * env(t);
      },
      db(t, k, _fk, r) {
        const e = sEnv(t);
        if (e < 0.003) return 0;
        if (k === 0) return p.lowDb * vs * e;
        // partials 2..4 get the full lift, fading above
        const w = r <= 4 ? 1 : clamp(1 - log2(r / 4), 0, 1);
        return p.lift * vs * e * w;
      },
    };
  },
};

// ---------------------------------------------------------------------------
// brass.bite (slot "bite")
// ---------------------------------------------------------------------------
type BiteP = { bright: number; rough: number; roughHz: number; pivot: number; hold: number; fade: number; punch: number; floor: number; comp: number };

export const brassBite: AddOnDef<BiteP> = {
  id: "brass.bite",
  slot: "bite",
  description:
    "Brass attack bite: loud notes start over-bright (`bright` dB on partials above `pivot`) and rough (random ±`rough` dB flutter of upper partials at about roughHz), held `hold` s then fading over `fade` s; `punch` dB level overshoot; `comp` (0..1) = share of the brightness boost taken back from the level (so the bite changes colour more than loudness). Grows with dynamic (h²); `floor` = minimum effective dynamic (accents).",
  families: ["lip"],
  defaults: { bright: 8, rough: 4, roughHz: 60, pivot: 3, hold: 0.02, fade: 0.1, punch: 1.5, floor: 0, comp: 0.6 },
  create(n, p, rng) {
    const hh = Math.max(n.h, p.floor);
    const s = hh * hh;
    if (s < 1e-4) return {};
    const H = p.hold * Math.sqrt(n.attackScale);
    const F = Math.max(0.005, p.fade);
    const env = (t: number) => (t <= H ? 1 : t >= H + F ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * (t - H)) / F));
    const nz = new SmoothNoise(rng, p.roughHz);
    // level change while the bite lasts: punch minus part of the brightness boost
    const lv = p.punch * s - p.comp * p.bright * s;
    return {
      gain: lv ? (t) => Math.pow(10, (lv * env(t)) / 20) : undefined,
      db(t, k, _fk, r) {
        if (k === 0) return 0;
        const e = env(t);
        if (e === 0) return 0;
        const up = clamp(log2(r / p.pivot) / 2.5, 0, 1);
        const rw = clamp(log2(r) / 2, 0, 1);
        // each partial reads the rough signal at its own offset → uncorrelated grit
        return s * e * (p.bright * up + p.rough * rw * nz.at(t + k * 0.371));
      },
    };
  },
};

export const WINDS_ADDONS: AddOnDef<any>[] = [airjetChiff, brassBite];
