// Browser entry for the Full Songs & Read-Only Score page: notation + MIDI + WAV export + abcjs.
import abcjs from "abcjs";
import { scoreToMidi } from "../../src/engine/midi.js";
import { partList, scoreToAbc } from "../../src/engine/notation.js";
import { parsePitch } from "../../src/engine/pitch.js";
import { makeImpulseResponse } from "../../src/engine/convolver.js";
import type { Score } from "../../src/schema.js";

export { abcjs, scoreToMidi, scoreToAbc, partList, parsePitch, makeImpulseResponse };

/** Minimal browser-native RIFF/WAVE encoder (16-bit PCM little-endian, no Node Buffer needed). */
export function encodeWavBytes(channels: Float32Array[], sampleRate = 44100): Uint8Array {
  const numChannels = channels.length;
  const numFrames = channels[0].length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      let s = channels[c][i];
      if (!Number.isFinite(s)) s = 0;
      if (s > 1) s = 1;
      else if (s < -1) s = -1;
      view.setInt16(offset, Math.round(s * 32767), true);
      offset += 2;
    }
  }
  return new Uint8Array(buf);
}

const clean = (s: unknown) => (typeof s === "string" ? s.replace(/[<>&"\\]/g, "").slice(0, 120) : undefined);

/** Fill the defaults the schema would (the page never loads the synth engine on the main thread). */
export function normalizeScore(raw: any): Score {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.tracks) || !raw.tracks.length) {
    throw new Error("Not an Oscilla score: it needs a tracks array.");
  }
  const bpm = Number(raw.bpm);
  if (!(bpm >= 20 && bpm <= 400)) throw new Error("Score needs a bpm between 20 and 400.");
  const ts = typeof raw.time_signature === "string" && /^\d{1,2}\/(1|2|4|8|16)$/.test(raw.time_signature) ? raw.time_signature : "4/4";
  return {
    ...raw,
    title: clean(raw.title),
    bpm,
    time_signature: ts,
    tempo_changes: Array.isArray(raw.tempo_changes)
      ? raw.tempo_changes.map((c: any) => ({ beat: +c.beat || 0, bpm: +c.bpm || bpm, ramp: !!c.ramp }))
      : undefined,
    tracks: raw.tracks.map((t: any) => ({
      ...t,
      name: clean(t.name),
      instrument: clean(t.instrument) ?? "piano",
      volume: typeof t.volume === "number" ? t.volume : 0.8,
      pan: typeof t.pan === "number" ? t.pan : 0,
      transpose: Number.isInteger(t.transpose) ? t.transpose : 0,
      notes: (Array.isArray(t.notes) ? t.notes : []).map((n: any) => ({
        ...n,
        start_beat: +n.start_beat || 0,
        duration_beats: +n.duration_beats > 0 ? +n.duration_beats : 1,
        velocity: typeof n.velocity === "number" ? n.velocity : 0.8,
      })),
    })),
  } as Score;
}
