/**
 * Shamisen (三味線) as a physical model: three strings on a fretless neck, a bridge standing on a stretched skin, a large
 * plectrum (bachi) that pulls the string aside and lands on the skin, and the sawari of string 1.
 *
 * Block diagram (SI units: metres, newtons, seconds)
 *
 *   bachi force ─► played string (modes, 2 polarisations) ─► bridge force ─► skin body (modes) ─► sound
 *   bachi landing on the skin ───────────────────────────────────────────────►│
 *                                                       bridge motion ─► string 1 (open, modes)
 *                                                                          with the sawari ridge ─► bridge force ─► body
 *
 * Why modes and not the delay loop of guitar.ts / zither.ts: the sawari is a contact inside the string whose strength depends
 * on the string's real displacement, so the body cannot be folded into the pluck, and the ridge sits a few millimetres from
 * the nut (about two samples of a delay line). With the string's modes (its exact standing waves) the tuning, the loss of
 * each partial and the energy balance of the contact are exact. The string is the same stiff, lossy string.
 *
 *  - String: f_n = n·f0·√(1 + B n²) with stiffnessB() of guitar.ts; tension T = μ(2Lf)². Each mode is stepped with its exact
 *    two-pole recursion.
 *  - Loss of a mode = string's own loss + what the skin takes at the bridge. The second part is not a free number: it
 *    follows from the body's mobility Y at that frequency, σ = (T/L)·Re Y(f_n) (energy balance of a mode against its bridge
 *    force). So partials near a body mode are loud and short, others ring: the banjo-like snap.
 *  - Sawari: a one-sided spring at a point x_c from the nut. The string swings freely upward and is stopped by the ridge downward.
 *    The force of a step is the discrete gradient of the spring's energy, f = (V(p⁺) − V(p⁻))/(p⁺ − p⁻), solved exactly in
 *    each step, so the contact can only move energy between partials, never add any (a small dashpot while touching takes some away). This energy-conserving scheme for
 *    string–obstacle contact is known from S. Bilbao and co-workers (e.g. Issanchou, Bilbao, Le Carrou, Touzé & Doaré, J. Sound
 *    Vib. 393, 2017; cited from memory, to be verified). Runs oversampled.
 *  - Sympathetic string 1: moved by the bridge at its end, by the same coupling (T nπ/L) with which it pushes the bridge back
 *    (reciprocity). One-way simplification: its push is heard through the body but does not act back on the played
 *    string. Strings 2 and 3 are not modelled as sympathetic strings.
 *  - Bachi: a force that loads the string at the pluck point and lets go in `slip` seconds, then a half-sine landing on
 *    the skin (contact time ∝ speed^−0.2, force ∝ speed^1.2, Hertz) that drives the body modes directly.
 *  - Output: sum over the body modes of radiation weight × (velocity × ω). No filter, EQ or noise.
 */
import type { NoteInfo, PhysIO, PhysicalVoice } from "../types.js";
import { Control } from "./dsp.js";
import { stiffnessB } from "./guitar.js";

const TAU = 2 * Math.PI;

export interface ShString {
  /** open pitch (midi) and diameter (m) */
  open: number;
  d: number;
}

/** one body mode: Hz, Q, modal mass seen at the bridge (kg), how the bachi's landing point drives it, radiation weight */
export interface SkinMode {
  f: number;
  q: number;
  m: number;
  hit: number;
  rad: number;
}

export interface ShamisenCfg {
  strings: ShString[];
  /** speaking length (m), string density (kg/m³), effective bending modulus (Pa) */
  L: number;
  rho: number;
  E: number;
  /** own T60 of an open string: at low frequency (s) and at hiHz (s) */
  t60: number;
  t60Hi: number;
  hiHz: number;
  /** how steeply the own loss rises with frequency */
  hiExp: number;
  /** extra loss of a finger-stopped string, 1/s */
  finger: number;
  /** second polarisation (parallel to the skin): share of the pluck, coupling to the bridge */
  side: number;
  sideBridge: number;
  body: SkinMode[];
  /** bachi: distance from the bridge (m), string displacement at velocity 1 (m), load and release times (s) */
  pluckD: number;
  pull: number;
  load: number;
  slip: number;
  /** loudness law: displacement ∝ vel^velExp */
  velExp: number;
  /** landing on the skin: peak force at velocity 1 (N), contact time (s), delay after the release (s) */
  skinF: number;
  skinT: number;
  skinDelay: number;
  /** cents sharp at the start of a velocity-1 stroke */
  sharp: number;
  /** sawari: distance of the ridge from the nut (m), spring (N/m), clearance at weight 1 (m) */
  sawX: number;
  sawK: number;
  sawC: number;
  /** loss of the ridge contact, N·s/m */
  sawR: number;
  /** default sawari weight */
  sawari: number;
  /** strength of the bridge → string 1 path (1 = the physical coupling) */
  symp: number;
  /** yuri default */
  yuriRate: number;
  damp: number;
  tremRate: number;
  maxT: number;
  stopDb: number;
  /** oversampling of a string with contact */
  os: number;
}

const f0of = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** body mobility Re Y(f) at the bridge, s/kg */
export function mobility(body: SkinMode[], f: number): number {
  const w = TAU * f;
  let r = 0;
  for (const b of body) {
    const wb = TAU * b.f;
    const c = wb / b.q;
    // Y = jω / (m(ωb² − ω² + jωc))
    const x = wb * wb - w * w;
    r += (w * w * c) / (b.m * (x * x + w * w * c * c));
  }
  return r;
}

/** the string a player uses: the highest one tuned at or below the note */
export function shamisenString(strings: ShString[], midi: number): number {
  let k = 0;
  strings.forEach((s, i) => {
    if (s.open <= midi + 1e-6 && s.open >= strings[k].open) k = i;
  });
  return k;
}

/** one string as a set of modes, one polarisation, at rate `fs` */
class ModalString {
  readonly n: number;
  readonly q: Float64Array;
  private q1: Float64Array;
  private a1: Float64Array;
  private a2: Float64Array;
  /** displacement per newton of modal force in one step */
  private g: Float64Array;
  /** bridge coupling T·nπ/L·(±1), nut coupling T·nπ/L */
  readonly br: Float64Array;
  private nut: Float64Array;
  private sig: Float64Array;
  private str: Float64Array;
  private pol: Float64Array;
  // contact
  private phi: Float64Array | null = null;
  private G = 0;
  private pen = 0;
  /** extra damping, 1/s, all modes (finger, hand) */
  extra = 0;
  private f = 0;
  private ex = -1;

  constructor(
    f0: number,
    private L: number,
    private T: number,
    mu: number,
    private B: number,
    private fs: number,
    fMax: number,
    sigma: (f: number) => number,
    private K = 0,
    private clear = 0,
    xc = 0,
    private R = 0,
  ) {
    let n = 0;
    while (n < 400 && (n + 1) * f0 * Math.sqrt(1 + B * (n + 1) * (n + 1)) < fMax) n++;
    this.n = n = Math.max(1, n);
    const mk = () => new Float64Array(n);
    [this.q, this.q1, this.a1, this.a2, this.g, this.br, this.nut, this.sig, this.str, this.pol] = [mk(), mk(), mk(), mk(), mk(), mk(), mk(), mk(), mk(), mk()];
    this.m = (mu * L) / 2;
    for (let i = 0; i < n; i++) {
      const k = i + 1;
      this.str[i] = k * Math.sqrt(1 + B * k * k);
      this.sig[i] = sigma(f0 * this.str[i]);
      this.nut[i] = (T * k * Math.PI) / L;
      this.br[i] = this.nut[i] * (k % 2 ? 1 : -1);
    }
    if (K > 0) {
      this.phi = mk();
      for (let i = 0; i < n; i++) this.phi[i] = Math.sin(((i + 1) * Math.PI * xc) / L);
    }
    this.tune(f0);
  }
  private m: number;

  /** set the pitch (finger moves) and the extra damping */
  tune(f0: number): void {
    if (Math.abs(f0 - this.f) < 1e-6 * f0 && this.extra === this.ex) return;
    this.f = f0;
    this.ex = this.extra;
    const k = 1 / this.fs;
    this.G = 0;
    for (let i = 0; i < this.n; i++) {
      const w = TAU * f0 * this.str[i];
      if (w * k > 0.98 * Math.PI) {
        this.a1[i] = this.a2[i] = this.g[i] = 0;
        continue;
      }
      const r = Math.exp(-(this.sig[i] + this.extra) * k);
      this.a1[i] = 2 * r * Math.cos(w * k);
      this.a2[i] = r * r;
      this.g[i] = (r * k * Math.sin(w * k)) / (this.m * w);
      if (this.phi) this.G += this.g[i] * this.phi[i] * this.phi[i];
    }
  }

  /** same pitch, new extra damping */
  retune(): void {
    this.tune(this.f);
  }

  /** shape of a point force at the fraction x of the string (from the bridge) */
  point(x: number): Float64Array {
    const p = new Float64Array(this.n);
    // sin(nπ(1 − x)) = ∓ sin(nπx)
    for (let i = 0; i < this.n; i++) p[i] = Math.sin((i + 1) * Math.PI * x) * (i % 2 ? -1 : 1);
    return p;
  }

  /** one step: bridge displacement w, point force F with shape p, displacement h of the stopped end; returns the bridge force */
  step(w: number, F: number, p: Float64Array | null, h: number): number {
    const { q, q1, a1, a2, g, br, nut, phi, n } = this;
    let out = 0;
    if (!phi) {
      if (F !== 0 && p) {
        for (let i = 0; i < n; i++) {
          const y = a1[i] * q[i] - a2[i] * q1[i] + g[i] * (br[i] * w + nut[i] * h + p[i] * F);
          q1[i] = q[i];
          q[i] = y;
          out += br[i] * y;
        }
      } else {
        for (let i = 0; i < n; i++) {
          const y = a1[i] * q[i] - a2[i] * q1[i] + g[i] * (br[i] * w + nut[i] * h);
          q1[i] = q[i];
          q[i] = y;
          out += br[i] * y;
        }
      }
      return out;
    }
    // free step first, then the ridge
    let u = 0;
    for (let i = 0; i < n; i++) {
      const y = a1[i] * q[i] - a2[i] * q1[i] + g[i] * (br[i] * w + nut[i] * h + (p ? p[i] * F : 0));
      q1[i] = q[i];
      q[i] = y;
      u += phi[i] * y;
    }
    // penetration into the ridge: p = −clear − u. The force acts between the steps n−1 and n+1 (centred).
    const free = -this.clear - u;
    const pm = this.penPrev;
    // loss of the soft contact while touching: a dashpot R on the centred velocity, folded into the free step
    const gl = this.pen > 0 ? 0.5 * this.G * this.R * this.fs : 0;
    const ps = (free + gl * pm) / (1 + gl);
    let pp = ps;
    const c = (0.5 * this.G * this.K) / (1 + gl);
    if (ps > 0 || pm > 0) {
      if (pm <= 0) {
        // coming down onto the ridge: (1 + c)p² − (pm + ps)p + ps·pm = 0, positive root
        const b = pm + ps;
        pp = (b + Math.sqrt(b * b - 4 * (1 + c) * ps * pm)) / (2 * (1 + c));
      } else {
        pp = (ps - c * pm) / (1 + c);
        if (pp <= 0) {
          // leaving the ridge: p² − (pm + ps)p + ps·pm − c·pm² = 0, the root below 0
          const b = pm + ps;
          pp = (b - Math.sqrt(Math.max(0, b * b - 4 * (ps * pm - c * pm * pm)))) / 2;
          if (pp > 0) pp = 0;
        }
      }
    }
    const f = (free - pp) / this.G; // pushes the string up
    this.penPrev = this.pen;
    this.pen = pp;
    if (f !== 0) {
      for (let i = 0; i < n; i++) {
        q[i] += g[i] * phi[i] * f;
        out += br[i] * q[i];
      }
    } else for (let i = 0; i < n; i++) out += br[i] * q[i];
    return out;
  }
  private penPrev = 0;

  /** start values of the contact (string at rest) */
  rest(): void {
    this.pen = this.penPrev = -this.clear;
  }

  /** energy of modes + ridge spring (up to the scheme's own weights), for tests */
  energy(): number {
    let e = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.g[i] <= 0) continue;
      const r2 = this.a2[i];
      const A = (1 + r2) / 2;
      const D = this.q[i] - this.q1[i];
      e += (0.5 * (A * D * D + (1 + r2 - this.a1[i]) * this.q[i] * this.q1[i])) / this.g[i];
    }
    const v = (x: number) => (x > 0 ? 0.5 * this.K * x * x : 0);
    return e + 0.5 * (v(this.pen) + v(this.penPrev));
  }
}
export { ModalString };

/** the skin body: bridge force and landing force in, bridge displacement and sound out */
class SkinBody {
  private a1: Float64Array;
  private a2: Float64Array;
  private g: Float64Array;
  private hit: Float64Array;
  private rad: Float64Array;
  private q: Float64Array;
  private q1: Float64Array;
  /** displacement of the bridge after the last step, m */
  w = 0;
  constructor(modes: SkinMode[], sr: number) {
    const ok = modes.filter((b) => b.f < 0.45 * sr);
    const mk = () => new Float64Array(ok.length);
    [this.a1, this.a2, this.g, this.hit, this.rad, this.q, this.q1] = [mk(), mk(), mk(), mk(), mk(), mk(), mk()];
    ok.forEach((b, i) => {
      const w0 = TAU * b.f;
      const s = w0 / (2 * b.q);
      const wd = Math.sqrt(w0 * w0 - s * s);
      const r = Math.exp(-s / sr);
      this.a1[i] = 2 * r * Math.cos(wd / sr);
      this.a2[i] = r * r;
      this.g[i] = (r * Math.sin(wd / sr)) / (sr * b.m * wd);
      this.hit[i] = b.hit;
      this.rad[i] = b.rad * w0 * sr;
    });
  }
  step(F: number, H: number): number {
    const { a1, a2, g, hit, rad, q, q1 } = this;
    let w = 0;
    let p = 0;
    for (let i = 0; i < q.length; i++) {
      const y = a1[i] * q[i] - a2[i] * q1[i] + g[i] * (F + hit[i] * H);
      p += rad[i] * (y - q[i]);
      q1[i] = q[i];
      q[i] = y;
      w += y;
    }
    this.w = w;
    return p;
  }
}

/** one stroke on the played string */
interface Stroke {
  /** start (s), peak force (N, signed), load and release times (s) */
  t: number;
  F: number;
  load: number;
  slip: number;
  shape: Float64Array;
  /** skin landing: start, peak force, contact time */
  ht: number;
  H: number;
  hT: number;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export function shamisenVoice(c: ShamisenCfg): PhysicalVoice {
  const mobCache = new Map<number, number>();
  const reY = (f: number) => {
    const k = Math.round(f * 2);
    let v = mobCache.get(k);
    if (v === undefined) mobCache.set(k, (v = mobility(c.body, k / 2))); // at the step itself, not at the first f that asked
    return v;
  };
  const sLo = 6.908 / c.t60;
  const sHi = 6.908 / c.t60Hi - sLo;
  /** loss of a mode, 1/s: own (rising with f) + share² of the bridge coupling */
  const sigma = (T: number, L: number, share: number) => (f: number) => sLo + sHi * Math.pow(f / c.hiHz, c.hiExp) + share * share * (T / L) * reY(f);
  /** a string that touches the ridge half of the time is that much shorter on average; the player tunes it by ear */
  const buzzTune = 1 - (0.5 * c.sawX) / c.L;

  return (n: NoteInfo, io: PhysIO): Float32Array => {
    const sr = io.sr;
    const rng = io.rng;
    const ad = n.addons ?? {};
    const art = n.articulation;
    const vel = Math.max(0.02, Math.min(1, n.vel));
    const harm = art === "harmonics";

    // --- the string: root moves all three open strings together (the player tunes to the song)
    const root = Math.round(10 * clamp01(ad["shamisen.root"] ?? 0));
    const open = c.strings.map((s) => ({ ...s, open: s.open + root }));
    const midi = n.midi - (harm ? 12 : 0);
    const si = shamisenString(open, midi);
    const str = open[si];
    const F0 = n.f0 / (harm ? 2 : 1);
    const isOpen = midi - str.open < 0.05;
    const mu = (c.rho * Math.PI * str.d * str.d) / 4;
    const L = isOpen ? c.L : c.L * Math.pow(2, -(midi - str.open) / 12);
    const T = mu * Math.pow(2 * L * F0, 2);
    const B = stiffnessB(c.E, str.d, T, L);

    // --- technique
    const sukui = clamp01(ad["shamisen.sukui"] ?? 0);
    const hajiki = ad["shamisen.hajiki"];
    const uchiW = ad["shamisen.uchi"];
    const tataki = clamp01(ad["shamisen.tataki"] ?? 0);
    const keshi = ad["shamisen.keshi"];
    const suri = clamp01(ad["shamisen.suri"] ?? 0);
    const yuri = clamp01(ad["shamisen.yuri"] ?? 0);
    const sawW = clamp01(ad["shamisen.sawari"] ?? c.sawari);
    const cents0 = 1200 * Math.log2(io.f0At(0) / n.f0);
    const slid = io.slurred && Math.abs(cents0) > 20; // a slide into the note: the string rings on
    const uchi = uchiW !== undefined ? clamp01(uchiW) : io.slurred && !slid && hajiki === undefined ? 0.7 : undefined;

    // --- pitch: score curve, suri (slide from below into the note while it is loud), yuri (left hand rocks), tension
    const suriC = -200 * suri;
    const sT0 = Math.min(0.07, 0.15 * n.dur);
    const sLen = Math.min(0.14, 0.35 * n.dur);
    const yT0 = Math.min(0.06, 0.15 * n.dur) + (suri > 0 ? sT0 + sLen : 0);
    const sharp = c.sharp * vel * vel * (io.slurred || uchi !== undefined ? 0.2 : 1) * (1 + 0.5 * tataki);
    const f0c = new Control((t) => {
      let ct = sharp * Math.exp(-t / 0.05);
      if (suri > 0) {
        const u = clamp01((t - sT0) / sLen);
        ct += suriC * (1 - u * u * (3 - 2 * u));
      }
      if (yuri > 0 && t > yT0) {
        const fin = Math.min(1, (t - yT0) / 0.06);
        const fout = t < n.dur ? 1 : Math.max(0, 1 - (t - n.dur) / 0.1);
        ct += 70 * yuri * fin * fout * Math.sin(TAU * c.yuriRate * (t - yT0));
      }
      const sv = n.scoreVibrato;
      if (sv && sv.depth > 0 && t > sv.delay && yuri === 0) {
        const fin = Math.min(1, (t - sv.delay) / 0.12);
        ct += sv.depth * fin * Math.sin(TAU * sv.rate * (t - sv.delay));
      }
      return io.f0At(t) * Math.pow(2, ct / 1200) / (harm ? 2 : 1);
    }, sr);

    // --- strings
    const fMax = Math.min(0.42 * sr, 14000);
    const own = si === 0 && isOpen && sawW > 0; // the open string 1 itself has the ridge
    const K = c.sawK;
    const clearAt = (w: number) => c.sawC + 80e-6 * (1 - w) * (1 - w);
    const os = Math.max(1, Math.round(c.os));
    const mk = (f: number, Lx: number, Tx: number, mux: number, Bx: number, share: number, saw: boolean, fing: number) => {
      const sg = sigma(Tx, Lx, share);
      const s = new ModalString(f, Lx, Tx, mux, Bx, saw ? sr * os : sr, fMax, (x) => sg(x) + fing, saw ? K : 0, clearAt(sawW), c.sawX, saw ? c.sawR : 0);
      s.rest();
      return s;
    };
    const fing = isOpen ? 0 : c.finger;
    const f1 = f0c.at(0);
    const main = mk(f1, L, T, mu, B, 1, own, fing);
    const side = mk(f1, L, T, mu, B, c.sideBridge, false, fing);
    let sym: ModalString | null = null;
    if (si !== 0 && c.symp > 0) {
      const s1 = open[0];
      const f = f0of(s1.open) * (n.f0 / f0of(n.midi)); // same reference pitch as the note
      const m1 = (c.rho * Math.PI * s1.d * s1.d) / 4;
      const T1 = m1 * Math.pow(2 * c.L * f, 2);
      sym = mk(sawW > 0 ? f * buzzTune : f, c.L, T1, m1, stiffnessB(c.E, s1.d, T1, c.L), 1, sawW > 0, 0);
    }
    const mainTune = own ? buzzTune : 1;

    // --- strokes
    const speed = (art === "accent" ? 1.2 : art === "marcato" ? 1.4 : 1) * (1 + 0.35 * tataki);
    const u0 = Math.pow(vel, c.velExp) * speed;
    const strokes: Stroke[] = [];
    let hEnd = 0; // uchi: height of the stopped end, m
    const stroke = (t: number, k: number, up: number) => {
      const u = u0 * k;
      // bachi: near the edge of the skin; the up-stroke hooks the string with the tip, a tataki stroke lands nearer the bridge
      const D = Math.min(c.pluckD * (1 - 0.35 * tataki) * (1 - 0.15 * up), 0.3 * L) * (1 + 0.08 * (2 * rng() - 1));
      const x = D / L;
      const y = c.pull * u * (1 - 0.35 * up) * (harm ? 0.7 : 1);
      const slip = c.slip * (0.7 + 2 * Math.pow(1 - Math.min(1, u), 2)) * (1 + 0.3 * up);
      const uh = u * (1 - up);
      strokes.push({
        t,
        F: ((up >= 0.5 ? -1 : 1) * y * T) / (L * x * (1 - x)),
        load: c.load,
        slip,
        // harmonics: a left-hand finger touches the middle, so only the modes with a node there sound
        shape: main.point(x).map((v, i) => (harm && i % 2 === 0 ? 0 : v)),
        ht: t + c.load + slip + c.skinDelay / Math.max(0.3, uh),
        H: harm ? 0 : c.skinF * Math.pow(uh, 1.6) * (1 + 1.2 * tataki),
        hT: c.skinT * Math.pow(Math.max(0.05, uh), -0.2),
      });
    };
    if (slid) {
      // no new stroke: the finger slides on the ringing string (its state at the join: a soft release)
      const x = Math.min(c.pluckD, 0.3 * L) / L;
      const y = 0.4 * c.pull * u0;
      strokes.push({ t: 0, F: (y * T) / (L * x * (1 - x)), load: c.load, slip: 1e-3, shape: main.point(x), ht: 0, H: 0, hT: 1e-3 });
    } else if (hajiki !== undefined) {
      // a left-hand finger plucks the string a little below the point where it is stopped
      const w = clamp01(hajiki);
      const xn = Math.min(0.06, 0.3 * L) / L; // from the stopped end (estimate)
      const y = c.pull * Math.pow(vel, c.velExp) * (0.5 + 0.35 * w);
      strokes.push({ t: 0, F: (y * T) / (L * xn * (1 - xn)), load: c.load, slip: 1e-3 * (1.1 - 0.7 * w), shape: main.point(1 - xn), ht: 0, H: 0, hT: 1e-3 });
    } else if (uchi !== undefined) {
      // a left-hand finger hammers the string down onto the neck: its end is moved by the height of the string
      hEnd = -2.4e-3 * (0.5 + 0.5 * uchi) * Math.pow(vel, 0.8);
    } else stroke(0, 1, sukui);
    if (art === "tremolo") {
      let up = false;
      for (let t = 1 / c.tremRate; t < n.dur - 0.02; t += (0.95 + 0.1 * rng()) / c.tremRate) {
        up = !up;
        stroke(t, (up ? 0.85 : 0.95) + 0.08 * rng(), up ? Math.max(0.6, sukui) : 0);
      }
    }

    // --- damping and length
    const hand = art === "staccato" || art === "choke" || keshi !== undefined;
    const tD = keshi !== undefined ? Math.min(n.dur, 0.04 + (1 - clamp01(keshi)) * 0.3) : n.dur;
    const sD = 6.908 / (art === "choke" ? 0.5 * c.damp : c.damp);
    // the finger leaves a stopped string when the note ends (string 1 rings on); an open string is left ringing
    const sLift = isOpen ? 0 : 6.908 / 0.3;
    const len = Math.max(256, Math.ceil(sr * Math.min(c.maxT, hand ? tD + 0.35 : Math.max(isOpen ? 0 : n.dur, 0) + 3)));
    const out = new Float32Array(len);

    const body = new SkinBody(c.body, sr); // heard
    const drive = sym ? new SkinBody(c.body, sr) : null; // bridge motion made by the played string and the bachi only
    const sharePl = Math.sqrt(1 - c.side * c.side);
    let w0 = 0;
    let first = 0;
    let peak = 0;
    let blk = 0;
    let end = len;
    const stop = Math.pow(10, -c.stopDb / 20);
    const TH = 1e-3; // uchi: time the finger takes to press the string down, s
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      if ((i & 31) === 0) {
        const xH = hand && t >= tD ? sD : 0;
        main.extra = side.extra = xH + (t >= n.dur ? sLift : 0);
        const f = f0c.at(i);
        main.tune(f * mainTune);
        side.tune(f);
        if (sym) {
          sym.extra = xH;
          sym.retune();
        }
        if ((i & 2047) === 0 && i > 0) {
          if (t > Math.min(n.dur, hand ? tD : n.dur) && t > 0.1 && blk < peak * stop) {
            end = i;
            break;
          }
          blk = 0;
        }
      }
      // forces of the strokes
      let F = 0;
      let H = 0;
      let shape: Float64Array | null = null;
      for (let k = first; k < strokes.length; k++) {
        const s = strokes[k];
        const a = t - s.t;
        if (a < 0) break;
        if (a < s.load) {
          F = s.F * (0.5 - 0.5 * Math.cos((Math.PI * a) / s.load));
          shape = s.shape;
        } else if (a < s.load + s.slip) {
          F = s.F * (0.5 + 0.5 * Math.cos((Math.PI * (a - s.load)) / s.slip));
          shape = s.shape;
        }
        const b = t - s.ht;
        if (s.H > 0 && b >= 0 && b < s.hT) H += s.H * Math.sin((Math.PI * b) / s.hT);
        if (a > s.load + s.slip && (s.H <= 0 || b > s.hT)) first = k + 1;
      }
      const h = hEnd === 0 ? 0 : hEnd * (t < TH ? 0.5 - 0.5 * Math.cos((Math.PI * t) / TH) : 1);
      let Fb = 0;
      if (own) for (let k = 0; k < os; k++) Fb = main.step(0, sharePl * F, shape, h);
      else Fb = main.step(0, sharePl * F, shape, h);
      Fb += c.sideBridge * side.step(0, c.side * F, shape, 0);
      let Fs = 0;
      if (sym && drive) {
        drive.step(Fb, H);
        const w = drive.w * c.symp;
        if (sawW > 0) for (let k = 1; k <= os; k++) Fs = sym.step(w0 + ((w - w0) * k) / os, 0, null, 0);
        else Fs = sym.step(w, 0, null, 0);
        w0 = w;
      }
      const y = body.step(Fb + Fs, H);
      out[i] = y;
      const ay = y < 0 ? -y : y;
      if (ay > blk) blk = ay;
      if (ay > peak) peak = ay;
    }
    return end < len ? out.slice(0, end) : out;
  };
}
