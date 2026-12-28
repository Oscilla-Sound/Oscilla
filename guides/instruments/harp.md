# harp — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Concert (pedal) harp, plucked with the fingers. Range C2–C7. Style `model` is a physical plucked string: strings ring on after the written value unless you `choke` them.

## Scale
- The pedal harp has one pedal per letter name (C, D, E…), so at any moment the strings are tuned to one 7-note scale. Usually stay diatonic within a phrase; exception: a single chromatic note (one pedal change) between phrases or on a slow note.
- Chromatic lines and quick key changes, a half step up especially, are awkward for a real harpist. Use them rarely, not as the main line.

## Phrase
- The harp's core idioms: arpeggios, broken chords, rolled chords, glissandi. Long melodies work best in the middle and upper register with a light accompaniment.
- Notes ring: write durations long (1–4 beats) and let them overlap. Short written notes still decay naturally. At a chord change, `choke` the notes that don't belong to the new chord: a C3 stays loud for about 1.4 s, a C5 for 0.7 s.
- Roll a chord from low to high by starting each note about 0.08–0.1 beat after the one below.
- Two tracks ("right hand", "left hand") keep the parts easy to read. One hand plays up to 4 notes within about an octave and a fourth.

## Register
| Range | Sound | Use |
|---|---|---|
| C2–B2 | deep, long ring | single bass notes, root + fifth, slow |
| C3–B4 | warm, full | broken chords, inner voices |
| C5–C7 | clear, bell-like | melody, fast arpeggios, the top of glissandi |

Fast figures and repeated chords in the low register blur; keep the left hand slow and sparse.

## Techniques
| Technique | Use for | JSON |
|---|---|---|
| glissando | a sweep into a new section or a climax | scale notes, each `start_beat` ~50 ms later, long `duration_beats`, velocity ≤ 0.65 (a real gliss can't go above forte) |
| rolled chord | soft, open chords | notes 0.08–0.1 beat apart, low → high |
| harmonics | still, bell-like tones, soft | `"articulation": "harmonics"`: sounds an **octave above** the written pitch |
| choke | a dry, damped stop | `"articulation": "choke"` (damped at the written end) |
| tremolo | shimmering repeated notes | `"articulation": "tremolo"` |

The harp cannot slide or bend: no `pitch_bend`. Join notes with `legato` (a softer pluck) if needed. `glide_beats` plays a **glissando**: fast re-struck white-key steps (14–24 per second, a little softer) from the previous note to this one, then this note is struck at the end of the glide time (`"glide_beats": 0.5` = the sweep takes up to half a beat and the note sounds half a beat late). The steps are the white keys (C major pedal setting): Oscilla has no key setting, so in other keys write the glissando as notes.

## Partners
- Over strings or a pad, keep the harp an octave away from the pad's chords.
- With a flute or voice melody, the harp plays broken chords under it, in octaves 3–4.

## Avoid
- Glissandi in every phrase: one per section keeps its effect.
- Loud glissandi: keep them at `mf` or below.
- Busy low notes or repeated low chords.
- Long chromatic passages.

## When the rules change
Measured in Oscilla: one 0.5 s note, velocity 0.7, `reverb` 0, `humanize` 0; time from the onset until the level is 20 / 40 dB below its peak.
- **Ring.** `model`, plain note: C3 stays within 20 dB for 2.3 s, C5 for 1.1 s, whatever the written length. `choke` stops it at the written end (−40 dB about 0.05 s later). `staccato` damps at 45% of the written length. `harmonics` die sooner (C5: 0.4 s to −20 dB).
- **Fast passages.** Notes per second × ring time = how many notes ring at once. A fast arpeggio on one chord can ring freely (it is one harmony). A fast stepwise run (about 6+ notes per second) in `model` usually needs `choke` with each note's duration equal to its spacing, or stays in C5 and above; in C3 keep to about 1–2 notes per second.
- **Harp as melody.** Works in C4–C6 over a thin accompaniment: give the melody notes their full length, `accent` the peaks lightly, and `choke` a melody note that would ring into a clashing next harmony (general guidance).
- **Rhythmic, dry harp.** Repeated `choke` or `staccato` notes give a dry, plucked ostinato in place of the usual ringing texture.
- **`retro`.** Shorter by itself (C3 1.0 s, C5 0.4 s to −20 dB); `choke` and `staccato` change nothing there, so fast runs blur less but cannot be damped. Harmonics also sound as normal notes.
- **`chip`.** Notes end at their written length (C3: −40 dB at 0.49 s for a 0.5 s note): write the ring into the durations.
- **Low register.** Busy figures below C3 usually blur; exception: a single repeated low note or root–fifth pedal point at a slow tempo, or `choke`d low notes for a dry, percussive bass.

## Sources
- https://www.berklee.edu/berklee-today/fall-2004/writing-for-harp
- https://timbreandorchestration.org/isfee/extreme-orchestration/harp/scoring

## Example (4 bars, D major, 80 bpm)
An up-and-back arpeggio over a low D and A, a short melody over G, a D-major glissando from D4 to D6 over A, and a rolled final chord with an A harmonic (sounding A5) on top.

```json
{
 "bpm": 80,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.35,
 "length_beats": 18,
 "tracks": [
  {
   "name": "harp right hand",
   "instrument": "harp",
   "volume": 0.85,
   "notes": [
    {"bar": 1, "pitch": "A3", "start_beat": 0, "duration_beats": 1.5, "velocity": 0.5, "//": "broken chord up and back in the middle register"},
    {"bar": 1, "pitch": "D4", "start_beat": 0.5, "duration_beats": 1.5, "velocity": 0.5},
    {"bar": 1, "pitch": "F#4", "start_beat": 1, "duration_beats": 1.5, "velocity": 0.5},
    {"bar": 1, "pitch": "A4", "start_beat": 1.5, "duration_beats": 1.5, "velocity": 0.5},
    {"bar": 1, "pitch": "D5", "start_beat": 2, "duration_beats": 1.5, "velocity": 0.62},
    {"bar": 1, "pitch": "A4", "start_beat": 2.5, "duration_beats": 1.5, "velocity": 0.5},
    {"bar": 1, "pitch": "F#4", "start_beat": 3, "duration_beats": 1.5, "velocity": 0.5},
    {"bar": 1, "pitch": "D4", "start_beat": 3.5, "duration_beats": 1.5, "velocity": 0.5},
    {"bar": 2, "pitch": "B4", "start_beat": 4, "duration_beats": 1, "velocity": 0.6},
    {"bar": 2, "pitch": "A4", "start_beat": 5, "duration_beats": 0.5, "velocity": 0.52},
    {"bar": 2, "pitch": "G4", "start_beat": 5.5, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 2, "pitch": "D5", "start_beat": 6, "duration_beats": 2, "velocity": 0.62},
    {"bar": 3, "pitch": "D4", "start_beat": 10, "duration_beats": 2, "velocity": 0.45, "//": "glissando: D major scale, one string every ~50 ms, not above mf"},
    {"bar": 3, "pitch": "E4", "start_beat": 10.067, "duration_beats": 2, "velocity": 0.462},
    {"bar": 3, "pitch": "F#4", "start_beat": 10.133, "duration_beats": 2, "velocity": 0.474},
    {"bar": 3, "pitch": "G4", "start_beat": 10.2, "duration_beats": 2, "velocity": 0.486},
    {"bar": 3, "pitch": "A4", "start_beat": 10.267, "duration_beats": 2, "velocity": 0.498},
    {"bar": 3, "pitch": "B4", "start_beat": 10.334, "duration_beats": 2, "velocity": 0.51},
    {"bar": 3, "pitch": "C#5", "start_beat": 10.4, "duration_beats": 2, "velocity": 0.522},
    {"bar": 3, "pitch": "D5", "start_beat": 10.467, "duration_beats": 2, "velocity": 0.534},
    {"bar": 3, "pitch": "E5", "start_beat": 10.534, "duration_beats": 2, "velocity": 0.546},
    {"bar": 3, "pitch": "F#5", "start_beat": 10.6, "duration_beats": 2, "velocity": 0.558},
    {"bar": 3, "pitch": "G5", "start_beat": 10.667, "duration_beats": 2, "velocity": 0.57},
    {"bar": 3, "pitch": "A5", "start_beat": 10.734, "duration_beats": 2, "velocity": 0.582},
    {"bar": 3, "pitch": "B5", "start_beat": 10.8, "duration_beats": 2, "velocity": 0.594},
    {"bar": 3, "pitch": "C#6", "start_beat": 10.867, "duration_beats": 2, "velocity": 0.606},
    {"bar": 3, "pitch": "D6", "start_beat": 10.934, "duration_beats": 2, "velocity": 0.618},
    {"bar": 4, "pitch": "D3", "start_beat": 12, "duration_beats": 4, "velocity": 0.45, "//": "rolled chord, low to high"},
    {"bar": 4, "pitch": "A3", "start_beat": 12.08, "duration_beats": 4, "velocity": 0.48},
    {"bar": 4, "pitch": "D4", "start_beat": 12.16, "duration_beats": 4, "velocity": 0.51},
    {"bar": 4, "pitch": "F#4", "start_beat": 12.24, "duration_beats": 4, "velocity": 0.54},
    {"bar": 4, "pitch": "A4", "start_beat": 13, "duration_beats": 3, "velocity": 0.5, "articulation": "harmonics", "//": "harmonic: sounds an octave higher (A5)"}
   ]
  },
  {
   "name": "harp left hand",
   "instrument": "harp",
   "volume": 0.75,
   "notes": [
    {"bar": 1, "pitch": "D2", "start_beat": 0, "duration_beats": 4, "velocity": 0.6, "//": "low strings: few notes, let them ring"},
    {"bar": 1, "pitch": "A2", "start_beat": 0.1, "duration_beats": 3.9, "velocity": 0.5},
    {"bar": 2, "pitch": "G2", "start_beat": 4, "duration_beats": 4, "velocity": 0.58},
    {"bar": 2, "pitch": "D3", "start_beat": 4.1, "duration_beats": 3.9, "velocity": 0.48},
    {"bar": 3, "pitch": "A2", "start_beat": 8, "duration_beats": 4, "velocity": 0.58},
    {"bar": 3, "pitch": "E3", "start_beat": 8.1, "duration_beats": 3.9, "velocity": 0.48},
    {"bar": 4, "pitch": "D2", "start_beat": 12, "duration_beats": 4, "velocity": 0.55}
   ]
  }
 ]
}
```
