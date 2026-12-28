/**
 * Shakuhachi (尺八) voice: an end-blown bamboo flute with five finger holes, built from the concert flute's jet (jet.ts).
 *   breath → jet → the open top of the bore, partly covered by lip and chin (window) → one bore → 5 holes → open foot → air.
 * What differs from the flute: the window IS the end of the bore (no chimney, no cork cavity, no head joint behind the jet);
 * the player's face covers most of it, and how much it covers is a playing control (meri / kari); there are only five large
 * holes at fixed places, so most semitones are half-holed and blown meri. No output EQ, no added noise layer.
 *
 * Design values; sources:
 *  - Jet drive, vortex loss, bore losses, radiation, listening angle: as in jet.ts (its sources and caveats apply).
 *  - "It has neither the narrow chimney of the Western flute nor the short resonator upstream of the jet", the bore is
 *    roughly cylindrical, and the face baffles the embouchure opening, so small changes of the face–edge geometry change
 *    tuning and spectrum strongly (J. Wolfe, UNSW, "Some shakuhachi acoustics"). Here: covering the window makes its air
 *    mass longer, so the pitch falls, and the smaller window lets out less sound: pitch, loudness and colour move together
 *    without a rule that ties them.
 *  - Standard length 1.8 shaku = 54.5 cm, lowest note D4, 4 front + 1 back holes, open-hole notes D F G A C D (Wikipedia,
 *    "Shakuhachi"). The window correction follows from this: 343/(2·293.7) − 0.545 − 0.6133·a ≈ 33 mm of bore, which a
 *    window of about 6.5 mm radius gives (calculated from the published length; the split into radius and wall is an estimate).
 *  - Bore radius 10 mm at the window narrowing toward the foot, hole radius 5 mm, wall 6 mm: estimates (no published numbers
 *    found). The holes are placed as a maker would: from the foot up, each where its open note comes out in tune.
 *  - Chu-meri = a semitone down, o-meri = two (WSF 2018 term list). The share of head and half-hole is an estimate.
 *  - In-between notes: written E♭ E F♯ G♯ B♭ B C♯ are the next open-hole note above, lowered by the head and by shading its
 *    hole (general playing practice; the fingering of each note is a simplification).
 *  - Yuri (head shake), muraiki, komibuki, korokoro, atari, nayashi: general descriptions of the playing; all rates, depths
 *    and times are design values (estimate).
 */
import { TONGUE_STOP, type NoteInfo, type PhysIO, type PhysicalVoice } from "../types.js";
import { turbulence } from "./dsp.js";
import { hole, jetTuneCents, Line, onePoleFit, type JetTuning } from "./jet.js";

export interface ShakuPhys {
  /** bore radius at the window and, as a fraction of it, at the foot (slight reverse cone, in six steps) */
  radius: number;
  taper: number;
  embR: number;
  embT: number;
  wall: number;
  /** loss in the gap under a finger that shades a hole (grows as it closes) */
  gap: number;
  holeR: number;
  chimney: number;
  slitP: number;
  slitF: number;
  slitW: number;
  uLoP: number;
  uLoF: number;
  uHiP: number;
  uHiF: number;
  jrP: number;
  jrF: number;
  jetFloor: number;
  jetFollow: number;
  jr2: number;
  jr3: number;
  cp: number;
  ampP: number;
  ampF: number;
  amp2: number;
  amp3: number;
  /** the jet only amplifies slow waves: corner of its response as a Strouhal number f·h/U */
  growSt: number;
  offsetP: number;
  offsetF: number;
  vortex: number;
  noise: number;
  micAngle: number;
  /** share of an in-between note's drop made with the head (the rest by shading the hole) */
  headShare: number;
  /** in-between notes are blown more gently (a hard breath would push the shaded note up): share of the dynamic given up */
  shadeH: number;
  /** jet speed given up per semitone of meri (a covered window is blown more gently) */
  meriU: number;
  /** jet growth ∝ (window radius / open radius)^growW: a covered window leaves the jet a shorter way to grow
   *  (growK: the same exponent above the open radius: in kari the player blows into the opened window harder) */
  growW: number;
  growK: number;
  attack: number;
  release: number;
  push: number;
  pushTau: number;
  yuriCents: number;
  yuriRate: number;
  yuriDelay: number;
  /** output scale (rms 1 = the engine's reference) and its slope, dB per octave above D4 (up to B5): the high notes radiate far better, and
   *  a player holds them back (design value, takes the place of the engine's per-register calibration) */
  level: number;
  levelOct: number;
}

const C = 343, RHO = 1.2;
const D4 = 62;
/** open-hole notes from the foot up, as semitones above D4 (index = number of open holes) */
const OPEN_NOTE = [0, 3, 5, 7, 10, 12];
/** semitone above D → [open holes, semitones below that open note] */
const FINGER: [number, number][] = [[0, 0], [1, 2], [1, 1], [1, 0], [2, 1], [2, 0], [3, 1], [3, 0], [4, 2], [4, 1], [4, 0], [5, 1]];
/** a fingering of its own: holes (0 shut … 1 open, lowest first) and the bore resonance it sounds */
export type HighFingering = { open: number[]; mode: number };

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const smooth = (x: number) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };

/** the bore with its holes: lossless phase calculation used to finger, half-hole and bend like a player */
export class Bore {
  /** segments from the top: window→hole 5, 5→4, 4→3, 3→2, 2→1, 1→foot (m) */
  seg: number[] = [];
  readonly leq0: number;
  /** cross-section of each segment re. the window end */
  readonly S: number[];
  private endCorr: number;
  constructor(private c: ShakuPhys) {
    this.leq0 = this.leqOf(c.embR);
    this.endCorr = 0.6133 * c.radius * c.taper;
    this.S = [0, 1, 2, 3, 4, 5].map((k) => (1 - (1 - c.taper) * (k / 5)) ** 2);
    // the maker: whole length from D4, then each hole from the foot up where its open note is in tune
    const k0 = (2 * Math.PI * hz(D4)) / C;
    const total = (Math.PI - Math.atan(k0 * this.leq0)) / k0 - this.endCorr;
    const at: number[] = []; // distance of hole i (0 = lowest) from the top
    for (let i = 0; i < 5; i++) {
      const k = (2 * Math.PI * hz(D4 + OPEN_NOTE[i + 1])) / C;
      let lo = 0.05, hi = (i ? at[i - 1] : total) - 0.004;
      for (let n = 0; n < 50; n++) {
        const x = (lo + hi) / 2;
        const pos = [...at, x];
        // holes above the ones placed so far do not exist yet: the bore keeps its shape by position (section 5 = below
        // hole 1), so a not yet drilled hole is a closed one, set a third of the way up to the window
        let ph = k * this.endCorr, last = total;
        for (let j = 0; j < 5; j++) {
          const p = j < pos.length ? pos[j] : pos[pos.length - 1] - (j - pos.length + 1) * 0.12 * pos[pos.length - 1];
          ph = this.shunt(ph + k * (last - p), k, j < pos.length ? 1 : 0, 5 - j);
          last = p;
        }
        ph += k * last + Math.atan(k * this.leq0);
        if (ph > Math.PI) hi = x; else lo = x;
      }
      at.push((lo + hi) / 2);
    }
    this.seg = [at[4], at[3] - at[4], at[2] - at[3], at[1] - at[2], at[0] - at[1], total - at[0]];
  }
  leqOf(r: number): number { return (this.c.embT + 1.6 * r) * (this.c.radius / r) ** 2; }
  /** window radius with air mass length `leq` */
  rOf(leq: number): number {
    const a2 = this.c.radius ** 2;
    return ((1.6 + Math.sqrt(2.56 + (4 * leq * this.c.embT) / a2)) * a2) / (2 * leq);
  }
  /** phase across a junction (hole of openness o, 0 = shut) from segment j to the wider segment j − 1 above it */
  private shunt(ph: number, k: number, o: number, j: number): number {
    const m = Math.floor(ph / Math.PI), x = ph - m * Math.PI;
    if (x < 1e-9) return ph;
    let cot = (this.S[j] * Math.cos(x)) / Math.sin(x);
    if (o >= 0.004) {
      const r = this.c.holeR * Math.sqrt(o);
      cot += 1 / (k * (this.c.chimney + 1.4 * r) * (this.c.radius / r) ** 2);
    }
    return m * Math.PI + Math.atan2(1, cot / this.S[j - 1]);
  }
  /** phase from the foot to just below the window, with the bore scaled by s; open[0] = lowest hole */
  phase(f: number, s: number, open: ArrayLike<number>): number {
    const k = (2 * Math.PI * f) / C;
    let ph = k * this.endCorr;
    for (let i = 0; i < 5; i++) ph = this.shunt(ph + k * s * this.seg[5 - i], k, open[i], 5 - i);
    return ph + k * s * this.seg[0];
  }
  /** bore scale that puts resonance `mode` at f with window length leq */
  scale(f: number, mode: number, open: ArrayLike<number>, leq: number, s0 = 1): number {
    const want = mode * Math.PI - Math.atan((2 * Math.PI * f * leq) / C);
    let a = s0, fa = this.phase(f, a, open) - want, b = s0 * 1.002, fb = this.phase(f, b, open) - want;
    for (let n = 0; n < 12 && Math.abs(fb) > 1e-7; n++) {
      const d = fb - fa;
      if (Math.abs(d) < 1e-14) break;
      const x = clamp(b - (fb * (b - a)) / d, 0.3, 4);
      a = b; fa = fb; b = x; fb = this.phase(f, b, open) - want;
    }
    return b;
  }
  /** window length that puts resonance `mode` at f with the bore as it is (covering = longer) */
  cover(f: number, mode: number, s: number, open: ArrayLike<number>): number {
    const a = clamp(mode * Math.PI - this.phase(f, s, open), 0.05, 1.42);
    return (Math.tan(a) * C) / (2 * Math.PI * f);
  }
}

export function shakuhachiVoice(c: ShakuPhys, tune: JetTuning | undefined, high: Record<number, HighFingering>): PhysicalVoice {
  const bore = new Bore(c);
  return (n: NoteInfo, io: PhysIO): Float32Array => {
    const sr = io.sr, m2s = sr / C, art = n.articulation;
    const ad = n.addons ?? {};
    const w = (id: string) => clamp(ad[id] ?? 0, 0, 1);
    const wMeri = w("shaku.meri"), wKari = w("shaku.kari"), wNay = w("shaku.nayashi"), wMura = w("shaku.muraiki");
    const wKomi = w("shaku.komibuki"), wKoro = w("shaku.korokoro"), wAtari = w("shaku.atari"), wYuri = w("shaku.yuri");
    const len = Math.max(64, Math.ceil((n.dur + c.release + 0.15) * sr));
    const out = new Float32Array(len);

    // ---- fingering ----
    const semi = n.midi - D4;
    const hf = high[Math.round(n.midi)];
    let mode = 1, holes = 0, drop = 0;
    if (!hf && semi >= 0) {
      const s = Math.floor(semi + 1e-6);
      mode = s >= 12 ? 2 : 1;
      [holes, drop] = FINGER[s % 12];
      drop = Math.max(0, drop - (semi - s));
    }
    if (hf) mode = hf.mode;
    const open = new Float64Array(5);
    for (let i = 0; i < 5; i++) open[i] = hf ? hf.open[i] : i < holes ? 1 : 0;
    // in-between notes: the open note above, lowered by the head (window) and by shading its hole
    let baseLeq = bore.leq0;
    let baseMeri = 0;
    if (drop > 0) {
      const fo = hz(n.midi + drop);
      const s0 = bore.scale(fo, mode, open, bore.leq0);
      baseMeri = drop * c.headShare;
      baseLeq = bore.cover(fo * Math.pow(2, -baseMeri / 12), mode, s0, open);
      const want = mode * Math.PI - Math.atan((2 * Math.PI * n.f0 * baseLeq) / C);
      let lo = 0.02, hi = 1;
      for (let i = 0; i < 30; i++) {
        open[holes - 1] = (lo + hi) / 2;
        if (bore.phase(n.f0, s0, open) > want) lo = open[holes - 1]; else hi = open[holes - 1];
      }
    }
    const tuneC = (h: number) => (tune ? jetTuneCents(n.midi, h, tune) : 0);

    // ---- the player ----
    // techniques are timed from the beat, not from the breath the engine starts early (onset lead)
    const lead = n.lead ?? 0;
    const x = clamp(semi / 27, 0, 1);
    const hK = drop > 0 ? 1 - c.shadeH * (drop < 1.5 ? 1 : 0.4) : 1; // two semitones down is dim enough by itself
    const hOf = (t: number) => clamp(n.hAt ? n.hAt(t) : n.h, 0, 1) * hK;
    const soft = art === "harmonics" ? 0.5 : 1;
    const vib = n.scoreVibrato;
    const yuriDepth = "shaku.yuri" in ad ? (vib ? vib.depth : c.yuriCents * wYuri) : 0;
    const yuriRate = vib ? vib.rate : c.yuriRate;
    const yuriDelay = vib ? vib.delay : c.yuriDelay;
        // the head starts slowly and speeds up to the full rate (about 1.6 s)
    const yuriAt = (t: number): number => {
      const u = t - yuriDelay;
      if (yuriDepth <= 0 || u <= 0) return 0;
      const T = 1.6, r0 = 0.55;
      const ph = yuriRate * (u < T ? r0 * u + ((1 - r0) * u * u) / (2 * T) : u - (T * (1 - r0)) / 2);
      return yuriDepth * smooth(u / 0.5) * (-Math.sin(2 * Math.PI * ph) - 0.15);
    };
    const nayT = Math.min(0.45, 0.45 * n.dur);
    const headAt = (t: number): number => {
      let k = yuriAt(t) - 200 * wMeri + 40 * wKari;
      // nayashi: held low for a moment, then the head comes up
      if (wNay > 0) k -= 200 * wNay * (1 - smooth((t - 0.25 * nayT) / (0.75 * nayT)));
      return k;
    };
    const uOf = (h: number) => {
      const hh = h * soft, lo = c.uLoP + (c.uLoF - c.uLoP) * hh, hi = c.uHiP + (c.uHiF - c.uHiP) * hh;
      return lo + (hi - lo) * x;
    };
    const jrK = mode === 1 ? 1 : mode === 2 ? c.jr2 : c.jr3;
    const gK = mode === 1 ? 1 : mode === 2 ? c.amp2 : c.amp3;
    // muraiki: the breath bursts out — faster, rougher jet, held too close (short transit: the upper octave breaks in)
    const muraAt = (t: number) => (wMura > 0 ? wMura * clamp((t + 0.03) / 0.03, 0, 1) * Math.exp(-Math.max(0, t - 0.15) / 0.3) : 0);
    const komiRate = 4.2;

    // ---- state per control block ----
    const kRef = (2 * Math.PI * 2000) / C, thRef = 3e-5 * Math.sqrt(2000);
    interface St { s: number; r: number; P: number; U: number; W: number; hs: number; G: number; o: number; nz: number; open: Float64Array }
    let sPrev = 1;
    const mk = (): St => ({ s: 1, r: c.embR, P: 0, U: 1, W: 0, hs: 0, G: 0, o: 0, nz: 0, open: new Float64Array(5) });
    const state = (t: number, q: St): void => {
      const tb = t - lead;
      const h = hOf(t);
      const f = io.f0At(t);
      const head = headAt(tb);
      const cents = 1200 * Math.log2(f / n.f0) + head;
      // down to a whole tone (120 cents from D5 up, 60 from D6 up) and up to 40 cents with the head; the rest of a slide with the fingers (bore length)
      const roomDown = -Math.max(0, (mode > 3 ? 60 : mode > 1 ? 120 : 200) - 100 * baseMeri);
      const hc = clamp(cents, roomDown, 40);
      const fFing = n.f0 * Math.pow(2, (cents - hc + tuneC(h)) / 1200);
      q.s = sPrev = bore.scale(fFing, mode, open, baseLeq, sPrev);
      const fNow = fFing * Math.pow(2, hc / 1200);
      // a covered window is a weaker partner for the jet, which then holds the pitch up a little: the player covers more
      // than the calculation says (share measured on this model by register)
      const over = hc < 0 ? 1 + (mode === 1 ? 0.24 : mode === 2 ? 0.1 : 0.05) : 1;
      const leq = Math.abs(hc) < 1e-6 ? baseLeq : bore.cover(fFing * Math.pow(2, (hc * over) / 1200), mode, q.s, open);
      q.r = clamp(bore.rOf(leq), 0.0018, 0.0115);
      const meri = clamp(baseMeri - hc / 100, -1, 3); // semitones the head is down
      const mu = muraAt(tb);
      const U = uOf(h) * (1 - c.meriU * meri) * (1 + 0.12 * mu);
      q.U = U;
      let g = io.gainAt(t);
      if (wKomi > 0 && tb > 0) g *= Math.pow(10, (-9 * (0.55 + 0.45 * h) * wKomi * (0.5 - 0.5 * Math.cos(2 * Math.PI * komiRate * tb))) / 20);
      q.P = 0.5 * RHO * U * U * g;
      q.W = ((c.jrP + (c.jrF - c.jrP) * h) * jrK * (1 - 0.12 * mu) / fNow) * c.cp * U;
      q.hs = (c.slitP + (c.slitF - c.slitP) * h) * (1 + 0.1 * mu);
      q.G = (c.ampP + (c.ampF - c.ampP) * h * soft) * gK * Math.pow(q.r / c.embR, q.r < c.embR ? c.growW : c.growK) * (1 + 0.25 * mu);
      q.o = c.offsetP + (c.offsetF - c.offsetP) * h;
      q.nz = c.noise * (turbulence(h, 0.35) + 26 * mu);
      for (let i = 0; i < 5; i++) q.open[i] = open[i];
      if (wAtari > 0) {
        // atari: a finger slaps a hole. Open note: its hole is shut for a moment; closed note: the lowest hole flicks open
        const T = 0.03;
        const e = tb < T ? 1 : 1 - smooth((tb - T) / 0.006);
        const k = hf ? hf.open.lastIndexOf(1) : holes - 1;
        if (k >= 0) q.open[k] *= 1 - wAtari * e;
        else q.open[0] = Math.max(q.open[0], wAtari * e);
      }
      if (wKoro > 0) {
        // korokoro: two fingers roll, one down as the other comes up — on the sounding hole and the one below it (the
        // sounding hole is only shaded); with all holes closed the two lowest holes open in turn, a wide yodel
        const a = smooth(0.5 + 0.8 * Math.sin(2 * Math.PI * 8 * tb));
        const e = wKoro * smooth(tb / 0.12);
        const k = hf ? hf.open.lastIndexOf(1) : holes - 1;
        if (k >= 0) {
          q.open[k] *= 1 - 0.8 * e * a;
          if (k > 0) q.open[k - 1] *= 1 - e * (1 - a);
        } else q.open[0] = e > 0.5 ? a : 0;
      }
    };
    const A = mk(), B = mk();
    state(0, B);

    // ---- bore ----
    const maxScale = Math.max(2.2, B.s * 1.6);
    const fw: Line[] = [], bw: Line[] = [];
    for (let k = 0; k < 6; k++) { const m = Math.ceil(bore.seg[k] * m2s * maxScale) + 16; fw.push(new Line(m)); bw.push(new Line(m)); }
    const loss = (k: number) => {
      const L = bore.seg[k] * B.s;
      const at = (f: number) => Math.exp((-c.wall * 3e-5 * Math.sqrt(f) * L) / (c.radius * Math.sqrt(bore.S[k])));
      return onePoleFit(at(n.f0), n.f0, at(4000), Math.max(4000, 2 * n.f0), sr);
    };
    const lfw = bore.seg.map((_, k) => loss(k)), lbw = bore.seg.map((_, k) => loss(k));
    const fk = (ka: number) => (ka * C) / (2 * Math.PI * c.radius * c.taper);
    const rad = onePoleFit(1 - 0.25 ** 2 / 2, fk(0.25), 1 - 0.7 ** 2 / 2, fk(0.7), sr);
    // hole coefficients by openness
    const hA = new Float64Array(6), hB = new Float64Array(6), uh = new Float64Array(6), pp = new Float64Array(6), was = new Float64Array(6).fill(-1);
    const setHole = (j: number, o: number) => {
      if (o === was[j]) return;
      was[j] = o;
      if (o < 0.004) { hA[j] = 0; hB[j] = 0; uh[j] = 0; pp[j] = 0; return; }
      const r = c.holeR * Math.sqrt(o), te = c.chimney + 1.4 * r;
      // a finger close over the hole: a thin gap with viscous loss (grows as the hole closes, estimate)
      const xi = 0.25 * (kRef * r) ** 2 + (thRef / r) * c.chimney + c.gap * (1 / o - 1);
      const z = hole((C / (te * sr)) * (r / c.radius) ** 2, (C * xi) / te, sr);
      hA[j] = z.alpha; hB[j] = z.beta;
    };

    const attack = io.slurred ? 0.008 : wAtari > 0 ? 0.008 : c.attack * (1.3 - 0.6 * n.h) * Math.max(0.3, n.attackScale);
    const rel = art === "choke" ? 0.006 : n.tongueStop ? TONGUE_STOP * 2 : art === "staccato" ? 0.025 : c.release * (n.air?.end ? 1.8 : 1);
    const durS = Math.round(n.dur * sr), relS = Math.max(1, Math.round(rel * sr));
    let push = c.push * (art === "marcato" ? 2 : art === "accent" ? 1.5 : 1);
    if (io.slurred) push = 0;
    // breath pulses: shallower when soft, or the weakest notes would stop speaking
    const pulse = 0.38 * (0.55 + 0.45 * n.h);
    const tremolo = art === "tremolo", flutter = art === "flutter";
    const uScale = (Math.PI * c.radius * c.radius) / (RHO * C);
    const tauMax = Math.ceil((4 * Math.max(c.jrP, c.jrF) * sr) / n.f0) + 8;
    const vLine = new Line(tauMax + 8);
    const nzp = Math.exp((-2 * Math.PI * 2500) / sr);
    const turbK = Math.exp(-1 / (0.04 * sr));
    let turbE = 1, nz = 0, qPrev = 0, flowPrev = 0, vPrev = 0, xi = 0, dcX = 0, dcY = 0;
    let jp = 0, jLag = 0, jw = 0;
    let uW = 0, pW = 0; // window flow (outward) and last pressure difference
    const xiLeak = Math.exp((-2 * Math.PI * 30) / sr), dcR = Math.exp((-2 * Math.PI * 20) / sr);
    const cosT = Math.cos((c.micAngle * Math.PI) / 180);
    const xMax = bore.seg.reduce((a, b) => a + b, 0) * m2s * maxScale * Math.abs(cosT) + 4;
    const acc = new Float64Array(len + Math.ceil(xMax) + 8);
    const put = (i: number, u: number, at: number) => {
      const d = Math.max(0, xMax - at * cosT), k = Math.floor(d), f = d - k;
      acc[i + k] += u * (1 - f);
      acc[i + k + 1] += u * f;
    };
    const lvl = c.level * Math.pow(10, (-c.levelOct * (Math.min(semi, 21) / 12)) / 20);
    const step = 32;
    const seg = new Float64Array(6), S = bore.S;
    const lossDyn = c.vortex > 0 ? 1 / (2 * c.vortex * c.vortex) : 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr, fr = (i % step) / step;
      if (i % step === 0) {
        A.s = B.s; A.r = B.r; A.P = B.P; A.U = B.U; A.W = B.W; A.hs = B.hs; A.G = B.G; A.o = B.o; A.nz = B.nz;
        for (let j = 0; j < 5; j++) setHole(5 - j, B.open[j]); // junction 1 = hole 5 (top) … 5 = hole 1
        state((i + step) / sr, B);
      }
      const mix = (a: number, b: number) => a + (b - a) * fr;
      const s = mix(A.s, B.s) * m2s;
      for (let k = 0; k < 6; k++) seg[k] = bore.seg[k] * s;
      const r = mix(A.r, B.r), Sw = Math.PI * r * r, te = c.embT + 1.6 * r;
      let env = i < durS ? Math.min(1, t / attack) : Math.max(0, 1 - (i - durS) / relS);
      env = env * env * (3 - 2 * env);
      if (tremolo && i < durS) env *= 1 - pulse + pulse * Math.cos(2 * Math.PI * 6 * Math.max(0, t - lead));
      if (flutter && i < durS) env *= 1 - 0.8 * pulse + 0.8 * pulse * Math.cos(2 * Math.PI * 24 * t);
      const P = mix(A.P, B.P) * env * (1 + (i < durS ? push * Math.exp(-t / c.pushTau) : 0));
      const Uj = Math.sqrt((2 * Math.max(0, P)) / RHO), Ut = mix(A.U, B.U), Wd = mix(A.W, B.W), hs = mix(A.hs, B.hs);
      const b = 0.4 * hs;
      const Ud = Ut * Math.pow(Math.max(c.jetFloor, Uj / Math.max(1e-3, Ut)), c.jetFollow);
      // the jet's own response to fast disturbances falls off above f·h/U = growSt; the lag this adds at the note's
      // frequency is taken out of the travel time (the player holds the total)
      if (i % step === 0) {
        const fc = (c.growSt * Ut) / Math.max(1e-5, hs);
        jp = Math.exp((-2 * Math.PI * Math.min(fc, 0.4 * sr)) / sr);
        const wn = (2 * Math.PI * n.f0) / sr;
        jLag = Math.atan2(jp * Math.sin(wn), 1 - jp * Math.cos(wn)) / wn;
      }
      const tau = Math.min(tauMax, (Wd / (c.cp * Math.max(1e-3, Ud))) * sr);
      nz = nzp * nz + (1 - nzp) * (io.rng() * 2 - 1);
      turbE *= turbK;
      const nzA = mix(A.nz, B.nz);
      jw = (1 - jp) * vLine.read(Math.max(2, tau - jLag)) + jp * jw;
      const eta = mix(A.G, B.G) * jw + Math.max(nzA, c.noise * turbE) * b * nz * 4;
      const q = b * c.slitW * Uj * (1 + Math.tanh((eta - mix(A.o, B.o) * b) / Math.max(1e-6, b)));
      const ps = ((RHO * (4 / Math.PI) * Math.sqrt(2 * hs * Math.max(1e-4, Wd))) / Sw) * (q - qPrev) * sr;
      qPrev = q;

      // foot
      const inc = lfw[5].tick(fw[5].read(seg[5]));
      const refl = -rad.tick(inc);
      bw[5].write(refl);
      let xPos = seg[0] + seg[1] + seg[2] + seg[3] + seg[4] + seg[5];
      put(i, (inc - refl) * S[5], xPos);
      xPos -= seg[5];
      // holes, lowest first
      for (let j = 5; j >= 1; j--) {
        const p1 = lfw[j - 1].tick(fw[j - 1].read(seg[j - 1]));
        const p2 = lbw[j].tick(bw[j].read(seg[j] + 1));
        const y1 = S[j - 1], y2 = S[j];
        let pJ = (2 * (y1 * p1 + y2 * p2)) / (y1 + y2);
        if (hB[j] > 0) {
          pJ = (2 * (y1 * p1 + y2 * p2) - hA[j] * uh[j] - hB[j] * pp[j]) / (y1 + y2 + hB[j]);
          uh[j] = hA[j] * uh[j] + hB[j] * (pJ + pp[j]);
          pp[j] = pJ;
          put(i, uh[j], xPos);
        }
        fw[j].write(pJ - p2);
        bw[j - 1].write(pJ - p1);
        xPos -= seg[j - 1];
      }
      // window: the end of the bore; air mass + radiation + wall + vortex loss, with the jet's pressure in series
      const eW = ((C * (0.25 * (kRef * r) ** 2 + (thRef / r) * c.embT)) / te + (Math.abs(vPrev) * lossDyn) / te) / (2 * sr);
      const al = (1 - eW) / (1 + eW), be = ((C / (te * sr)) * (r / c.radius) ** 2) / 2 / (1 + eW);
      const p2 = lbw[0].tick(bw[0].read(seg[0] + 1));
      const pJ = (2 * p2 - al * uW - be * (pW - ps)) / (1 + be);
      const d = pJ - ps;
      uW = al * uW + be * (d + pW);
      pW = d;
      fw[0].write(pJ - p2);
      put(i, uW, 0);
      const v = (uW * uScale) / Sw;
      vPrev = v;
      xi = xiLeak * xi + v / sr;
      vLine.write(xi);

      const y = acc[i] - flowPrev;
      flowPrev = acc[i];
      dcY = y - dcX + dcR * dcY;
      dcX = y;
      out[i] = dcY * lvl;
    }
    return out;
  };
}
