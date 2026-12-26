# drum_machine — how to play it

General writing guidance for Oscilla. The sound is the same in `retro` and `model`; `chip` has an 8-bit version.

Notes are drums, on the same pitches as `drum_kit`: `B1` hard distorted kick, `C2` kick, `C#2` rim, `D2` snare, `D#2` clap, `E2` tight high snare, `F#2` closed hat, `G#2` short hat, `A#2` open hat, `F2` `G2` `A2` `B2` `C3` `D3` toms, `C#3` crash, `D#3` ride, `G#3` cowbell.

## Role
- The drums of house, techno, trap, pop and K-pop. For a played, acoustic kit use `drum_kit` in `model`.

## Settings
Add-ons on the track or on a note, 0..1; 0 is a position of the knob, not "off". They work in `retro` and `model` alike (`chip` ignores them).

| Add-on | What it does |
|---|---|
| `kit.deep` | 0 tight, punchy club kit (default); 1 long deep kick, small snappy snare, ticking metal hats for trap and hip-hop; between = a mix |
| `synth.drive` | overdrive of kicks and snares; default 0.3, `B1` 0.85 |

## Playing
- **House**: kick on every beat, clap on 2 and 4, open hat on every off-beat, soft sixteenth hats.
- **Trap**: 140 bpm, snare or clap on beat 3, hats in eighths or sixteenths with short rolls (triplet sixteenths, rising velocity) before a downbeat.
- **Kick on its own track** when other tracks `duck` from it.
- Timing is exact: these drums are not humanized unless the score sets `humanize`. Feel comes from velocity and `swing`.
- `choke` stops an open hat or a crash at the note's end; `tremolo` is a fast roll.

## Avoid
- `B1` and `C2` together: pick one kick per section.
- Every hat at one velocity.
- A long deep kick (`kit.deep` 1) under a busy 808: they fill the same space.

## Example (1 bar, 124 bpm, loop: house)

```json
{
 "bpm": 124,
 "time_signature": "4/4",
 "style": "retro",
 "reverb": 0.12,
 "loop": true,
 "length_beats": 4,
 "tracks": [
  {"name": "drums", "instrument": "drum_machine", "volume": 0.8, "notes": [
    {"bar": 1, "pitch": "C2", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.9},
    {"bar": 1, "pitch": "F#2", "start_beat": 0.25, "duration_beats": 0.2, "velocity": 0.35},
    {"bar": 1, "pitch": "A#2", "start_beat": 0.5, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 1, "pitch": "F#2", "start_beat": 0.75, "duration_beats": 0.2, "velocity": 0.35},
    {"bar": 1, "pitch": "C2", "start_beat": 1, "duration_beats": 0.5, "velocity": 0.9},
    {"bar": 1, "pitch": "D#2", "start_beat": 1, "duration_beats": 0.5, "velocity": 0.85},
    {"bar": 1, "pitch": "F#2", "start_beat": 1.25, "duration_beats": 0.2, "velocity": 0.35},
    {"bar": 1, "pitch": "A#2", "start_beat": 1.5, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 1, "pitch": "F#2", "start_beat": 1.75, "duration_beats": 0.2, "velocity": 0.35},
    {"bar": 1, "pitch": "C2", "start_beat": 2, "duration_beats": 0.5, "velocity": 0.9},
    {"bar": 1, "pitch": "F#2", "start_beat": 2.25, "duration_beats": 0.2, "velocity": 0.35},
    {"bar": 1, "pitch": "A#2", "start_beat": 2.5, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 1, "pitch": "F#2", "start_beat": 2.75, "duration_beats": 0.2, "velocity": 0.35},
    {"bar": 1, "pitch": "C2", "start_beat": 3, "duration_beats": 0.5, "velocity": 0.9},
    {"bar": 1, "pitch": "D#2", "start_beat": 3, "duration_beats": 0.5, "velocity": 0.85},
    {"bar": 1, "pitch": "F#2", "start_beat": 3.25, "duration_beats": 0.2, "velocity": 0.35},
    {"bar": 1, "pitch": "A#2", "start_beat": 3.5, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 1, "pitch": "F#2", "start_beat": 3.75, "duration_beats": 0.2, "velocity": 0.35}
  ]}
 ]
}
```
