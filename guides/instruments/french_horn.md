# french_horn — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Range F2–F5 (sounding pitch), sings best C3–C5. Warm, round and noble; it blooms and turns golden when louder.

## Phrase
- The horn is a singing instrument: write broad, slurred melodies with rising fourths, fifths and sixths (the "horn call").
- It is among the most tiring brass instruments. After a loud or high passage give it rests.
- Breathe between phrases: end the last note ½ beat early or rest.
- **How to write the breath (`model`).** Leave a gap of 0.1 s or more: there is no "breathe" mark. The engine lets the air fade before the gap and starts fresh after it, so don't draw that fade with `dynamics`. Horn pads need it too: let two tracks breathe at different places so the chord never stops. `check_score` lists a line under `no_breath` when it plays more than 12 s without a gap.

## Changing notes
- Melodies: `"articulation": "legato"` inside the phrase, tongued (default) at phrase starts.
- Fast runs are not the horn's strength: they sound blurred even when played well, especially low. Usually keep it to quarter and eighth notes; the measured limits in seconds are under *When the rules change*.
- Many big leaps or a soft, exposed high entry are risky for a real player; use them rarely (exception: the horn call's rising fourths, fifths and sixths are idiomatic).
- Never use `glide_beats` or `pitch_bend`: the horn can't slide in Oscilla, and bends are rounded to semitones.

## Register (sounding pitch)
| Range | Sound | Use |
|---|---|---|
| F2–F#3 | dark and rich; slow to respond | soft held bass notes, menace when loud |
| F3–F4 | the heart: agile, singing, most horn-like | themes, harmony |
| above F4 | brilliant, heroic, hard to keep soft | climaxes |

## Techniques
| Technique | Use for | JSON |
|---|---|---|
| heroic swell | theme climax | track `dynamics` `mf` → `f`; louder = brighter |
| stopped horn (hand in the bell) | brassy, nasal, distant echo | `"addons": { "mute.horn": 1 }` |
| straight mute | reedier, buzzier, quieter | `"addons": { "mute.straight": 1 }` |
| short tongued notes | crisp rhythms in the heart range | `"articulation": "staccato"` |
| trill | ornament | `"articulation": "trill"` |

Use the stopped horn sparingly: a few notes for contrast. Below about C4 it loses its character.

## Partners
- Horns are strong in unison or in close two- to four-part chords: write a second `french_horn` track a third or sixth below.
- They blend with both woodwinds and brass, and bind them together; under trumpets they fill the middle.

## Avoid
- Fast slurred or tongued passages, especially in the low register (fast `staccato` is the exception, below).
- Playing loud and high for many bars without rest.
- Stopped notes everywhere.

## When the rules change
- **Fast tempo (count in seconds).** Measured in `model` (5 ms RMS, time to −6 dB of the held level): the horn is the slowest-speaking brass. Its tone builds in 50–335 ms (F2 at `p` is slowest); notes are started up to 0.45 s early, so first notes reach −6 dB about 15–30 ms after the beat. Tongued and slurred notes, soft ones too, are started early by their own build-up, so don't move wind notes ahead of the beat yourself.
  - It is still the least clear of the winds in fast lines: keep notes ≥ ~0.2 s (75 % at 0.2 s, 73 % at 0.15 s, 62 % at 0.1 s; share of each note on its new pitch, 16-note scale around F3–F4, velocity 0.7, re-measured 2026-12-28, slurred and tongued alike).
  - Shorter notes: `staccato`, which stayed clear at 0.1 s (sixteenths at 150 bpm; ~90 % on pitch) in C3–C4: fine for a crisp rhythmic figure in the heart range.
- **Tongued notes in a line (`model`).** When a tongued (non-`legato`) note follows another, the tongue stops the earlier note 30 ms before the new one (never more than 20% of the note), and the new one starts with its tongue push: each note is clearly separated (measured: the 3 ms RMS at the boundary of a 0.15–0.25 s scale dips about −10 dB: the long horn bore rings on after the lips stop, so horn tonguing stays the softest; slurred runs dip 0–10 dB). For no gap use `legato`. A note left to ring under the next one (two parts on one track) is not stopped. Measured 2026-12-22.
- **`chip` and `retro`.** Notes speak within ~30 ms, so there is no speed limit from the voice. Both have a built-in vibrato (`"none"` cannot remove it), unlike the vibrato-free `model` horn. `mute.horn` and the other add-ons are `model` only; `trill` plays as a normal note.
- **Horn as pad.** Usually a singing line; exception: two to four horn tracks holding soft (`p`–`mp`) chords in F3–C5 make a warm pad under strings or a melody. Change notes with `legato` by step, swell with `dynamics`, and give breaks every few bars (general guidance).
- **Film and game heroics vs chamber.** Film and game scores use unison horns at `f`–`ff` for big themes, often for many bars with several horns sharing; in chamber music a single horn stays mostly `p`–`mf` and blends (general guidance).
- **Jazz.** Horns are rare in big bands, and Oscilla can't sweep the horn's pitch: falls, doits and scoops become quick slurred chromatic notes; a "rip" up to a note becomes a fast slurred arpeggio (general guidance).

## Sources
- https://timbreandorchestration.org/isfee/extreme-orchestration/brass/horn-family
- https://timbreandorchestration.org/isfee/extreme-orchestration/brass/introduction
- Speech times and slur/tongue settling: measured by rendering single notes and 16-note scale runs in Oscilla (`renderMusicToFile`, 5 ms RMS envelope, 30 ms autocorrelation pitch tracker), 2026-12-22.

## Example (6 bars, B♭ major, 3/4, 80 bpm)
A rising-fourth horn call in the heart range, peaking on F4 with a second horn joining in harmony, a breath, then a quiet stopped-horn echo.

```json
{
 "bpm": 80,
 "time_signature": "3/4",
 "style": "model",
 "reverb": 0.35,
 "length_beats": 18,
 "tracks": [
  {
   "name": "horn 1",
   "instrument": "french_horn",
   "volume": 0.75,
   "dynamics": [
    {
     "beat": 0,
     "level": "mf"
    },
    {
     "beat": 9,
     "level": "f"
    },
    {
     "beat": 15,
     "level": "mf"
    },
    {
     "beat": 21,
     "level": "p"
    }
   ],
   "notes": [
    {
     "bar": 1,
     "pitch": "F3",
     "start_beat": 0,
     "duration_beats": 1
    },
    {
     "bar": 1,
     "pitch": "Bb3",
     "start_beat": 1,
     "duration_beats": 2,
     "articulation": "legato",
     "//": "rising fourth: the horn call"
    },
    {
     "bar": 2,
     "pitch": "D4",
     "start_beat": 3,
     "duration_beats": 1.5,
     "articulation": "legato"
    },
    {
     "bar": 2,
     "pitch": "C4",
     "start_beat": 4.5,
     "duration_beats": 0.5,
     "articulation": "legato"
    },
    {
     "bar": 2,
     "pitch": "Bb3",
     "start_beat": 5,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 3,
     "pitch": "F4",
     "start_beat": 6,
     "duration_beats": 3,
     "articulation": "legato",
     "//": "top of the heart range, peak of the dynamics"
    },
    {
     "bar": 4,
     "pitch": "Eb4",
     "start_beat": 9,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 4,
     "pitch": "D4",
     "start_beat": 10,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 4,
     "pitch": "C4",
     "start_beat": 11,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 5,
     "pitch": "Bb3",
     "start_beat": 12,
     "duration_beats": 2.5,
     "articulation": "legato",
     "//": "breathe before the echo"
    },
    {
     "bar": 6,
     "pitch": "C4",
     "start_beat": 15,
     "duration_beats": 1,
     "addons": {
      "mute.horn": 1
     },
     "//": "stopped echo: once, for colour"
    },
    {
     "bar": 6,
     "pitch": "Bb3",
     "start_beat": 16,
     "duration_beats": 1.5,
     "addons": {
      "mute.horn": 1
     },
     "articulation": "legato"
    }
   ]
  },
  {
   "name": "horn 2",
   "instrument": "french_horn",
   "volume": 0.65,
   "notes": [
    {
     "bar": 3,
     "pitch": "D4",
     "start_beat": 6,
     "duration_beats": 3
    },
    {
     "bar": 4,
     "pitch": "C4",
     "start_beat": 9,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 4,
     "pitch": "Bb3",
     "start_beat": 10,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 4,
     "pitch": "A3",
     "start_beat": 11,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 5,
     "pitch": "D3",
     "start_beat": 12,
     "duration_beats": 2.5,
     "articulation": "legato"
    }
   ]
  }
 ]
}
```
