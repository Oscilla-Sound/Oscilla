# synth_pluck — how to play it

General writing guidance for Oscilla. The sound is the same in `retro` and `model`; `chip` has an 8-bit version.

Range C3–C7, best C4–C6. The filter snaps shut after each strike, so a note is a bright tick with a soft body.

## Role
- Arpeggios and broken chords that carry the harmony of a verse.
- A hook in tropical house or future bass.
- A quiet double of the lead, an octave above.

## Settings
Add-ons on the track or on a note, 0..1; 0 is a position of the knob, not "off". They work in `retro` and `model` alike (`chip` ignores them).

| Add-on | What it does |
|---|---|
| `synth.decay` | 0 a tick, 0.4 default, 0.8 rings like a bell |
| `synth.cutoff` | 0 muted and soft, 0.5 default, 1 bright |

## Playing
- Steady eighths or sixteenths; accent one note in four (0.8 against 0.6) so the pattern has a pulse.
- The note stops soon after its written end: write longer notes to let it ring.
- A score `delay` of 0.75 beats fills the gaps.
- Open it up over a verse with the track `filter`, or by raising `synth.decay` from section to section.

## Avoid
- Long held notes as a pad: it dies away. Use `supersaw` with `synth.attack`, or `pad_strings`.
- The same pattern at the same velocity for 16 bars.

## Example (4 bars, A minor, 110 bpm, loop)

```json
{
 "bpm": 110,
 "time_signature": "4/4",
 "style": "retro",
 "reverb": 0.25,
 "loop": true,
 "length_beats": 16,
 "tracks": [
  {"name": "pluck", "instrument": "synth_pluck", "volume": 0.75, "notes": [
    {"bar": 1, "pitch": "A4", "start_beat": 0.0, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 1, "pitch": "E5", "start_beat": 0.5, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 1, "pitch": "C5", "start_beat": 1.0, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 1, "pitch": "A5", "start_beat": 1.5, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 1, "pitch": "E5", "start_beat": 2.0, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 1, "pitch": "C5", "start_beat": 2.5, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 1, "pitch": "A5", "start_beat": 3.0, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 1, "pitch": "E5", "start_beat": 3.5, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 2, "pitch": "F4", "start_beat": 4.0, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 2, "pitch": "C5", "start_beat": 4.5, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 2, "pitch": "A4", "start_beat": 5.0, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 2, "pitch": "F5", "start_beat": 5.5, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 2, "pitch": "C5", "start_beat": 6.0, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 2, "pitch": "A4", "start_beat": 6.5, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 2, "pitch": "F5", "start_beat": 7.0, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 2, "pitch": "C5", "start_beat": 7.5, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 3, "pitch": "G4", "start_beat": 8.0, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 3, "pitch": "E5", "start_beat": 8.5, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 3, "pitch": "C5", "start_beat": 9.0, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 3, "pitch": "G5", "start_beat": 9.5, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 3, "pitch": "E5", "start_beat": 10.0, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 3, "pitch": "C5", "start_beat": 10.5, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 3, "pitch": "G5", "start_beat": 11.0, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 3, "pitch": "E5", "start_beat": 11.5, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 4, "pitch": "G4", "start_beat": 12.0, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 4, "pitch": "D5", "start_beat": 12.5, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 4, "pitch": "B4", "start_beat": 13.0, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 4, "pitch": "G5", "start_beat": 13.5, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 4, "pitch": "D5", "start_beat": 14.0, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 4, "pitch": "B4", "start_beat": 14.5, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 4, "pitch": "G5", "start_beat": 15.0, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 4, "pitch": "D5", "start_beat": 15.5, "duration_beats": 0.5, "velocity": 0.62}
  ]},
  {"name": "bass", "instrument": "bass_808", "volume": 0.7, "addons": {"synth.drive": 0.2}, "notes": [
    {"bar": 1, "pitch": "A1", "start_beat": 0, "duration_beats": 3.5, "velocity": 0.85},
    {"bar": 2, "pitch": "F1", "start_beat": 4, "duration_beats": 3.5, "velocity": 0.85},
    {"bar": 3, "pitch": "C2", "start_beat": 8, "duration_beats": 3.5, "velocity": 0.85},
    {"bar": 4, "pitch": "G1", "start_beat": 12, "duration_beats": 3.5, "velocity": 0.85}
  ]}
 ]
}
```
