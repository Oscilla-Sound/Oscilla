# bass_808 — how to play it

General writing guidance for Oscilla. The sound is the same in `retro` and `model`; `chip` has an 8-bit version.

Range C1–C3, best E1–A1. A deep sine with a knock in front, warmed by overdrive. It dies away slowly while held.

## Role
- The bass of trap, hip-hop and many K-pop songs. It is bass and kick tail in one.
- One note at a time.

## Settings
Add-ons on the track or on a note, 0..1; 0 is a position of the knob, not "off". They work in `retro` and `model` alike (`chip` ignores them).

| Add-on | What it does |
|---|---|
| `synth.drive` | 0 a clean sine, 0.4 default, 0.85 a distorted snarl. More drive is also what makes it audible on a phone |
| `synth.decay` | 0 short thump, 0.5 default (a third of its level after 0.6 s), 1 nearly held |

## Playing
- **Rhythm**: play with the kick on the downbeat, then answer it off the beat; leave holes.
- **Length matters**: the note stops at its written end. Long notes for weight, short ones for bounce.
- **Slides**: a note that touches the one before it, with `glide_beats` 0.2–0.4, slides up without a new knock and keeps fading. An octave jump at the end of a bar is the classic one.
- **Kick**: on the same beat, put the kick on its own track and `duck` the bass 3–5 dB from it.

## Avoid
- A second bass under it. Everything else stays above C3.
- Slides on every note.
- Notes below E1 as the main line: many speakers cannot play them.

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
  {"name": "808", "instrument": "bass_808", "volume": 0.85, "notes": [
    {"bar": 1, "pitch": "F1", "start_beat": 0, "duration_beats": 1.5, "velocity": 0.95},
    {"bar": 1, "pitch": "F1", "start_beat": 1.5, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 1, "pitch": "F1", "start_beat": 2.5, "duration_beats": 1, "velocity": 0.85},
    {"bar": 1, "pitch": "F2", "start_beat": 3.5, "duration_beats": 0.5, "velocity": 0.8, "glide_beats": 0.2},
    {"bar": 2, "pitch": "C#2", "start_beat": 4, "duration_beats": 1.75, "velocity": 0.95},
    {"bar": 2, "pitch": "C#2", "start_beat": 6.5, "duration_beats": 1.5, "velocity": 0.85},
    {"bar": 3, "pitch": "D#1", "start_beat": 8, "duration_beats": 1.5, "velocity": 0.95},
    {"bar": 3, "pitch": "D#1", "start_beat": 9.5, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 3, "pitch": "D#2", "start_beat": 10.5, "duration_beats": 1.4, "velocity": 0.85},
    {"bar": 4, "pitch": "C2", "start_beat": 12, "duration_beats": 1.5, "velocity": 0.95},
    {"bar": 4, "pitch": "C2", "start_beat": 13.5, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 4, "pitch": "E1", "start_beat": 14.5, "duration_beats": 1.5, "velocity": 0.9}
  ]},
  {"name": "drums", "instrument": "drum_machine", "volume": 0.7, "addons": {"kit.deep": 0.9}, "repeat": {"times": 4, "every_beats": 4}, "notes": [
    {"bar": 1, "pitch": "C2", "start_beat": 0, "duration_beats": 1, "velocity": 0.9},
    {"bar": 1, "pitch": "D2", "start_beat": 2, "duration_beats": 0.5, "velocity": 0.9},
    {"bar": 1, "pitch": "D#2", "start_beat": 2, "duration_beats": 0.5, "velocity": 0.7},
    {"bar": 1, "pitch": "F#2", "start_beat": 0.0, "duration_beats": 0.2, "velocity": 0.55},
    {"bar": 1, "pitch": "F#2", "start_beat": 0.5, "duration_beats": 0.2, "velocity": 0.4},
    {"bar": 1, "pitch": "F#2", "start_beat": 1.0, "duration_beats": 0.2, "velocity": 0.55},
    {"bar": 1, "pitch": "F#2", "start_beat": 1.5, "duration_beats": 0.2, "velocity": 0.4},
    {"bar": 1, "pitch": "F#2", "start_beat": 2.0, "duration_beats": 0.2, "velocity": 0.55},
    {"bar": 1, "pitch": "F#2", "start_beat": 2.5, "duration_beats": 0.2, "velocity": 0.4},
    {"bar": 1, "pitch": "F#2", "start_beat": 3.0, "duration_beats": 0.2, "velocity": 0.55},
    {"bar": 1, "pitch": "F#2", "start_beat": 3.5, "duration_beats": 0.2, "velocity": 0.4}
  ]}
 ]
}
```
