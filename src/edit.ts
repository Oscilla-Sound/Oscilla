/**
 * Small edits to a Score JSON file, so an agent does not have to rewrite the whole score to change a few notes.
 *
 * A call is all or nothing: the edits are applied to a copy, the result must be a valid score, and only then is the file
 * replaced. Every version is kept in a history (see History below), so edits can be undone and redone.
 *
 * Notes keep their place in the file and new ones go to the end of the track: a note's small random variation depends on
 * its place, so after a change or an addition the untouched notes sound the same as before and are not rendered again.
 * A deletion moves the later notes of that track up, so they get a new variation (the size a player would make).
 */
import { createHash } from "node:crypto";
import { accessSync, chmodSync, constants, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { z } from "zod";
import { checkScore } from "./check.js";
import { INSTRUMENTS, parseScore } from "./engine/index.js";
import { midiToName, parsePitch } from "./engine/pitch.js";
import type { InstrumentDef } from "./engine/types.js";
import { cacheSetting } from "./engine/voiceCache.js";
import { NoteSchema, ScoreSchema, TrackSchema } from "./schema.js";
import { formatScore } from "./scoreText.js";

// ---------------------------------------------------------------------------
// the edit language
// ---------------------------------------------------------------------------

const TrackRef = z.union([z.string().min(1), z.number().int().min(0)]);
const Bars = z.union([z.number().int().min(1), z.string().regex(/^\s*\d+\s*(-\s*\d+\s*)?(,\s*\d+\s*(-\s*\d+\s*)?)*$/, 'Give bars as 5, "5-8" or "1-4, 9".')]);
const Pitch = z.union([z.string(), z.number()]);
const Fields = z.record(z.string(), z.unknown());

const WhereSchema = z
  .strictObject({
    track: z.union([TrackRef, z.array(TrackRef).min(1)]).optional().describe("Track name or index (0-based), or a list. Omit: every track."),
    bars: Bars.optional().describe('Bars, 1-based, by where a note starts: 5, "5-8" or "1-4, 9". Omit: every bar.'),
    beat: z.number().min(1).optional().describe("Only notes starting on this beat of the bar (1 = downbeat, 2.5 = the off-beat after beat 2)."),
    pitch: z.union([Pitch, z.array(Pitch).min(1)]).optional().describe('Only these pitches as written, e.g. "E5". In a chord only that chord note is transposed, replaced or deleted.'),
    held: z.boolean().optional().describe("true: also notes that start earlier and are still held in these bars (or on this beat). They are changed or deleted whole."),
    notes: z.array(z.number().int().min(0)).min(1).optional().describe("Only these note numbers, as listed by `show`."),
  })
  .describe("Which notes.");
type Where = z.output<typeof WhereSchema>;

export const EditSchema = z.discriminatedUnion("op", [
  z.strictObject({
    op: z.literal("change"),
    where: WhereSchema,
    transpose: z.number().min(-60).max(60).optional().describe("Semitones: 1 = a semitone up, -12 = an octave down."),
    velocity_scale: z.number().positive().optional(),
    velocity_add: z.number().min(-1).max(1).optional(),
    duration_scale: z.number().positive().optional(),
    move_beats: z.number().optional().describe("Beats later (+) or earlier (-)."),
    set: Fields.optional().describe('Note fields to set, as in a score note, e.g. {"pitch": "F5", "articulation": "legato"}. null removes a field.'),
  }),
  z.strictObject({
    op: z.literal("add"),
    track: TrackRef,
    notes: z.array(Fields).min(1).describe('Score notes. Instead of start_beat you can give bar and beat (both from 1): {"pitch": "G5", "bar": 9, "beat": 3, "duration_beats": 1}.'),
    every_repeat: z.boolean().optional().describe("Track with `repeat`: add to the pattern, so it sounds in every repetition."),
  }),
  z.strictObject({ op: z.literal("delete"), where: WhereSchema }),
  z.strictObject({
    op: z.literal("copy"),
    track: z.union([TrackRef, z.array(TrackRef).min(1)]).optional().describe("Omit: every track."),
    bars: z.union([z.number().int().min(1), z.string().regex(/^\s*\d+\s*(-\s*\d+\s*)?$/, 'Give one range of bars: 5 or "5-8".')]),
    to_bar: z.number().int().min(1).describe("Bar where the copy starts."),
    times: z.number().int().min(1).max(256).default(1).describe("Copies one after another."),
    transpose: z.number().min(-60).max(60).optional(),
    replace: z.boolean().default(true).describe("Remove what is in the target bars first (false: keep both)."),
  }),
  z.strictObject({ op: z.literal("track"), track: TrackRef, set: Fields.describe('Track fields except notes, e.g. {"volume": 0.6, "pan": -0.2, "dynamics": [...]}. null removes a field.') }),
  z.strictObject({ op: z.literal("add_track"), track: Fields.describe("A whole score track: instrument, name, volume, notes…") }),
  z.strictObject({ op: z.literal("delete_track"), track: TrackRef }),
  z.strictObject({ op: z.literal("song"), set: Fields.describe('Song fields except tracks, e.g. {"bpm": 96, "length_beats": 64}. null removes a field.') }),
]);
export type Edit = z.input<typeof EditSchema>;

export const EditRequestSchema = z.strictObject({
  score_path: z.string().min(1).describe("The Score JSON file to edit (changed in place)."),
  score: ScoreFileInput().optional(),
  edits: z.array(EditSchema).min(1).max(200).optional().describe("Applied in order, all or nothing."),
  undo: z.number().int().min(1).optional().describe("Go back this many versions of the file."),
  redo: z.number().int().min(1).optional().describe("Go forward again after an undo."),
  show: WhereSchema.optional().describe("List these notes (after the edits), with their numbers. Alone it changes nothing."),
  dry_run: z.boolean().optional().describe("Report what the edits would do without saving."),
});
export type EditRequest = z.input<typeof EditRequestSchema>;

function ScoreFileInput() {
  return Fields.describe("Only to start: a whole new score, saved to score_path first. Refused if the file exists.");
}

// ---------------------------------------------------------------------------
// applying edits (on the JSON as written, so nothing the author wrote is lost or filled in)
// ---------------------------------------------------------------------------

type Json = Record<string, any>;
const EPS = 1e-6;
const MAX_CHANGES = 40;
const MAX_SHOWN = 300;
const MAX_SUSPECTS = 10;
const r6 = (x: number) => Math.round(x * 1e6) / 1e6;
const r3 = (x: number) => Math.round(x * 1e3) / 1e3;

const NOTE_KEYS = Object.keys(NoteSchema.shape);
const TRACK_KEYS = Object.keys(TrackSchema.shape).filter((k) => k !== "notes");
const SONG_KEYS = Object.keys(ScoreSchema.shape).filter((k) => k !== "tracks");

function known(fields: Json, keys: string[], what: string) {
  const bad = Object.keys(fields).filter((k) => !keys.includes(k));
  if (bad.length) throw new Error(`Unknown ${what} field ${bad.map((k) => `"${k}"`).join(", ")}. Known: ${keys.join(", ")}.`);
}

function assign(to: Json, set: Json) {
  for (const [k, v] of Object.entries(set)) {
    if (v === null) delete to[k];
    else to[k] = structuredClone(v);
  }
}

function barRanges(bars: number | string): [number, number][] {
  return String(bars).split(",").map((part) => {
    const [a, b = a] = part.split("-").map((x) => Number(x.trim()));
    if (a < 1 || b < a) throw new Error(`"${bars}" is not a range of bars (they count from 1).`);
    return [a, b];
  });
}

class Editor {
  readonly changes: string[] = [];
  readonly remarks = new Set<string>();
  /** tracks whose notes got new numbers during this call, and whether the tracks themselves did */
  private renumbered = new WeakSet<Json>();
  private tracksRenumbered = false;
  constructor(readonly score: Json) {}

  get tracks(): Json[] {
    return this.score.tracks;
  }
  get bpb(): number {
    return Math.max(1, Number(String(this.score.time_signature ?? "4/4").split("/")[0]));
  }
  barOf(beat: number) {
    return Math.floor(beat / this.bpb + EPS) + 1;
  }
  /** "bar 9 beat 1" */
  at(beat: number) {
    const bar = this.barOf(beat);
    return `bar ${bar} beat ${r3(beat - (bar - 1) * this.bpb + 1)}`;
  }
  name(i: number) {
    return String(this.tracks[i].name ?? this.tracks[i].instrument);
  }
  unpitched(i: number) {
    return !!(INSTRUMENTS[this.tracks[i].instrument as keyof typeof INSTRUMENTS] as InstrumentDef | undefined)?.unpitched;
  }

  find(ref: string | number): number {
    const list = () => this.tracks.map((_, i) => `${i} "${this.name(i)}"`).join(", ");
    if (typeof ref === "number") {
      if (this.tracksRenumbered) throw new Error(`Track numbers changed when an earlier edit of this call deleted a track: use the name instead of ${ref}, or a new call.`);
      if (ref < this.tracks.length) return ref;
      throw new Error(`No track ${ref}. Tracks: ${list()}.`);
    }
    const low = ref.trim().toLowerCase();
    for (const test of [(t: Json) => t.name === ref, (t: Json) => String(t.name ?? "").toLowerCase() === low, (t: Json) => t.instrument === low]) {
      const hit = this.tracks.flatMap((t, i) => (test(t) ? [i] : []));
      if (hit.length === 1) return hit[0];
      if (hit.length > 1) throw new Error(`"${ref}" fits several tracks (${hit.map((i) => `${i} "${this.name(i)}"`).join(", ")}): give the index.`);
    }
    if (/^\d+$/.test(low)) return this.find(Number(low));
    throw new Error(`No track "${ref}". Tracks: ${list()}.`);
  }
  findAll(ref: Where["track"]): number[] {
    if (ref === undefined) return this.tracks.map((_, i) => i);
    return [...new Set((Array.isArray(ref) ? ref : [ref]).map((r) => this.find(r)))];
  }

  /** Write a track's repetitions out as notes. */
  unroll(i: number) {
    const t = this.tracks[i];
    if (!t.repeat) return;
    const { times, every_beats } = t.repeat;
    const own: Json[] = t.notes;
    // a repetition starts afresh in the renderer: its first note has nothing to glide from
    const order = own.map((_, k) => k).sort((a, b) => own[a].start_beat - own[b].start_beat || a - b);
    const sounding = order.findIndex((k) => (Array.isArray(own[k].pitch) ? own[k].pitch : [own[k].pitch]).some((p: string | number) => parsePitch(p) !== null));
    const first = new Set(order.slice(0, sounding + 1));
    if (times > 1 && [...first].some((k) => own[k].articulation === "legato")) this.remarks.add(`Track "${this.name(i)}": the first note of its pattern is legato; written out, it is slurred from the repetition before.`);
    this.renumbered.add(t);
    t.notes = Array.from({ length: times }, (_, r) => own.map((n, k) => {
        if (!r) return n;
        const { glide_beats, ...rest } = structuredClone(n);
        return this.moved(glide_beats === undefined || first.has(k) ? rest : { ...rest, glide_beats }, r * every_beats);
      })).flat();
    delete t.repeat;
    this.remarks.add(`Track "${this.name(i)}": its repeat was written out as ${t.notes.length} notes, so single bars can differ.`);
  }

  /** move a note in time; a bar tag that was right stays right */
  moved(n: Json, beats: number): Json {
    const start = r6(n.start_beat + beats);
    if (start < 0) throw new Error(`The note at ${this.at(n.start_beat)} would start before the song.`);
    if (n.bar !== undefined && Number(n.bar) === this.barOf(n.start_beat)) n.bar = this.barOf(start);
    n.start_beat = start;
    return n;
  }

  /** Does a note that starts before these bars (or this beat of them) still sound there? */
  heldInto(w: Where, start: number, length: number): boolean {
    if (w.bars === undefined && w.beat === undefined) return false;
    const end = start + length;
    const ranges: [number, number][] = w.bars === undefined ? [[1, Infinity]] : barRanges(w.bars);
    return ranges.some(([a, b]) => {
      for (let bar = w.beat === undefined ? a : Math.max(a, this.barOf(start)); bar <= (w.beat === undefined ? a : Math.min(b, this.barOf(end))); bar++) {
        const t = (bar - 1) * this.bpb + (w.beat ?? 1) - 1;
        if (start < t - EPS && end > t + EPS) return true;
      }
      return false;
    });
  }

  /** Notes that match, per track. Unrolls a repeat when only some of its repetitions are meant. */
  select(w: Where, write: boolean): { track: number; notes: number[] }[] {
    const ranges = w.bars === undefined ? null : barRanges(w.bars);
    if (w.beat !== undefined && w.beat >= this.bpb + 1) throw new Error(`Beat ${w.beat} is not in a bar of ${this.bpb} (they count from 1).`);
    const inBars = (beat: number) => !ranges || ranges.some(([a, b]) => this.barOf(beat) >= a && this.barOf(beat) <= b);
    const pitches = w.pitch === undefined ? null : new Set((Array.isArray(w.pitch) ? w.pitch : [w.pitch]).map(parsePitch));
    const out: { track: number; notes: number[] }[] = [];
    for (const track of this.findAll(w.track)) {
      const t = this.tracks[track];
      const starts = (n: Json) => Array.from({ length: t.repeat?.times ?? 1 }, (_, r) => n.start_beat + r * (t.repeat?.every_beats ?? 0));
      const beatFits = (beat: number) => w.beat === undefined || Math.abs(beat - (this.barOf(beat) - 1) * this.bpb + 1 - w.beat) < 1e-3;
      const fits = (n: Json, k: number) =>
        (!w.notes || w.notes.includes(k)) && (!pitches || (Array.isArray(n.pitch) ? n.pitch : [n.pitch]).some((p: string | number) => pitches.has(parsePitch(p))));
      if (w.notes && this.renumbered.has(t)) throw new Error(`The notes of "${this.name(track)}" got new numbers from an earlier edit of this call: select by bars, beat or pitch, or use a new call.`);
      if (w.notes) for (const k of w.notes) if (k >= t.notes.length) throw new Error(`Track "${this.name(track)}" has no note ${k} (it has ${t.notes.length}, from 0).`);
      const meant = (n: Json, b: number) => (inBars(b) && beatFits(b)) || (!!w.held && this.heldInto(w, b, n.duration_beats ?? 1));
      const partly = (n: Json, k: number) => {
        if (!fits(n, k)) return false;
        const s = starts(n).map((b) => meant(n, b));
        return s.includes(true) && s.includes(false);
      };
      if (write && t.repeat && t.notes.some(partly)) {
        if (w.notes) throw new Error(`Track "${this.name(track)}" has a repeat: select by bars and pitch instead of note numbers, or leave bars out to change every repetition.`);
        this.unroll(track);
      }
      const notes = (t.notes as Json[]).flatMap((n, k) => (fits(n, k) && starts(n).some((b) => meant(n, b)) ? [k] : []));
      if (notes.length) out.push({ track, notes });
    }
    return out;
  }
  /** notes held into the chosen bars from before, which the selection leaves out */
  missed(w: Where): string[] {
    if (w.held || w.bars === undefined) return [];
    const got = new Map(this.select(w, false).map((h) => [h.track, new Set(h.notes)]));
    return this.select({ ...w, held: true }, false).flatMap(({ track, notes }) =>
      notes.filter((k) => !got.get(track)?.has(k)).map((k) => `${this.name(track)} #${k} ${this.describe(this.tracks[track].notes[k])}`),
    );
  }
  selectSome(w: Where) {
    const hit = this.select(w, true);
    const missed = this.missed(w); // after select: it may have written a repeat out
    const names = `${missed.slice(0, 5).join("; ")}${missed.length > 5 ? `; … ${missed.length - 5} more` : ""}`;
    if (hit.length) {
      if (missed.length && w.beat === undefined) this.remarks.add(`Left alone, because they start before bars ${w.bars} and are only held into them: ${names}. Add "held": true to \`where\` to include them.`);
      return hit;
    }
    if (missed.length) throw new Error(`No note starts there, but these are held there from before: ${names}. Add "held": true to \`where\` to pick them.`);
    const where = this.findAll(w.track).slice(0, 6).map((i) => {
      const bars = this.tracks[i].notes.map((n: Json) => this.barOf(n.start_beat));
      return `"${this.name(i)}" ${bars.length ? `has notes in bars ${bars.reduce((a: number, b: number) => Math.min(a, b))}-${bars.reduce((a: number, b: number) => Math.max(a, b))}` : "is empty"}`;
    });
    throw new Error(`No note matches ${JSON.stringify(w)}. ${where.join("; ")}. Use \`show\` to list notes.`);
  }

  /** a pitch moved by semitones, spelled like the original (number, flat or sharp) */
  shift(p: string | number, semis: number): string | number {
    const m = parsePitch(p);
    if (m === null) return p;
    const to = r6(m + semis);
    if (to < 0 || to > 127) throw new Error(`${p} moved by ${semis} semitones is outside the playable range.`);
    if (typeof p === "number" || !Number.isInteger(to)) return to;
    const sharp = midiToName(to);
    return this.flats && sharp.includes("#") ? midiToName(to + 1).replace(/(-?\d+)$/, "b$1") : sharp;
  }
  private flatScore?: boolean;
  /** does the score write flats rather than sharps? */
  get flats(): boolean {
    if (this.flatScore === undefined) {
      let k = 0;
      for (const t of this.tracks) for (const n of t.notes) for (const p of Array.isArray(n.pitch) ? n.pitch : [n.pitch]) if (typeof p === "string") k += /^[A-Ga-g][b♭]/.test(p) ? 1 : /[#♯]/.test(p) ? -1 : 0;
      this.flatScore = k > 0;
    }
    return this.flatScore;
  }

  describe(n: Json): string {
    const extra = NOTE_KEYS.filter((k) => !["pitch", "start_beat", "duration_beats", "velocity", "articulation", "bar"].includes(k) && n[k] !== undefined);
    return [
      `${this.at(n.start_beat)}: ${Array.isArray(n.pitch) ? `[${n.pitch.join(" ")}]` : n.pitch}`,
      `${r3(n.duration_beats ?? 1)} beat${(n.duration_beats ?? 1) === 1 ? "" : "s"}`,
      `v${r3(n.velocity ?? 0.8)}`,
      ...(n.articulation ? [n.articulation] : []),
      ...extra.map((k) => `${k} ${JSON.stringify(n[k])}`),
    ].join(", ");
  }

  change(e: Extract<z.output<typeof EditSchema>, { op: "change" }>) {
    if (e.transpose === undefined && e.velocity_scale === undefined && e.velocity_add === undefined && e.duration_scale === undefined && e.move_beats === undefined && !e.set) {
      throw new Error("change: say what to change (transpose, velocity_scale, velocity_add, duration_scale, move_beats or set).");
    }
    if (e.set) known(e.set, NOTE_KEYS, "note");
    if (e.set && e.set.bar !== undefined && e.set.bar !== null) throw new Error("change: `bar` is only a label and moves nothing. Use move_beats, or set start_beat.");
    const whole = e.velocity_scale ?? e.velocity_add ?? e.duration_scale ?? (e.move_beats || Object.keys(e.set ?? {}).some((k) => k !== "pitch") || undefined);
    const only = e.where.pitch === undefined ? null : new Set((Array.isArray(e.where.pitch) ? e.where.pitch : [e.where.pitch]).map(parsePitch));
    let pitched = 0;
    let drums = 0;
    for (const { track, notes } of this.selectSome(e.where)) {
      const t = this.tracks[track];
      const drum = this.unpitched(track);
      if (drum) drums++;
      else pitched++;
      for (const k of notes) {
        const n: Json = t.notes[k];
        const was = this.describe(n);
        const { pitch, ...set } = e.set ?? {};
        if (pitch === null) throw new Error('A note needs a pitch. Use op "delete" to remove notes, or "R" for a rest.');
        const move = (p: string | number) => (e.transpose && !drum ? this.shift(p, e.transpose) : p);
        if (only && Array.isArray(n.pitch)) this.changeChord(n, only, pitch as (string | number)[] | undefined, move);
        else {
          const rest = !Array.isArray(n.pitch) && parsePitch(n.pitch) === null;
          // a new pitch is for notes; a rest becomes one only when it was asked for
          if (pitch !== undefined && !(rest && !only && !e.where.notes)) n.pitch = structuredClone(pitch);
          if (e.transpose) n.pitch = Array.isArray(n.pitch) ? n.pitch.map(move) : move(n.pitch as string | number);
        }
        if (typeof set.start_beat === "number") this.moved(n, set.start_beat - n.start_beat);
        assign(n, "start_beat" in set && typeof set.start_beat === "number" ? { ...set, start_beat: n.start_beat } : set);
        if (e.velocity_scale !== undefined || e.velocity_add !== undefined) n.velocity = r3(Math.min(1, Math.max(0.05, (n.velocity ?? 0.8) * (e.velocity_scale ?? 1) + (e.velocity_add ?? 0))));
        if (e.duration_scale !== undefined) n.duration_beats = r6((n.duration_beats ?? 1) * e.duration_scale);
        if (e.move_beats) this.moved(n, e.move_beats);
        const now = this.describe(n);
        if (whole !== undefined && only && Array.isArray(n.pitch) && n.pitch.length > only.size) this.remarks.add("Loudness, length, position and articulation belong to the whole chord, so they changed for all its notes, not only the one picked by pitch.");
        const place = `${this.at(n.start_beat)}: `;
        if (now !== was) this.changes.push(`${this.name(track)}, ${was} → ${was.startsWith(place) ? now.slice(place.length) : now}`);
      }
    }
    if (e.transpose && drums) {
      if (!pitched) throw new Error("Drum tracks can't be transposed: a pitch there names a drum. Set the pitch instead.");
      this.remarks.add("Drum tracks were not transposed: a pitch there names a drum.");
    }
  }

  /** new pitches for some notes of a chord; a note that lands on another one of the chord is not doubled */
  private changeChord(n: Json, only: Set<number | null>, pitch: string | number | (string | number)[] | undefined, move: (p: string | number) => string | number) {
    const own: (string | number)[] = n.pitch;
    const out: (string | number)[] = [];
    const has = new Set(own.map(parsePitch).filter((m) => !only.has(m)));
    for (const p of own) {
      if (!only.has(parsePitch(p))) out.push(p);
      else
        for (const q of (pitch === undefined ? [p] : Array.isArray(pitch) ? pitch : [pitch]).map(move)) {
          if (has.has(parsePitch(q))) this.remarks.add(`${this.at(n.start_beat)}: the chord already has ${q}, so it is written once.`);
          else out.push(q);
          has.add(parsePitch(q));
        }
    }
    n.pitch = out;
  }

  add(e: Extract<z.output<typeof EditSchema>, { op: "add" }>) {
    const i = this.find(e.track);
    if (!e.every_repeat) this.unroll(i);
    const t = this.tracks[i];
    const every = t.repeat?.every_beats ?? Infinity;
    const tagged = t.notes.some((n: Json) => n.bar !== undefined);
    for (const raw of e.notes) {
      known(raw, [...NOTE_KEYS, "beat"], "note");
      const { beat, ...n } = structuredClone(raw) as Json;
      if (n.start_beat === undefined) {
        if (!Number.isInteger(n.bar) || n.bar < 1) throw new Error("add: give each note start_beat, or bar (from 1) and beat (from 1).");
        if (beat !== undefined && !(typeof beat === "number" && beat >= 1 && beat < this.bpb + 1)) throw new Error(`add: beat ${JSON.stringify(beat)} is not in a bar of ${this.bpb} (they count from 1).`);
        n.start_beat = r6((n.bar - 1) * this.bpb + (beat ?? 1) - 1);
        if (!tagged) delete n.bar;
      } else if (beat !== undefined) throw new Error("add: give either start_beat, or bar and beat.");
      else if (tagged && n.bar === undefined) n.bar = this.barOf(n.start_beat);
      // checked here, so the message can name the note
      const ok = NoteSchema.safeParse(n);
      if (!ok.success) throw new Error(`add: ${JSON.stringify(raw)}: ${ok.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; ")}`);
      const { pitch, start_beat, ...rest } = n;
      t.notes.push({ pitch, start_beat, ...rest });
      if (start_beat >= every - EPS) this.remarks.add(`${this.name(i)}: ${this.at(start_beat)} is outside its repeated pattern of ${every} beats, so this note sounds from there on, not from the first repetition.`);
      this.changes.push(`${this.name(i)}, added ${this.describe(n)}`);
    }
  }

  delete(w: Where) {
    if (w.bars === undefined && w.pitch === undefined && w.notes === undefined && w.beat === undefined) throw new Error("delete: say which notes (bars, beat, pitch or notes). To remove a whole track use delete_track.");
    const only = w.pitch === undefined ? null : new Set((Array.isArray(w.pitch) ? w.pitch : [w.pitch]).map(parsePitch));
    for (const { track, notes } of this.selectSome(w)) {
      const gone = new Set<number>();
      for (const k of notes) {
        const n: Json = this.tracks[track].notes[k];
        const rest = only && Array.isArray(n.pitch) ? n.pitch.filter((p: string | number) => !only.has(parsePitch(p))) : [];
        this.changes.push(`${this.name(track)}, deleted ${rest.length ? `${n.pitch.filter((p: string | number) => !rest.includes(p)).join(" ")} from the chord at ${this.at(n.start_beat)}` : this.describe(n)}`);
        if (rest.length) n.pitch = rest.length === 1 ? rest[0] : rest;
        else gone.add(k);
      }
      if (gone.size) this.renumbered.add(this.tracks[track]);
      this.tracks[track].notes = this.tracks[track].notes.filter((_: Json, k: number) => !gone.has(k));
    }
  }

  copy(e: Extract<z.output<typeof EditSchema>, { op: "copy" }>) {
    const [[a, b]] = barRanges(e.bars);
    const len = b - a + 1;
    const last = e.to_bar + len * e.times - 1;
    if (e.to_bar <= b && last >= a) throw new Error(`copy: the target bars ${e.to_bar}-${last} overlap the copied bars ${a}-${b}.`);
    const within = (n: Json, x: number, y: number) => this.barOf(n.start_beat) >= x && this.barOf(n.start_beat) <= y;
    let total = 0;
    for (const i of this.findAll(e.track)) {
      const t = this.tracks[i];
      const drum = this.unpitched(i);
      const { times = 1, every_beats = 0 } = t.repeat ?? {};
      const touched = t.notes.some((n: Json) => Array.from({ length: times }, (_, r) => this.barOf(n.start_beat + r * every_beats)).some((x) => (x >= a && x <= b) || (e.replace && x >= e.to_bar && x <= last)));
      if (!touched) continue;
      this.unroll(i);
      if (e.transpose && drum) this.remarks.add("Drum tracks were copied without transposing: a pitch there names a drum.");
      const source = t.notes.filter((n: Json) => within(n, a, b));
      const made: Json[] = [];
      for (let k = 0; k < e.times; k++) {
        for (const n of source) {
          const c = this.moved(structuredClone(n), (e.to_bar - a + k * len) * this.bpb);
          if (e.transpose && !drum) c.pitch = Array.isArray(c.pitch) ? c.pitch.map((p: string | number) => this.shift(p, e.transpose!)) : this.shift(c.pitch, e.transpose);
          made.push(c);
        }
      }
      const cut = (t.notes as Json[]).filter((n) => this.heldInto({ bars: `${e.to_bar}-${last}` }, n.start_beat, n.duration_beats ?? 1)).length;
      if (cut && e.replace && made.length) this.remarks.add(`${this.name(i)}: ${cut} note(s) from before are still held into bar ${e.to_bar} and now overlap the copy. Shorten them if that is not meant.`);
      const lost = (t.notes as Json[]).filter((n) => this.heldInto({ bars: `${a}-${b}` }, n.start_beat, n.duration_beats ?? 1)).length;
      if (lost) this.remarks.add(`${this.name(i)}: ${lost} note(s) start before bar ${a} and are only held into it: not copied.`);
      // the new notes take the places of the ones they replace: the rest of the track keeps its places
      let removed = 0;
      let next = 0;
      const notes: Json[] = [];
      for (const n of t.notes as Json[]) {
        if (!e.replace || !within(n, e.to_bar, last)) notes.push(n);
        else {
          removed++;
          if (next < made.length) notes.push(made[next++]);
        }
      }
      t.notes = [...notes, ...made.slice(next)];
      this.renumbered.add(t);
      const over = made.filter((n) => this.heldInto({ bars: last + 1 }, n.start_beat, n.duration_beats ?? 1)).length;
      if (over) this.remarks.add(`${this.name(i)}: ${over} copied note(s) are held past bar ${last}, over what follows.`);
      total += made.length;
      if (made.length || removed) this.changes.push(`${this.name(i)}, bars ${a}-${b} copied to ${e.to_bar}-${last}: ${made.length} notes${removed ? `, in place of ${removed}` : ""}`);
      if (made.length && (t.dynamics || t.filter)) this.remarks.add("copy moves notes only: dynamics and filter curves were not copied.");
    }
    if (!total) throw new Error(`copy: there are no notes in bars ${a}-${b}.`);
    if (this.score.pedals) this.remarks.add("copy moves notes only: the pedals were not copied.");
  }

  track(ref: string | number, set: Json) {
    known(set, TRACK_KEYS, "track");
    const i = this.find(ref);
    const t = this.tracks[i];
    const before = this.name(i);
    for (const [k, v] of Object.entries(set)) this.changes.push(`${before}, ${k}: ${brief(t[k])} → ${brief(v)}`);
    // ducking finds its source by name (the first track that has it): it must go on finding the same track
    const sources = "name" in set ? this.tracks.map((x) => (typeof x.duck?.source === "string" ? this.tracks.findIndex((y) => y.name === x.duck.source) : -1)) : [];
    assign(t, set);
    sources.forEach((from, k) => {
      const duck = this.tracks[k].duck;
      if (from < 0 || (k === i && "duck" in set) || this.tracks.findIndex((y) => y.name === duck.source) === from) return;
      const name = this.tracks[from].name;
      duck.source = typeof name === "string" && this.tracks.findIndex((y) => y.name === name) === from ? name : from;
    });
  }

  deleteTrack(ref: string | number) {
    const i = this.find(ref);
    if (this.tracks.length === 1) throw new Error("A score needs at least one track.");
    const { name } = this.tracks[i];
    const user = this.tracks.find((t, k) => k !== i && t.duck && (t.duck.source === i || (name !== undefined && t.duck.source === name && this.tracks.findIndex((x) => x.name === name) === i)));
    if (user) throw new Error(`Track "${user.name ?? user.instrument}" is ducked by "${this.name(i)}": first set its duck to null.`);
    this.changes.push(`deleted track ${this.name(i)} (${this.tracks[i].notes.length} notes)`);
    this.tracks.splice(i, 1);
    this.tracksRenumbered = true;
    for (const t of this.tracks) if (typeof t.duck?.source === "number" && t.duck.source > i) t.duck.source--;
  }

  apply(e: z.output<typeof EditSchema>) {
    if (e.op === "change") this.change(e);
    else if (e.op === "add") this.add(e);
    else if (e.op === "delete") this.delete(e.where);
    else if (e.op === "copy") this.copy(e);
    else if (e.op === "track") this.track(e.track, e.set);
    else if (e.op === "delete_track") this.deleteTrack(e.track);
    else if (e.op === "add_track") {
      known(e.track, [...TRACK_KEYS, "notes"], "track");
      this.tracks.push(structuredClone({ notes: [], ...e.track }));
      this.changes.push(`added track ${this.name(this.tracks.length - 1)} (${this.tracks[this.tracks.length - 1].notes.length} notes)`);
    } else {
      known(e.set, SONG_KEYS, "song");
      for (const [k, v] of Object.entries(e.set)) this.changes.push(`song, ${k}: ${brief(this.score[k])} → ${brief(v)}`);
      const right = "time_signature" in e.set ? this.tracks.flatMap((t) => t.notes.filter((n: Json) => n.bar !== undefined && Number(n.bar) === this.barOf(n.start_beat))) : [];
      assign(this.score, e.set);
      for (const n of right) n.bar = this.barOf(n.start_beat);
      if ("bpm" in e.set && this.score.tempo_changes?.length) this.remarks.add("The song has tempo_changes, which set the tempo from their beats on: change those too.");
    }
  }

  show(w: Where) {
    const hit = this.select(w, false);
    const held = this.missed(w);
    const total = hit.reduce((a, h) => a + h.notes.length, 0);
    let left = MAX_SHOWN;
    return {
      total,
      ...(total > MAX_SHOWN ? { listed: `the first ${MAX_SHOWN}: name a track or fewer bars` } : {}),
      ...(held.length ? { held_from_before: held.slice(0, 40) } : {}),
      tracks: hit.flatMap(({ track, notes }) => {
        const t = this.tracks[track];
        const list = notes.map((k) => [k, t.notes[k]] as [number, Json]).sort((x, y) => x[1].start_beat - y[1].start_beat).slice(0, left);
        left -= list.length;
        if (!list.length) return [];
        return [{ track, name: this.name(track), ...(t.transpose ? { transpose: t.transpose } : {}), ...(t.repeat ? { repeat: t.repeat } : {}), notes: list.map(([k, n]) => `#${k} ${this.describe(n)}`) }];
      }),
    };
  }
}

const brief = (v: unknown) => {
  const s = v === undefined || v === null ? "(none)" : JSON.stringify(v);
  return s.length > 80 ? s.slice(0, 77) + "…" : s;
};

const problems = (e: z.ZodError) => e.issues.map((x) => `${x.path.length ? `${x.path.join(".")}: ` : ""}${x.message}`).join("; ") + ".";

/** Apply edits to a score object. The input is not changed. Throws (and changes nothing) if an edit or its result is invalid. */
export function editScore(score: unknown, edits: Edit[]): { score: unknown; changes: string[]; remarks: string[] } {
  if (!isScoreLike(score)) parseScore(score); // says what is wrong
  const ed = new Editor(structuredClone(score) as Json);
  edits.forEach((raw, i) => {
    try {
      ed.apply(EditSchema.parse(raw));
    } catch (e) {
      const why = e instanceof z.ZodError ? problems(e) : (e as Error).message;
      throw new Error(`Edit ${i + 1} of ${edits.length}: ${why} Nothing was changed.`);
    }
  });
  try {
    parseScore(ed.score);
  } catch (e) {
    throw new Error(`After these edits: ${(e as Error).message}\nNothing was changed.`);
  }
  return { score: ed.score, changes: ed.changes, remarks: [...ed.remarks] };
}

// ---------------------------------------------------------------------------
// suspects that the edits brought in
// ---------------------------------------------------------------------------

function suspects(score: unknown): Map<string, string> {
  const out = new Map<string, string>();
  const s = checkScore(score, { max_listed: Infinity }).suspects;
  const plain = (t: string) => t.replace(/^\d+ /, ""); // without the index, which a deleted track shifts
  for (const x of s.semitone_clashes.items) out.set(`c${x.bar}${x.notes}`, `bar ${x.bar}: ${x.notes.join(" and ")} sound together for up to ${x.longest_sec} s, tracks ${x.tracks.join(", ")}${x.likely_seventh_chord ? " (probably a seventh chord)" : ""}`);
  for (const x of s.out_of_range.items) for (const [a, b] of barRanges(x.bars)) for (let bar = a; bar <= b; bar++) out.set(`r${plain(x.track)}${x.pitch}${bar}`, `bar ${bar}: ${x.pitch} is outside the recommended range ${x.recommended}, track ${x.track}`);
  for (const x of s.no_breath.items) out.set(`n${plain(x.track)}${x.bars}`, `bars ${x.bars}: ${x.seconds} s of playing without a rest to breathe in, track ${x.track}`);
  for (const x of s.ringing_into_chord.items) for (const [a, b] of barRanges(x.bars)) for (let bar = a; bar <= b; bar++) out.set(`g${bar}${x.notes}`, `bar ${bar}: ${x.notes[0]} still rings when ${x.notes[1]} plays, for up to ${x.longest_sec} s, tracks ${x.tracks.join(", ")}`);
  for (const x of s.long_silences.items) out.set(`s${x.bar}`, `bar ${x.bar}: nothing plays for ${x.seconds} s from beat ${x.from_beat}`);
  for (const x of s.quiet_staccato.items) out.set(`q${plain(x.track)}`, `bars ${x.bars}: short staccato, about ${x.db_quieter} dB quieter than plain notes, track ${x.track}`);
  for (const x of s.past_length.items) out.set(`p${plain(x.track)}${x.start_beat}-${x.end_beat}`, `bar ${x.bar}: the note ends at beat ${x.end_beat}, after the end of the piece, track ${x.track}`);
  for (const x of s.bar_tag_mismatches.items) out.set(`b${plain(x.track)}${x.start_beat}${x.bar_tag}`, `note ${x.note_index}: its bar tag says ${JSON.stringify(x.bar_tag)}, but it starts in bar ${x.actual_bar}, track ${x.track}`);
  return out;
}

// ---------------------------------------------------------------------------
// the file and its history
// ---------------------------------------------------------------------------

const KEEP_VERSIONS = 50;
const KEEP_BYTES = 30e6; // of text, in one history
const KEEP_DAYS = 90;

/** Versions of one file, oldest first; `at` is the one the file had when we last wrote it. */
interface History {
  path: string;
  at: number;
  versions: string[];
}

/** next to the kept notes, but on even if those are off: undo is a promise, not a speed-up */
const historyDir = () => join(cacheSetting().dir, "history");
const EXT = ".json.gz";
const historyFile = (path: string) => join(historyDir(), createHash("sha256").update(path).digest("hex").slice(0, 32) + EXT);

const sleep = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const code = (e: unknown) => (e as NodeJS.ErrnoException).code ?? "";

/** The file's history, up to date with the text it has now. `outside`: it was changed by something else since our last edit. */
function readHistory(path: string, text: string): History & { outside: boolean } {
  try {
    const old = JSON.parse(gunzipSync(readFileSync(historyFile(path))).toString("utf8")) as History;
    if (old.path === path && Array.isArray(old.versions) && typeof old.versions[old.at] === "string") {
      const h = { path, at: old.at, versions: old.versions };
      if (h.versions[h.at] === text) return { ...h, outside: false };
      // a version next to it: an edit that was interrupted before it reached the file
      for (const k of [h.at - 1, h.at + 1]) if (h.versions[k] === text) return { ...h, at: k, outside: false };
      push(h, text);
      return { ...h, outside: true };
    }
  } catch {
    // no history yet
  }
  return { path, at: 0, versions: [text], outside: false };
}
function push(h: History, text: string) {
  h.versions.length = h.at + 1;
  h.versions.push(text);
  let size = h.versions.reduce((a, v) => a + v.length, 0);
  while (h.versions.length > 2 && (h.versions.length > KEEP_VERSIONS || size > KEEP_BYTES)) size -= h.versions.shift()!.length;
  h.at = h.versions.length - 1;
}
function writeAtomic(path: string, data: string | Buffer, mode?: number) {
  const tmp = join(dirname(path), `.oscilla-${process.pid}-${Date.now().toString(36)}.tmp`);
  try {
    writeFileSync(tmp, data);
    if (mode !== undefined) chmodSync(tmp, mode);
    for (let tries = 0; ; tries++) {
      try {
        renameSync(tmp, path);
        break;
      } catch (e) {
        // Windows: another program (a virus scanner, an editor) has the file open for a moment
        if (tries >= 10 || !["EPERM", "EBUSY", "EACCES"].includes(code(e)) || process.platform !== "win32") throw e;
        sleep(50);
      }
    }
  } catch (e) {
    rmSync(tmp, { force: true });
    throw e;
  }
}
/** Returns how to take it back, or null if the history can't be kept (e.g. a read-only system). */
function saveHistory({ path, at, versions }: History): (() => void) | null {
  const file = historyFile(path);
  try {
    mkdirSync(historyDir(), { recursive: true });
    let old: Buffer | null = null;
    try {
      old = readFileSync(file);
    } catch {
      // the first one
    }
    writeAtomic(file, gzipSync(JSON.stringify({ path, at, versions } satisfies History)));
    return () => (old ? writeAtomic(file, old) : rmSync(file, { force: true }));
  } catch {
    return null;
  }
}
function dropOldHistories() {
  try {
    const dir = historyDir();
    for (const f of readdirSync(dir)) {
      if (!/^[0-9a-f]{32}\.json\.gz$/.test(f)) continue;
      if (Date.now() - statSync(join(dir, f)).mtimeMs > KEEP_DAYS * 864e5) rmSync(join(dir, f), { force: true });
    }
  } catch {
    // next time
  }
}

const LOCK_WAIT_MS = 10_000;
const LOCK_STALE_MS = 30_000; // an edit takes well under a second: left by a process that was stopped
/** One edit of a file at a time, across processes. */
function locked<T>(path: string, run: () => T): T {
  const lock = historyFile(path).replace(EXT, ".lock");
  let mine = false;
  const until = Date.now() + LOCK_WAIT_MS;
  while (!mine) {
    try {
      mkdirSync(historyDir(), { recursive: true });
      writeFileSync(lock, String(process.pid), { flag: "wx" });
      mine = true;
    } catch (e) {
      // (Windows answers EPERM while the other process is removing its lock)
      if (code(e) !== "EEXIST" && !(process.platform === "win32" && code(e) === "EPERM" && Date.now() < until)) break; // no place for a lock: go on without
      try {
        if (Date.now() - statSync(lock).mtimeMs > LOCK_STALE_MS) rmSync(lock, { force: true });
      } catch {
        continue; // just released
      }
      if (Date.now() > until) throw new Error(`${path} is being edited by another process. Nothing was changed: try again.`);
      sleep(15);
    }
  }
  try {
    return run();
  } finally {
    if (mine) rmSync(lock, { force: true });
  }
}

/** UTF-8 only: other bytes would be lost on writing. The mark some Windows programs put in front is kept. */
function readText(path: string): string {
  let bytes: Buffer;
  try {
    bytes = readFileSync(path);
  } catch (e) {
    if (code(e) === "ENOENT") throw new Error(`There is no file ${path}. To start a new score there, pass it as \`score\`.`);
    if (code(e) === "EISDIR") throw new Error(`${path} is a folder, not a score file.`);
    throw e;
  }
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new Error(`${path} is not UTF-8 text. Save it as UTF-8 first.`);
  }
}
const BOM = "\uFEFF";
const parseText = (path: string, text: string): unknown => {
  try {
    return JSON.parse(text.startsWith(BOM) ? text.slice(1) : text);
  } catch (e) {
    throw new Error(`${path} is not valid JSON: ${(e as Error).message}`);
  }
};
const layout = (score: unknown, like: string) => (like.startsWith(BOM) ? BOM + formatScore(score, like.slice(1)) : formatScore(score, like));

/** The edit_score tool and `oscilla edit`: edit, undo, redo or list notes of a score file. */
export function editScoreFile(request: EditRequest) {
  const parsed = EditRequestSchema.safeParse(request);
  if (!parsed.success) throw new Error(`${problems(parsed.error)} Nothing was changed.`);
  const req = parsed.data;
  if ([req.edits, req.undo, req.redo].filter((x) => x !== undefined).length > 1) throw new Error("Give only one of edits, undo and redo.");
  let path = resolve(req.score_path);
  if (req.score) {
    if (req.undo || req.redo) throw new Error("A new score has nothing to undo.");
    if (req.dry_run) throw new Error("dry_run works on a score that is already saved.");
    if (existsSync(path)) throw new Error(`${path} already exists: leave \`score\` out to edit it, or choose another score_path.`);
    parseScore(req.score);
  } else {
    readText(path); // says what is wrong with the path
    path = realpathSync.native(path); // one name per file: links, and upper/lower case where the system ignores it
  }
  const saves = !!req.score || ((req.edits || req.undo || req.redo) && !req.dry_run);
  return saves ? locked(path, () => work(req, path)) : work(req, path);
}

/** Everything that can fail comes before the file is written. */
function work(req: z.output<typeof EditRequestSchema>, path: string) {
  const text = req.score ? formatScore(req.score) : readText(path);
  const before = parseText(path, text);
  const h = req.score ? { path, at: 0, versions: [text], outside: false } : readHistory(path, text);
  let after = before;
  let result: { changes: string[]; remarks: string[] } | undefined;
  let next: string | undefined;

  if (req.edits) {
    const r = editScore(before, req.edits);
    after = r.score;
    result = r;
    if (JSON.stringify(after) !== JSON.stringify(before)) {
      next = layout(after, text);
      push(h, next);
    }
  } else if (req.undo || req.redo) {
    const to = h.at - (req.undo ?? 0) + (req.redo ?? 0);
    if (to < 0) throw new Error(h.at ? `Only ${h.at} earlier version(s) are kept.` : "There is nothing to undo: no earlier version of this file is kept.");
    if (to >= h.versions.length) throw new Error(h.at < h.versions.length - 1 ? `Only ${h.versions.length - 1 - h.at} later version(s) are kept.` : "There is nothing to redo.");
    h.at = to;
    next = h.versions[to];
    after = parseText(path, next);
  }

  const idle = !req.edits && !req.undo && !req.redo && !req.show;
  if (idle || req.show || !isScoreLike(after)) parseScore(after);
  const ed = new Editor(after as Json);
  let fresh: string[] = [];
  if (next !== undefined && req.edits) {
    let old = new Map<string, string>();
    try {
      old = suspects(before);
    } catch {
      // the score was not valid before: every suspect is news
    }
    fresh = [...suspects(after)].filter(([k]) => !old.has(k)).map(([, v]) => v);
  }
  const cap = (list: string[], max: number) => (list.length > max ? [...list.slice(0, max), `… ${list.length - max} more`] : list);
  const shown = req.show ? { notes: ed.show(req.show) } : {};
  const overview = idle ? { bars: checkScore(after).bars, tracks: ed.tracks.map((t, i) => `${i} "${ed.name(i)}" (${t.instrument}): ${t.notes.length} notes${t.repeat ? `, repeated ${t.repeat.times}×` : ""}`) } : {};

  const save = !!req.score || (next !== undefined && !req.dry_run);
  let kept = true;
  if (save) {
    if (!req.score) {
      try {
        accessSync(path, constants.W_OK);
      } catch {
        throw new Error(`${path} is read-only. Nothing was changed.`);
      }
    }
    const undoHistory = saveHistory(h);
    kept = !!undoHistory;
    try {
      if (req.score) {
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, next ?? text, { flag: "wx" });
      } else {
        if (readText(path) !== text) throw new Error(`${path} was changed by another program just now. Nothing was changed here: try again.`);
        writeAtomic(path, next!, statSync(path).mode);
      }
    } catch (e) {
      undoHistory?.();
      throw e;
    }
    dropOldHistories();
  }

  return {
    score_path: path,
    saved: save,
    ...(req.undo || req.redo ? { version: `${h.at + 1} of ${h.versions.length}` } : {}),
    ...(h.outside && req.undo ? { remarks: [`The file had been changed outside this tool. That state is kept as the latest version: redo ${req.undo} brings it back.`] } : {}),
    ...(result ? { changed: result.changes.length, changes: next === undefined ? ["Nothing: the score already is like that."] : cap(result.changes, MAX_CHANGES) } : {}),
    ...(result?.remarks.length ? { remarks: result.remarks } : {}),
    ...(next !== undefined && req.edits ? { new_suspects: fresh.length ? cap(fresh, MAX_SUSPECTS) : "none" } : {}),
    ...(save ? { can_undo: kept ? h.at : "no: the history could not be saved", can_redo: kept ? h.versions.length - 1 - h.at : 0 } : {}),
    ...shown,
    ...overview,
  };
}

const isScoreLike = (s: any) => Array.isArray(s?.tracks) && s.tracks.every((t: any) => Array.isArray(t?.notes));
