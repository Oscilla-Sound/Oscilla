/**
 * Convolution reverb with procedurally generated impulse responses — no IR files.
 *
 * The IR models a real space: sparse early reflections, then a dense late tail of
 * decorrelated noise whose decay time depends on frequency (highs die first, as
 * air and wall absorption make them do). Convolution uses a uniformly
 * partitioned FFT (overlap-add), so a 3 s hall on a 1-minute mix takes ~1–2 s.
 */
import { Biquad, mulberry32 } from "./oscillators.js";

// ---------------------------------------------------------------------------
// Radix-2 FFT (in place, iterative)
// ---------------------------------------------------------------------------

export class FFT {
  private rev: Uint32Array;
  private cos: Float64Array;
  private sin: Float64Array;
  constructor(public n: number) {
    const bits = Math.log2(n);
    this.rev = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      let r = 0;
      for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
      this.rev[i] = r;
    }
    this.cos = new Float64Array(n / 2);
    this.sin = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) {
      this.cos[i] = Math.cos((2 * Math.PI * i) / n);
      this.sin[i] = Math.sin((2 * Math.PI * i) / n);
    }
  }

  run(re: Float64Array, im: Float64Array, inverse: boolean): void {
    const n = this.n;
    for (let i = 0; i < n; i++) {
      const j = this.rev[i];
      if (j > i) {
        let t = re[i];
        re[i] = re[j];
        re[j] = t;
        t = im[i];
        im[i] = im[j];
        im[j] = t;
      }
    }
    const sgn = inverse ? 1 : -1;
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1;
      const step = n / size;
      for (let start = 0; start < n; start += size) {
        for (let k = 0; k < half; k++) {
          const wr = this.cos[k * step];
          const wi = sgn * this.sin[k * step];
          const a = start + k;
          const b = a + half;
          const xr = re[b] * wr - im[b] * wi;
          const xi = re[b] * wi + im[b] * wr;
          re[b] = re[a] - xr;
          im[b] = im[a] - xi;
          re[a] += xr;
          im[a] += xi;
        }
      }
    }
    if (inverse) {
      for (let i = 0; i < n; i++) {
        re[i] /= n;
        im[i] /= n;
      }
    }
  }
}

/** partition size: the convolver works in blocks of this many samples */
export const BLOCK = 8192;

/**
 * Convolves one input with several IRs (e.g. L and R) by uniformly partitioned overlap-add, fed piece by piece.
 * Every piece but the last must be a multiple of BLOCK long.
 */
export class Convolver {
  private fft = new FFT(2 * BLOCK);
  private H: { re: Float64Array; im: Float64Array }[][];
  /** spectra of the last inputs */
  private past: { re: Float64Array; im: Float64Array; silent: boolean }[];
  /** what the block before still adds */
  private over: Float32Array[];
  private yr = new Float64Array(2 * BLOCK);
  private yi = new Float64Array(2 * BLOCK);
  private blk = 0;
  constructor(irs: Float32Array[]) {
    const N = 2 * BLOCK;
    const P = Math.max(1, Math.ceil(Math.max(...irs.map((r) => r.length)) / BLOCK));
    this.H = irs.map((ir) =>
      Array.from({ length: P }, (_, p) => {
        const re = new Float64Array(N);
        const im = new Float64Array(N);
        for (let i = 0; i < BLOCK; i++) re[i] = ir[p * BLOCK + i] ?? 0;
        this.fft.run(re, im, false);
        return { re, im };
      }),
    );
    this.past = Array.from({ length: P }, () => ({ re: new Float64Array(N), im: new Float64Array(N), silent: true }));
    this.over = irs.map(() => new Float32Array(BLOCK));
  }

  next(input: Float32Array): Float32Array[] {
    const N = 2 * BLOCK;
    const { fft, H, past, over, yr, yi } = this;
    const P = past.length;
    const outs = H.map(() => new Float32Array(input.length));
    for (let base = 0; base < input.length; base += BLOCK, this.blk++) {
      const blk = this.blk;
      const slot = past[blk % P];
      slot.re.fill(0);
      slot.im.fill(0);
      let silent = true;
      for (let i = 0; i < BLOCK; i++) {
        const v = input[base + i] ?? 0;
        if (v !== 0) silent = false;
        slot.re[i] = v;
      }
      slot.silent = silent;
      if (!silent) fft.run(slot.re, slot.im, false);
      for (let c = 0; c < H.length; c++) {
        yr.fill(0);
        yi.fill(0);
        let any = false;
        for (let p = 0; p < P && p <= blk; p++) {
          const X = past[(blk - p) % P];
          if (X.silent) continue;
          any = true;
          const Hp = H[c][p];
          for (let k = 0; k < N; k++) {
            yr[k] += X.re[k] * Hp.re[k] - X.im[k] * Hp.im[k];
            yi[k] += X.re[k] * Hp.im[k] + X.im[k] * Hp.re[k];
          }
        }
        if (any) fft.run(yr, yi, true); // else both are zero
        const o = outs[c];
        const n = Math.min(BLOCK, input.length - base);
        for (let i = 0; i < n; i++) o[base + i] = over[c][i] + yr[i];
        for (let i = 0; i < BLOCK; i++) over[c][i] = yr[BLOCK + i];
      }
    }
    return outs;
  }
}

// ---------------------------------------------------------------------------
// Procedural impulse responses
// ---------------------------------------------------------------------------

export type SpaceType = "hall" | "room";

const irCache = new Map<string, [Float32Array, Float32Array]>();

/** Cached: the same space is generated once per process. Treat the result as read-only. */
export function makeImpulseResponse(type: SpaceType, amount: number, sr: number, seed = 7): [Float32Array, Float32Array] {
  const key = `${type}|${amount}|${sr}|${seed}`;
  let ir = irCache.get(key);
  if (!ir) {
    ir = generateImpulseResponse(type, amount, sr, seed);
    if (irCache.size > 16) irCache.delete(irCache.keys().next().value!);
    irCache.set(key, ir);
  }
  return ir;
}

function generateImpulseResponse(type: SpaceType, amount: number, sr: number, seed: number): [Float32Array, Float32Array] {
  const rt = type === "hall" ? 1.2 + 2.2 * amount : 0.35 + 0.7 * amount; // RT60, seconds
  const pre = type === "hall" ? 0.022 : 0.008;
  const fadeIn = type === "hall" ? 0.04 : 0.015;
  const erSpan = type === "hall" ? 0.09 : 0.035;
  const erCount = type === "hall" ? 18 : 10;
  const len = Math.ceil(Math.min(rt * 1.1, 4.5) * sr);
  const bands: { mk: () => Biquad[]; mul: number }[] = [
    { mk: () => [new Biquad("lowpass", sr, 250, 0.7)], mul: 1.3 },
    { mk: () => [new Biquad("highpass", sr, 250, 0.7), new Biquad("lowpass", sr, 1200, 0.7)], mul: 1.0 },
    { mk: () => [new Biquad("highpass", sr, 1200, 0.7), new Biquad("lowpass", sr, 4500, 0.7)], mul: 0.7 },
    { mk: () => [new Biquad("highpass", sr, 4500, 0.7), new Biquad("lowpass", sr, 12000, 0.7)], mul: 0.4 },
  ];
  const out: Float32Array[] = [];
  for (let ch = 0; ch < 2; ch++) {
    const rng = mulberry32(seed * 31 + ch * 977);
    const ir = new Float32Array(len);
    // late tail: per-band decaying noise
    for (const band of bands) {
      const fs = band.mk();
      const T = rt * band.mul;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        let x = rng() + rng() - 1; // triangular ≈ gaussian
        for (const f of fs) x = f.process(x);
        const onset = t < pre ? 0 : 1 - Math.exp(-(t - pre) / fadeIn);
        ir[i] += x * Math.exp((-6.9 * t) / T) * onset;
      }
    }
    // early reflections
    let late = 0;
    for (let i = 0; i < len; i++) late += ir[i] * ir[i];
    const erAmp = Math.sqrt(late) * 0.35;
    for (let e = 0; e < erCount; e++) {
      const t = pre * 0.5 + rng() * erSpan;
      const i = Math.floor(t * sr);
      if (i < len) ir[i] += (rng() < 0.5 ? -1 : 1) * erAmp * Math.exp(-t / 0.05) * (0.4 + 0.6 * rng());
    }
    // unit energy: wet RMS ≈ dry RMS
    let e2 = 0;
    for (let i = 0; i < len; i++) e2 += ir[i] * ir[i];
    const g = 1 / Math.sqrt(e2 || 1);
    for (let i = 0; i < len; i++) ir[i] *= g;
    out.push(ir);
  }
  return [out[0], out[1]];
}
