/**
 * Model renderer: one note through the fixed pipeline (docs/SOUND_MODEL_PLAN.md §0-2).
 *
 *   1 transition  (renderer: slur cut, glide → ctx.pitchAt, legato attackScale)
 *   2 source      (partials by number: ratio, dB)          ── moves with pitch
 *   3 pitch       (Σ cents of add-ons, glide, bend)
 *   4 spectrum    (source dB + resonator(fk(t)) + Σ add-on dB)   resonator stays in place
 *   5 synthesis   (Σ sines, culled) + noise add-ons
 *   6 amp         (Π add-on gains)
 *
 * Partials are complex rotators (any ratio, any start phase). Amplitudes and
 * frequencies are computed at a control rate (every BLOCK samples) and
 * interpolated. Culling: partials above the ceiling or 60 dB below the
 * strongest are skipped, with fades at both borders.
 */
import { FFT } from "../engine/convolver.js";
import { mulberry32, type Rng } from "../engine/oscillators.js";
import type { NoteContext, Rendered } from "../engine/types.js";
import { velAmp } from "../engine/voices/common.js";
import { ADDONS } from "./addons/index.js";
import { TECHNIQUES } from "./techniques.js";
import type { AddOnDef, AddOnRun, AddOnUse, InstrumentModel, ModelSpec, NoteInfo, PhaseRule, PhysIO, SourceOut } from "./types.js";

const BLOCK = 32;
const CULL_DB = 60;
const CULL_FADE_DB = 6;

/**
 * Global voicing for the tonal families (design value, from the first listening: "heavier overall",
 * "don't like the high notes"). Not an instrument property; a taste curve on top of every tonal model:
 *  - weight: up to +4 dB below ~150 Hz, fading out by ~800 Hz (log axis), so the low register carries more body;
 *  - softer top: −3 dB/oct above 3 kHz, so upper partials of high notes are rounder, not thin and fizzy;
 *  - fundamental floor: for notes above ~400 Hz the fundamental may not sit more than 3 dB below the
 *    strongest partial (jagged bodies and formants could otherwise drop it into a dip → thin, pitchless high notes).
 * Pitched percussion (bar, membrane, plate) keeps its own balance.
 */
const VOICED = new Set(["airjet", "single_reed", "double_reed", "lip", "bowed", "plucked", "struck_string", "electronic"]);
const L150 = Math.log2(150);
const L800 = Math.log2(800);
function voicingDb(f: number): number {
  const u = Math.min(1, Math.max(0, (Math.log2(Math.max(1, f)) - L150) / (L800 - L150)));
  const low = 4 * (1 - u * u * (3 - 2 * u));
  const x = Math.log2(f / 3000);
  const top = x <= -0.5 ? 0 : x >= 0.5 ? -3 * x : (-3 * (x + 0.5) * (x + 0.5)) / 2;
  return low + top;
}
/** how much of the fundamental floor applies for a fundamental at f0 Hz (floor 18 dB at 400 Hz → 6 dB from 700 Hz up) */
const floorAmt = (f0: number) => Math.min(1, Math.max(0, (f0 - 400) / 300));
const FUND_FLOOR_DB = 3;

export interface ResolvedAddOn {
  def: AddOnDef<any>;
  weight: number;
  params: Record<string, number>;
}

/** Score-level add-on choices: id → weight (0 = off). */
export type AddOnChoice = Record<string, number>;

/**
 * Instrument defaults → global technique → instrument technique → score choices.
 * Throws a readable error on unknown ids, slot clashes, excludes / requires, wrong family.
 */
export function resolveAddOns(m: ModelSpec, art: string, score?: AddOnChoice, fromTrack?: readonly string[]): { list: ResolvedAddOn[]; model: ModelSpec } {
  const g = TECHNIQUES[art as keyof typeof TECHNIQUES] ?? {};
  const own = m.techniques?.[art as keyof typeof TECHNIQUES] ?? {};
  const model = own.model ? own.model() : g.model ? g.model() : m;
  const known = () => Object.keys(ADDONS).sort().join(", ");
  const bySlot = new Map<string, { use: AddOnUse; from: string }>();
  const put = (u: AddOnUse, from: string) => {
    const def = ADDONS[u.id];
    if (!def) throw new Error(`${m.name}: unknown add-on "${u.id}" (from ${from}). Known: ${known()}`);
    if (from.startsWith("technique") && def.families && !def.families.includes(model.family)) return; // not for this family: play as normal
    const cur = bySlot.get(def.slot);
    if (cur && cur.use.id === u.id) {
      cur.use = { id: u.id, weight: u.weight ?? cur.use.weight, params: { ...cur.use.params, ...u.params } };
      cur.from = from;
    } else {
      if (cur && from === "score" && cur.from.startsWith("technique"))
        throw new Error(`${m.name}: add-on "${u.id}" clashes with "${cur.use.id}" chosen by ${cur.from} (both use slot "${def.slot}")`);
      bySlot.set(def.slot, { use: { ...u, params: { ...u.params } }, from });
    }
  };
  for (const u of model.addons) put(u, "instrument");
  for (const spec of [g, own]) {
    for (const id of spec.remove ?? []) for (const [s, v] of bySlot) if (v.use.id === id) bySlot.delete(s);
    for (const [id, k] of Object.entries(spec.scale ?? {}))
      for (const v of bySlot.values()) if (v.use.id === id) v.use = { ...v.use, weight: (v.use.weight ?? 1) * k };
    for (const u of spec.use ?? []) put(u, `technique "${art}"`);
  }
  const scoreSlots = new Map<string, string>();
  for (const [id, w] of Object.entries(score ?? {})) {
    const def = ADDONS[id];
    if (!def) throw new Error(`${m.name}: unknown add-on "${id}". Known: ${known()}`);
    const prev = scoreSlots.get(def.slot);
    if (prev) throw new Error(`${m.name}: add-ons "${prev}" and "${id}" both use slot "${def.slot}"; pick one`);
    scoreSlots.set(def.slot, id);
    // a technique's own model (pizzicato, col legno) is still the same instrument
    const piece = model.piece ?? m.piece;
    if (def.pieces && !(piece !== undefined && def.pieces.includes(piece))) {
      // kit pieces share one track: a track-wide choice for another piece just doesn't apply to this one
      if (piece !== undefined && fromTrack?.includes(id)) continue;
      throw new Error(
        `${m.name}: add-on "${id}" is only for ${def.pieces.map((x) => `"${x}"`).join(", ")} (this note plays ${piece !== undefined ? `"${piece}"` : "an instrument without kit pieces"})`,
      );
    }
    if (def.families && !def.families.includes(model.family)) {
      // the technique switched to another model (e.g. bowed → plucked for pizzicato): a track-wide
      // choice like "vibrato" simply doesn't apply there
      if (model !== m && def.families.includes(m.family)) continue;
      throw new Error(`${m.name}: add-on "${id}" is not available for the ${model.family} family (only ${def.families.join(", ")})`);
    }
    put({ id, weight: w }, "score");
  }
  const list: ResolvedAddOn[] = [];
  for (const { use } of bySlot.values()) {
    const def = ADDONS[use.id];
    const weight = Math.max(0, Math.min(1, use.weight ?? 1));
    if (weight === 0 && !def.physical) continue; // a physical setting's 0 is a value (e.g. hat.open 0 = closed)
    if (def.families && !def.families.includes(model.family))
      throw new Error(`${m.name}: add-on "${def.id}" is not available for the ${model.family} family`);
    list.push({ def, weight, params: { ...def.defaults, ...use.params } });
  }
  const ids = new Set(list.map((a) => a.def.id));
  for (const a of list) {
    for (const x of a.def.excludes ?? []) if (ids.has(x)) throw new Error(`${m.name}: add-ons "${a.def.id}" and "${x}" can't be used together`);
    for (const x of a.def.requires ?? []) if (!ids.has(x)) throw new Error(`${m.name}: add-on "${a.def.id}" needs "${x}"`);
  }
  return { list, model };
}

function startPhase(rule: PhaseRule, ratio: number, k: number, align: number, rng: Rng): number {
  // phases in cycles, for a sine partial
  // sub-octave partials (ratio < 1, e.g. a sub oscillator) count as the fundamental's family
  const n = Math.max(1, Math.round(ratio));
  let target: number;
  switch (rule) {
    case "saw": // Σ (-1)^(n+1) sin(nωt)/n
      target = n % 2 === 0 ? 0.5 : 0;
      break;
    case "pulse": // all cosines: peaks line up once per period
      target = 0.25;
      break;
    case "square": // odd sines in phase
      target = 0;
      break;
    default:
      target = rng();
  }
  const r = rng();
  if (rule === "random") return r;
  // mix toward random by (1 - align) on the circle
  let d = r - target;
  d -= Math.round(d);
  return target + d * (1 - align) + 0 * k;
}

export interface RenderOpts {
  /** studio: skip these add-on ids (layer mute) */
  skip?: string[];
  /** studio: render only the base tone (no add-ons at all) */
  baseOnly?: boolean;
  /** score add-on choices (id → weight) */
  addons?: AddOnChoice;
  /** fixed duration override for the base-tone loop (studio) */
}

/** Render one note of a model (mono, or stereo for ensembles). */
export function renderModelNote(ctx: NoteContext, spec: ModelSpec, opts: RenderOpts = {}): Rendered {
  const sr = ctx.sampleRate;
  const art = ctx.articulation ?? "normal";
  const { list: resolved, model } = opts.baseOnly ? { list: [] as ResolvedAddOn[], model: spec } : resolveAddOns(spec, art, opts.addons ?? ctx.addons, opts.addons ? undefined : ctx.addonsFromTrack);
  const active = resolved.filter((a) => !(opts.skip ?? []).includes(a.def.id));
  // the later notes of a sung phrase bring their own settings: the same errors for wrong ones, and a warning for what a
  // phrase can't change on its way (only physical settings can; the first note's ordinary add-ons act on all of it)
  for (const s of ctx.segments ?? []) {
    if (!s.addons) continue;
    for (const a of resolveAddOns(spec, "normal", s.addons, s.addonsFromTrack).list)
      if (!a.def.physical && a.def.id in s.addons && !(a.def.id in (ctx.addons ?? {}))) ctx.onIgnoredAddOn?.(a.def.id);
  }
  const ens = model.ensemble;
  if (ens && ens.players > 1) {
    const rng = mulberry32(Math.floor(ctx.rng() * 4294967296));
    const voices: { buf: Float32Array; delay: number; pan: number; g?: number }[] = [];
    let n = 0;
    for (let p = 0; p < ens.players; p++) {
      const det = (rng() * 2 - 1) * ens.detuneCents;
      const sub: NoteContext = { ...ctx, rng: mulberry32(Math.floor(rng() * 4294967296)), freq: ctx.freq * Math.pow(2, det / 1200) };
      const buf = renderVoice(sub, model, active);
      const delay = Math.floor(rng() * ens.spreadSec * sr);
      voices.push({ buf, delay, pan: ens.players === 1 ? 0 : (-1 + (2 * p) / (ens.players - 1)) * ens.width });
      n = Math.max(n, buf.length + delay);
    }
    // copy players: each rendered player read again through a slowly wandering delay (its own timing and
    // pitch drift), so a few rendered players sound like more. Design value (chorus/ensemble delay modulation).
    const copies = Math.max(0, Math.floor(ens.copies ?? 0));
    const cg = Math.pow(10, (ens.copyDb ?? -2) / 20);
    if (copies) {
      const crng = mulberry32(Math.floor(rng() * 4294967296));
      const base = voices.slice();
      const maxMs = ens.copyMs ?? 25;
      const cents = ens.copyCents ?? 4;
      for (const v of base) {
        for (let c = 0; c < copies; c++) {
          const buf = wanderCopy(v.buf, sr, maxMs, cents, crng);
          const pan = Math.max(-1, Math.min(1, v.pan + (crng() * 2 - 1) * 0.35 * ens.width));
          const delay = v.delay + Math.floor(crng() * 0.5 * ens.spreadSec * sr);
          voices.push({ buf, delay, pan, g: cg });
          n = Math.max(n, buf.length + delay);
        }
      }
    }
    const L = new Float32Array(n);
    const R = new Float32Array(n);
    const k = 1 / Math.sqrt(ens.players * (1 + copies * cg * cg));
    for (const v of voices) {
      const th = ((v.pan + 1) * Math.PI) / 4;
      const gl = Math.cos(th) * Math.SQRT2 * k * (v.g ?? 1);
      const gr = Math.sin(th) * Math.SQRT2 * k * (v.g ?? 1);
      for (let i = 0; i < v.buf.length; i++) {
        L[i + v.delay] += v.buf[i] * gl;
        R[i + v.delay] += v.buf[i] * gr;
      }
    }
    return [L, R];
  }
  return renderVoice(ctx, model, active);
}

/**
 * A copy of a player read through a delay that wanders smoothly (two slow incommensurate sines, random
 * phases): its own small timing offset and a pitch drift of about ±cents. Linear interpolation.
 */
function wanderCopy(src: Float32Array, sr: number, maxMs: number, cents: number, rng: Rng): Float32Array {
  const r1 = 0.25 + rng() * 0.35;
  const r2 = 0.7 + rng() * 0.6;
  const p1 = rng() * 2 * Math.PI;
  const p2 = rng() * 2 * Math.PI;
  // pitch deviation of a moving delay ≈ −d'(t); peak |d'| = A·2π·r, cents ≈ 1731 · |d'|
  const slope = cents / 1731;
  const a1 = (0.65 * slope) / (2 * Math.PI * r1);
  const a2 = (0.35 * slope) / (2 * Math.PI * r2);
  const d0 = (0.3 + 0.7 * rng()) * maxMs * 0.001 + a1 + a2;
  const extra = Math.ceil((d0 + a1 + a2) * sr) + 2;
  const out = new Float32Array(src.length + extra);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const d = (d0 + a1 * Math.sin(2 * Math.PI * r1 * t + p1) + a2 * Math.sin(2 * Math.PI * r2 * t + p2)) * sr;
    const x = i - d;
    const j = Math.floor(x);
    if (j < 0 || j + 1 >= src.length) continue;
    const fr = x - j;
    out[i] = src[j] * (1 - fr) + src[j + 1] * fr;
  }
  return out;
}

/**
 * The player's breath (winds, brass; design values). Along one breath the air weakens a little (AIR_SAG per second of h, at
 * most AIR_SAG_MAX) and is fresh again after a rest; before a rest it fades by BREATH_FADE of h over the last 40 % of the note
 * (at most BREATH_FADE_MAX s). It moves h, the player's effort, not the output level, so tone and loudness follow together.
 */
const AIR_SAG = 0.02, AIR_SAG_MAX = 0.12, BREATH_FADE = 0.55, BREATH_FADE_MAX = 0.5;

function renderVoice(ctx: NoteContext, m: ModelSpec, addons: ResolvedAddOn[]): Float32Array {
  const sr = ctx.sampleRate;
  const rng = mulberry32(Math.floor(ctx.rng() * 4294967296));
  const h0 = m.softest?.[Math.round(ctx.midi)] ?? 0;
  const h = Math.max(h0, Math.min(1, (ctx.vel - 0.25) / 0.65));
  const hAt = ctx.dynAt ? (t: number) => Math.max(h0, Math.min(1, (ctx.dynAt!(t) - 0.25) / 0.65)) : undefined;
  const n: NoteInfo = {
    midi: ctx.midi,
    f0: ctx.freq,
    dur: ctx.dur,
    pianoControl: ctx.pianoControl,
    vel: ctx.vel,
    h,
    hAt,
    sr,
    articulation: ctx.articulation ?? "normal",
    attackScale: ctx.attackScale ?? 1,
    scoreVibrato: ctx.vibrato ? ctx.vibrato() : undefined,
  };
  if (ctx.chord) n.chord = ctx.chord;
  if (ctx.vowel) n.vowel = ctx.vowel;
  if (ctx.prevVowel) n.prevVowel = ctx.prevVowel;
  if (ctx.prevMidi !== undefined) n.prevMidi = ctx.prevMidi;
  if (ctx.segments) n.segs = ctx.segments;
  if (ctx.voice) n.voice = ctx.voice;
  if (ctx.dynAt) n.velAt = ctx.dynAt;
  if (ctx.tongueStop) n.tongueStop = true;
  if (ctx.air) {
    n.air = ctx.air;
    const base = n.hAt ?? (() => h), a = ctx.air, art = n.articulation;
    const T = a.end && n.dur >= 0.2 && art !== "staccato" && art !== "marcato" && art !== "choke" ? Math.max(0.1, Math.min(BREATH_FADE_MAX, 0.4 * n.dur)) : 0;
    if (!T) n.air = { from: a.from };
    n.hAt = (t) => {
      const u = T ? Math.max(0, Math.min(1, (t - (n.dur - T)) / T)) : 0;
      return Math.max(0, base(t) - Math.min(AIR_SAG_MAX, AIR_SAG * (a.from + t)) - BREATH_FADE * u * Math.sqrt(u));
    };
  }
  if (ctx.beat) n.beat = ctx.beat;
  // physical settings go to the model as plain weights (no time function); other models play as normal
  const phys = addons.filter((a) => a.def.physical);
  // physical settings the model actually looks up (a Proxy records each read)
  const read = new Set<string>();
  let readAll = false;
  if (phys.length) {
    const plain: Record<string, number> = {};
    for (const a of phys) plain[a.def.id] = a.weight;
    n.addons = ctx.onIgnoredAddOn
      ? new Proxy(plain, {
          get: (o, k) => (typeof k === "string" && read.add(k), Reflect.get(o, k)),
          has: (o, k) => (typeof k === "string" && read.add(k), Reflect.has(o, k)),
          ownKeys: (o) => ((readAll = true), Reflect.ownKeys(o)),
        })
      : plain;
    addons = addons.filter((a) => !a.def.physical);
  }
  const runs: { run: AddOnRun; w: number; slot: string; id: string }[] = addons.map((a) => ({ run: a.def.create(n, a.params, mulberry32(Math.floor(rng() * 4294967296)), m), w: a.weight, slot: a.def.slot, id: a.def.id }));
  if (m.physical) {
    const out = renderPhysical(ctx, m, n, runs, rng);
    if (ctx.onIgnoredAddOn) {
      // a physical voice takes only pitch (cents), gain and transfer from ordinary add-ons; spectrum, noise and
      // physical settings it never read do nothing. Report only what the score asked for.
      const asked = new Set(Object.keys(ctx.addons ?? {}).filter((id) => (ctx.addons![id] ?? 0) > 0));
      for (const r of runs) if (asked.has(r.id) && !r.run.cents && !r.run.gain && !r.run.transfer) ctx.onIgnoredAddOn(r.id);
      if (!readAll) for (const a of phys) if (asked.has(a.def.id) && !read.has(a.def.id) && !m.builtIn?.includes(a.def.id)) ctx.onIgnoredAddOn(a.def.id);
    }
    return out;
  }
  if (ctx.onIgnoredAddOn) for (const a of phys) if ((ctx.addons?.[a.def.id] ?? 0) > 0) ctx.onIgnoredAddOn(a.def.id); // knobs of physical voices only
  // a damping release (gain after key-up) ends the note: other add-ons' long ring tails don't count then
  const rel = runs.find((r) => r.slot === "release" && r.run.gain && r.run.tail !== undefined);
  const tail = rel ? Math.max(0.02, rel.run.tail!) : Math.max(0.02, ...runs.map((r) => r.run.tail ?? 0));
  const len = Math.max(BLOCK, Math.ceil((ctx.dur + tail) * sr));
  const maxF = Math.min(m.maxFreq ?? 0.45 * sr, 0.45 * sr);
  const fadeF = 0.94 * maxF;

  // stage 2: source (cached per quantised h for dynamic morph)
  const srcCache = new Map<number, SourceOut>();
  const sourceAt = (hh: number) => {
    const q = Math.round(hh * 32) / 32;
    let s = srcCache.get(q);
    if (!s) {
      s = m.source(ctx.midi, q);
      srcCache.set(q, s);
    }
    return s;
  };
  const s0 = sourceAt(h);
  const K = s0.ratio.length;
  const ratio = s0.ratio; // partial frequencies are fixed by the h of the note start
  const voiced = VOICED.has(m.family);
  // the partial nearest ratio 1 (the fundamental) for the floor rule
  let fund = -1;
  if (voiced) for (let k = 0; k < K; k++) if (Math.abs(ratio[k] - 1) < 0.03) { fund = k; break; }
  const fundAmt = floorAmt(ctx.freq);
  if (fundAmt <= 0) fund = -1;
  // power normalisation at the steady state (no add-ons): harmonic sum ≈ 0.25 rms-ish
  const normAt = new Map<number, number>();
  const norm = (hh: number) => {
    const q = Math.round(hh * 32) / 32;
    let v = normAt.get(q);
    if (v === undefined) {
      const s = sourceAt(q);
      const ds: number[] = [];
      let mx = -Infinity;
      for (let k = 0; k < K; k++) {
        const f = ctx.freq * ratio[k];
        const d = f >= maxF ? -Infinity : (s.db[k] ?? -120) + (m.resonator ? m.resonator(f, q) : 0) + (voiced ? voicingDb(f) : 0);
        ds.push(d);
        if (d > mx) mx = d;
      }
      if (fund >= 0 && ds[fund] > -Infinity) ds[fund] = Math.max(ds[fund], mx - FUND_FLOOR_DB - (1 - fundAmt) * 12);
      let p = 0;
      for (const d of ds) if (d > -Infinity) p += Math.pow(10, d / 10);
      v = p > 0 ? 0.25 / Math.sqrt(p) : 0;
      normAt.set(q, v);
    }
    return v;
  };

  // rotators
  const re = new Float64Array(K);
  const im = new Float64Array(K);
  const align = m.phase.align(h);
  for (let k = 0; k < K; k++) {
    const r0 = rng(); // always drawn, so adding phases does not shift the other random choices
    const ph = (s0.phase?.[k] !== undefined ? s0.phase[k] : startPhase(m.phase.rule, ratio[k], k, align, () => r0)) * 2 * Math.PI;
    re[k] = Math.cos(ph);
    im[k] = Math.sin(ph);
  }
  const ampCur = new Float64Array(K);
  const ampNxt = new Float64Array(K);
  const dbTmp = new Float64Array(K);
  const out = new Float32Array(len);
  const extra = new Float32Array(len); // noise that does not follow stage-6 gain
  const pitchAt = ctx.pitchAt;

  const centsAt = (t: number) => {
    let c = 0;
    for (const { run, w } of runs) if (run.cents) c += run.cents(t) * w;
    return c;
  };
  const gainAt = (t: number) => {
    let g = 1;
    for (const { run, w } of runs) {
      if (!run.gain) continue;
      const v = run.gain(t);
      g *= w === 1 ? v : v <= 0 ? 0 : Math.pow(v, w);
    }
    return g;
  };
  const f0At = (t: number) => ctx.freq * Math.pow(2, centsAt(t) / 1200) * (pitchAt ? pitchAt(t) : 1);
  const ampsAt = (t: number, f0: number, dst: Float64Array) => {
    const hh = hAt ? hAt(t) : h;
    const s = hAt ? sourceAt(hh) : s0;
    const nm = hAt ? norm(hh) : norm(h);
    let mx = -Infinity;
    for (let k = 0; k < K; k++) {
      const fk = f0 * ratio[k];
      if (fk >= maxF) {
        dbTmp[k] = -Infinity;
        continue;
      }
      let d = s.db[k] ?? -120;
      if (m.resonator) d += m.resonator(fk, hh);
      if (voiced) d += voicingDb(fk);
      for (const { run, w } of runs) if (run.db) d += run.db(t, k, fk, ratio[k]) * w;
      dbTmp[k] = d;
      if (d > mx) mx = d;
    }
    if (fund >= 0 && dbTmp[fund] > -Infinity) {
      const fl = mx - FUND_FLOOR_DB - (1 - fundAmt) * 12;
      if (dbTmp[fund] < fl) dbTmp[fund] = fl;
    }
    for (let k = 0; k < K; k++) {
      const d = dbTmp[k];
      if (d === -Infinity || d < mx - CULL_DB) {
        dst[k] = 0;
        continue;
      }
      let a = Math.pow(10, d / 20) * nm;
      if (d < mx - CULL_DB + CULL_FADE_DB) a *= (d - (mx - CULL_DB)) / CULL_FADE_DB;
      const fk = f0 * ratio[k];
      if (fk > fadeF) a *= Math.max(0, (maxF - fk) / (maxF - fadeF));
      dst[k] = a;
    }
  };

  // stages 3–5 (harmonic part) per block
  let f0b = f0At(0);
  ampsAt(0, f0b, ampCur);
  for (let b = 0; b < len; b += BLOCK) {
    const e = Math.min(len, b + BLOCK);
    const tMid = (b + e) / 2 / sr;
    const f0m = f0At(tMid);
    const f0e = f0At(e / sr);
    ampsAt(e / sr, f0e, ampNxt);
    const inv = 1 / (e - b);
    for (let k = 0; k < K; k++) {
      const a0 = ampCur[k];
      const a1 = ampNxt[k];
      if (a0 === 0 && a1 === 0) {
        // keep the rotator turning so the phase stays continuous if it comes back
        const w = (2 * Math.PI * f0m * ratio[k] * (e - b)) / sr;
        const c = Math.cos(w);
        const sn = Math.sin(w);
        const r0 = re[k];
        re[k] = r0 * c - im[k] * sn;
        im[k] = r0 * sn + im[k] * c;
        continue;
      }
      const w = (2 * Math.PI * f0m * ratio[k]) / sr;
      const c = Math.cos(w);
      const sn = Math.sin(w);
      let r = re[k];
      let q = im[k];
      let a = a0;
      const da = (a1 - a0) * inv;
      for (let i = b; i < e; i++) {
        const r2 = r * c - q * sn;
        q = r * sn + q * c;
        r = r2;
        out[i] += a * q;
        a += da;
      }
      const g = 1.5 - 0.5 * (r * r + q * q); // keep |z| = 1
      re[k] = r * g;
      im[k] = q * g;
    }
    ampCur.set(ampNxt);
    f0b = f0e;
  }

  // stage 5 noise + stage 6 gain
  const noisy = runs.filter((r) => r.run.noise);
  let gCur = gainAt(0);
  for (let b = 0; b < len; b += BLOCK) {
    const e = Math.min(len, b + BLOCK);
    const gNxt = gainAt(e / sr);
    const f0 = noisy.length ? f0At((b + e) / 2 / sr) : 0;
    const dg = (gNxt - gCur) / (e - b);
    let g = gCur;
    for (let i = b; i < e; i++) {
      const t = i / sr;
      let nzF = 0;
      for (const { run, w } of noisy) {
        const v = run.noise!(t, f0) * w;
        if (run.noiseFollowsAmp === false) extra[i] += v;
        else nzF += v;
      }
      out[i] = (out[i] + nzF) * g + extra[i];
      g += dg;
    }
    gCur = gNxt;
  }
  const k = (m.fixedLevel ? velAmp(0.7) : velAmp(ctx.vel)) * 0.9;
  for (let i = 0; i < len; i++) out[i] *= k;
  // tiny edge fades against clicks
  const fi = Math.min(len, Math.round(0.0005 * sr));
  for (let i = 0; i < fi; i++) out[i] *= i / fi;
  const fo = Math.min(len, Math.round(0.004 * sr));
  for (let i = 0; i < fo; i++) out[len - 1 - i] *= i / fo;
  return out;
}

// ---------------------------------------------------------------------------
// physical models
// ---------------------------------------------------------------------------

/** rms of the additive path's harmonic sum (amplitudes normalised to 0.25 power), the common loudness reference */
const REF_RMS = 0.25 / Math.SQRT2;
const CAL = new WeakMap<ModelSpec, Map<string, number>>();

/**
 * Level for a physical model: a reference note (velocity 0.7, 0.6 s, normal) is rendered once per
 * register (3-semitone buckets, or the model's levelStep) and scaled to the additive models' loudness. Dynamics stay the physics'.
 */
function physLevel(m: ModelSpec, midi: number, sr: number): number {
  if (m.ownLevel) return REF_RMS;
  const step = m.levelStep ?? 3, b = Math.round(midi / step) * step;
  let mp = CAL.get(m);
  if (!mp) {
    mp = new Map();
    CAL.set(m, mp);
  }
  const key = `${b}|${sr}`;
  let g = mp.get(key);
  if (g === undefined) {
    const f0 = 440 * Math.pow(2, (b - 69) / 12);
    const skip = m.levelSkip ?? 0;
    const n: NoteInfo = { midi: b, f0, dur: 0.6 + skip, vel: 0.7, h: (0.7 - 0.25) / 0.65, sr, articulation: "normal", attackScale: 1 };
    const x = m.physical!(n, { sr, f0At: () => f0, gainAt: () => 1, rng: mulberry32(1), slurred: false });
    const i0 = Math.round(skip * sr), N = Math.max(0, Math.min(x.length, i0 + Math.round(0.6 * sr)) - i0);
    let a = 0;
    for (let i = i0; i < i0 + N; i++) a += x[i] * x[i];
    const rms = Math.sqrt(a / Math.max(1, N));
    g = rms > 1e-9 ? REF_RMS / rms : 1;
    mp.set(key, g);
  }
  return g;
}

/**
 * A slur does not start from silence: the air is already moving. The voice of a slurred note does, so in the part before its
 * beat (rendered, then dropped) it is blown at least this hard; soft notes then stand as early as loud ones.
 */
const slurBlow = (t: number) => 0.55 * (t < 0.06 ? 1 : Math.exp(-(t - 0.06) / 0.03));

const LEAD = new WeakMap<ModelSpec, Map<string, number>>();
/** how much of the build-up is kept: the note reaches −6 dB of its sustain this long after its beat */
const LEAD_KEEP = 0.015;
/** never start a note more than this early */
const LEAD_MAX = 0.45;

/**
 * Seconds a voice takes to build: a reference note (this pitch, this starting dynamic in steps of 0.1, this
 * articulation, slurred or not) is rendered once, and the lead is the time its 5 ms rms first reaches −6 dB of the
 * sustained level, less LEAD_KEEP, capped at LEAD_MAX.
 */
function onsetLead(m: ModelSpec, n: NoteInfo, sr: number, slurred: boolean): number {
  const b = Math.round(n.midi);
  // the dynamic it really starts at: with track dynamics the breath follows velAt, not the note's velocity
  const v = Math.max(0.1, Math.round((n.velAt ? n.velAt(0) : n.vel) * 10) / 10);
  const key = `${b}|${v}|${n.articulation}|${slurred}|${sr}`;
  let mp = LEAD.get(m);
  if (!mp) LEAD.set(m, (mp = new Map()));
  let lead = mp.get(key);
  if (lead === undefined) {
    const f0 = 440 * Math.pow(2, (b - 69) / 12);
    const h = Math.max(m.softest?.[b] ?? 0, Math.min(1, (v - 0.25) / 0.65));
    const ref: NoteInfo = { midi: b, f0, dur: 1, vel: v, h, sr, articulation: n.articulation, attackScale: n.attackScale };
    if (slurred) ref.hAt = (t) => Math.max(h, slurBlow(t));
    const x = m.physical!(ref, { sr, f0At: () => f0, gainAt: () => 1, rng: mulberry32(1), slurred });
    const w = Math.round(0.005 * sr);
    const env: number[] = [];
    for (let i = 0; i + w <= Math.min(x.length, Math.round(1 * sr)); i += w) {
      let a = 0;
      for (let j = i; j < i + w; j++) a += x[j] * x[j];
      env.push(Math.sqrt(a / w));
    }
    const sus = Math.max(0, ...env.slice(Math.round(0.6 / 0.005)));
    let k = env.findIndex((e) => e >= sus * 0.5);
    // a slur over a register break can speak, drop out and speak again: count from when it stays
    if (slurred) for (let q = k; q < 0.5 / 0.005; q++) if (env[q] < sus * 0.5) k = q + 1;
    lead = sus > 0 && k >= 0 ? Math.max(0, Math.min(LEAD_MAX, k * 0.005 - (slurred ? 0 : LEAD_KEEP))) : 0;
    mp.set(key, lead);
  }
  return lead;
}

/**
 * A fixed filter, given as dB at each frequency, on a whole note (zero phase, by FFT). For what lies in the sound's path
 * outside a physical voice (AddOnRun.transfer: a mute). The curves are smooth, so the filter's response is short; the
 * buffer is padded on both sides so nothing wraps around.
 */
function applyTransfer(x: Float32Array, sr: number, dbAt: (f: number) => number): Float32Array {
  const pad = 4096;
  let N = 1;
  while (N < x.length + 2 * pad) N <<= 1;
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < x.length; i++) re[pad + i] = x[i];
  const fft = new FFT(N);
  fft.run(re, im, false);
  for (let k = 0; k <= N / 2; k++) {
    const g = Math.pow(10, dbAt(Math.max(1, (k * sr) / N)) / 20);
    re[k] *= g; im[k] *= g;
    if (k > 0 && k < N / 2) { re[N - k] *= g; im[N - k] *= g; }
  }
  fft.run(re, im, true);
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) out[i] = re[pad + i];
  return out;
}

function renderPhysical(ctx: NoteContext, m: ModelSpec, n: NoteInfo, runs: { run: AddOnRun; w: number }[], rng: Rng): Float32Array {
  const sr = ctx.sampleRate;
  const pitchAt = ctx.pitchAt;
  const withCents = runs.filter((r) => r.run.cents);
  const withGain = runs.filter((r) => r.run.gain);
  const centsAt = (t: number) => {
    let c = 0;
    for (const { run, w } of withCents) c += run.cents!(t) * w;
    return c;
  };
  const io: PhysIO = {
    sr,
    f0At: (t) => ctx.freq * Math.pow(2, centsAt(t) / 1200) * (pitchAt ? pitchAt(t) : 1),
    centsAt,
    gainAt: (t) => {
      let g = 1;
      for (const { run, w } of withGain) {
        const v = run.gain!(t);
        g *= w === 1 ? v : v <= 0 ? 0 : Math.pow(v, w);
      }
      return g;
    },
    rng,
    slurred: n.articulation === "legato" && (ctx.attackScale ?? 1) <= 0.3,
  };
  // start early by the voice's measured build-up (winds, brass) and drop the quiet lead-in, so the note sounds on its beat
  const lead = m.onsetLead ? onsetLead(m, n, sr, io.slurred) : 0;
  let out: Float32Array;
  if (lead > 0) {
    const L = Math.round(lead * sr);
    const back = (t: number) => Math.max(0, t - lead);
    const hAt = n.hAt;
    const early: NoteInfo = { ...n, lead, dur: n.dur + lead, hAt: io.slurred ? (t) => Math.max(hAt ? hAt(back(t)) : n.h, slurBlow(t)) : hAt ? (t) => hAt(back(t)) : undefined };
    const full = m.physical!(early, { ...io, f0At: (t) => io.f0At(back(t)), gainAt: (t) => io.gainAt(back(t)) });
    out = full.slice(L);
    const fin = Math.min(out.length, Math.round((io.slurred ? 0.01 : 0.003) * sr)); // the cut lands inside the swell: fade it in
    for (let i = 0; i < fin; i++) out[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / fin);
  } else out = m.physical!(n, io);
  const withTransfer = runs.filter((r) => r.run.transfer);
  if (withTransfer.length) out = applyTransfer(out, sr, (f) => withTransfer.reduce((s, r) => s + r.w * r.run.transfer!(f), 0));
  const k = physLevel(m, ctx.midi, sr) * velAmp(0.7) * 0.9;
  for (let i = 0; i < out.length; i++) out[i] *= k;
  const len = out.length;
  const fi = Math.min(len, Math.round(0.0005 * sr));
  for (let i = 0; i < fi; i++) out[i] *= i / fi;
  const fo = Math.min(len, Math.round(0.004 * sr));
  for (let i = 0; i < fo; i++) out[len - 1 - i] *= i / fo;
  return out;
}

/** Style function for an instrument model (used by the instrument registry). */
export function modelStyle(inst: InstrumentModel<any>) {
  let built: ModelSpec | ((midi: number) => ModelSpec | null) | null = null;
  const variants = new Map<string, ReturnType<typeof inst.build>>();
  return (ctx: NoteContext): Rendered | null => {
    if (inst.variant) {
      const set = inst.variant(ctx);
      const key = JSON.stringify(set);
      let v = variants.get(key);
      if (!v) variants.set(key, (v = inst.build({ ...inst.params, ...set })));
      const spec = typeof v === "function" ? v(ctx.midi) : v;
      return spec ? renderModelNote(ctx, spec) : null;
    }
    if (!built) built = inst.build(inst.params);
    const spec = typeof built === "function" ? built(ctx.midi) : built;
    return spec ? renderModelNote(ctx, spec) : null;
  };
}
