# fm_ep — how to play it

General writing guidance for Oscilla's `retro` and `model` styles (it also plays in `chip`). Copy the ideas, not the notes.

Range C3–C6. A 2-operator FM electric piano: a bell-like tine at the start, then a soft decaying tone. Harder notes (`velocity`) are brighter with more "bark". `chip` plays it as a 25% pulse with a fast decay.

## Role
- Comping: short chords that support a melody, in lounge, shop, city or menu music.
- It can also play a gentle melody or arpeggios, but its main job is harmony.

## Voicing
- Usually let the bass play the root and leave it out of the EP: use 3rd, 5th, 7th and 9th (rootless voicings), around C3–E4. Exception: with no bass (a solo EP intro or ballad), put the root in the lowest voice.
- Between chords keep the shared notes and move the others by step.
- Three or four notes are plenty. Below C3, chords usually turn muddy; a single low root there is fine when there is no bass.

## Rhythm
- Don't hit every beat. Leave space and play on rhythmic moments: beat 1 plus the "and" of 2 (a Charleston-like figure), or an anticipation on the "and" of 4.
- Mix lengths: a short `staccato` push, then a longer held chord.
- When the melody is busy, comp less; fill when it rests.

## Changing notes
- Fixed pitches: no bends. Use `legato` for connected single lines. `glide_beats` plays a **glissando**: fast re-struck white-key steps (14–24 per second, a little softer) from the previous note to this one, then this note is struck at the end of the glide time (`"glide_beats": 0.5` = the sweep takes up to half a beat and the note sounds half a beat late).
- The sound decays by itself. In `model`, long notes fade out, so restrike instead of holding very long. In `retro` and `chip`, a held note settles about 14 dB down and then holds.

## Register
| Range | Sound | Use |
|---|---|---|
| C3–B3 | round, warm, long decay | lower notes of voicings |
| C4–C5 | bell-like, clear | top of voicings, melodies |
| above C5 | glassy, short | sparkle, sparingly |

## Techniques
| Idea | JSON |
|---|---|
| soft comp | `"velocity"` 0.5–0.6: darker, mellow |
| bright stab | `"velocity"` 0.75–0.85 or `"articulation": "accent"` |
| short push | `"articulation": "staccato"` |
| arpeggio | single notes, `"duration_beats"` 0.5–1, letting them overlap |
| repeated chord | `"articulation": "tremolo"` |

## Partners
- `bass_synth` or `bass_guitar` on the roots, `drum_kit` with soft hats.
- A lead (`flute`, `lead_8bit`, `violin`) an octave above the voicings. Pan the EP a little to the side.

## Avoid
- Usually: root-position chords doubling the bass. Exception: no bass track.
- Chords on every beat at the same velocity.
- Voicings above C5 under a melody in the same range.

## When the rules change
Measured with `renderMusicToFile`, reverb 0, 5 ms RMS envelope, velocity 0.8, one note at C3, C4, C5 and C6.
- **The envelope never limits speed.** Every style reaches full level within 3 ms. The release falls 20 dB in 86 ms (`model`), 104 ms (`retro`) and 110 ms (`chip`). Even sixteenth-note stabs stay separate; the limit is clutter, not the sound.
- **Decay differs by style.** `retro` falls 12 dB in 1.4 s at C3 and 0.7 s at C6, then holds about 14–15 dB below the attack. `chip` behaves the same way, holding 13–15 dB down after about 0.8 s. `model` keeps fading: at C4 it is 34 dB down after 3 s, and C6 is 20 dB down after 0.7 s.
- **As a bell-like lead.** Use C5–C6, velocity 0.8–0.9 (more tine and FM "bark" in `retro` and `model`), short notes and some reverb or delay. In `model`, high notes are nearly gone after about 1 s, so write them as struck notes, not held ones. In `chip`, velocity changes only the level, with no extra bark.
- **Genre.** Lounge, city pop and lo-fi comp with rootless chords and space. Ballads restrike sustained chords every bar or half bar, with the root when there is no bass. Funk uses short `staccato` stabs on sixteenth offbeats. Ambient uses slow, overlapping arpeggios with reverb (general guidance).
- **Comping every beat.** Leaving space is the default. A steady repeated chord (eighths or quarters) is normal in ballads and funk; vary the velocity so it doesn't sound mechanical (general guidance).

## Sources
- https://en.wikipedia.org/wiki/Comping_(jazz)
- https://pianogroove.com/jazz-piano-lessons/2-handed-comping-voicings/
- https://www.muzines.co.uk/articles/practically-fm/3945

## Example (4 bars, C major, 92 bpm, `model`, loop)
Dm9–G13–Cmaj9–A13 as rootless voicings, comped on beat 1 and the "and" of 2, with a pushed chord in bar 3; `bass_synth` plays roots and fifths.

```json
{
 "bpm": 92,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.25,
 "loop": true,
 "length_beats": 16,
 "tracks": [
  {
   "name": "ep",
   "instrument": "fm_ep",
   "volume": 0.7,
   "pan": -0.2,
   "notes": [
    {"bar": 1, "pitch": ["F3", "A3", "C4", "E4"], "start_beat": 0, "duration_beats": 1, "velocity": 0.7, "//": "rootless: 3-5-7-9, the bass has the root"},
    {"bar": 1, "pitch": ["F3", "A3", "C4", "E4"], "start_beat": 1.5, "duration_beats": 1.5, "velocity": 0.55, "//": "Charleston: beat 1 and the and of 2"},
    {"bar": 2, "pitch": ["F3", "A3", "B3", "E4"], "start_beat": 4, "duration_beats": 1, "velocity": 0.7, "//": "F and A stay, C falls to B, E stays: little motion"},
    {"bar": 2, "pitch": ["F3", "A3", "B3", "E4"], "start_beat": 5.5, "duration_beats": 1.5, "velocity": 0.55},
    {"bar": 3, "pitch": ["E3", "G3", "B3", "D4"], "start_beat": 8.5, "duration_beats": 1, "velocity": 0.65, "articulation": "staccato", "//": "anticipated push, short"},
    {"bar": 3, "pitch": ["E3", "G3", "B3", "D4"], "start_beat": 10, "duration_beats": 2, "velocity": 0.6},
    {"bar": 4, "pitch": ["G3", "B3", "C#4", "F#4"], "start_beat": 12, "duration_beats": 0.5, "velocity": 0.75, "articulation": "accent"},
    {"bar": 4, "pitch": ["G3", "B3", "C#4", "F#4"], "start_beat": 13.5, "duration_beats": 2, "velocity": 0.5}
   ]
  },
  {
   "name": "bass",
   "instrument": "bass_synth",
   "volume": 0.6,
   "pan": 0,
   "notes": [
    {"bar": 1, "pitch": "D2", "start_beat": 0, "duration_beats": 1.8, "velocity": 0.75},
    {"bar": 1, "pitch": "A2", "start_beat": 2, "duration_beats": 1.8, "velocity": 0.65},
    {"bar": 2, "pitch": "G1", "start_beat": 4, "duration_beats": 1.8, "velocity": 0.75},
    {"bar": 2, "pitch": "D2", "start_beat": 6, "duration_beats": 1.8, "velocity": 0.65},
    {"bar": 3, "pitch": "C2", "start_beat": 8, "duration_beats": 1.8, "velocity": 0.75},
    {"bar": 3, "pitch": "G2", "start_beat": 10, "duration_beats": 1.8, "velocity": 0.65},
    {"bar": 4, "pitch": "A1", "start_beat": 12, "duration_beats": 1.8, "velocity": 0.75},
    {"bar": 4, "pitch": "E2", "start_beat": 14, "duration_beats": 1.8, "velocity": 0.65}
   ]
  }
 ]
}
```
