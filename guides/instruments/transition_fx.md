# transition_fx — how to play it

General writing guidance for Oscilla. The sound is the same in `retro` and `model`; `chip` has an 8-bit version.

Notes are gestures: `C2` noise riser, `D2` synth riser (climbs two octaves, chopped faster and faster), `E2` reverse cymbal, `F2` downlifter (falling noise), `G2` impact, `A2` sub drop.

## Role
- Joins sections: a riser says something is coming, an impact says it is here, a downlifter lets go.

## Playing
- **The note's length is the gesture's length.** Risers and the reverse cymbal peak at the very end of their note and stop dead: end them on the downbeat of the new section. The impact rings 3 s whatever its length.
- **Build-up**: noise riser over 4–8 bars, synth riser over the last 2, reverse cymbal over the last bar.
- **A gap**: end the riser one beat early and leave that beat silent; the drop hits harder.
- **Landing**: impact and crash on the downbeat, a downlifter over the next 1–2 bars.
- The synth riser has no key, so it fits any.

## Avoid
- A riser with nothing after it.
- An impact every few bars: it stops meaning anything.
- Risers louder than the drop: `volume` 0.5–0.65.

## Example (4 bars, 128 bpm: build and landing)

```json
{
 "bpm": 128,
 "time_signature": "4/4",
 "style": "retro",
 "reverb": 0.2,
 "loop": false,
 "length_beats": 16,
 "tracks": [
  {"name": "fx", "instrument": "transition_fx", "volume": 0.6, "notes": [
    {"bar": 1, "pitch": "C2", "start_beat": 0, "duration_beats": 7, "velocity": 0.9},
    {"bar": 2, "pitch": "D2", "start_beat": 4, "duration_beats": 3, "velocity": 0.7},
    {"bar": 3, "pitch": "G2", "start_beat": 8, "duration_beats": 1, "velocity": 0.9},
    {"bar": 3, "pitch": "F2", "start_beat": 8, "duration_beats": 6, "velocity": 0.7}
  ]},
  {"name": "drums", "instrument": "drum_machine", "volume": 0.75, "notes": [
    {"bar": 1, "pitch": "D2", "start_beat": 0.0, "duration_beats": 0.3, "velocity": 0.45},
    {"bar": 1, "pitch": "D2", "start_beat": 0.5, "duration_beats": 0.3, "velocity": 0.48},
    {"bar": 1, "pitch": "D2", "start_beat": 1.0, "duration_beats": 0.3, "velocity": 0.51},
    {"bar": 1, "pitch": "D2", "start_beat": 1.5, "duration_beats": 0.3, "velocity": 0.54},
    {"bar": 1, "pitch": "D2", "start_beat": 2.0, "duration_beats": 0.3, "velocity": 0.5700000000000001},
    {"bar": 1, "pitch": "D2", "start_beat": 2.5, "duration_beats": 0.3, "velocity": 0.6},
    {"bar": 1, "pitch": "D2", "start_beat": 3.0, "duration_beats": 0.3, "velocity": 0.63},
    {"bar": 1, "pitch": "D2", "start_beat": 3.5, "duration_beats": 0.3, "velocity": 0.66},
    {"bar": 2, "pitch": "D2", "start_beat": 4.0, "duration_beats": 0.3, "velocity": 0.69},
    {"bar": 2, "pitch": "D2", "start_beat": 4.5, "duration_beats": 0.3, "velocity": 0.72},
    {"bar": 2, "pitch": "D2", "start_beat": 5.0, "duration_beats": 0.3, "velocity": 0.75},
    {"bar": 2, "pitch": "D2", "start_beat": 5.5, "duration_beats": 0.3, "velocity": 0.78},
    {"bar": 2, "pitch": "D2", "start_beat": 6.0, "duration_beats": 0.3, "velocity": 0.81},
    {"bar": 2, "pitch": "D2", "start_beat": 6.5, "duration_beats": 0.3, "velocity": 0.8400000000000001},
    {"bar": 3, "pitch": "C#3", "start_beat": 8, "duration_beats": 2, "velocity": 0.8},
    {"bar": 3, "pitch": "C2", "start_beat": 8, "duration_beats": 0.5, "velocity": 0.9},
    {"bar": 3, "pitch": "C2", "start_beat": 9, "duration_beats": 0.5, "velocity": 0.9},
    {"bar": 3, "pitch": "C2", "start_beat": 10, "duration_beats": 0.5, "velocity": 0.9},
    {"bar": 3, "pitch": "C2", "start_beat": 11, "duration_beats": 0.5, "velocity": 0.9},
    {"bar": 4, "pitch": "C2", "start_beat": 12, "duration_beats": 0.5, "velocity": 0.9},
    {"bar": 4, "pitch": "C2", "start_beat": 13, "duration_beats": 0.5, "velocity": 0.9},
    {"bar": 4, "pitch": "C2", "start_beat": 14, "duration_beats": 0.5, "velocity": 0.9},
    {"bar": 4, "pitch": "C2", "start_beat": 15, "duration_beats": 0.5, "velocity": 0.9}
  ]},
  {"name": "chords", "instrument": "supersaw", "volume": 0.6, "notes": [
    {"bar": 3, "pitch": ["A3", "C4", "E4"], "start_beat": 8, "duration_beats": 1.5, "velocity": 0.85},
    {"bar": 3, "pitch": ["A3", "C4", "E4"], "start_beat": 10, "duration_beats": 1.5, "velocity": 0.85},
    {"bar": 4, "pitch": ["A3", "C4", "E4"], "start_beat": 12, "duration_beats": 1.5, "velocity": 0.85},
    {"bar": 4, "pitch": ["A3", "C4", "E4"], "start_beat": 14, "duration_beats": 1.5, "velocity": 0.85}
  ]}
 ]
}
```
