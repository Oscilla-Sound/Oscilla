/**
 * What a render actually sounds like, in numbers an agent can act on.
 *
 * The renderer hands over every note before it is mixed (`note`), every finished track before the reverb (`track`),
 * and the final mix (`report`). From these it measures:
 *   notes  – did each one speak, and at the written pitch?
 *   tracks – can each one be heard under the others, section by section, and what covers it?
 *   mix    – loudness per section, tonal balance, mono compatibility, silent gaps, loop seam
 * All of it is information, not pass/fail, and none of it says whether the music is good.
 *
 * Audibility is a plain energy comparison in 24 critical bands with masking spread (a simplified model, not a listening test)
 * and leaves out reverb, delay and the master compressor.
 */
import { FFT } from "./convolver.js";
import { midiToName } from "./pitch.js";

const N = 2048; // analysis window and hop (46 ms at 44.1 kHz)
const BARK = [0, 100, 200, 300, 400, 510, 630, 770, 920, 1080, 1270, 1480, 1720, 2000, 2320, 2700, 3150, 3700, 4400, 5300, 6400, 7700, 9500, 12000, 15500];
const BANDS = BARK.length - 1;
/** Masking spreads: a loud band also hides its neighbours, more above it than below (power per band step: -12 / -27 dB). */
const SPREAD_UP = 10 ** -1.2;
const SPREAD_DOWN = 10 ** -2.7;
/** Sounds this far under the piece's average level pass unnoticed even in a gap (power, -35 dB). */
const FLOOR = 10 ** -3.5;
/** A track counts as heard in a frame when one of its main bands is at most this far below everything else there. */
const HEARD_DB = -6;
const OFF_PITCH_CENTS = 35;
/** Under 100 Hz the ear takes the pitch from the higher partials anyway; the FM electric piano's tone is built on its octave. */
const OCTAVE_FROM_HZ = 100;
const NO_OCTAVE_CHECK = new Set(["fm_ep"]);
/** The even partials are ~10 dB (from 500 Hz up, where it stands out as a beep, ~7 dB) over the odd ones. */
const octaveUpLimit = (f0: number) => (f0 < 500 ? 0.8 : 0.65);
const WEAK_DB = -26; // a note this far under its track's median note
/** A loop seam stands out when its level step leaves the range of the other barlines by this much. Measured: sound loops
 * stay within 3.4 dB of it, loops with an empty last bar miss it by 20 dB and more. */
const SEAM_MARGIN_DB = 6;
const MAX_LISTED = 20;
/** Strokes, bells and detuned ensembles have no single steady pitch to compare with. */
const NO_PITCH_CHECK = new Set(["bell", "timpani", "xylophone", "string_section", "pad_strings", "choir", "synth_brass", "pizzicato"]);

export interface AuditNote {
  track: number;
  midi: number;
  /** beats */
  start: number;
  /** seconds the note is held */
  dur: number;
  /** one steady pitch: no glide, bend, trill, harmonic … */
  steady: boolean;
}

export interface AuditInfo {
  tracks: { name: string; instrument: string; unpitched: boolean }[];
  sampleRate: number;
  beatsPerBar: number;
  endBeats: number;
  /** beat → second */
  sec: (beat: number) => number;
  loop: boolean;
}

const dB = (power: number) => 10 * Math.log10(power + 1e-20);
const r1 = (x: number) => Math.round(x * 10) / 10;
const median = (xs: number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[xs.length >> 1] : 0);

/** Ear sensitivity (A-weighting) as a power factor. */
function aWeight(f: number): number {
  const f2 = f * f;
  const ra = (12194 ** 2 * f2 * f2) / ((f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2));
  return ra * ra * 1.585;
}

/**
 * How far the sound also repeats at half the written period, −1..1: near 1 = the octave above drowns the note itself, which
 * centsOff cannot tell (an octave repeats at the written period too).
 */
function octaveUp(x: Float32Array, at: number, f0: number, sr: number): number {
  const W = Math.max(1024, Math.ceil((4 * sr) / f0));
  const L0 = sr / (2 * f0);
  let best = -1;
  if (at < 0 || at + W + L0 + 2 >= x.length || L0 < 4) return best;
  for (const L of [Math.floor(L0), Math.ceil(L0)]) {
    let ab = 0, e = 0;
    for (let i = at; i < at + W; i++) {
      ab += x[i] * x[i + L];
      e += x[i] * x[i] + x[i + L] * x[i + L];
    }
    if (e > 1e-12) best = Math.max(best, (2 * ab) / e);
  }
  return best;
}

/** Cents away from `f0`, or null when the tone is too unclear to tell. Looks within ±150 cents. */
function centsOff(x: Float32Array, at: number, f0: number, sr: number): number | null {
  const W = Math.max(1024, Math.ceil((4 * sr) / f0));
  const lo = Math.floor(sr / (f0 * 1.0905));
  const hi = Math.ceil(sr / (f0 / 1.0905));
  if (at < 0 || at + W + hi + 1 >= x.length || lo < 4) return null;
  const nsdf = (L: number) => {
    let ab = 0;
    let e = 0;
    for (let i = at; i < at + W; i++) {
      ab += x[i] * x[i + L];
      e += x[i] * x[i] + x[i + L] * x[i + L];
    }
    return e > 1e-12 ? (2 * ab) / e : 0;
  };
  let best = lo;
  const v: number[] = [];
  for (let L = lo; L <= hi; L++) {
    v.push(nsdf(L));
    if (v[L - lo] > v[best - lo]) best = L;
  }
  if (v[best - lo] < 0.9 || best === lo || best === hi) return null;
  const [a, b, c] = [v[best - lo - 1], v[best - lo], v[best - lo + 1]];
  const d = a - 2 * b + c;
  return 1200 * Math.log2(sr / (best + (d ? (0.5 * (a - c)) / d : 0)) / f0);
}

export class RenderAudit {
  private info!: AuditInfo;
  private fft = new FFT(N);
  private win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  private re = new Float64Array(N);
  private im = new Float64Array(N);
  /** FFT bin → band, and each bin's ear weight */
  private binBand!: Int16Array;
  private weight!: Float64Array;
  /** track → frame × band power */
  private power: Float32Array[] = [];
  private notes: (AuditNote & { peakDb: number; cents: number | null; octave: boolean })[] = [];

  constructor(private sectionBars = 8) {
    if (!Number.isInteger(sectionBars) || sectionBars < 1) throw new Error("section_bars must be a whole number, 1 or more.");
  }

  begin(info: AuditInfo) {
    this.info = info;
    this.power = info.tracks.map(() => new Float32Array(0));
    this.notes = [];
    this.binBand = new Int16Array(N / 2 + 1);
    this.weight = new Float64Array(N / 2 + 1);
    for (let k = 0; k <= N / 2; k++) {
      const f = (k * info.sampleRate) / N;
      const b = BARK.findIndex((e, i) => i < BANDS && f >= e && f < BARK[i + 1]);
      this.binBand[k] = f < 20 ? -1 : b;
      this.weight[k] = aWeight(Math.max(20, f));
    }
  }

  /** One note, dry and at its mix level. */
  note(n: AuditNote, x: Float32Array) {
    let peak = 0;
    for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
    let cents: number | null = null;
    let octave = false;
    const sr = this.info.sampleRate;
    if (n.steady && n.dur >= 0.2 && !this.info.tracks[n.track].unpitched && !NO_PITCH_CHECK.has(this.info.tracks[n.track].instrument)) {
      // three looks across the held part: the middle one is not fooled by vibrato or the attack
      const f0 = 440 * 2 ** ((n.midi - 69) / 12);
      const seen = [0.35, 0.5, 0.65].map((p) => centsOff(x, Math.round(p * n.dur * sr), f0, sr)).filter((c): c is number => c !== null);
      if (seen.length >= 2) cents = seen.length === 3 ? median(seen) : (seen[0] + seen[1]) / 2;
      if (cents !== null && f0 >= OCTAVE_FROM_HZ && !NO_OCTAVE_CHECK.has(this.info.tracks[n.track].instrument)) octave = [0.35, 0.5, 0.65].filter((p) => octaveUp(x, Math.round(p * n.dur * sr), f0, sr) > octaveUpLimit(f0)).length >= 2;
    }
    this.notes.push({ ...n, peakDb: dB(peak * peak), cents, octave });
  }

  private spectrum(x: Float32Array, out: (band: number, power: number) => void, from: number) {
    for (let i = 0; i < N; i++) {
      this.re[i] = (x[from + i] ?? 0) * this.win[i];
      this.im[i] = 0;
    }
    this.fft.run(this.re, this.im, false);
    for (let k = 1; k <= N / 2; k++) if (this.binBand[k] >= 0) out(this.binBand[k], (this.re[k] ** 2 + this.im[k] ** 2) * this.weight[k]);
  }

  /** A finished track (all its notes, dry). */
  track(ti: number, x: Float32Array) {
    const frames = Math.ceil(x.length / N);
    const p = new Float32Array(frames * BANDS);
    for (let f = 0; f < frames; f++) {
      let quiet = true;
      for (let i = f * N; quiet && i < Math.min(x.length, (f + 1) * N); i += 1) quiet = Math.abs(x[i]) < 1e-5;
      if (!quiet) this.spectrum(x, (b, e) => (p[f * BANDS + b] += e), f * N);
    }
    this.power[ti] = p;
  }

  report(mix: Float32Array[]) {
    const { info, power } = this;
    const sr = info.sampleRate;
    const bars = Math.max(1, Math.ceil(info.endBeats / info.beatsPerBar - 1e-9));
    const barOf = (beat: number) => Math.floor(beat / info.beatsPerBar + 1e-6) + 1;
    const label = (ti: number) => `${ti} (${info.tracks[ti].name})`;
    const sections: { bars: string; from: number; to: number }[] = [];
    for (let b = 0; b < bars; b += this.sectionBars) {
      const e = Math.min(bars, b + this.sectionBars);
      sections.push({ bars: `${b + 1}-${e}`, from: info.sec(b * info.beatsPerBar), to: info.sec(Math.min(info.endBeats, e * info.beatsPerBar)) });
    }

    // ---- tracks: audibility ----
    const frames = Math.max(0, ...power.map((p) => p.length / BANDS));
    const all = new Float64Array(frames * BANDS);
    for (const p of power) for (let i = 0; i < p.length; i++) all[i] += p[i];
    let sounding = 0;
    let energy = 0;
    for (let f = 0; f < frames; f++) {
      let e = 0;
      for (let b = 0; b < BANDS; b++) e += all[f * BANDS + b];
      energy += e;
      if (e > 0) sounding++;
    }
    const floor = (energy / Math.max(1, sounding)) * FLOOR;
    const mask = new Float64Array(BANDS);
    const tracks = info.tracks.map((t, ti) => {
      const p = power[ti];
      const nf = p.length / BANDS;
      const level = new Float64Array(nf);
      let loudest = 0;
      for (let f = 0; f < nf; f++) {
        for (let b = 0; b < BANDS; b++) level[f] += p[f * BANDS + b];
        loudest = Math.max(loudest, level[f]);
      }
      const measure = (from: number, to: number) => {
        let active = 0;
        let heard = 0;
        let own = 0;
        let total = 0;
        const cover = new Map<number, number>();
        for (let f = Math.floor((from * sr) / N); f < Math.min(nf, Math.ceil((to * sr) / N)); f++) {
          if (level[f] <= loudest * 1e-3 || level[f] === 0) continue; // decay tails under -30 dB
          active++;
          own += level[f];
          let top = 0;
          for (let b = 0; b < BANDS; b++) {
            top = Math.max(top, p[f * BANDS + b]);
            total += all[f * BANDS + b];
          }
          for (let b = 0; b < BANDS; b++) mask[b] = Math.max(0, all[f * BANDS + b] - p[f * BANDS + b]);
          for (let b = 1; b < BANDS; b++) mask[b] = Math.max(mask[b], mask[b - 1] * SPREAD_UP);
          for (let b = BANDS - 2; b >= 0; b--) mask[b] = Math.max(mask[b], mask[b + 1] * SPREAD_DOWN);
          let best = -Infinity;
          let bestBand = 0;
          for (let b = 0; b < BANDS; b++) {
            const e = p[f * BANDS + b];
            if (e < top * 0.05) continue; // only the bands that carry the track's sound
            const ratio = e / (mask[b] + floor + 1e-20);
            if (ratio > best) {
              best = ratio;
              bestBand = b;
            }
          }
          if (dB(best) >= HEARD_DB) heard++;
          else {
            let who = -1;
            let most = 0;
            power.forEach((q, k) => {
              let e = 0;
              for (let b = 0; b < BANDS; b++) e = Math.max(e, (q[f * BANDS + b] ?? 0) * (b <= bestBand ? SPREAD_UP ** (bestBand - b) : SPREAD_DOWN ** (b - bestBand)));
              if (k !== ti && e > most) [most, who] = [e, k];
            });
            if (who >= 0) cover.set(who, (cover.get(who) ?? 0) + 1);
          }
        }
        return { active, heard: active ? heard / active : 1, level: dB(own / Math.max(1e-20, total)), cover };
      };
      const whole = measure(0, Infinity);
      const covered = sections.flatMap((s) => {
        const m = measure(s.from, s.to);
        if (m.active < 8 || m.heard >= 0.5) return [];
        return [{ bars: s.bars, heard_pct: Math.round(m.heard * 100), covered_by: [...m.cover].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => label(k)) }];
      });
      return { track: ti, name: t.name, instrument: t.instrument, share_db: whole.active ? r1(whole.level) : null, heard_pct: whole.active ? Math.round(whole.heard * 100) : 0, ...(covered.length ? { covered_in: covered } : {}) };
    });

    // ---- notes ----
    const weak: { track: string; pitch: string; bar: number; db_below_usual: number | null }[] = [];
    const off = new Map<string, { track: string; pitch: string; cents: number[]; bars: Set<number> }>();
    const up = new Map<string, { track: string; pitch: string; bars: Set<number> }>();
    let checked = 0;
    info.tracks.forEach((_, ti) => {
      const own = this.notes.filter((n) => n.track === ti);
      const usual = median(own.map((n) => n.peakDb));
      for (const n of own) {
        const pitch = midiToName(n.midi);
        // under -90 dBFS: silent
        if (n.peakDb < -90) weak.push({ track: label(ti), pitch, bar: barOf(n.start), db_below_usual: null });
        else if (n.peakDb - usual < WEAK_DB) weak.push({ track: label(ti), pitch, bar: barOf(n.start), db_below_usual: Math.round(usual - n.peakDb) });
        if (n.cents === null) continue;
        checked++;
        if (n.octave) {
          const key = `${ti}|${n.midi}`;
          const o = up.get(key) ?? { track: label(ti), pitch, bars: new Set<number>() };
          o.bars.add(barOf(n.start));
          up.set(key, o);
        }
        if (Math.abs(n.cents) < OFF_PITCH_CENTS) continue;
        const key = `${ti}|${n.midi}`;
        const o = off.get(key) ?? { track: label(ti), pitch, cents: [], bars: new Set<number>() };
        o.cents.push(n.cents);
        o.bars.add(barOf(n.start));
        off.set(key, o);
      }
    });

    // ---- mix ----
    const len = mix[0].length;
    const kw = mix.map((ch) => kWeighted(ch, sr));
    const blockPower = (from: number, to: number) => {
      const [a, b] = [Math.max(0, Math.floor(from * sr)), Math.min(len, Math.floor(to * sr))];
      const hop = Math.round(0.1 * sr);
      const out: number[] = [];
      for (let i = a; i + 4 * hop <= b; i += hop) {
        let e = 0;
        for (const ch of kw) for (let j = i; j < i + 4 * hop; j++) e += ch[j] * ch[j];
        out.push(e / (4 * hop));
      }
      return out;
    };
    const lufs = (blocks: number[]) => {
      const L = (p: number) => -0.691 + dB(p);
      const mean = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / Math.max(1, xs.length);
      const loud = blocks.filter((p) => L(p) > -70);
      if (!loud.length) return null;
      const gate = L(mean(loud)) - 10;
      return r1(L(mean(loud.filter((p) => L(p) > gate))));
    };
    const mono = new Float32Array(len);
    let stereoE = 0;
    let monoE = 0;
    for (let i = 0; i < len; i++) {
      for (const ch of mix) {
        mono[i] += ch[i] / mix.length;
        stereoE += (ch[i] * ch[i]) / mix.length;
      }
      monoE += mono[i] * mono[i];
    }
    const balance = { "bass(<200Hz)": 0, "low-mid(200-500Hz)": 0, "mid(0.5-2kHz)": 0, "presence(2-6kHz)": 0, "air(>6kHz)": 0 };
    const keys = Object.keys(balance) as (keyof typeof balance)[];
    const edges = [200, 510, 2000, 6400, Infinity];
    // plain power here: ear weighting would hide a boomy low end
    for (let f = 0; (f + 1) * N <= len; f++) this.spectrumFlat(mono, f * N, (hz, e) => (balance[keys[edges.findIndex((x) => hz < x)]] += e));
    const sum = Object.values(balance).reduce((a, x) => a + x, 0) || 1;
    for (const k of keys) balance[k] = Math.round((balance[k] / sum) * 100);

    const gaps: { bar: number; from_sec: number; seconds: number }[] = [];
    const end = Math.min(len, Math.floor(info.sec(info.endBeats) * sr));
    const step = Math.round(0.02 * sr);
    let since = -1;
    for (let i = 0; i <= end; i += step) {
      let pk = 0;
      if (i < end) for (const ch of mix) for (let j = i; j < Math.min(end, i + step); j++) pk = Math.max(pk, Math.abs(ch[j]));
      const quiet = i < end && pk < 0.001; // -60 dBFS
      if (quiet && since < 0) since = i;
      if (!quiet && since >= 0) {
        if (i - since >= 0.5 * sr) {
          let bar = 1;
          while (bar < bars && info.sec(bar * info.beatsPerBar) <= since / sr + 1e-6) bar++;
          gaps.push({ bar, from_sec: r1(since / sr), seconds: r1((i - since) / sr) });
        }
        since = -1;
      }
    }

    return {
      note: "Measured from the rendered sound. Information, not pass/fail, and no judgement of how the music feels. heard_pct: share of a track's playing time in which it stands out from the others (only the melody should be high; low is normal for accompaniment, percussion, pads and doublings, so do not turn them up just to raise it). A high heard_pct means audible, not loud enough: for the melody also compare share_db between versions. share_db: the track's loudness against all tracks together while it plays. Reverb and master compression are not part of heard_pct. loop_seam: a level step is normal, a downbeat is louder than the beat before it; act only on click or level_step_unusual.",
      loudness_lufs: lufs(blockPower(0, len / sr)),
      sections: sections.map((s) => ({ bars: s.bars, loudness_lufs: lufs(blockPower(s.from, s.to)) })),
      tonal_balance_pct: balance,
      mono_loss_db: r1(dB(stereoE) - dB(monoE)),
      silent_gaps: gaps.slice(0, MAX_LISTED),
      ...(info.loop ? { loop_seam: this.seam(mix, sr) } : {}),
      tracks,
      notes: {
        pitch_checked: checked,
        off_pitch: { total: off.size, items: [...off.values()].slice(0, MAX_LISTED).map((o) => ({ track: o.track, pitch: o.pitch, cents: Math.round(median(o.cents)), bars: [...o.bars].slice(0, 12) })) },
        octave_up: { total: up.size, items: [...up.values()].slice(0, MAX_LISTED).map((o) => ({ track: o.track, pitch: o.pitch, bars: [...o.bars].slice(0, 12) })) },
        barely_sounding: { total: weak.length, items: weak.slice(0, MAX_LISTED) },
      },
    };
  }

  private spectrumFlat(x: Float32Array, from: number, out: (hz: number, power: number) => void) {
    for (let i = 0; i < N; i++) {
      this.re[i] = x[from + i] * this.win[i];
      this.im[i] = 0;
    }
    this.fft.run(this.re, this.im, false);
    for (let k = 1; k <= N / 2; k++) out((k * this.info.sampleRate) / N, this.re[k] ** 2 + this.im[k] ** 2);
  }

  /**
   * Last samples → first samples of a loop: a jump clicks, an odd level step is heard as a hiccup.
   * A downbeat is normally louder than the beat before it, so the step is compared with the piece's own barlines.
   */
  private seam(mix: Float32Array[], sr: number) {
    const { info } = this;
    const len = mix[0].length;
    const w = Math.min(len >> 1, Math.round(0.1 * sr));
    let jump = 0;
    let usual = 1e-9;
    for (const ch of mix) {
      jump = Math.max(jump, Math.abs(ch[0] - ch[len - 1]));
      for (let i = 1; i < w; i++) usual = Math.max(usual, Math.abs(ch[i] - ch[i - 1]), Math.abs(ch[len - i] - ch[len - i - 1]));
    }
    const level = (from: number) => {
      let e = 0;
      for (const ch of mix) for (let i = from; i < from + w; i++) e += ch[i] ** 2;
      return Math.max(-90, dB(e / w));
    };
    const step = level(0) - level(len - w);
    const others: number[] = [];
    for (let beat = info.beatsPerBar; beat < info.endBeats - 1e-6; beat += info.beatsPerBar) {
      const at = Math.round(info.sec(beat) * sr);
      if (at >= w && at + w <= len) others.push(level(at) - level(at - w));
    }
    // too few barlines to know the piece's habits: assume those of an ordinary downbeat
    const [lo, hi] = others.length >= 3 ? [Math.min(...others), Math.max(...others)] : [0, 10];
    return {
      click: jump > 2 * usual && jump > 0.01,
      level_step_db: r1(step),
      other_barlines_db: others.length ? `${r1(Math.min(...others))} to ${r1(Math.max(...others))}` : null,
      level_step_unusual: step < lo - SEAM_MARGIN_DB || step > hi + SEAM_MARGIN_DB,
    };
  }
}

/** ITU-R BS.1770 K-weighting: a high shelf (+4 dB) and a 38 Hz high-pass, computed for any sample rate. */
function kWeighted(x: Float32Array, sr: number): Float32Array {
  const run = (b: number[], a: number[], src: Float32Array) => {
    const y = new Float32Array(src.length);
    let [x1, x2, y1, y2] = [0, 0, 0, 0];
    for (let i = 0; i < src.length; i++) {
      const v = b[0] * src[i] + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2;
      [x2, x1, y2, y1] = [x1, src[i], y1, v];
      y[i] = v;
    }
    return y;
  };
  const K = Math.tan((Math.PI * 1681.974450955533) / sr);
  const Q = 0.7071752369554196;
  const Vh = 10 ** (3.999843853973347 / 20);
  const Vb = Vh ** 0.4996667741545416;
  const a0 = 1 + K / Q + K * K;
  const shelf = run([(Vh + (Vb * K) / Q + K * K) / a0, (2 * (K * K - Vh)) / a0, (Vh - (Vb * K) / Q + K * K) / a0], [(2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0], x);
  const K2 = Math.tan((Math.PI * 38.13547087602444) / sr);
  const Q2 = 0.5003270373238773;
  const d0 = 1 + K2 / Q2 + K2 * K2;
  return run([1, -2, 1], [(2 * (K2 * K2 - 1)) / d0, (1 - K2 / Q2 + K2 * K2) / d0], shelf);
}

export type RenderAuditReport = ReturnType<RenderAudit["report"]>;
