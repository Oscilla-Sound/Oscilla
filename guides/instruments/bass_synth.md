# bass_synth — how to play it

General writing guidance for Oscilla's `retro` and `chip` styles (it also plays in `model`). Copy the ideas, not the notes.

Range E1–G3, best A1–A2. `retro`: a triangle plus a square an octave down through a punchy lowpass; harder notes open the filter for a brighter pluck. `chip`: a stepped 8-bit triangle wave. `model`: a saw/square with a sub sine through a resonant filter, harder = brighter.

## Role
- The bass line of every synth piece. One note at a time.
- Usually play the chord root on the strong beats, with the kick.
- Thirds: avoid a third stacked on the root below C3. That covers a chord in the bass, and the bass under another low part a third away; both turn to mud. A bass *line* on the third is normal: a first-inversion chord (third in the bass) smooths the line, and the third works as a passing note between roots.

## Pattern
- Start from the roots, then add movement without changing the harmony:
  - octave jumps (root, then the root an octave up),
  - the fifth, or a short run of chord tones,
  - a passing note that steps into the next bar's root.
- Repeated eighths with an offbeat note or two give drive; long notes give calm.
- Change the pattern between sections (long notes in one, short plucks in the next), not every bar.

## Changing notes
- Synths slide: `glide_beats` 0.25 on a long note you approach from a step or two away. Keep fast fills without glides; they smear.
- `staccato` for short, punchy offbeats; default length (about 90% of the slot) for the rest.

## Register
| Range | Sound | Use |
|---|---|---|
| E1–G1 | heavy, little pitch | sparing; roots only |
| A1–A2 | full, clear | most bass lines |
| B2–G3 | lighter, more tone | octave jumps, fills; in `chip` it nears the melody |

## Techniques
| Idea | JSON |
|---|---|
| downbeat root | `"velocity": 0.9`, others 0.7–0.75 |
| octave jump | root then root + 12 on the offbeat, `duration_beats` 0.45 |
| ghost / dead note | `"articulation": "staccato"`, `"velocity"` ~0.6 |
| slide into a root | `"glide_beats": 0.25` on the target note |
| scoop | `"pitch_bend": [{"t":0,"cents":-200},{"t":0.25,"cents":0}]` |

## Partners
- `drum_kit`: kick and bass roots together on the downbeat.
- Pads and keys sit an octave or more above (octave 3–4); leave octave 1–2 to the bass.

## Avoid
- Stacked thirds or full chords below C3. A single line note on the third is fine.
- Glides on every note.
- Usually: a busy bass under a busy melody, so one of them should rest. Exception: in a unison riff, bass and melody play the same figure on purpose (general guidance).

## When the rules change
Measured with `renderMusicToFile`, reverb 0, 5 ms RMS envelope, one A2 per style. Range levels compare held notes at the same `volume`.
- **The envelope never limits speed.** `retro` and `model` reach full level within 4 ms. `chip` reaches −6 dB within 5 ms too (its 60 Hz steps start with the note). The release falls 20 dB in 30 ms (`retro`), 34 ms (`model`) and 45 ms (`chip`). Sixteenths at 160 bpm (94 ms) stay separate.
- **Short notes are mostly pluck.** In `retro`, velocity opens the filter from 400 Hz up to about 1.4 kHz and it closes with a 45 ms time constant (design value). Fast staccato lines therefore sound bright and plucky, and long notes dark. `chip` is a stepped triangle: velocity changes only the level, never the brightness.
- **The low end in `chip`.** The NES output high-pass makes A1 about 7 dB quieter than A2 (in `model` about 2 dB). In `chip`, keep the bass on A2 or above, or accept a thin bottom.
- **As a lead or hook.** It renders up to C4 without a warning (the range check allows G3 plus 5 semitones) and warns above that. The level stays within about 1.5 dB from A2 to C5. `retro` adds a square an octave below and a low filter, so it stays dark. A bass riff or hook in A2–C4 suits synthwave or funk-style tracks. Melodies above C4 belong to `lead_8bit` or `synth_brass`. In a hook, any chord tone can start a figure, but let the kick or another part still mark the downbeat (general guidance).
- **A pedal point is an exception to "play the root".** A held or repeated tonic or dominant under changing chords is a standard device for tension or calm (general guidance).
- **Genre.** Chiptune basses (`chip`) often move in octave jumps and quick arpeggio-like figures. Synthwave drives with steady eighths on the root. Ambient and pad-led pieces use long roots, or leave the bass out (general guidance).

## Sources
- https://www.attackmagazine.com/technique/passing-notes/5-tips-to-improve-your-synth-basslines/
- https://www.musicradar.com/how-to/write-bassline-root-notes
- https://www.gearnews.com/how-to-write-a-synth-bassline/
- https://en.wikipedia.org/wiki/Inversion_(music) (first inversion: the third in the bass)

## Example (4 bars, D minor, 112 bpm, `retro`, loop)
Dm–Bb–C–Dm. Roots on the beat, octave jumps on the offbeat, a passing note into each bar, a slide into the last D and a leading tone back to the loop start.

```json
{
 "bpm": 112,
 "time_signature": "4/4",
 "style": "retro",
 "reverb": 0.15,
 "loop": true,
 "length_beats": 16,
 "tracks": [
  {
   "name": "bass",
   "instrument": "bass_synth",
   "volume": 0.8,
   "pan": 0,
   "notes": [
    {"bar": 1, "pitch": "D2", "start_beat": 0, "duration_beats": 0.9, "velocity": 0.9, "//": "root on the downbeat, with the kick"},
    {"bar": 1, "pitch": "D2", "start_beat": 1, "duration_beats": 0.45, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 1, "pitch": "D3", "start_beat": 1.5, "duration_beats": 0.45, "velocity": 0.75, "//": "octave jump: movement, same harmony"},
    {"bar": 1, "pitch": "D2", "start_beat": 2, "duration_beats": 0.9, "velocity": 0.85},
    {"bar": 1, "pitch": "A2", "start_beat": 3, "duration_beats": 0.45, "velocity": 0.7},
    {"bar": 1, "pitch": "C3", "start_beat": 3.5, "duration_beats": 0.45, "velocity": 0.7, "//": "passing note toward the next root"},
    {"bar": 2, "pitch": "Bb1", "start_beat": 4, "duration_beats": 0.9, "velocity": 0.9},
    {"bar": 2, "pitch": "Bb1", "start_beat": 5, "duration_beats": 0.45, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 2, "pitch": "Bb2", "start_beat": 5.5, "duration_beats": 0.45, "velocity": 0.75},
    {"bar": 2, "pitch": "F2", "start_beat": 6, "duration_beats": 1.5, "velocity": 0.8},
    {"bar": 2, "pitch": "Bb1", "start_beat": 7.5, "duration_beats": 0.45, "velocity": 0.7},
    {"bar": 3, "pitch": "C2", "start_beat": 8, "duration_beats": 0.9, "velocity": 0.9},
    {"bar": 3, "pitch": "C2", "start_beat": 9, "duration_beats": 0.45, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 3, "pitch": "C3", "start_beat": 9.5, "duration_beats": 0.45, "velocity": 0.75},
    {"bar": 3, "pitch": "G2", "start_beat": 10, "duration_beats": 0.9, "velocity": 0.8},
    {"bar": 3, "pitch": "C2", "start_beat": 11, "duration_beats": 0.45, "velocity": 0.7},
    {"bar": 3, "pitch": "E2", "start_beat": 11.5, "duration_beats": 0.45, "velocity": 0.75},
    {"bar": 4, "pitch": "D2", "start_beat": 12, "duration_beats": 2, "velocity": 0.9, "glide_beats": 0.25, "//": "slide up from E2 into the home root"},
    {"bar": 4, "pitch": "A1", "start_beat": 14.5, "duration_beats": 0.45, "velocity": 0.7},
    {"bar": 4, "pitch": "C2", "start_beat": 15, "duration_beats": 0.45, "velocity": 0.7},
    {"bar": 4, "pitch": "C#2", "start_beat": 15.5, "duration_beats": 0.45, "velocity": 0.75, "//": "leading tone back to D at the loop"}
   ]
  },
  {
   "name": "drums",
   "instrument": "drum_kit",
   "volume": 0.65,
   "repeat": {"times": 4, "every_beats": 4},
   "notes": [
    {"pitch": "C2", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.9, "bar": 1},
    {"pitch": "D2", "start_beat": 1, "duration_beats": 0.5, "velocity": 0.85, "bar": 1},
    {"pitch": "C2", "start_beat": 2, "duration_beats": 0.5, "velocity": 0.85, "bar": 1},
    {"pitch": "D2", "start_beat": 3, "duration_beats": 0.5, "velocity": 0.85, "bar": 1},
    {"pitch": "F#2", "start_beat": 0.5, "duration_beats": 0.25, "velocity": 0.45, "bar": 1},
    {"pitch": "F#2", "start_beat": 1.5, "duration_beats": 0.25, "velocity": 0.45, "bar": 1},
    {"pitch": "F#2", "start_beat": 2.5, "duration_beats": 0.25, "velocity": 0.45, "bar": 1},
    {"pitch": "F#2", "start_beat": 3.5, "duration_beats": 0.25, "velocity": 0.45, "bar": 1}
   ]
  }
 ]
}
```
