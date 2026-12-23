/**
 * Pieces of a stroke-map percussion instrument: one stroke = one or more vibrating bodies (a drum from physical/drums.ts,
 * a struck solid body from physical/struck.ts) hit by the same hand movement. Adds what the players do on top: single
 * strokes, an even roll with alternating hands (tremolo), an accelerating roll (oroshi), and hand damping.
 * Each body is set once to its design level (0.1 s rms at velocity 0.7); after that only the physics changes the level.
 */
import type { InstrumentModel, ModelSpec, NoteInfo, ParamMeta, PhysIO } from "../types.js";
import { lcg, renderDrum, type DrumDef, type Hit, type Stroke } from "./drums.js";
import { decimate, renderStruck, type StruckDef } from "./struck.js";

/** one planned stroke of a note */
export interface Blow {
  t: number;
  vel: number;
  hand: 0 | 1;
}

export type Body =
  | { kind: "drum"; def: DrumDef; level: number; hard?: number; /** compute at os × the sample rate (light heads: the stiff contact needs small steps) */ os?: number; tension?: (n: NoteInfo) => ((t: number) => number) | undefined }
  | { kind: "struck"; def: StruckDef; level: number; th?: number; /** two bars meet at one end first, then along the whole face: gap at velocity 0.7 (s), speed of the first touch re. the second */ twoTouch?: { gap: number; first: number } };

export interface Piece {
  name: string;
  /** add-on piece name (AddOnDef.pieces) */
  piece: string;
  bodies: Body[];
  maxSec: number;
  /** strokes per second of an even roll */
  rollRate: number;
  /** this key is the left hand's stroke */
  left?: boolean;
  /** always damped by the hand after this many seconds */
  muteAt?: number;
  /** how fast a damping hand stops a struck solid body: T60, s */
  muteT60?: number;
}

export interface KitSetup {
  name: string;
  /** level of a 0 dB piece (0.1 s rms at velocity 0.7) */
  gain: number;
  /** add-on id of the accelerating roll */
  accelId?: string;
}

const muted = (a: NoteInfo["articulation"]) => a === "staccato" || a === "choke";
const velOf = (n: NoteInfo) => Math.min(1.2, n.vel * (n.articulation === "marcato" ? 1.3 : n.articulation === "accent" ? 1.15 : 1));

/**
 * Accelerating roll: the gap between strokes shrinks from slow to the roll rate over the note (gap ratio constant, as
 * an object that keeps falling faster feels even), and the strokes grow. weight 1 = starts about 9× slower than it ends.
 * Design values (estimate).
 */
function accel(dur: number, rate: number, w: number, v: number, rng: () => number, first: 0 | 1): Blow[] {
  const out: Blow[] = [];
  const g1 = 1 / rate;
  const g0 = Math.min(g1 * (1 + 8 * w), Math.max(g1, dur / 3));
  let t = 0;
  let hand = first;
  while (t <= dur - g1 * 0.3) {
    const u = t / Math.max(dur, 1e-3);
    out.push({ t, vel: v * (0.6 + 0.4 * u) * (1 - 0.06 * rng()), hand });
    hand = hand ? 0 : 1;
    t += g0 * Math.pow(g1 / g0, Math.min(1, u * 1.25)) * (1 + (rng() - 0.5) * 0.04);
  }
  return out;
}

function plan(n: NoteInfo, pc: Piece, set: KitSetup, rng: () => number): Blow[] {
  const v = velOf(n);
  const first: 0 | 1 = pc.left ? 1 : 0;
  const w = set.accelId ? (n.addons?.[set.accelId] ?? 0) : 0;
  if (w > 0) return accel(n.dur, pc.rollRate, w, v, rng, first);
  const out: Blow[] = [{ t: 0, vel: v, hand: first }];
  if (n.articulation === "tremolo") {
    const gap = 1 / pc.rollRate;
    let hand: 0 | 1 = first ? 0 : 1;
    for (let t = gap; t < n.dur - gap * 0.3; t += gap * (1 + (rng() - 0.5) * 0.06)) {
      out.push({ t, vel: v * (0.88 + 0.12 * rng()), hand });
      hand = hand ? 0 : 1;
    }
  }
  return out;
}

/** the weaker hand is a little softer and lands on another spot (design values, estimate) */
const LEFT_VEL = 0.93;
function scatter(b: Blow, rng: () => number): Stroke {
  const L = b.hand === 1;
  return { t: b.t, vel: b.vel * (L ? LEFT_VEL : 1), dr: (rng() - 0.5) * 0.06 + (L ? 0.05 : 0), th: (rng() - 0.5) * 0.4 + (L ? 2.4 : 0), vK: 1 + (rng() - 0.5) * 0.06, hand: b.hand };
}

function renderBody(b: Body, n: NoteInfo, strokes: Stroke[], mute: number, muteT60: number, sr: number, sec: number, rng: () => number): Float32Array {
  if (b.kind === "struck" && b.twoTouch) {
    const { gap, first } = b.twoTouch;
    const hits = strokes.flatMap((s) => {
      const g = gap * Math.pow(0.7 / Math.max(0.2, s.vel), 0.6) * (1 + 0.5 * (rng() - 0.5)); // faster hands close the angle sooner
      return [{ t: s.t, vel: s.vel, vK: (s.vK ?? 1) * first, at: 0 as const }, { t: s.t + g, vel: s.vel, vK: s.vK, at: 1 as const }];
    });
    return renderStruck(b.def, hits, mute, muteT60, sr, sec);
  }
  if (b.kind === "struck") return renderStruck(b.def, strokes.map((s) => ({ t: s.t, vel: s.vel, vK: s.vK, th: (b.th ?? 0.4) + (s.th ?? 0) * 0.3 })), mute, muteT60, sr, sec);
  const f = strokes[0];
  const h: Hit = { vel: f.vel, dr: f.dr, th: f.th, vK: f.vK, hard: (b.hard ?? 1) * (n.articulation === "marcato" ? 1.4 : 1), mute, stick: true };
  if (strokes.length > 1) h.strokes = strokes.slice(1);
  const tension = b.tension?.(n);
  if (tension) h.tension = tension;
  if (b.os) return decimate(renderDrum(b.def, h, sr * b.os, sec, rng), b.os, sr);
  return renderDrum(b.def, h, sr, sec, rng);
}

const REF_LEN = 0.1;

export function kitModel<P extends Record<string, number>>(set: KitSetup, params: P, meta: { [K in keyof P]: ParamMeta }, pieces: (p: P) => Record<number, Piece>): InstrumentModel<P> {
  const build = (p: P) => {
    const map = pieces(p);
    const cache = new Map<number, ModelSpec | null>();
    const norm = new Map<string, number>();
    const gainOf = (pc: Piece, bi: number, sr: number) => {
      const key = `${pc.name}:${bi}:${sr}`;
      let g = norm.get(key);
      if (g === undefined) {
        const b = pc.bodies[bi];
        const N = Math.round(REF_LEN * sr);
        const ref: NoteInfo = { midi: 60, f0: 261.6, dur: 0.3, vel: 0.7, h: 0.69, sr, articulation: "normal", attackScale: 1 };
        let e = 0;
        for (const seed of [12345, 2, 77, 901]) {
          const r = lcg(seed);
          const y = renderBody(b, ref, [scatter({ t: 0, vel: 0.7, hand: 0 }, r)], Infinity, 0.05, sr, REF_LEN + 0.02, r);
          for (let i = 0; i < Math.min(N, y.length); i++) e += y[i] * y[i];
        }
        const rms = Math.sqrt(e / (4 * N));
        g = rms > 1e-12 ? Math.pow(10, b.level / 20) / rms : 0;
        norm.set(key, g);
      }
      return g * set.gain;
    };
    return (midi: number): ModelSpec | null => {
      const m = Math.round(midi);
      if (!cache.has(m)) {
        const pc = map[m];
        const physical = (n: NoteInfo, io: PhysIO): Float32Array => {
          const strokes = plan(n, pc, set, io.rng).map((b) => scatter(b, io.rng));
          const last = strokes[strokes.length - 1].t;
          const mute = muted(n.articulation) ? Math.max(0.03, n.dur) : pc.muteAt !== undefined ? last + pc.muteAt : Infinity;
          const parts = pc.bodies.map((b) => renderBody(b, n, strokes, mute, pc.muteT60 ?? 0.05, io.sr, pc.maxSec + last, io.rng));
          const out = new Float32Array(Math.max(...parts.map((x) => x.length)));
          parts.forEach((x, bi) => {
            const k = gainOf(pc, bi, io.sr);
            for (let i = 0; i < x.length; i++) out[i] += k * x[i];
          });
          return out;
        };
        cache.set(
          m,
          pc ? { name: `${set.name}:${pc.name}`, family: "membrane", piece: pc.piece, mono: false, source: () => ({ ratio: [1], db: [0] }), phase: { rule: "random", align: () => 0 }, physical, ownLevel: true, addons: [] } : null,
        );
      }
      return cache.get(m)!;
    };
  };
  return { name: set.name, family: "membrane", params, meta, build };
}
