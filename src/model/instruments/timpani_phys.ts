/**
 * Physical timpani: one Mylar head over a closed kettle, struck by a felt mallet. Uses the drum kit's membrane
 * engine (physical/drums.ts renderDrum): Bessel membrane modes with air loading, the kettle's air stiffness on
 * the volume-changing modes (DrumDef.kettle), Hunt–Crossley felt contact, tension modulation, hand damping.
 *
 * Design values; sources:
 *  - Pitch is the (1,1) mode (principal tone). Air loading pulls the (m,1) modes to nearly harmonic ratios:
 *    (1,1)…(5,1) ≈ 1 : 1.50 : 2.00 : 2.49 : 2.98 (measured in Benade, Fundamentals of Musical Acoustics 1976 —
 *    same literature values as the additive timpani in percussion.ts; Fletcher & Rossing ch. 18). The air-mass estimate 2ρ/k of drums.ts
 *    is multiplied by an airLoad factor to fit these ratios: on a 29" drum airLoad 3.5 → 1 : 1.49 : 1.99 : 2.50 : 3.01 (computed).
 *    The air-load factor itself is a design value fitted to the literature ratios (2ρ/k is a plane-wave approximation, to be verified).
 *  - Kettle: the air spring ρc²/V raises only the (0,n) modes, which change the volume. (1,1) and other m ≥ 1 modes do not change the volume,
 *    so pitch is unaffected. A nearly hemispherical bowl: V ≈ (2/3)πa³ → effective depth V/(πa²) = 0.67a (estimate).
 *  - (0,1) is a monopole, so it radiates well and dies fast: T60 0.35 s (explanation from Rossing 2000, value is an estimate).
 *  - Drum sizes: the common five-drum set 32" 29" 26" 23" 20" (Dresden style), each drum's range about a perfect fifth (estimate). The player
 *    picks, among the drums that can play the note, the one whose range center is closest.
 *  - Head: 7.5 mil (0.19 mm) Mylar film, density 1380 kg/m³ → σ ≈ 0.26 kg/m² (common timpani head thickness, estimate).
 *  - Strike point: about 1/4 of the radius in from the rim (r ≈ 0.75a, common practice — this spot excites (0,1) and n ≥ 2 modes less
 *    and (m,1) well; explanation from Fletcher & Rossing ch. 18, value is an estimate).
 *  - Mallet: felt head + shaft, effective mass 30 g, felt contact exponent α 2.5, contact time 3 ms against a hard surface, 2 m/s
 *    at velocity 0.7 (all estimates). Felt hysteresis loss acts on the actual compression speed (relDamp, same reason as the kick beater).
 *  - Ring: (1,1) T60 = ring × (D3 / f)^0.4 (larger drums ring longer, same design value as the additive timpani), higher modes shorter via hiExp.
 *  - Roll (tremolo): single strokes with two hands, about 8 per second per hand (rollRate 16/s combined, estimate). Each stroke re-strikes the
 *    head that is still moving (renderDrum strokes) — one head keeps ringing, not overlapped recordings. The other hand's strike point is 0.35 rad
 *    away in azimuth (about 10 cm between the two mallets, estimate). The track's dynamics crescendo is already applied as level by the renderer,
 *    so stroke strength follows only the square root of that change (the share that brightens the timbre, design value).
 *  - Choke / staccato: the palm presses on the head to stop it (hand damping in drums.ts).
 *  - No output processing (lpHz 0). No numbers measured from recordings are used.
 */
import type { InstrumentModel, ModelSpec, NoteInfo, ParamMeta, PhysIO } from "../types.js";
import { renderDrum, type DrumDef, type Hit, type Stroke } from "../physical/drums.js";

const TIMPANI = {
  /** air-loading scale on the 2ρ/k estimate (pulls the (m,1) modes into 1 : 1.5 : 2 : 2.5) */
  airLoad: 3.5,
  /** kettle effective depth / a (volume / (πa²) / a) */
  kettle: 0.67,
  /** strike radius r/a */
  strikeR: 0.75,
  /** T60 of the principal (1,1) and other low modes at D3, s */
  ring: 4,
  /** T60 falls as (f1/f)^hiExp for the higher modes */
  hiExp: 0.9,
  /** T60 of the (0,1) "thud", s */
  thudT60: 0.35,
  /** felt contact time on a rigid surface at velocity 0.7, ms */
  mallet: 3,
  /** mallet speed at velocity 0.7, m/s */
  speed: 2,
  /** mic: near-field weight of the head shape (m ≥ 1 modes radiate through it) */
  near: 1,
  /** roll strokes per second (both hands) */
  rollRate: 16,
  /** tension modulation scale (pitch drop after loud hits) */
  glide: 1,
};
type TimP = typeof TIMPANI & Record<string, number>;

const META: { [K in keyof typeof TIMPANI]: ParamMeta } = {
  airLoad: { min: 0, max: 6, step: 0.1, effect: "higher = (m,1) modes pulled into a harmonic series (clearer pitch); lower = drum-like clang" },
  kettle: { min: 0.2, max: 2, step: 0.01, effect: "kettle depth / radius: smaller = stiffer kettle air, higher thud" },
  strikeR: { min: 0.3, max: 0.95, step: 0.01, effect: "strike radius r/a: nearer the rim = thinner, less thud" },
  ring: { min: 0.8, max: 8, step: 0.1, effect: "longer ring of the main tone (at D3)" },
  hiExp: { min: 0, max: 2, step: 0.05, effect: "higher = upper modes die sooner (darker tail)" },
  thudT60: { min: 0.05, max: 1.5, step: 0.01, effect: "longer = boomier hit" },
  mallet: { min: 1, max: 8, step: 0.1, effect: "felt contact ms: shorter = harder mallet, brighter" },
  speed: { min: 0.5, max: 5, step: 0.1, effect: "mallet speed at velocity 0.7, m/s (more = louder, brighter, deeper pitch drop)" },
  near: { min: 0, max: 3, step: 0.05, effect: "listening close to the head: more = more of the pitched (m,1) modes vs the thud" },
  rollRate: { min: 8, max: 26, step: 0.5, effect: "roll strokes per second (both hands)" },
  glide: { min: 0, max: 3, step: 0.05, effect: "pitch drop just after loud hits (tension modulation)" },
};

/** the five-drum set: diameter (inches) and playable range (midi), estimate */
const SET: { inch: number; lo: number; hi: number }[] = [
  { inch: 32, lo: 38, hi: 45 },
  { inch: 29, lo: 41, hi: 48 },
  { inch: 26, lo: 45, hi: 52 },
  { inch: 23, lo: 50, hi: 57 },
  { inch: 20, lo: 53, hi: 60 },
];
function drumFor(midi: number): { inch: number } {
  let best = SET[0];
  let bd = Infinity;
  for (const d of SET) {
    const out = midi < d.lo ? d.lo - midi : midi > d.hi ? midi - d.hi : 0;
    const dist = out * 10 + Math.abs(midi - (d.lo + d.hi) / 2);
    if (dist < bd) {
      bd = dist;
      best = d;
    }
  }
  return best;
}

const J01 = 2.404826;
const J11 = 3.831706;
const SIGMA = 0.19e-3 * 1380;
const RHO_AIR = 1.2;

function timpaniDef(p: TimP, f: number, midi: number): DrumDef {
  const a = (drumFor(midi).inch * 0.0254) / 2;
  // tension from the (1,1) target: drums.ts sets T0 from f01 with the loaded density of (0,1), so pick the f01 that
  // puts (1,1) on the note (the kettle does not move (1,1))
  const sEff = (j: number) => SIGMA + (p.airLoad * 2 * RHO_AIR * a) / j;
  const f01 = (f * (J01 / Math.sqrt(sEff(J01)))) / (J11 / Math.sqrt(sEff(J11)));
  // drums.ts scales T60 as (f01/f)^hiExp from the (0,1) frequency; set the base so (1,1) itself gets the ring time
  const t = p.ring * Math.pow(146.83 / f, 0.4) * Math.pow(f / f01, p.hiExp);
  return {
    a,
    depth: p.kettle * a,
    kettle: p.kettle * a,
    f01,
    batter: { sigma: SIGMA, h: 0.19e-3, jMax: 20, t60_01: p.thudT60, t60: t, hiExp: p.hiExp },
    air: 1,
    airLoad: p.airLoad,
    strikeR: p.strikeR,
    micR: 0.5,
    micTh: 0.3,
    near: p.near,
    beater: { mass: 0.03, alpha: 2.5, tau: p.mallet * 1e-3, vRef: p.speed, lambda: 0.3, vExp: 1.2, relDamp: true },
    hiLevel: 0.5,
    hiT60: 0.05,
    shell: [],
    shellLevel: 0,
    glide: p.glide,
    lpHz: 0,
  };
}

const muted = (a: NoteInfo["articulation"]) => a === "staccato" || a === "choke";

function voice(p: TimP) {
  return (n: NoteInfo, io: PhysIO): Float32Array => {
    const def = timpaniDef(p, n.f0, n.midi);
    const rng = io.rng;
    const sc = () => ({ dr: (rng() - 0.5) * 0.04, th: (rng() - 0.5) * 0.3, vK: 1 + (rng() - 0.5) * 0.06 });
    const s0 = sc();
    const hit: Hit = { vel: n.vel, dr: s0.dr, th: s0.th, vK: s0.vK, hard: 1, mute: muted(n.articulation) ? Math.max(0.03, n.dur) : Infinity, stick: true };
    let last = 0;
    if (n.articulation === "tremolo") {
      // two-hand single-stroke roll on the still-ringing head
      const gap = 1 / p.rollRate;
      const v0 = 0.25 + 0.65 * n.h;
      const strokes: Stroke[] = [];
      for (let k = 1, t = gap; t < n.dur; k++, t = k * gap) {
        const v = n.hAt ? 0.25 + 0.65 * n.hAt(t) : v0;
        const s = sc();
        const hand = (k & 1) as 0 | 1;
        strokes.push({ t: t + (rng() - 0.5) * 0.006, vel: n.vel * Math.sqrt(v / v0) * (hand ? 0.94 : 1), dr: s.dr, th: s.th + (hand ? 0.35 : 0), vK: s.vK, hand });
      }
      if (strokes.length) {
        hit.strokes = strokes;
        last = strokes[strokes.length - 1].t;
      }
    }
    const len = Number.isFinite(hit.mute) ? hit.mute + 0.4 : last + p.ring * Math.pow(146.83 / n.f0, 0.4) * 1.3;
    return renderDrum(def, hit, io.sr, Math.min(12, len), rng);
  };
}

function build(p: TimP): ModelSpec {
  return {
    name: "timpani",
    family: "membrane",
    mono: true,
    source: () => ({ ratio: [1], db: [0] }),
    phase: { rule: "random", align: () => 0 },
    physical: voice(p),
    addons: [],
    techniques: {
      tremolo: {},
      choke: {},
    },
  };
}

export const TIMPANI_PHYS: InstrumentModel<TimP> = {
  name: "timpani",
  family: "membrane",
  params: TIMPANI as TimP,
  meta: META,
  build,
};

export const TIMPANI_PHYS_MODELS: Record<string, InstrumentModel<any>> = { timpani: TIMPANI_PHYS };
