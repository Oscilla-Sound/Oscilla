/**
 * Bowed string as a physical model (digital waveguide + friction + modal body).
 *
 * 설계값, 근거:
 *  - 자기 유지 진동: 활-현 마찰(정지 마찰 → 미끄럼 마찰)이 현의 파동과 만나 헬름홀츠 운동이 생긴다
 *    (McIntyre, Schumacher & Woodhouse, "On the oscillations of musical instruments", JASA 74, 1983).
 *  - 구조: 활 지점에서 나뉜 두 지연선(브리지 쪽·너트 쪽), 너트 반사 −1, 브리지 반사 −손실·저역통과,
 *    활 지점의 마찰은 상대 속도의 함수인 반사 계수 (J. O. Smith의 bowed-string waveguide; Cook & Scavone의
 *    STK "Bowed" 구현의 bow table 모양). 활 속도 = 크기, 활 압력 = 마찰 곡선의 기울기, 활 위치 β = 지연선 비율.
 *  - 몸통: 브리지에 들어오는 속도파 → 모드 공명 묶음(신호 모드 A0, CBR, B1−, B1+, 1 kHz 무리 + 촘촘한 불규칙 모드)
 *    + 브리지 언덕 + 고역 꺾임. 모드 위치는 docs/research/bowed.md의 문헌값 범위, 크기와 Q는 설계값.
 *  - 계산 속도: 높은 음은 현의 왕복이 수십 샘플뿐이라 비브라토로 길이가 바뀔 때 보간·접힘 오차가 음보다 낮은
 *    소리("뚜뚜뚜")로 새어 나온다. C5부터 2배, C6부터 4배로 계산하고 FIR로 줄인다 (낮은 음은 재 보니 차이가 없다).
 *  - 녹음에서 잰 숫자는 쓰지 않는다. 모든 크기·시간은 귀로 조정하는 설계값.
 */
import type { NoteInfo, PhysIO, PhysicalVoice } from "../types.js";
import { Biquad, Control, Delay, ModalBank, OnePole, denseModes, white, type Mode } from "./dsp.js";

export interface BowedPhys {
  /** body frequency scale re. the violin (1 violin, ≈0.85 viola, ≈0.45 cello, ≈0.24 bass) */
  scale: number;
  /** bow position, fraction of the string from the bridge */
  beta: number;
  /** loss per round trip (1 = none) */
  loss: number;
  /** bridge lowpass pole (0 = bright … 0.8 = dark) */
  lp: number;
  /** bow speed at velocity 0 and the extra at velocity 1 (waveguide units) */
  speed0: number;
  speed1: number;
  /** bow force 0..1 at velocity 0 and the extra at velocity 1 */
  force0: number;
  force1: number;
  /** extra force at the start of a stroke (the "bite"), × force, decaying with biteTau s */
  bite: number;
  biteTau: number;
  /** bow speed ramp at the start of a stroke, s */
  attack: number;
  /** ring after the bow leaves the string, s (finger + bow damping) */
  ring: number;
  /** dense body mode level, and bridge-hill boost dB */
  body: number;
  hill: number;
  /** direct (unfiltered) bridge signal in the body output */
  direct: number;
  /** body mode seed (a fixed instrument) */
  seed: number;
  /** horsehair/rosin differential-slipping friction noise level (default 0.10) */
  hairNoise?: number;
  /**
   * how fast the arm's bow-speed wobble moves, Hz (a real arm: a few Hz). Absent = the older fast jitter
   * (a new target 180 times a second), which reads as breath noise on a solo instrument.
   */
  armHz?: number;
  /**
   * player variation 0..1 (section): each note picks one of several bodies and a slightly different bow
   * position, force, speed and stroke start, so the players of a section are different instruments and
   * different hands, not copies (copies only detuned make a flanging chorus). 0 = one fixed solo instrument.
   */
  vary?: number;
}

/** violin-scale signature modes [Hz, Q, gain] (A0, CBR, B1−, B1+, ~1 kHz cluster) */
const SIGNATURE: [number, number, number][] = [
  [278, 15, 1.25],
  [405, 14, 0.35],
  [462, 18, 1.25],
  [542, 16, 1.25],
  [1000, 6, 0.25],
];

function bodyModes(c: BowedPhys): Mode[] {
  const s = c.scale;
  const modes: Mode[] = SIGNATURE.map(([f, q, g]) => ({ f: f * s, q, g }));
  return modes.concat(denseModes(c.seed, 650 * s, 6800 * Math.max(0.5, s), 52 * s, 26, 46, 0.30 * c.body));
}

/** friction reflection coefficient vs. relative velocity (bow table shape; slope from bow force) */
const bowTable = (dv: number, slope: number) => Math.min(1, Math.pow(Math.abs((dv + 0.001) * slope) + 0.75, -4));

/** internal rate for a note: high strings are only tens of samples long at 44.1 kHz */
const oversampleFor = (midi: number) => (midi < 72 ? 1 : midi < 84 ? 2 : 4);

/** OS:1 decimation, windowed sinc (Blackman, 32 output samples each side, cutoff 0.92 × Nyquist): resampling, not a tone filter */
function decimator(os: number): Float64Array {
  const T = 32 * os;
  const h = new Float64Array(2 * T + 1);
  let sum = 0;
  for (let i = 0; i <= 2 * T; i++) {
    const x = ((i - T) / os) * 0.92 * Math.PI;
    const w = 0.42 + 0.5 * Math.cos((Math.PI * (i - T)) / T) + 0.08 * Math.cos((2 * Math.PI * (i - T)) / T);
    sum += h[i] = (x === 0 ? 1 : Math.sin(x) / x) * w;
  }
  return h.map((v) => v / sum);
}
const DECIMATORS: Record<number, Float64Array> = { 2: decimator(2), 4: decimator(4) };

function decimate(x: Float32Array, os: number): Float32Array {
  const h = DECIMATORS[os];
  const T = (h.length - 1) / 2;
  const out = new Float32Array(Math.ceil(x.length / os));
  for (let i = 0; i < out.length; i++) {
    const m = i * os;
    const k1 = Math.min(T, x.length - 1 - m);
    let a = 0;
    for (let k = Math.max(-T, -m); k <= k1; k++) a += h[k + T] * x[m + k];
    out[i] = a;
  }
  return out;
}

export function bowedVoice(c: BowedPhys): PhysicalVoice {
  const VARIANTS = c.vary ? 6 : 1;
  const bodies = Array.from({ length: VARIANTS }, (_, k) => bodyModes({ ...c, seed: c.seed + 101 * k, scale: c.scale * (1 + (k - 2.5) * 0.012 * (c.vary ?? 0)) }));
  return (n: NoteInfo, io: PhysIO): Float32Array => {
    const os = oversampleFor(n.midi);
    const sr = io.sr * os;
    const hiss = Math.sqrt(os); // keeps white noise at the same level per Hz
    const vr = c.vary ?? 0;
    const pick = vr ? Math.min(VARIANTS - 1, Math.floor(io.rng() * VARIANTS)) : 0;
    const dev = () => (vr ? (io.rng() * 2 - 1) * vr : 0);
    const modes = bodies[pick];
    const art = n.articulation;
    const ring = art === "staccato" ? c.ring * 0.55 : c.ring;
    const len = Math.max(64, Math.ceil((n.dur + ring) * sr));
    const out = new Float32Array(len);
    const minF = Math.max(15, n.f0 / 4);
    const maxD = Math.ceil(sr / minF) + 8;
    const neck = new Delay(maxD);
    const bridge = new Delay(maxD);
    const loop = new OnePole(Math.pow(c.lp, 1 / os));
    const body = new ModalBank(modes, sr, c.direct);
    const hp = new Biquad("hp", sr, 0.8 * 275 * c.scale, 0.7);
    const antiNasal = new Biquad("peak", sr, 1250 * Math.max(0.55, c.scale), 1.0, -3.0);
    const hill = new Biquad("peak", sr, 2650 * Math.max(0.55, c.scale), 1.15, c.hill);
    const silk = new Biquad("peak", sr, 5200 * Math.max(0.6, c.scale), 0.7, 1.2);
    const top = new Biquad("lp", sr, 8200 * Math.max(0.55, c.scale), 0.65);
    const hairBp1 = new Biquad("bp", sr, 3400 * Math.max(0.6, c.scale), 0.85);
    const hairBp2 = new Biquad("bp", sr, 6200 * Math.max(0.6, c.scale), 0.9);
    const catchBp = new Biquad("bp", sr, 3200 * Math.max(0.6, c.scale), 1.1);
    const woodTapBp = new Biquad("bp", sr, 560 * c.scale, 1.8);
    const f0c = new Control(io.f0At, sr);
    const gc = new Control(io.gainAt, sr);

    const armStep = Math.max(16, Math.round(sr / (c.armHz ? 2 * c.armHz : 180)));
    const armGlide = c.armHz ? (2 * Math.PI * c.armHz) / sr : 0.015 / os;
    const driftStep = Math.max(16, Math.round(sr / 180));
    const driftGlide = 0.004 / os;
    let armCur = 0;
    let armTgt = 0;
    let driftCur = 0;
    let driftTgt = 0;

    // technique: bow position and force
    let beta = c.beta * (1 + 0.2 * dev());
    let force = Math.min(0.9, (c.force0 + c.force1 * n.vel) * (1 + 0.12 * dev()));
    let speed = (c.speed0 + c.speed1 * n.vel) * (1 + 0.15 * dev());
    let bite = c.bite * (1 + 0.5 * dev());
    const attackVar = 1 + 0.4 * dev();
    if (art === "sul_ponticello") beta = Math.max(0.03, c.beta * 0.35);
    if (art === "harmonics") {
      // flautando-like: light bow over the fingerboard, little force → nearly pure tone
      beta = Math.min(0.3, c.beta * 2.2);
      force *= 0.55;
      bite = 0;
    }
    const isStrong = art === "accent" || art === "marcato";
    const isShort = art === "staccato" || isStrong;
    if (isStrong) bite *= art === "marcato" ? 2.1 : 1.65;
    if (art === "staccato") bite *= 1.35;
    if (io.slurred) bite = 0;
    // longer slow strokes for soft notes; quick bite for loud ones
    const attack = io.slurred ? 0.004 : Math.max(0.004, c.attack * attackVar * (1.25 - 0.55 * n.vel) * Math.max(0.35, n.attackScale) * (isShort ? 0.65 : 1));
    const tremolo = art === "tremolo";
    const durS = Math.round(n.dur * sr);
    const lossEnd = Math.pow(0.0316, 1 / Math.max(1, (ring * n.f0) / 1)); // −30 dB over `ring` after the bow leaves
    const hairLevel = (c.hairNoise ?? 0.10) * (0.55 + 0.75 * n.vel) * (art === "harmonics" ? 0.45 : 1);
    const catchScale = io.slurred ? 0 : (isStrong ? 1.5 : art === "staccato" ? 1.3 : 1.0) * (0.65 + 0.55 * n.vel);
    const catchTau = isShort ? 0.015 : 0.022;
    for (let i = 0; i < len; i++) {
      if (i % armStep === 0) armTgt = white(io.rng) * 0.06;
      if (i % driftStep === 0) driftTgt = white(io.rng) * 1.8;
      armCur += armGlide * (armTgt - armCur);
      driftCur += driftGlide * (driftTgt - driftCur);
      const t = i / sr;
      const f = f0c.at(i) * Math.pow(2, driftCur / 1200);
      const L = sr / f - loop.delayAt(f, sr);
      const dB = Math.max(1.5, beta * L);
      const dN = Math.max(1.5, L - dB);
      const fromBridge = bridge.read(dB);
      const fromNeck = neck.read(dN);
      const vString = fromBridge + fromNeck;
      let newV = 0;
      let lossNow = c.loss;
      let hairInject = 0;
      if (i < durS) {
        // bow speed: stroke ramp × add-on gain (tremolo, …) × release at key-up
        const r = Math.min(1, t / attack);
        const ramp = io.slurred ? 1 : 0.45 + 0.55 * r;
        const endFade = Math.min(1, (durS - i) / (0.025 * sr));
        let v = speed * (1 + armCur) * ramp * endFade * gc.at(i);
        if (tremolo) v *= Math.sin(Math.PI * 13 * t); // fast alternating strokes: each one re-catches the string
        const p = Math.min(0.92, force * (1 + bite * Math.exp(-t / c.biteTau)));
        const rosinKick = io.slurred ? 0 : 0.06 * v * hiss * white(io.rng) * Math.exp(-t / 0.026);
        const dv = v - vString + rosinKick;
        newV = dv * bowTable(dv, 5 - 4 * p);
        const slipMod = 0.65 + 0.55 * Math.min(1.5, Math.abs(dv) / Math.max(0.02, speed));
        const hairRaw = hiss * white(io.rng);
        const continuousHair = (hairBp1.tick(hairRaw) * 0.75 + hairBp2.tick(hairRaw) * 0.45) * v * hairLevel * slipMod;
        const bowCatch = catchScale > 0 ? (catchBp.tick(hairRaw) * 0.04 + woodTapBp.tick(hairRaw) * 0.085) * speed * catchScale * Math.exp(-t / catchTau) : 0;
        hairInject = continuousHair + bowCatch;
      } else lossNow = c.loss * lossEnd;
      const toBridge = fromNeck + newV;
      const toNeck = fromBridge + newV;
      bridge.write(-lossNow * loop.tick(toBridge));
      neck.write(-lossNow * toNeck);
      out[i] = top.tick(silk.tick(hill.tick(antiNasal.tick(hp.tick(body.tick(toBridge + hairInject))))));
    }
    return os === 1 ? out : decimate(out, os);
  };
}
