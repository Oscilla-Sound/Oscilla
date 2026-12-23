# electric_guitar — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Solid-body electric through a tube amp. Range E2–D6. Clean by default; `guitar.drive` adds amp gain, `guitar.pickup` picks the tone.

## Tone
| Add-on | Values | Use |
|---|---|---|
| `guitar.drive` | 0 clean … 1 high gain | 0 for clean chords, about 0.5–0.8 for rock rhythm and lead |
| `guitar.pickup` | 0 neck … 1 bridge | neck = round, for leads and clean chords; bridge = bright and biting, for riffs |
| `guitar.palm_mute` | 0 … 1 | short, dark "chug" on driven rhythm parts |
| `guitar.pick` | 0 fingers … 1 hard pick | default 0.8 |

Put drive and pickup on the track; override per note for a lead passage.

## Chords
- Clean: full shapes as on the acoustic (one note per string), strummed by staggering `start_beat` about 0.03 beat per string.
- With drive: usually power chords (root + fifth + octave, e.g. `["E2","B2","E3"]`). Leaving the third out makes one shape fit major and minor and keeps high gain clean; full triads with heavy gain tend to sound muddy. Exception: at light drive (about 0.3) triads and open chords usually still read clearly (general guidance).
- Driven parts sustain longer; use `staccato`, `choke` or `palm_mute` for tight rhythm.

## Rhythm riffs
- Palm-muted eighth notes on a low power chord, broken by an open, `accent`ed chord on a strong beat.
- Alternate muted and open notes; don't mute everything.

## Lead
| Technique | JSON |
|---|---|
| hammer-on / pull-off | `"articulation": "legato"` on the second note |
| bend up a whole tone and hold | `"pitch_bend": [{"t":0,"cents":0},{"t":0.25,"cents":200},{"t":1,"cents":200}]` |
| bend and release | `[{"t":0,"cents":0},{"t":0.2,"cents":200},{"t":0.7,"cents":200},{"t":0.9,"cents":0}]` |
| pre-bend scoop | `[{"t":0,"cents":-200},{"t":0.2,"cents":0}]` |
| slide | `"glide_beats": 0.25` + `"articulation": "legato"` (continuous up to a whole tone, wider = fret steps) |
| finger vibrato | `"vibrato": "expressive"` on long notes only |
| tremolo picking | `"articulation": "tremolo"` |

Bends are continuous up to a whole tone (200 cents). End a lick on a long note with vibrato.

## Register
| Range | Use |
|---|---|
| E2–B2 | riffs and power chords |
| C3–B4 | chords, melody |
| C5–D6 | lead climaxes |

## Partners
- With bass and drums: lock the palm-muted chug to the kick; let the bass double the power-chord root.
- Keep the guitar out of the bass register when the bass is busy.

## Avoid
- Full triads at high gain (light drive is fine).
- Vibrato or bends on every note.
- Palm mute on every note of a riff.

## When the rules change
Measured in Oscilla: one 0.5 s note, velocity 0.7, `reverb` 0, `humanize` 0; time from the onset until the level is 20 / 40 dB below its peak.
- **Ring.** Clean (`model`): E2 stays within 20 dB for 2.4 s, G3 1.5 s, E4 1.1 s. `guitar.drive` 0.8 nearly doubles it: E2 4.5 s, G3 2.9 s, E4 2.1 s. `guitar.palm_mute` 1: about 0.1 s (0.5: 0.11–0.18 s). `choke` stops at the written end; `staccato` at 45% of it.
- **Fast passages.** Notes per second × ring time = notes ringing together. Driven fast riffs (8th or 16th notes at 120+ bpm) usually need `palm_mute` or `staccato` on most notes; a fast driven lead runs clearer with `legato` hammer-ons (no new pick stroke) than with every note picked. Exception: a held, ringing chord or a sustained lead note is where the long driven ring is wanted.
- **Clean arpeggios.** At `guitar.drive` 0, neck pickup, single notes of one chord left to ring (no palm mute) make a shimmering clean part; change notes with the chord, not inside it. Clean tone carries full triads and sevenths.
- **Distorted rhythm.** `guitar.drive` 0.6–0.8, bridge pickup, power chords, palm-muted chugs. Metal goes lower and tighter (palm mute on most 8ths, the open accent rarer); pop-rock leaves more open chords ringing (general guidance).
- **Funk / clean rhythm.** Short `staccato` chord stabs on 16ths in C3–C5 with drive 0, many rests (general guidance).
- **`retro` / `chip`.** Add-ons (`guitar.drive`, `pickup`, `palm_mute`, `pick`) and `choke` are `model` only; `legato` re-plucks instead of a hammer-on (measured: onset jump 20.9 dB with or without `legato` in `retro`, vs 14.9 → 4.6 dB in `model`). `retro` E2 rings 1.4 s; `chip` ends at the written length.

## Sources
- https://www.guitarworld.com/lessons/power-chords

## Example (4 bars, E minor, 120 bpm)
Bridge pickup and drive 0.6 on the track. Two bars of palm-muted E5 eighths with an open accented G5, then A5. Then a neck-pickup lick: hammer-on, a whole-tone bend held, a pull-off and a long note with vibrato.

```json
{
 "bpm": 120,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.2,
 "length_beats": 17,
 "tracks": [
  {
   "name": "electric",
   "instrument": "electric_guitar",
   "volume": 0.8,
   "addons": {"guitar.drive": 0.6, "guitar.pickup": 1},
   "notes": [
    {"bar": 1, "pitch": ["E2", "B2", "E3"], "start_beat": 0, "duration_beats": 0.4, "velocity": 0.8, "addons": {"guitar.palm_mute": 0.8}, "//": "palm-muted eighths on the low power chord (root + fifth + octave)"},
    {"bar": 1, "pitch": ["E2", "B2", "E3"], "start_beat": 0.5, "duration_beats": 0.4, "velocity": 0.7, "addons": {"guitar.palm_mute": 0.8}},
    {"bar": 1, "pitch": ["E2", "B2", "E3"], "start_beat": 1, "duration_beats": 0.4, "velocity": 0.8, "addons": {"guitar.palm_mute": 0.8}},
    {"bar": 1, "pitch": ["E2", "B2", "E3"], "start_beat": 1.5, "duration_beats": 0.4, "velocity": 0.7, "addons": {"guitar.palm_mute": 0.8}},
    {"bar": 1, "pitch": ["E2", "B2", "E3"], "start_beat": 2, "duration_beats": 0.4, "velocity": 0.8, "addons": {"guitar.palm_mute": 0.8}},
    {"bar": 1, "pitch": ["E2", "B2", "E3"], "start_beat": 2.5, "duration_beats": 0.4, "velocity": 0.7, "addons": {"guitar.palm_mute": 0.8}},
    {"bar": 1, "pitch": ["G2", "D3", "G3"], "start_beat": 3, "duration_beats": 1, "velocity": 0.9, "articulation": "accent", "//": "open, accented chord breaks the chug"},
    {"bar": 2, "pitch": ["E2", "B2", "E3"], "start_beat": 4, "duration_beats": 0.4, "velocity": 0.8, "addons": {"guitar.palm_mute": 0.8}},
    {"bar": 2, "pitch": ["E2", "B2", "E3"], "start_beat": 4.5, "duration_beats": 0.4, "velocity": 0.7, "addons": {"guitar.palm_mute": 0.8}},
    {"bar": 2, "pitch": ["E2", "B2", "E3"], "start_beat": 5, "duration_beats": 0.4, "velocity": 0.8, "addons": {"guitar.palm_mute": 0.8}},
    {"bar": 2, "pitch": ["E2", "B2", "E3"], "start_beat": 5.5, "duration_beats": 0.4, "velocity": 0.7, "addons": {"guitar.palm_mute": 0.8}},
    {"bar": 2, "pitch": ["E2", "B2", "E3"], "start_beat": 6, "duration_beats": 0.4, "velocity": 0.8, "addons": {"guitar.palm_mute": 0.8}},
    {"bar": 2, "pitch": ["E2", "B2", "E3"], "start_beat": 6.5, "duration_beats": 0.4, "velocity": 0.7, "addons": {"guitar.palm_mute": 0.8}},
    {"bar": 2, "pitch": ["A2", "E3", "A3"], "start_beat": 7, "duration_beats": 1, "velocity": 0.9, "articulation": "accent"},
    {"bar": 3, "pitch": "E4", "start_beat": 8, "duration_beats": 0.5, "velocity": 0.85, "addons": {"guitar.pickup": 0}, "//": "lead: neck pickup"},
    {"bar": 3, "pitch": "G4", "start_beat": 8.5, "duration_beats": 0.5, "velocity": 0.8, "articulation": "legato", "addons": {"guitar.pickup": 0}, "//": "hammer-on"},
    {"bar": 3, "pitch": "A4", "start_beat": 9, "duration_beats": 1, "velocity": 0.85, "addons": {"guitar.pickup": 0}},
    {"bar": 3, "pitch": "A4", "start_beat": 10, "duration_beats": 2, "velocity": 0.9, "addons": {"guitar.pickup": 0}, "pitch_bend": [{"t": 0, "cents": 0},{"t": 0.25, "cents": 200},{"t": 1, "cents": 200}], "//": "bend A4 up a whole tone to B4 and hold"},
    {"bar": 4, "pitch": "G4", "start_beat": 12, "duration_beats": 0.5, "velocity": 0.8, "addons": {"guitar.pickup": 0}},
    {"bar": 4, "pitch": "E4", "start_beat": 12.5, "duration_beats": 0.5, "velocity": 0.75, "articulation": "legato", "addons": {"guitar.pickup": 0}, "//": "pull-off"},
    {"bar": 4, "pitch": "D4", "start_beat": 13, "duration_beats": 0.5, "velocity": 0.78, "addons": {"guitar.pickup": 0}},
    {"bar": 4, "pitch": "E4", "start_beat": 13.5, "duration_beats": 2.5, "velocity": 0.85, "vibrato": "expressive", "addons": {"guitar.pickup": 0}, "//": "long final note: finger vibrato"}
   ]
  }
 ]
}
```
