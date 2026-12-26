# wobble_bass — how to play it

General writing guidance for Oscilla. The sound is the same in `retro` and `model`; `chip` has an 8-bit version.

Range C1–C3, best E1–A1. Detuned saws and overdrive through a filter that opens and closes in time with the beat, over a clean sub.

## Role
- The lead voice of a dubstep or bass-music drop: here the bass is the melody.
- With `wobble.beats` 0 a reese: a steady, dark, moving bass for drum and bass and tense scenes.

## Settings
Add-ons on the track or on a note, 0..1; 0 is a position of the knob, not "off". They work in `retro` and `model` alike (`chip` ignores them).

| Add-on | What it does |
|---|---|
| `wobble.beats` | length of one wobble in beats: 1 quarter, 0.5 eighth (default), 0.333 triplet, 0.25 sixteenth, 0 none |
| `wobble.depth` | how far it opens and closes; default 0.8 |
| `synth.cutoff` | brightness of the whole sound; default 0.5 |

## Playing
- **Change the speed from note to note**: put `wobble.beats` on the notes. A slow wobble, then triplets, then sixteenths is a phrase.
- Each new note starts a new wobble, open soon after the beat. Notes that touch with `legato` or `glide_beats` stay one voice and the wobble runs on, at the first note's speed.
- Half-time drums (snare on beat 3) at 140 leave it room.
- Answer it: two bars of wobble, then a stab or a gap.

## Avoid
- Another bass or an 808 under it: it has its own sub.
- One speed for the whole drop.
- Busy melodies above it.

## Example (4 bars, F minor, 140 bpm half-time, loop)

```json
{
 "bpm": 140,
 "time_signature": "4/4",
 "style": "retro",
 "reverb": 0.12,
 "loop": true,
 "length_beats": 16,
 "tracks": [
  {"name": "wobble", "instrument": "wobble_bass", "volume": 0.85, "notes": [
    {"bar": 1, "pitch": "F1", "start_beat": 0, "duration_beats": 2, "velocity": 0.9},
    {"bar": 1, "pitch": "F1", "start_beat": 2, "duration_beats": 1, "velocity": 0.9, "addons": {"wobble.beats": 0.333}},
    {"bar": 1, "pitch": "G#1", "start_beat": 3, "duration_beats": 1, "velocity": 0.9, "addons": {"wobble.beats": 0.25}},
    {"bar": 2, "pitch": "C#2", "start_beat": 4, "duration_beats": 2.5, "velocity": 0.9, "addons": {"wobble.beats": 1}},
    {"bar": 2, "pitch": "C2", "start_beat": 7, "duration_beats": 1, "velocity": 0.85, "addons": {"wobble.beats": 0.25}},
    {"bar": 3, "pitch": "F1", "start_beat": 8, "duration_beats": 2, "velocity": 0.9},
    {"bar": 3, "pitch": "F1", "start_beat": 10, "duration_beats": 1, "velocity": 0.9, "addons": {"wobble.beats": 0.333}},
    {"bar": 3, "pitch": "D#1", "start_beat": 11, "duration_beats": 1, "velocity": 0.9, "addons": {"wobble.beats": 0.25}},
    {"bar": 4, "pitch": "C1", "start_beat": 12, "duration_beats": 3, "velocity": 0.9, "addons": {"wobble.beats": 0.5}}
  ]},
  {"name": "drums", "instrument": "drum_machine", "volume": 0.8, "repeat": {"times": 4, "every_beats": 4}, "notes": [
    {"bar": 1, "pitch": "C2", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.95},
    {"bar": 1, "pitch": "D2", "start_beat": 2, "duration_beats": 0.5, "velocity": 0.95},
    {"bar": 1, "pitch": "D#2", "start_beat": 2, "duration_beats": 0.5, "velocity": 0.7},
    {"bar": 1, "pitch": "F#2", "start_beat": 0.0, "duration_beats": 0.2, "velocity": 0.45},
    {"bar": 1, "pitch": "F#2", "start_beat": 0.5, "duration_beats": 0.2, "velocity": 0.45},
    {"bar": 1, "pitch": "F#2", "start_beat": 1.0, "duration_beats": 0.2, "velocity": 0.45},
    {"bar": 1, "pitch": "F#2", "start_beat": 1.5, "duration_beats": 0.2, "velocity": 0.45},
    {"bar": 1, "pitch": "F#2", "start_beat": 2.0, "duration_beats": 0.2, "velocity": 0.45},
    {"bar": 1, "pitch": "F#2", "start_beat": 2.5, "duration_beats": 0.2, "velocity": 0.45},
    {"bar": 1, "pitch": "F#2", "start_beat": 3.0, "duration_beats": 0.2, "velocity": 0.45},
    {"bar": 1, "pitch": "F#2", "start_beat": 3.5, "duration_beats": 0.2, "velocity": 0.45}
  ]}
 ]
}
```
