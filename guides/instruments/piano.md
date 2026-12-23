# piano — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Range A0–C8, best C2–C7. Style `model` is a physical piano (hammer, damper, soundboard): velocity sets loudness and brightness, and the score `pedals` drive the sustain, soft and sostenuto pedals.

## Hands
- Write the two hands as two `piano` tracks ("right hand", "left hand"). The `pedals` lane is shared by every model piano track.
- Left hand: bass and harmony. Right hand: melody on top, with chord tones under it when the texture should be fuller.
- Keep the melody a little louder than the accompaniment (velocity about 0.1 higher, or a higher track `volume`).

## Voicing and spacing
- Space chords like the harmonic series: wide intervals low, close intervals high.
- Below about C3, usually use the root alone, root + fifth or root + octave, and put the third a tenth up (in octave 3), not next to the root: close thirds down there sound muddy. Exception: a deliberate dark cluster or a low tremolo for an effect.
- Close triads and seventh chords belong in octaves 3–5.
- Broken chords in the left hand (root, fifth, tenth, fifth) carry a ballad better than repeated block chords.

## Sustain pedal
- `"pedals": { "sustain": [{ "beat": 4.05, "value": 0 }, { "beat": 4.2, "value": 1 }] }`: values hold until the next point.
- Change the pedal just *after* each new harmony (legato pedalling): lift about 0.05 beat after the new bass note, press again about 0.15 beat later. Hold that bass note at least until the lift, so it is caught.
- Lifting before the new chord leaves a gap; never lifting blurs the harmonies together (unless that wash is the point, see below).
- Half pedal (`0.5`) keeps some ring with less blur.

## Other pedals
| Pedal | JSON | Use |
|---|---|---|
| soft (una corda) | `"soft": [{ "beat": 0, "value": 1 }]` | quiet, veiled passages |
| sostenuto | `"sostenuto": [{ "beat": 0.1, "value": 1 }, …]` (latches at ≥ 0.5) | hold one low chord while the hands play dry on top |

## Register
| Range | Sound | Use |
|---|---|---|
| A0–B1 | dark, booming | single bass notes and octaves, rarely |
| C2–B3 | full, warm | bass lines, open left-hand spacing |
| C4–C6 | singing | melody and close chords |
| above C6 | bright, short | sparkle, light figures |

## Articulation
`legato` (connected), `staccato`, `accent`, `marcato`, `tremolo` (repeated strokes). The piano cannot slide or bend: no `pitch_bend`. `glide_beats` plays a **glissando**: fast re-struck white-key steps (14–24 per second, a little softer) from the previous note to this one, then this note is struck at the end of the glide time (`"glide_beats": 0.5` = the sweep takes up to half a beat and the note sounds half a beat late).

## Avoid
- Close chords low in the left hand.
- Sustain pedal held through a chord change (usually; see the exceptions below).
- Both hands at the same velocity.
- Both hands always in the same rhythm (a rhythmic unison stab is the exception, not the texture).

## When the rules change
Measured in Oscilla: one 0.5 s note, velocity 0.7, `reverb` 0, `humanize` 0; time from the onset until the level is 20 / 40 dB below its peak.
- **Ring.** Without pedal a note stops about 0.15 s after its written end (C4: −40 dB at 0.66 s). Sustain pedal held: C2 stays within 20 dB for 5.9 s, C4 for 1.6 s, C6 for 0.4 s. Half pedal (`0.5`): C2 0.94 s, C4 0.74 s. `staccato` plays 45% of the written length (C4: −40 dB at 0.36 s).
- **Fast passages.** Notes per second × the ring time above = how many notes blur together. Fast runs (about 6+ notes per second) usually stay dry or at half pedal, with a pedal change on every harmony or every beat. Low fast figures under full pedal (C2 rings ~6 s) turn to mud; above C6 the pedal barely matters.
- **Pedal wash.** Holding the pedal over several bars works when the harmony stays put or for a deliberate haze over high, quiet arpeggios (general guidance).
- **`retro` / `chip`.** The `pedals` lane does nothing there (the render warns "Piano pedals require a piano track with model style"); notes end at their written length, so write the ring into the durations. `soft` and `sostenuto` are `model` only too.
- **Percussive / ostinato piano.** For driving rhythm, repeated chords or a riff: `staccato` or `accent`, no sustain pedal, both hands in the same rhythm is fine. Octaves in the left hand (C2–C3) make a strong ostinato bass (general guidance).
- **Piano as the bass.** With no bass instrument, the left hand takes the roots in C2–B2 on the beats; when a bass guitar or contrabass is present, keep the left hand above C3 or off the roots.
- **Jazz vs pop.** Pop and ballads: root in the left hand, triads or add9 chords above. Jazz comping: the bass player has the root, so the left hand plays rootless voicings (3rd and 7th with 9th / 13th) in about C3–C5, in short off-beat comping hits rather than held chords.

## Sources
- https://human.libretexts.org/Bookshelves/Music/Music_Theory/Open_Music_Theory_2e_(Gotham_et_al.)/06%3A_Jazz/6.03%3A_Jazz_Voicings
- https://hub.yamaha.com/music-educators/instruments/piano/piano-pedagogy-pedaling

## Example (4 bars, C major, 72 bpm)
Left hand plays open broken chords (C–Am–F–G) with the root alone at the bottom. The right-hand melody peaks on F5 in bar 3 and ends on a close G triad. The sustain pedal changes just after each bar line.

```json
{
 "bpm": 72,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.3,
 "length_beats": 17,
 "//": "sustain pedal: lift just after each new bass note, press again a moment later",
 "pedals": {"sustain": [{"beat": 0.1, "value": 1}, {"beat": 4.05, "value": 0}, {"beat": 4.2, "value": 1}, {"beat": 8.05, "value": 0}, {"beat": 8.2, "value": 1}, {"beat": 12.05, "value": 0}, {"beat": 12.2, "value": 1}, {"beat": 16.5, "value": 0}]},
 "tracks": [
  {
   "name": "right hand",
   "instrument": "piano",
   "volume": 0.85,
   "notes": [
    {"bar": 1, "pitch": "E5", "start_beat": 0, "duration_beats": 1.5, "velocity": 0.62},
    {"bar": 1, "pitch": "D5", "start_beat": 1.5, "duration_beats": 0.5, "velocity": 0.55},
    {"bar": 1, "pitch": "C5", "start_beat": 2, "duration_beats": 1, "velocity": 0.58},
    {"bar": 1, "pitch": "G4", "start_beat": 3, "duration_beats": 1, "velocity": 0.55},
    {"bar": 2, "pitch": "A4", "start_beat": 4, "duration_beats": 1, "velocity": 0.58},
    {"bar": 2, "pitch": "C5", "start_beat": 5, "duration_beats": 1, "velocity": 0.6},
    {"bar": 2, "pitch": "E5", "start_beat": 6, "duration_beats": 2, "velocity": 0.66},
    {"bar": 3, "pitch": "F5", "start_beat": 8, "duration_beats": 1.5, "velocity": 0.7, "//": "highest note of the line = loudest"},
    {"bar": 3, "pitch": "E5", "start_beat": 9.5, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 3, "pitch": "C5", "start_beat": 10, "duration_beats": 1, "velocity": 0.6},
    {"bar": 3, "pitch": "A4", "start_beat": 11, "duration_beats": 1, "velocity": 0.56},
    {"bar": 4, "pitch": ["G4", "B4", "D5"], "start_beat": 12, "duration_beats": 4, "velocity": 0.5, "//": "close triad only in the middle register"}
   ]
  },
  {
   "name": "left hand",
   "instrument": "piano",
   "volume": 0.75,
   "notes": [
    {"bar": 1, "pitch": "C2", "start_beat": 0, "duration_beats": 4, "velocity": 0.55, "//": "root low and alone; fifth, then the third a tenth up"},
    {"bar": 1, "pitch": "G2", "start_beat": 1, "duration_beats": 1, "velocity": 0.4},
    {"bar": 1, "pitch": "E3", "start_beat": 2, "duration_beats": 1, "velocity": 0.42},
    {"bar": 1, "pitch": "G2", "start_beat": 3, "duration_beats": 1, "velocity": 0.38},
    {"bar": 2, "pitch": "A1", "start_beat": 4, "duration_beats": 4, "velocity": 0.55},
    {"bar": 2, "pitch": "E2", "start_beat": 5, "duration_beats": 1, "velocity": 0.4},
    {"bar": 2, "pitch": "C3", "start_beat": 6, "duration_beats": 1, "velocity": 0.42},
    {"bar": 2, "pitch": "E2", "start_beat": 7, "duration_beats": 1, "velocity": 0.38},
    {"bar": 3, "pitch": "F1", "start_beat": 8, "duration_beats": 4, "velocity": 0.55},
    {"bar": 3, "pitch": "C2", "start_beat": 9, "duration_beats": 1, "velocity": 0.4},
    {"bar": 3, "pitch": "A2", "start_beat": 10, "duration_beats": 1, "velocity": 0.42},
    {"bar": 3, "pitch": "C2", "start_beat": 11, "duration_beats": 1, "velocity": 0.38},
    {"bar": 4, "pitch": "G1", "start_beat": 12, "duration_beats": 4, "velocity": 0.55},
    {"bar": 4, "pitch": "D2", "start_beat": 13, "duration_beats": 1, "velocity": 0.4},
    {"bar": 4, "pitch": "B2", "start_beat": 14, "duration_beats": 1, "velocity": 0.42},
    {"bar": 4, "pitch": "D2", "start_beat": 15, "duration_beats": 1, "velocity": 0.38}
   ]
  }
 ]
}
```
