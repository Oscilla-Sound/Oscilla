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
 *    + 고역 꺾임. 브리지 언덕(2–3 kHz에서 솟고 그 위로 떨어짐)은 촘촘한 모드들의 크기로 만든다 (hillAt > 0;
 *    출력 필터가 아니다. hillAt이 0이거나 없으면 예전처럼 고정 필터 세 개). 모드 위치는 docs/research/bowed.md의 문헌값 범위, 크기와 Q는 설계값.
 *  - 활의 움직임: 셈여림(track dynamics)이 음 안에서 활 힘·위치를 움직인다 (follow). 가벼운 활은 현을 도는 모서리를 둥글게,
 *    센 활은 날카롭게 만든다 (Cremer 1974의 모서리 둥글어짐; 크기는 설계값). 음 끝은 채기(bow.flick: 활이 빨라지며 줄을 떠남)와
 *    떼기(bow.lift: 활이 먼저 떨어져 현이 혼자 울리고, 부드럽게 내려앉음)를 고를 수 있다.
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
  /** dense body mode level, and bridge-hill height dB */
  body: number;
  hill: number;
  /**
   * where the bridge hill sits, as a scale (1 = 2.6 kHz, a violin). The dense modes themselves take the shape of the hill:
   * a dip near 1.2 kHz, a peak of `hill` dB, a quick fall above. 0 or absent = the older flat modes + fixed output peaks,
   * which leave more in the harsh 4.5–7 kHz than in the hill (the sound stays "in the box").
   */
  hillAt?: number;
  /** level of the luthier's patch (PATCH and SECTION_PATCH below), 0 or absent = none. It fits these bodies' seeds only */
  patch?: number;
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
  /**
   * how much the bow follows the track dynamics inside a note, 0..1 (0 or absent = force fixed when the note starts, so a
   * swell only gets louder). 1 = force, bow position and the roundness of the string's corner move with the dynamics.
   */
  follow?: number;
}

/** violin-scale signature modes [Hz, Q, gain] (A0, CBR, B1−, B1+, ~1 kHz cluster) */
const SIGNATURE: [number, number, number][] = [
  [278, 15, 1.25],
  [405, 14, 0.35],
  [462, 18, 1.25],
  [542, 16, 1.25],
  [1000, 6, 0.25],
];

/**
 * A luthier's patch per solo instrument (key = seed; violin-scale Hz, Q, gain). On the violin the signs of the dense modes are random, and in this body they happened
 * to cancel near 1.2–1.4 kHz: D#6, E6 and F6 had almost no fundamental and sounded an octave up. Two small modes fill the gap;
 * the other notes move by about 0.3 dB. Chosen as the smallest change to the body that fills it (design values).
 */
const PATCH: Record<number, [number, number, number][]> = {
  11: [[1318.5, 14, -0.244], [1209.1, 14, 0.229]],
  // cello: G#2 sat under the main body mode, which stood on its octave
  23: [[233.9, 16, 0.609], [224.2, 12, -0.304], [230.7, 12, -0.07]],
  // contrabass: the same from A1 to E2 (F1 is left as it is; more than this spoils the notes around A#2)
  37: [[260, 6, 0.927], [369.1, 6, -0.5], [219.5, 6, -0.402]],
};
/**
 * The same for the section, one list per body (key = seed: 11 + 101k are the violins, 12 + 101k the violas). D6 no longer sounds
 * an octave up; D6–E6 come out 3–4 dB louder. A3 is not cured by this.
 */
const SECTION_PATCH: Record<number, [number, number, number][]> = {
  11: [[1320.6, 14, -0.243], [1176.5, 14, 0.225]],
  12: [[847.1, 14, 0.214], [1424.7, 14, -0.239], [950.9, 14, 0.069]],
  112: [[1551.3, 14, -0.258], [1507.1, 14, -0.243]],
  113: [[703.6, 14, 0.242]],
  213: [[744.5, 14, 0.307]],
  214: [[1701.8, 14, 0.173], [2701.4, 14, -0.271], [2624.5, 14, -0.269], [309.7, 14, 0.228], [567.9, 14, 0.236], [1431, 24, -0.03]],
  314: [[1558.6, 24, -0.222], [779.3, 14, 0.269], [2546.7, 14, -0.361], [1201.9, 14, 0.206], [535.4, 14, 0.372]],
  315: [[1633.6, 14, -0.251], [1155.1, 24, -0.242]],
  415: [[792.7, 14, 0.262], [1333.1, 24, 0.264], [1496.4, 24, -0.272], [1372.2, 24, 0.05], [2445, 24, -0.266]],
  416: [[1614.4, 14, 0.234], [1614.4, 14, 0.146], [1397.3, 14, 0.208], [1760.5, 14, -0.233]],
  516: [[1479, 14, 0.221], [1566.9, 24, 0.138], [1280.1, 14, -0.187], [1758.8, 14, -0.092], [3320.2, 24, 0.354]],
  517: [[1161.3, 14, 0.198], [1195.3, 14, 0.206], [775.1, 14, -0.267]],
};

function bodyModes(c: BowedPhys): Mode[] {
  const s = c.scale;
  const modes: Mode[] = SIGNATURE.map(([f, q, g]) => ({ f: f * s, q, g }));
  const dense = denseModes(c.seed, 650 * s, 6800 * Math.max(0.5, s), 52 * s, 26, 46, 0.30 * c.body);
  const patch: Mode[] = c.patch ? ((c.vary ? SECTION_PATCH : PATCH)[c.seed] ?? []).map(([f, q, g]) => ({ f: f * s, q, g: g * c.patch! })) : [];
  return modes.concat(c.hillAt ? dense.map((m) => ({ ...m, g: m.g * Math.pow(10, hillDb(m.f / c.hillAt!, c.hill) / 20) })) : dense, patch);
}

/** level of a dense mode at violin-scale frequency f, dB: the bridge hill, peak dB high (docs/research/bowed.md C5) */
function hillDb(f: number, peak: number): number {
  const env = [[500, -3], [1250, -4], [1800, peak - 5], [2600, peak], [3400, peak - 3], [4500, peak - 10], [6800, peak - 19]];
  if (f <= env[0][0]) return env[0][1];
  for (let i = 1; i < env.length; i++) {
    const [f0, d0] = env[i - 1];
    const [f1, d1] = env[i];
    if (f < f1) return d0 + (Math.log(f / f0) / Math.log(f1 / f0)) * (d1 - d0);
  }
  return env[env.length - 1][1];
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
  const bodies = Array.from({ length: VARIANTS }, (_, k) => {
    const size = 1 + (k - 2.5) * 0.012 * (c.vary ?? 0);
    return bodyModes({ ...c, seed: c.seed + 101 * k, scale: c.scale * size, hillAt: (c.hillAt ?? 0) * size });
  });
  return (n: NoteInfo, io: PhysIO): Float32Array => {
    const os = oversampleFor(n.midi);
    const sr = io.sr * os;
    const hiss = Math.sqrt(os); // keeps white noise at the same level per Hz
    const vr = c.vary ?? 0;
    const pick = vr ? Math.min(VARIANTS - 1, Math.floor(io.rng() * VARIANTS)) : 0;
    const dev = () => (vr ? (io.rng() * 2 - 1) * vr : 0);
    const modes = bodies[pick];
    const art = n.articulation;
    const ring = art === "staccato" ? c.ring * 0.55 : c.ring * (n.addons?.["bow.flick"] ? 1 + 1.6 * n.addons["bow.flick"] : 1);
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
    let slipY = 0;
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
    // the bow through the note: how it leaves the string, how it lands
    const flick = n.addons?.["bow.flick"] ?? 0;
    const lift = n.addons?.["bow.lift"] ?? 0;
    const follow = n.velAt ? c.follow ?? 0 : 0;
    // high strings: the same rounding would be a large part of the period (flat, and at pp silent), so they follow less
    const reach = follow * Math.min(1, 700 / n.f0);
    const vc = new Control((t) => (follow ? n.velAt!(t) : n.vel), sr, 64);
    const flickT = Math.min(0.17, 0.5 * n.dur);
    const liftT = lift ? Math.min(0.105, 0.38 * n.dur) * (0.6 + 0.4 * lift) : 0;
    if (lift && !io.slurred) bite *= 1 - 0.85 * lift;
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
      // a light bow rounds the corner that travels on the string, a firm bow keeps it sharp (Cremer 1974): the loop's lowpass follows the force
      if (follow || flick) {
        const u0 = flick && i < durS ? Math.max(0, 1 - (durS - i) / sr / flickT) : 0;
        const x = (follow ? (vc.at(i) - 0.7) * reach : 0) + 0.35 * flick * u0;
        loop.p = Math.pow(Math.max(0.03, Math.min(0.8, c.lp - (x < 0 ? 0.95 : 0.6) * x)), 1 / os);
      }
      const L = sr / f - loop.delayAt(f, sr);
      const dB = Math.max(1.5, beta * (follow ? Math.max(0.6, Math.min(1.45, 1 - 0.8 * follow * (vc.at(i) - n.vel))) : 1) * L);
      const dN = Math.max(1.5, L - dB);
      const fromBridge = bridge.read(dB);
      const fromNeck = neck.read(dN);
      const vString = fromBridge + fromNeck;
      let newV = 0;
      let lossNow = c.loss;
      let hairInject = 0;
      const onS = durS - Math.round(liftT * sr);
      if (i >= onS && i < durS) lossNow = c.loss; // lifted: the string rings by itself
      else if (i < durS) {
        // bow speed: stroke ramp × add-on gain (tremolo, …) × release at key-up
        const r = Math.min(1, t / attack);
        const ramp = io.slurred ? 1 : 0.45 + 0.55 * r;
        const left = (onS - i) / sr;
        const u = flick ? Math.max(0, 1 - left / flickT) : 0; // the last moment of the stroke: the arm speeds up and throws the bow off
        const endFade = flick ? Math.min(1, left / 0.004) : lift ? 1 : Math.min(1, left / 0.025);
        const land = lift && !io.slurred ? Math.min(1, 0.25 + t / (0.03 * lift + 0.005)) : 1;
        const off = lift ? Math.min(1, left / 0.014) : 1;
        let v = speed * (1 + armCur) * ramp * endFade * gc.at(i) * (1 + 1.5 * flick * u * u);
        if (tremolo) v *= Math.sin(Math.PI * 13 * t); // fast alternating strokes: each one re-catches the string
        const dVel = follow ? reach * (vc.at(i) - n.vel) : 0;
        const p = Math.max(0.12, Math.min(0.92, (force + 1.5 * c.force1 * dVel) * (1 + bite * Math.exp(-t / c.biteTau)) * land * off * (1 + 0.3 * flick * u)));
        const rosinKick = io.slurred ? 0 : 0.06 * v * hiss * white(io.rng) * Math.exp(-t / 0.026);
        const dv = v - vString + rosinKick;
        newV = dv * bowTable(dv, 5 - 4 * p);
        if (follow) { // hair of finite width under a light bow: the slip is spread out in time, the corner is round
          const soft = Math.max(0, 0.95 - vc.at(i));
          const q = Math.exp((-2 * Math.PI * Math.max(4 * n.f0, 14000 * Math.pow(2, -4.2 * soft))) / sr);
          slipY = (1 - q) * newV + q * slipY;
          newV = slipY;
        }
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
      const y = hp.tick(body.tick(toBridge + hairInject));
      out[i] = top.tick(c.hillAt ? y : silk.tick(hill.tick(antiNasal.tick(y))));
    }
    return os === 1 ? out : decimate(out, os);
  };
}
