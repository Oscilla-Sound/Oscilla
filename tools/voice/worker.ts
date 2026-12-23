// Worker of the listening page (npm run voice): settings and notes in, stereo sound out, from the same model as `voice`.
import { midiToFreq, mulberry32 } from "../../src/engine/oscillators.js";
import { parsePitch } from "../../src/engine/pitch.js";
import { renderModelNote } from "../../src/model/engine.js";
import { VOICE_DEFAULTS, VOICE_PRESETS, voiceSpec, type VoiceSettings } from "../../src/model/instruments/voice_phys.js";
import { CONSONANTS, syllableLead } from "../../src/model/physical/syllable.js";

const SR = 44100;
const LEVEL = 1.6;
interface PageNote { midi: number; dur: number; vel: number; syl: string; rest?: boolean }

/**
 * Lightweight stereo room tail — ONLY applied when the user checks "공간 울림" on the UI page.
 * Raw physical output is auditioned dry by default.
 */
function applyRoom(L: Float32Array, R: Float32Array, mix = 0.28): [Float32Array, Float32Array] {
  const tail = Math.round(1.1 * SR);
  const outL = new Float32Array(L.length + tail);
  const outR = new Float32Array(R.length + tail);
  outL.set(L);
  outR.set(R);
  // 4 simple damped parallel comb delays per side (lightweight, deterministic, zero external deps)
  const combsL = [
    { d: 1327, g: 0.72 },
    { d: 1613, g: 0.69 },
    { d: 1933, g: 0.66 },
    { d: 2297, g: 0.62 },
  ];
  const combsR = [
    { d: 1361, g: 0.72 },
    { d: 1657, g: 0.69 },
    { d: 1973, g: 0.66 },
    { d: 2333, g: 0.62 },
  ];
  const runSide = (src: Float32Array, out: Float32Array, combs: { d: number; g: number }[]) => {
    const bufs = combs.map((c) => new Float32Array(c.d));
    const idx = combs.map(() => 0);
    const lp = combs.map(() => 0);
    for (let i = 0; i < out.length; i++) {
      const x = i < src.length ? src[i] : 0;
      let wet = 0;
      for (let k = 0; k < combs.length; k++) {
        const b = bufs[k];
        const p = idx[k];
        const y = b[p];
        lp[k] += 0.28 * (y - lp[k]);
        b[p] = x * 0.25 + lp[k] * combs[k].g;
        idx[k] = p + 1 >= b.length ? 0 : p + 1;
        wet += y;
      }
      out[i] = x * (1 - mix * 0.35) + wet * mix;
    }
  };
  runSide(L, outL, combsL);
  runSide(R, outR, combsR);
  let peak = 0;
  for (let i = 0; i < outL.length; i++) {
    const a = Math.max(Math.abs(outL[i]), Math.abs(outR[i]));
    if (a > peak) peak = a;
  }
  if (peak > 0.92) {
    const g = 0.88 / peak;
    for (let i = 0; i < outL.length; i++) {
      outL[i] *= g;
      outR[i] *= g;
    }
  }
  return [outL, outR];
}

/** phrases between the rests, each sung in one breath */
function sing(settings: VoiceSettings, notes: PageNote[], seed: number): [Float32Array, Float32Array] {
  const spec = voiceSpec({ ...VOICE_DEFAULTS, ...settings });
  const total = notes.reduce((a, n) => a + n.dur, 0) + 0.6;
  const L = new Float32Array(Math.ceil(total * SR));
  const R = new Float32Array(L.length);
  let at = 0.15;
  for (let i = 0; i < notes.length; ) {
    if (notes[i].rest) { at += notes[i++].dur; continue; }
    const lead = syllableLead(notes[i].syl);
    const from = at - lead;
    const segments = [];
    const { midi, vel } = notes[i];
    for (; i < notes.length && !notes[i].rest; at += notes[i++].dur) segments.push({ t: at - from, midi: notes[i].midi, vowel: notes[i].syl, vel: notes[i].vel });
    const x = renderModelNote({ midi, freq: midiToFreq(midi), dur: at - from, vel, sampleRate: SR, rng: mulberry32(seed + i), segments }, spec);
    const [l, r] = Array.isArray(x) ? x : [x, x];
    const p = Math.max(0, Math.round(from * SR));
    for (let k = 0; k < l.length && p + k < L.length; k++) { L[p + k] += l[k]; R[p + k] += r[k]; }
  }
  return [L, R];
}

const presets = Object.entries(VOICE_PRESETS).map(([name, p]) => ({ name, group: p.group, ko: p.ko, range: p.range, midiRange: p.range.map((x) => parsePitch(x)), set: { ...VOICE_DEFAULTS, ...p.set } }));
postMessage({ catalog: { presets, defaults: VOICE_DEFAULTS, consonants: Object.keys(CONSONANTS), vowels: ["a", "e", "i", "o", "u"] } });

onmessage = ({ data }) => {
  const { token, settings, notes, chord, chordSyl, reverb } = data;
  try {
    const parts: [Float32Array, Float32Array][] = chord
      ? chord.map((midi: number, i: number) => sing(settings, [{ midi, dur: 2.2, vel: 0.72, syl: chordSyl ?? "a" }], 11 + i * 37))
      : [sing(settings, notes, 7)];
    let L = new Float32Array(parts[0][0].length);
    let R = new Float32Array(L.length);
    for (const [l, r] of parts) for (let i = 0; i < L.length; i++) { L[i] += l[i]; R[i] += r[i]; }
    if (reverb) [L, R] = applyRoom(L, R) as [typeof L, typeof R];
    let peak = 0;
    for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
    // one fixed level, so soft notes stay soft; turned down only where it would clip
    const g = Math.min(LEVEL, 0.95 / Math.max(peak, 1e-9));
    for (let i = 0; i < L.length; i++) { L[i] *= g; R[i] *= g; }
    (postMessage as any)({ token, channels: [L, R] }, [L.buffer, R.buffer]);
  } catch (e) {
    postMessage({ token, error: String(e) });
  }
};
