/**
 * Physical janggu (장구): an hourglass drum with two leather heads on two paulownia bowls joined by a narrow
 * neck (jorongmok, 조롱목). The left head gungpyeon (궁편; thick, low) is struck with the gungchae (궁채; a bamboo stick with a round knob) or the
 * palm; the right head chaepyeon (채편; thin, tight, high) with the yeolchae (열채; a thin, light bamboo strip). Uses the drum kit's
 * membrane engine (physical/drums.ts renderDrum): Bessel membrane modes with air loading, the two heads coupled
 * through the air inside, Hunt–Crossley stick contact, tension modulation, shell modes, hand damping, and more
 * strokes on the still-moving head (gideok 기덕, deoreoreoreo 더러러러).
 *
 * Design values; sources (no numbers measured from recordings are used):
 *  - Size: jeongak/folk janggu body length about 60 cm, head diameter gungpyeon about 38 cm, chaepyeon about 35 cm (general instrument specs, estimate).
 *    Effective depth of one resonating bowl about 0.22 m (half the body + jorongmok, estimate).
 *  - Leather: gungpyeon thick cowhide about 1.4 mm, chaepyeon thin hide about 0.8 mm (commonly gungpyeon cowhide, chaepyeon horsehide; thickness estimated).
 *    Leather density about 950 kg/m³ → areal density gungpyeon 1.33, chaepyeon 0.76 kg/m² (computed). Membrane frequency f ∝ √(T/σ)/a, so the heavy,
 *    less tightened gungpyeon is low, (0,1) about 92 Hz, and the tightly laced chaepyeon about 225 Hz (design value: janggu pitch relation, estimate).
 *  - Ring: gungpyeon low-mode T60 1.4 s (so "kung" hums on), chaepyeon 0.35 s ("deok" short) (design value, estimate).
 *  - Leather has more internal loss than Mylar: higher modes die faster (hiExp 1.3, estimate). Leather's in-plane stiffness Eh is
 *    smaller than Mylar's (modulus about 1/30, thickness about 5×), so the pitch drop on hard strokes is small → glide 0.25 (estimate).
 *  - The two heads are linked only by the narrow air passage of the jorongmok: air coupling 0.35 (weak compared with 1 for a cylinder drum, estimate). So
 *    striking "kung" makes the chaepyeon ring a little, and striking "deok" makes the gungpyeon ring a little.
 *  - Body: plate modes of the thin paulownia bowl about 420, 900 Hz (thin wooden bowl 35 cm in diameter, estimate).
 *  - Gungchae: bamboo-root shaft + round head, effective mass 40 g, contact on leather 1.8 ms, 3 m/s at velocity 0.7, strikes near
 *    the center (r ≈ 0.15a) (estimate). Palm (gungpyeon hand): effective mass 0.35 kg, contact 4 ms, 2.2 m/s, r ≈ 0.5a (estimate).
 *  - Yeolchae: thin, light bamboo strip, effective mass 8 g, contact 0.5 ms, swung by the wrist, 5 m/s at velocity 0.7 (estimate).
 *    Bokpan (복판, center, r ≈ 0.4a) = full "deok", byeonjuk (변죽, near the rim, r ≈ 0.85a) = thin, bright "ttak" (딱) — near the rim (0,1) is excited less.
 *  - Gideok: the same yeolchae plays "gi" very lightly (0.32× the main stroke) first, then "deok" about 85 ms later (estimate, a grace on deok).
 *    It is placed inside the note, so "gi" falls on the note start and "deok" is 85 ms late.
 *  - Deoreoreoreo (tremolo): the yeolchae is thrown once for "deo" and bounces for "reoreoreo" (about 17 per second, weaker and faster as it bounces, estimate). Each stroke
 *    re-strikes the same still-moving head (renderDrum strokes) — not overlapped recordings. Gungpyeon tremolo = gungchae roll, about 14 per second.
 *  - Deong (덩): gungpyeon and chaepyeon struck almost together (0–4 ms between the hands, estimate). The two renders are summed.
 *  - staccato / choke: the palm presses on the head to stop it (hand damping).
 *  - No output processing (lpHz 0).
 */
import type { InstrumentModel, ModelSpec, NoteInfo, ParamMeta, PhysIO } from "../types.js";
import { renderDrum, lcg, type DrumDef, type Hit, type Stroke } from "../physical/drums.js";

const JANGGU = {
  /** gungpyeon (궁편) (0,1) Hz */
  gungHz: 92,
  /** chaepyeon (채편) (0,1) Hz */
  chaeHz: 225,
  /** gungpyeon low-mode T60, s */
  gungRing: 1.4,
  /** chaepyeon low-mode T60, s */
  chaeRing: 0.35,
  /** air coupling of the two heads through the neck (1 = a cylinder drum) */
  neck: 0.35,
  /** yeolchae (열채) speed at velocity 0.7, m/s */
  stickSpeed: 5,
  /** gungchae (궁채) speed at velocity 0.7, m/s */
  gungSpeed: 3,
  /** deoreoreoreo (더러러러) strokes per second */
  rollRate: 17,
  /** gideok (기덕): gap between gi and deok, s */
  gideokGap: 0.085,
};
type JP = typeof JANGGU & Record<string, number>;

const META: { [K in keyof typeof JANGGU]: ParamMeta } = {
  gungHz: { min: 60, max: 140, step: 1, effect: "gungpyeon (궁편) pitch (kung, 쿵): lower = deeper" },
  chaeHz: { min: 150, max: 350, step: 1, effect: "chaepyeon (채편) pitch (deok, 덕): higher = tighter, sharper" },
  gungRing: { min: 0.2, max: 3, step: 0.05, effect: "longer gungpyeon (궁편) ring" },
  chaeRing: { min: 0.08, max: 1.5, step: 0.01, effect: "longer chaepyeon (채편) ring" },
  neck: { min: 0, max: 1, step: 0.01, effect: "how much the other head answers through the neck" },
  stickSpeed: { min: 1, max: 10, step: 0.1, effect: "yeolchae (열채) speed: more = louder, brighter deok (덕)" },
  gungSpeed: { min: 1, max: 6, step: 0.1, effect: "gungchae (궁채) speed: more = louder, brighter kung (쿵)" },
  rollRate: { min: 12, max: 40, step: 0.5, effect: "deoreoreoreo (더러러러) bounces per second" },
  gideokGap: { min: 0.02, max: 0.15, step: 0.005, effect: "gideok (기덕): time from gi to deok, s" },
};

const LEATHER = 950;
const GUNG = { a: 0.19, h: 1.4e-3 };
const CHAE = { a: 0.175, h: 0.8e-3 };
const SHELL: [number, number, number][] = [[420, 12, 0.8], [900, 18, 0.4]];

type Side = "gung" | "chae";
type Tool = "gungchae" | "hand" | "yeolchae";

function sideDef(p: JP, side: Side, tool: Tool, strikeR: number): DrumDef {
  const me = side === "gung" ? GUNG : CHAE;
  const other = side === "gung" ? CHAE : GUNG;
  const f = side === "gung" ? p.gungHz : p.chaeHz;
  const fo = side === "gung" ? p.chaeHz : p.gungHz;
  const ring = side === "gung" ? p.gungRing : p.chaeRing;
  const ringO = side === "gung" ? p.chaeRing : p.gungRing;
  const beater =
    tool === "gungchae"
      ? { mass: 0.04, alpha: 1.5, tau: 0.0018, vRef: p.gungSpeed, lambda: 0.3, vExp: 1.2 }
      : tool === "hand"
        ? { mass: 0.35, alpha: 2, tau: 0.004, vRef: 2.2, lambda: 0.6, vExp: 1, relDamp: true }
        : { mass: 0.008, alpha: 1.5, tau: 0.0005, vRef: p.stickSpeed, lambda: 0.2, vExp: 1.3 };
  return {
    a: me.a,
    depth: 0.22,
    f01: f,
    batter: { sigma: LEATHER * me.h, h: me.h, jMax: side === "gung" ? 14 : 16, t60_01: ring * 0.7, t60: ring, hiExp: 1.3 },
    reso: { sigma: LEATHER * other.h, h: other.h, jMax: 10, t60_01: ringO * 0.7, t60: ringO, hiExp: 1.3, ratio: fo / f, out: 0.5 },
    air: p.neck,
    airLoad: 1,
    strikeR,
    micR: 0.5,
    micTh: 0.7,
    near: 0.15,
    beater,
    hiLevel: side === "chae" ? 2.5 : 1,
    hiT60: 0.05,
    shell: SHELL,
    shellLevel: 0.6,
    glide: 0.25,
    lpHz: 0,
  };
}

interface Piece {
  side: Side;
  tool: Tool;
  strikeR: number;
  /** level re. kung at velocity 0.7, dB (design value: gueum (구음) balance) */
  level: number;
  maxSec: number;
}
const PIECES: Record<string, Piece> = {
  gung: { side: "gung", tool: "gungchae", strikeR: 0.15, level: 0, maxSec: 2.5 },
  gung_hand: { side: "gung", tool: "hand", strikeR: 0.5, level: -4, maxSec: 2 },
  chae: { side: "chae", tool: "yeolchae", strikeR: 0.4, level: -1, maxSec: 1.4 },
  chae_edge: { side: "chae", tool: "yeolchae", strikeR: 0.85, level: -5, maxSec: 1.2 },
};

const GAIN = 0.12;
const REF_LEN = 0.1;
const NORM = new Map<string, number>();

function velOf(n: NoteInfo): number {
  const a = n.articulation;
  return Math.min(1.2, n.vel * (a === "marcato" ? 1.3 : a === "accent" ? 1.15 : 1));
}
const muted = (a: NoteInfo["articulation"]) => a === "staccato" || a === "choke";

function render(p: JP, key: string, n: NoteInfo, sr: number, rng: () => number, extra: (h: Hit) => number, cap = Infinity): Float32Array {
  const pc = PIECES[key];
  const def = sideDef(p, pc.side, pc.tool, pc.strikeR);
  const h: Hit = {
    vel: velOf(n),
    dr: (rng() - 0.5) * 0.06,
    th: (rng() - 0.5) * 0.4,
    vK: 1 + (rng() - 0.5) * 0.06,
    hard: n.articulation === "marcato" ? 1.4 : 1,
    mute: muted(n.articulation) ? Math.max(0.03, n.dur) : Infinity,
    stick: true,
  };
  const more = extra(h);
  const x = renderDrum(def, h, sr, Math.min(cap, pc.maxSec + more), rng);
  const nk = `${key}:${sr}`;
  let g = NORM.get(nk);
  if (g === undefined) {
    const ref: NoteInfo = { midi: 60, f0: 261.6, dur: 0.3, vel: 0.7, h: 0.69, sr, articulation: "normal", attackScale: 1 };
    let e = 0;
    const N = Math.round(REF_LEN * sr);
    for (const seed of [12345, 2, 77, 901]) {
      const r = lcg(seed);
      const hr: Hit = { vel: velOf(ref), dr: (r() - 0.5) * 0.06, th: (r() - 0.5) * 0.4, vK: 1, hard: 1, mute: Infinity, stick: true };
      const y = renderDrum(def, hr, sr, REF_LEN + 0.02, r);
      for (let i = 0; i < Math.min(N, y.length); i++) e += y[i] * y[i];
    }
    const rms = Math.sqrt(e / (4 * N));
    g = rms > 1e-12 ? Math.pow(10, pc.level / 20) / rms : 1;
    NORM.set(nk, g);
  }
  const k = g * GAIN;
  for (let i = 0; i < x.length; i++) x[i] *= k;
  return x;
}

/**
 * Deoreoreoreo: the yeolchae is thrown once ("deo") and bounces ("reoreoreo"), then the wrist throws it again. Each bounce keeps
 * about 55–80 % of the speed and comes a little sooner (a bouncing stick: the rebound speed falls, so does the flight
 * time). Design value; source: rebound of a bouncing stick (estimate). A long roll repeats the four-stroke throw, so deoreoreoreo stays readable
 * instead of a buzz. Returns the time of the last stroke.
 */
function roll(h: Hit, n: NoteInfo, rate: number, rng: () => number): number {
  const gap = 1 / rate;
  const strokes: Stroke[] = [];
  const BOUNCE = [1, 0.62, 0.5, 0.42]; // deo · reo · reo · reo
  const SOON = [1, 0.93, 0.87, 0.82]; // each bounce flies a little shorter
  let t = 0;
  for (let k = 1; ; k++) {
    const g = k % 4;
    t += gap * SOON[g] * (1 + (rng() - 0.5) * 0.08);
    if (t > n.dur - gap * 0.3) break;
    const fade = 1 - 0.3 * (t / Math.max(n.dur, 1e-3)); // a long roll tires toward its end
    strokes.push({ t, vel: h.vel * BOUNCE[g] * fade * (0.9 + 0.1 * rng()), dr: (rng() - 0.5) * 0.05, th: (rng() - 0.5) * 0.4, vK: 1, hand: 0 });
  }
  if (!strokes.length) return 0;
  h.strokes = strokes;
  return strokes[strokes.length - 1].t;
}

/** one stroke kind (gueum, 구음) per note: B1 deong, C2 kung, C#2 gungpyeon hand, D2 deok, D#2 gideok, E2 byeonjuk deok */
function stroke(p: JP, midi: number): ((n: NoteInfo, io: PhysIO) => Float32Array) | null {
  const plain = (key: string) => (n: NoteInfo, io: PhysIO) => {
    const trem = n.articulation === "tremolo";
    return render(p, key, n, io.sr, io.rng, (h) => (trem ? roll(h, n, key.startsWith("gung") ? p.rollRate * 0.55 : p.rollRate, io.rng) : 0));
  };
  switch (midi) {
    case 35: // deong: both heads together
      return (n, io) => {
        const a = plain("gung")(n, io);
        const off = Math.round(io.rng() * 0.004 * io.sr);
        const b = plain("chae")(n, io);
        const out = new Float32Array(Math.max(a.length, b.length + off));
        out.set(a);
        for (let i = 0; i < b.length; i++) out[i + off] += b[i];
        return out;
      };
    case 36:
      return plain("gung");
    case 37:
      return plain("gung_hand");
    case 38:
      return plain("chae");
    case 39: // gideok: a light gi, then deok on the same head
      return (n, io) =>
        render(p, "chae", n, io.sr, io.rng, (h) => {
          const v = h.vel;
          h.vel = v * 0.32;
          h.strokes = [{ t: p.gideokGap, vel: v, dr: (io.rng() - 0.5) * 0.05, th: (io.rng() - 0.5) * 0.4, vK: 1, hand: 0 }];
          return p.gideokGap;
        });
    case 40:
      return plain("chae_edge");
    default:
      return null;
  }
}

const NAMES: Record<number, string> = { 35: "deong", 36: "kung", 37: "gung_hand", 38: "deok", 39: "gideok", 40: "deok_edge" };

function build(p: JP): (midi: number) => ModelSpec | null {
  const cache = new Map<number, ModelSpec | null>();
  return (midi: number) => {
    const m = Math.round(midi);
    if (!cache.has(m)) {
      const physical = stroke(p, m);
      cache.set(
        m,
        physical && {
          name: `janggu:${NAMES[m]}`,
          family: "membrane",
          mono: false,
          source: () => ({ ratio: [1], db: [0] }),
          phase: { rule: "random", align: () => 0 },
          physical,
          ownLevel: true,
          addons: [],
        },
      );
    }
    return cache.get(m)!;
  };
}

export const JANGGU_PHYS: InstrumentModel<JP> = {
  name: "janggu",
  family: "membrane",
  params: JANGGU as JP,
  meta: META,
  build,
};

export const JANGGU_PHYS_MODELS: Record<string, InstrumentModel<any>> = { janggu: JANGGU_PHYS };
