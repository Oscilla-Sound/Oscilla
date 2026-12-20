/**
 * Pitch name parsing. Scientific pitch notation: C4 = MIDI 60 = middle C, A4 = 440 Hz.
 * Accepts sharps (#, ♯) and flats (b, ♭), e.g. "F#5", "Bb3", "Eb4". "R" = rest.
 * A plain number is treated as a MIDI note number.
 */

const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export const PITCH_RE = /^([A-Ga-g])(#|♯|b|♭|##|bb)?(-?\d)$/;

export function isRest(p: string | number): boolean {
  return typeof p === "string" && /^(r|rest|-)$/i.test(p.trim());
}

/** Returns MIDI number, or null for a rest. Throws on invalid input. */
export function parsePitch(p: string | number): number | null {
  if (typeof p === "number") {
    if (!Number.isFinite(p) || p < 0 || p > 127) throw new Error(`MIDI pitch out of range: ${p}`);
    return p;
  }
  const s = p.trim();
  if (isRest(s)) return null;
  if (/^\d+$/.test(s)) return parsePitch(Number(s));
  const m = PITCH_RE.exec(s);
  if (!m) throw new Error(`Invalid pitch "${p}". Use names like "C4", "F#5", "Bb3", or "R" for a rest.`);
  const step = STEP[m[1].toUpperCase()];
  const acc = m[2] ?? "";
  const alter = acc === "#" || acc === "♯" ? 1 : acc === "##" ? 2 : acc === "b" || acc === "♭" ? -1 : acc === "bb" ? -2 : 0;
  const octave = Number(m[3]);
  const midi = (octave + 1) * 12 + step + alter;
  if (midi < 0 || midi > 127) throw new Error(`Pitch "${p}" is outside MIDI range`);
  return midi;
}

export function midiToName(midi: number): string {
  const m = Math.round(midi);
  return `${NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
}
