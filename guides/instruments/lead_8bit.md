# lead_8bit — how to play it

General writing guidance for Oscilla's `chip` and `retro` styles (it also plays in `model`). Copy the ideas, not the notes.

Range C4–C7. A 25% pulse wave with a quick scoop into each note (not in `model`) and a vibrato that only starts on held notes. `chip` adds 8-bit quirks: 60 Hz stepped volume and pitches snapped to what the console could play.

## Role
- The main melody of `chip` and `retro` pieces: overworlds, battles, victory jingles.
- One lead at a time. A second `lead_8bit` track can play an arpeggio or an echo, not a rival tune.

## Phrase
- Mix short and long: runs of eighths and sixteenths, then a long note so the delayed vibrato can bloom.
- Land on a chord tone on each downbeat and give it a higher `velocity` (0.85–0.95); passing notes 0.6–0.7.
- Use `staccato` for bouncy figures; the default length for singing lines.

## Chords on one channel
An 8-bit console had two pulse channels, one triangle and one noise channel, each playing one note. Composers faked chords by cycling the chord tones very fast (an arpeggio). Oscilla has no channel limit, but for an authentic sound keep every `lead_8bit` track to one note at a time and write a chord as an arpeggio: the chord tones on sixteenths, repeating, one bar per chord.

## Changing notes
- Synths can slide: `glide_beats` 0.25–0.5 for a portamento between notes, `pitch_bend` for a scoop in or a fall off.
- Use one slide per phrase; on every note it sounds seasick.
- `legato` joins notes without a new attack.

## Register
| Range | Sound | Use |
|---|---|---|
| C4–G4 | thick, a little dull | arpeggios under the lead |
| A4–E6 | clear, cutting | main melody |
| above E6 | thin, piercing | short peaks, sparkle |

## Techniques
| Idea | JSON |
|---|---|
| chord as arpeggio | a second `lead_8bit` track, chord tones on `0.25`-beat notes, `volume` ~0.45 |
| echo | score `"delay": {"mix": 0.2, "time_beats": 0.75, "feedback": 0.3}` and track `"delay_send": 0.5`; or copy the melody to a second track, a sixteenth or eighth later, at a lower `volume` (the tracker way) |
| slide | `"glide_beats": 0.25` on the note you slide into |
| fall-off | `"pitch_bend": [{"t":0,"cents":0},{"t":0.55,"cents":0},{"t":1,"cents":-400}]` |
| vibrato | `"expressive"` for a climax; `"none"` gives a straight tone only in `model` (in `chip`/`retro` the built-in vibrato stays) |
| mechanical groove | score `"humanize": 0` (the default outside `model`) |

## Partners
- `bass_synth` (in `chip` a stepped triangle) for the low line, `drum_kit` for noise drums.
- For a second pulse voice with a different colour, use `organ` in `chip`: it is a 50% (square) pulse, while `lead_8bit`, `pad_strings` and `fm_ep` are 25%.

## Avoid
- Usually: chords (pitch arrays) on the lead, because it stops sounding like one channel. Exception: see "Chords on the lead" below.
- Every note at the same velocity, or vibrato on every short note.
- Lead and arpeggio in the same octave; keep the arpeggio below the melody.

## When the rules change
Measured with `renderMusicToFile`, reverb 0, 5 ms RMS envelope. Arpeggio test: A4–C#5–E5 repeating, odd and even notes rendered as separate tracks, then each note compared with the previous note's tail at its midpoint.
- **The attack never limits speed.** Every style reaches full level within 2 ms. The release falls 20 dB in 58 ms (`chip`), 31 ms (`retro`) and 19 ms (`model`).
- **Fast arpeggios in `chip`.** Notes of 0.1 s or longer step cleanly: each is about 13 dB above the previous tail. A sixteenth lasts 15/bpm s, so plain sixteenths stay clean up to 150 bpm. At 50 ms per note (thirty-seconds at 150 bpm) the tail is only about 4 dB lower. At one or two 60 Hz frames (17–33 ms) the notes merge into a buzzy chord. Fix: keep the slot but set `duration_beats` to half of it. That gives about 16 dB at 50 ms slots and full separation at 75 ms.
- **Fast arpeggios in `retro` and `model`.** These tails are shorter. 50 ms notes separate by about 20 dB in `retro` and about 43 dB in `model`. Frame-rate notes (17 ms) still blur in `retro` (6 dB).
- **The scoop differs by style.** `chip` starts about 30 cents flat and settles after about 60 ms. `retro` starts about 30 cents flat, is 10 cents flat at 30 ms and 4 cents flat at 50 ms. `model` has no scoop. In `chip` and `retro`, notes under about 50 ms are mostly scoop and sound slightly flat. For very fast runs, use `model`, or accept the flatness as part of the chip colour.
- **Built-in vibrato** starts about 0.2 s into a held note in every style (design value). Notes under about 0.25 s never get it, so short notes stay straight without any setting.
- **Harmony instead of echo.** One tune at a time is the default. Exception: a second `lead_8bit` can double the tune a third or sixth below in a chorus or climax, in the same rhythm at a lower `volume`. Console music often used its two pulse channels this way (general guidance).
- **As a bass.** It renders below C4 but warns under G3; the range check allows 5 semitones of slack. For a real bass use `bass_synth`, which is a triangle in `chip`. A counter-line in G3–B3 is fine.
- **Chords on the lead.** The one-note rule exists for console authenticity in chiptune. In `retro` or `model` synth-pop and synthwave, a two-note stab (octave or fifth) on a hit is fine (general guidance).

## Sources
- https://www.nesdev.org/wiki/APU
- https://hugi.scene.org/online/hugi26/hugi%2026%20-%20music%20corner%20vhiiula%20techniques%20of%20chipping.htm
- https://www.noiseengineering.us/blog/chiptune
- https://n00bstar.blogspot.com/2013/03/klystrack-tutorial-arpeggios.html
- https://en.wikipedia.org/wiki/Chiptune (quick arpeggios stand in for chords)

## Example (2 bars, A minor, 150 bpm, `chip`)
The lead lands on chord tones, slides once and ends on a long E5 with echo. A second `lead_8bit` plays Am then G as sixteenth arpeggios; `bass_synth` plays roots and fifths.

```json
{
 "bpm": 150,
 "time_signature": "4/4",
 "style": "chip",
 "reverb": 0.15,
 "humanize": 0,
 "delay": {"mix": 0.2, "time_beats": 0.75, "feedback": 0.3},
 "length_beats": 8,
 "tracks": [
  {
   "name": "lead",
   "instrument": "lead_8bit",
   "volume": 0.85,
   "pan": 0,
   "delay_send": 0.5,
   "notes": [
    {"bar": 1, "pitch": "A4", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.9, "//": "on the beat: chord tone, harder"},
    {"bar": 1, "pitch": "C5", "start_beat": 0.5, "duration_beats": 0.5, "velocity": 0.7},
    {"bar": 1, "pitch": "E5", "start_beat": 1, "duration_beats": 0.75, "velocity": 0.8},
    {"bar": 1, "pitch": "D5", "start_beat": 1.75, "duration_beats": 0.25, "velocity": 0.65},
    {"bar": 1, "pitch": "C5", "start_beat": 2, "duration_beats": 0.5, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 1, "pitch": "B4", "start_beat": 2.5, "duration_beats": 0.5, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 1, "pitch": "C5", "start_beat": 3, "duration_beats": 1, "velocity": 0.75, "glide_beats": 0.25, "//": "synth slide into the note"},
    {"bar": 2, "pitch": "G5", "start_beat": 4, "duration_beats": 0.5, "velocity": 0.9, "articulation": "accent"},
    {"bar": 2, "pitch": "F5", "start_beat": 4.5, "duration_beats": 0.5, "velocity": 0.7},
    {"bar": 2, "pitch": "E5", "start_beat": 5, "duration_beats": 2.5, "velocity": 0.85, "//": "long note: the built-in vibrato arrives late"}
   ]
  },
  {
   "name": "arp",
   "instrument": "lead_8bit",
   "volume": 0.45,
   "pan": 0.3,
   "delay_send": 0,
   "notes": [
    {"bar": 1, "pitch": "A4", "start_beat": 0.0, "duration_beats": 0.25, "//": "a chord as a fast arpeggio: one note at a time, like one pulse channel"},
    {"bar": 1, "pitch": "C5", "start_beat": 0.25, "duration_beats": 0.25},
    {"bar": 1, "pitch": "E5", "start_beat": 0.5, "duration_beats": 0.25},
    {"bar": 1, "pitch": "A4", "start_beat": 0.75, "duration_beats": 0.25},
    {"bar": 1, "pitch": "C5", "start_beat": 1.0, "duration_beats": 0.25},
    {"bar": 1, "pitch": "E5", "start_beat": 1.25, "duration_beats": 0.25},
    {"bar": 1, "pitch": "A4", "start_beat": 1.5, "duration_beats": 0.25},
    {"bar": 1, "pitch": "C5", "start_beat": 1.75, "duration_beats": 0.25},
    {"bar": 1, "pitch": "E5", "start_beat": 2.0, "duration_beats": 0.25},
    {"bar": 1, "pitch": "A4", "start_beat": 2.25, "duration_beats": 0.25},
    {"bar": 1, "pitch": "C5", "start_beat": 2.5, "duration_beats": 0.25},
    {"bar": 1, "pitch": "E5", "start_beat": 2.75, "duration_beats": 0.25},
    {"bar": 1, "pitch": "A4", "start_beat": 3.0, "duration_beats": 0.25},
    {"bar": 1, "pitch": "C5", "start_beat": 3.25, "duration_beats": 0.25},
    {"bar": 1, "pitch": "E5", "start_beat": 3.5, "duration_beats": 0.25},
    {"bar": 1, "pitch": "A4", "start_beat": 3.75, "duration_beats": 0.25},
    {"bar": 2, "pitch": "G4", "start_beat": 4.0, "duration_beats": 0.25},
    {"bar": 2, "pitch": "B4", "start_beat": 4.25, "duration_beats": 0.25},
    {"bar": 2, "pitch": "D5", "start_beat": 4.5, "duration_beats": 0.25},
    {"bar": 2, "pitch": "G4", "start_beat": 4.75, "duration_beats": 0.25},
    {"bar": 2, "pitch": "B4", "start_beat": 5.0, "duration_beats": 0.25},
    {"bar": 2, "pitch": "D5", "start_beat": 5.25, "duration_beats": 0.25},
    {"bar": 2, "pitch": "G4", "start_beat": 5.5, "duration_beats": 0.25},
    {"bar": 2, "pitch": "B4", "start_beat": 5.75, "duration_beats": 0.25},
    {"bar": 2, "pitch": "D5", "start_beat": 6.0, "duration_beats": 0.25},
    {"bar": 2, "pitch": "G4", "start_beat": 6.25, "duration_beats": 0.25},
    {"bar": 2, "pitch": "B4", "start_beat": 6.5, "duration_beats": 0.25},
    {"bar": 2, "pitch": "D5", "start_beat": 6.75, "duration_beats": 0.25}
   ]
  },
  {
   "name": "bass",
   "instrument": "bass_synth",
   "volume": 0.7,
   "pan": 0,
   "notes": [
    {"bar": 1, "pitch": "A2", "start_beat": 0, "duration_beats": 0.45},
    {"bar": 1, "pitch": "A2", "start_beat": 0.5, "duration_beats": 0.45, "velocity": 0.6},
    {"bar": 1, "pitch": "E2", "start_beat": 1, "duration_beats": 0.9},
    {"bar": 1, "pitch": "A2", "start_beat": 2, "duration_beats": 0.45},
    {"bar": 1, "pitch": "A2", "start_beat": 2.5, "duration_beats": 0.45, "velocity": 0.6},
    {"bar": 1, "pitch": "E2", "start_beat": 3, "duration_beats": 0.9},
    {"bar": 2, "pitch": "G2", "start_beat": 4, "duration_beats": 0.45},
    {"bar": 2, "pitch": "G2", "start_beat": 4.5, "duration_beats": 0.45, "velocity": 0.6},
    {"bar": 2, "pitch": "D2", "start_beat": 5, "duration_beats": 0.9},
    {"bar": 2, "pitch": "G2", "start_beat": 6, "duration_beats": 0.45},
    {"bar": 2, "pitch": "E2", "start_beat": 6.5, "duration_beats": 1.4, "velocity": 0.75}
   ]
  }
 ]
}
```
