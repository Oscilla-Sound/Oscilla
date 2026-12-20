// Small measurement helpers for verify.mjs: pitch, harmonic levels, attack time.

/** Harmonic magnitude at frequency f over [s, s+N) with a Hann window (Goertzel-style DFT). */
export function mag(x, sr, s, N, f) {
  let re = 0, im = 0;
  for (let i = 0; i < N; i++) {
    const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
    const ph = (2 * Math.PI * f * i) / sr;
    const v = (x[s + i] ?? 0) * w;
    re += v * Math.cos(ph);
    im += v * Math.sin(ph);
  }
  return (2 * Math.hypot(re, im)) / (N / 2);
}

/** Pitch (Hz) near `guess` at sample s: normalized autocorrelation peak with parabolic interpolation. */
export function pitch(x, sr, s, guess, N = 2048) {
  const lo = Math.floor(sr / (guess * 1.15)), hi = Math.ceil(sr / (guess / 1.15));
  const r = (L) => {
    let a = 0, b = 0, c = 0;
    for (let i = 0; i < N; i++) { const p = x[s + i] ?? 0, q = x[s + i + L] ?? 0; a += p * q; b += p * p; c += q * q; }
    return a / Math.sqrt(b * c + 1e-30);
  };
  let best = lo, bv = -2;
  const vals = new Map();
  for (let L = lo - 1; L <= hi + 1; L++) vals.set(L, r(L));
  for (let L = lo; L <= hi; L++) if (vals.get(L) > bv) { bv = vals.get(L); best = L; }
  const a = vals.get(best - 1), b = vals.get(best), c = vals.get(best + 1);
  const d = a - 2 * b + c;
  const off = d < 0 ? (0.5 * (a - c)) / d : 0;
  return sr / (best + off);
}

export const centsOf = (f, ref) => 1200 * Math.log2(f / ref);

/** 10 % → 90 % rise time (s) of the 5 ms RMS envelope. */
export function riseTime(x, sr) {
  const hop = Math.round(0.002 * sr), win = Math.round(0.005 * sr), env = [];
  for (let s = 0; s + win < x.length; s += hop) { let e = 0; for (let i = s; i < s + win; i++) e += x[i] * x[i]; env.push(Math.sqrt(e / win)); }
  const pk = Math.max(...env.slice(0, Math.round(1.0 * sr / hop)));
  const a = env.findIndex((v) => v >= 0.1 * pk), b = env.findIndex((v) => v >= 0.9 * pk);
  return ((b - a) * hop) / sr;
}

export const mono = (v) => (Array.isArray(v) ? v[0] : v);
export const db = (a, b) => 20 * Math.log10((a + 1e-12) / (b + 1e-12));
