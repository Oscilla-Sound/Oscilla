# supersaw — how to play it

General writing guidance for Oscilla. The sound is the same in `retro` and `model`; `chip` has an 8-bit version.

Range C3–C6, best C4–C5 for chords. Seven sawtooths a little out of tune on each side: wide, bright and thick.

## Role
- The big chords of a drop or chorus: a whole chord on one track.
- A lead on top of its own chords, with less detune so the tune stays clear.
- A pad, with a slow attack and the filter half closed.

## Settings
Add-ons on the track or on a note, 0..1; 0 is a position of the knob, not "off". They work in `retro` and `model` alike (`chip` ignores them).

| Add-on | What it does |
|---|---|
| `saw.detune` | 0 nearly one saw, 0.5 default, 1 very wide and sour; 0.3 for a lead |
| `synth.cutoff` | 0 dark … 1 fully open; default 0.75 |
| `synth.attack` | 0 at once, 0.5 about 0.35 s, 1 = 1.2 s |
| `synth.release` | ring after the note: 0.15 default, 0.5 = 0.9 s, 1 = 3 s |

## Playing
- **Rhythm makes the chord exciting**: short stabs in 3+3+2 sixteenths (0, 0.75, 1.5 …) with one longer chord per bar.
- **Pump**: `duck` 6–8 dB from the kick. This is half of the EDM sound.
- **Build-up**: track `filter` from cutoff 0.4 to 1 over 4–8 bars, then open at the drop.
- **Voicing**: 3–4 notes, moving to the nearest chord tones. Double the root in the bass, not in the supersaw.
- **Lead**: the same line an octave above the chords, on its own track.

## Avoid
- Chords below C3: seven saws per note turn to mud.
- Several supersaw tracks at full volume; one for chords and one for the lead is enough.
- Full brightness from the first bar: keep it for the drop.

## Example (4 bars, A minor, 126 bpm, loop: stabs pumping against the kick)

```json
{
 "bpm": 126,
 "time_signature": "4/4",
 "style": "retro",
 "reverb": 0.2,
 "loop": true,
 "length_beats": 16,
 "tracks": [
  {"name": "chords", "instrument": "supersaw", "volume": 0.65, "duck": {"source": "kick", "amount_db": 7, "attack_ms": 3, "release_ms": 200}, "notes": [
    {"bar": 1, "pitch": ["A3", "C4", "E4"], "start_beat": 0, "duration_beats": 0.6, "velocity": 0.85},
    {"bar": 1, "pitch": ["A3", "C4", "E4"], "start_beat": 0.75, "duration_beats": 0.6, "velocity": 0.85},
    {"bar": 1, "pitch": ["A3", "C4", "E4"], "start_beat": 1.5, "duration_beats": 0.9, "velocity": 0.85},
    {"bar": 1, "pitch": ["A3", "C4", "E4"], "start_beat": 2.5, "duration_beats": 0.6, "velocity": 0.85},
    {"bar": 1, "pitch": ["A3", "C4", "E4"], "start_beat": 3.25, "duration_beats": 0.6, "velocity": 0.85},
    {"bar": 2, "pitch": ["F3", "A3", "C4"], "start_beat": 4, "duration_beats": 0.6, "velocity": 0.85},
    {"bar": 2, "pitch": ["F3", "A3", "C4"], "start_beat": 4.75, "duration_beats": 0.6, "velocity": 0.85},
    {"bar": 2, "pitch": ["F3", "A3", "C4"], "start_beat": 5.5, "duration_beats": 0.9, "velocity": 0.85},
    {"bar": 2, "pitch": ["F3", "A3", "C4"], "start_beat": 6.5, "duration_beats": 0.6, "velocity": 0.85},
    {"bar": 2, "pitch": ["F3", "A3", "C4"], "start_beat": 7.25, "duration_beats": 0.6, "velocity": 0.85},
    {"bar": 3, "pitch": ["G3", "C4", "E4"], "start_beat": 8, "duration_beats": 0.6, "velocity": 0.85},
    {"bar": 3, "pitch": ["G3", "C4", "E4"], "start_beat": 8.75, "duration_beats": 0.6, "velocity": 0.85},
    {"bar": 3, "pitch": ["G3", "C4", "E4"], "start_beat": 9.5, "duration_beats": 0.9, "velocity": 0.85},
    {"bar": 3, "pitch": ["G3", "C4", "E4"], "start_beat": 10.5, "duration_beats": 0.6, "velocity": 0.85},
    {"bar": 3, "pitch": ["G3", "C4", "E4"], "start_beat": 11.25, "duration_beats": 0.6, "velocity": 0.85},
    {"bar": 4, "pitch": ["G3", "B3", "D4"], "start_beat": 12, "duration_beats": 0.6, "velocity": 0.85},
    {"bar": 4, "pitch": ["G3", "B3", "D4"], "start_beat": 12.75, "duration_beats": 0.6, "velocity": 0.85},
    {"bar": 4, "pitch": ["G3", "B3", "D4"], "start_beat": 13.5, "duration_beats": 0.9, "velocity": 0.85},
    {"bar": 4, "pitch": ["G3", "B3", "D4"], "start_beat": 14.5, "duration_beats": 0.6, "velocity": 0.85},
    {"bar": 4, "pitch": ["G3", "B3", "D4"], "start_beat": 15.25, "duration_beats": 0.6, "velocity": 0.85}
  ]},
  {"name": "bass", "instrument": "bass_synth", "volume": 0.7, "notes": [
    {"bar": 1, "pitch": "A1", "start_beat": 0.5, "duration_beats": 0.45, "velocity": 0.8},
    {"bar": 1, "pitch": "A1", "start_beat": 1.5, "duration_beats": 0.45, "velocity": 0.8},
    {"bar": 1, "pitch": "A1", "start_beat": 2.5, "duration_beats": 0.45, "velocity": 0.8},
    {"bar": 1, "pitch": "A1", "start_beat": 3.5, "duration_beats": 0.45, "velocity": 0.8},
    {"bar": 2, "pitch": "F1", "start_beat": 4.5, "duration_beats": 0.45, "velocity": 0.8},
    {"bar": 2, "pitch": "F1", "start_beat": 5.5, "duration_beats": 0.45, "velocity": 0.8},
    {"bar": 2, "pitch": "F1", "start_beat": 6.5, "duration_beats": 0.45, "velocity": 0.8},
    {"bar": 2, "pitch": "F1", "start_beat": 7.5, "duration_beats": 0.45, "velocity": 0.8},
    {"bar": 3, "pitch": "C2", "start_beat": 8.5, "duration_beats": 0.45, "velocity": 0.8},
    {"bar": 3, "pitch": "C2", "start_beat": 9.5, "duration_beats": 0.45, "velocity": 0.8},
    {"bar": 3, "pitch": "C2", "start_beat": 10.5, "duration_beats": 0.45, "velocity": 0.8},
    {"bar": 3, "pitch": "C2", "start_beat": 11.5, "duration_beats": 0.45, "velocity": 0.8},
    {"bar": 4, "pitch": "G1", "start_beat": 12.5, "duration_beats": 0.45, "velocity": 0.8},
    {"bar": 4, "pitch": "G1", "start_beat": 13.5, "duration_beats": 0.45, "velocity": 0.8},
    {"bar": 4, "pitch": "G1", "start_beat": 14.5, "duration_beats": 0.45, "velocity": 0.8},
    {"bar": 4, "pitch": "G1", "start_beat": 15.5, "duration_beats": 0.45, "velocity": 0.8}
  ]},
  {"name": "kick", "instrument": "drum_machine", "volume": 0.75, "repeat": {"times": 4, "every_beats": 4}, "notes": [
    {"bar": 1, "pitch": "C2", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.9},
    {"bar": 1, "pitch": "C2", "start_beat": 1, "duration_beats": 0.5, "velocity": 0.9},
    {"bar": 1, "pitch": "C2", "start_beat": 2, "duration_beats": 0.5, "velocity": 0.9},
    {"bar": 1, "pitch": "C2", "start_beat": 3, "duration_beats": 0.5, "velocity": 0.9}
  ]}
 ]
}
```
