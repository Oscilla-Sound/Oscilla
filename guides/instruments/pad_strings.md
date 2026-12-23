# pad_strings — how to play it

General writing guidance for Oscilla's `retro` and `chip` styles (it also plays in `model`). Copy the ideas, not the notes.

Range C3–C6. `retro`: three detuned saw/triangle voices with a slow attack (0.4 s), a slow release (0.5 s) and a stereo chorus. `chip`: a soft 25% pulse with a slow rise. `model`: a detuned saw stack in the style of a string machine; its brightness does not follow velocity.

## Role
- Sustained chords under the melody: the glue of calm, sad or epic pieces.
- It fades in, so it usually doesn't play rhythm. A short chord reaches full level only at about 0.2 s or longer (`chip`, `retro`), or 0.3–0.4 s (`model`). For gated rhythmic chords in `retro`, see "When the rules change".

## Voicing
- Three or four notes, usually inside one octave, around octave 4 (C4–C5). Close voicings leave room for the melody.
- Keep the same number of notes in every chord and think of each as its own voice.
- Move as little as possible: hold the notes two chords share, move the others by step. Use inversions to make that possible.
- Leave out a chord tone rather than make a voice leap.
- Let the bass take the root; the pad doesn't need it at the bottom. Exception: with no bass track, one low root (C3–B3) under the pad is fine.

## Rhythm
- One chord per bar, all notes starting and ending together (`pitch` arrays).
- End the chord slightly before the next one (e.g. 3.75 of 4 beats) only at a phrase end; otherwise let chords join.
- Shape with track `dynamics`: swell into a climax, fall back after.

## Register
| Range | Sound | Use |
|---|---|---|
| C3–B3 | dark, thick | sparing; one low note at most |
| C4–C5 | warm | the main pad |
| above C5 | airy, competes with the melody | quiet, only when the melody is above it |

## Techniques
| Idea | JSON |
|---|---|
| chord | `"pitch": ["C4","E4","G4"], "duration_beats": 4` |
| swell | track `"dynamics": [{"beat":0,"level":"mp"},{"beat":12,"level":"f"}]` |
| slide a voice | synths can slide: `"glide_beats": 1`, but only for a special moment |

## Partners
- `bass_synth` roots below (octave 1–2), a lead an octave or more above.
- Keep `volume` around 0.35–0.5 so the melody stays in front.
- With `organ` or `choir`: use one of them as the pad, or put them an octave apart.

## Avoid
- Chords shorter than about 0.2 s (`chip`, `retro`) or 0.3 s (`model`): the attack swallows them.
- Big parallel jumps between chords.
- Wide chords spread over two octaves in the low register.

## When the rules change
Measured with `renderMusicToFile`, reverb 0, 5 ms RMS envelope, C4 alone or a C–E–G triad.
- **Attack and release by style.** Time to reach −6 dB of the held level: 79 ms (`chip`), 121 ms (`retro`), 194 ms (`model`); within 1 dB: 148, 228 and 324 ms. The release falls 20 dB in 277, 169 and 295 ms, and 40 dB in 312, 359 and 593 ms. The `retro` "0.5 s release" is the time to near silence; most of the tail is gone in under 0.2 s.
- **Shortest chord.** Compared with a long chord, a 0.1 s chord peaks about 4 dB lower in `chip`, 7 dB in `retro` and 12 dB in `model`. At 0.2 s, `chip` and `retro` reach full level, while `model` is still 6 dB short and needs 0.3–0.4 s.
- **A chord on every beat.** Measured with joined chords and no shared notes: the new chord is 20 dB above the old chord's tail after 0.27 s (`chip`), 0.17 s (`retro`) and 0.31 s (`model`). If each chord should be clean for at least half its length, one chord per beat works up to about 110 bpm in `chip`, 175 bpm in `retro` and 95 bpm in `model`. Above that, change chords every two beats, which doubles these tempos, or use the blur on purpose as an ambient wash.
- **Gated, rhythmic chords (synthwave, trance) work in `retro` only.** Repeat one chord with each note half its slot. The level drops between hits by 10 dB at eighths and 90 bpm, 7 dB at 120 bpm and 6 dB at 140 bpm. Sixteenths at 120 bpm drop only 2 dB, and ¾-length notes only 2–3 dB. In `chip` and `model` the drop stays under 1.5 dB, so the gate disappears. For rhythmic chords in those styles, use `organ` (it stops cleanly) or `fm_ep`.
- **Ambient.** Hold one chord for two bars or more and shape it with slow `dynamics` swells. Open voicings wider than an octave are fine above C4 (general guidance).
- **Brightness and velocity.** In `model`, velocity does not change the brightness, so shape the pad with `dynamics`. In `chip` it is a soft 25% pulse with its own delayed vibrato.

## Sources
- https://www.berklee.edu/node/2436901
- https://www.musicradar.com/how-to/how-to-use-inverted-and-opening-chords-to-create-smoother-pad-parts
- https://www.musicradar.com/news/smoother-chord-progressions-voice-leading

## Example (4 bars, C major, 84 bpm, `retro`)
C–Am–F–G with smooth voice leading (common tones held), a swell to bar 4, `bass_synth` roots and a `lead_8bit` melody above.

```json
{
 "bpm": 84,
 "time_signature": "4/4",
 "style": "retro",
 "reverb": 0.35,
 "length_beats": 16,
 "tracks": [
  {
   "name": "pad",
   "instrument": "pad_strings",
   "volume": 0.45,
   "pan": 0,
   "dynamics": [{"beat": 0, "level": "mp"}, {"beat": 12, "level": "f"}, {"beat": 16, "level": "mf"}],
   "notes": [
    {"bar": 1, "pitch": ["C4", "E4", "G4"], "start_beat": 0, "duration_beats": 4, "velocity": 0.6, "//": "whole-bar chords, close voicing"},
    {"bar": 2, "pitch": ["C4", "E4", "A4"], "start_beat": 4, "duration_beats": 4, "velocity": 0.6, "//": "C and E held, only G moves to A"},
    {"bar": 3, "pitch": ["C4", "F4", "A4"], "start_beat": 8, "duration_beats": 4, "velocity": 0.6},
    {"bar": 4, "pitch": ["B3", "D4", "G4"], "start_beat": 12, "duration_beats": 3.75, "velocity": 0.6, "//": "every voice moves a step at most"}
   ]
  },
  {
   "name": "melody",
   "instrument": "lead_8bit",
   "volume": 0.75,
   "pan": 0.1,
   "notes": [
    {"bar": 1, "pitch": "E5", "start_beat": 0.5, "duration_beats": 1, "velocity": 0.7},
    {"bar": 1, "pitch": "G5", "start_beat": 1.5, "duration_beats": 1, "velocity": 0.7},
    {"bar": 1, "pitch": "C6", "start_beat": 2.5, "duration_beats": 1.5, "velocity": 0.75},
    {"bar": 2, "pitch": "B5", "start_beat": 4, "duration_beats": 1, "velocity": 0.7},
    {"bar": 2, "pitch": "A5", "start_beat": 5, "duration_beats": 3, "velocity": 0.7},
    {"bar": 3, "pitch": "F5", "start_beat": 8.5, "duration_beats": 1, "velocity": 0.7},
    {"bar": 3, "pitch": "A5", "start_beat": 9.5, "duration_beats": 1, "velocity": 0.7},
    {"bar": 3, "pitch": "C6", "start_beat": 10.5, "duration_beats": 1.5, "velocity": 0.75},
    {"bar": 4, "pitch": "D6", "start_beat": 12, "duration_beats": 1, "velocity": 0.75},
    {"bar": 4, "pitch": "B5", "start_beat": 13, "duration_beats": 2.5, "velocity": 0.7}
   ]
  },
  {
   "name": "bass",
   "instrument": "bass_synth",
   "volume": 0.6,
   "pan": 0,
   "notes": [
    {"bar": 1, "pitch": "C2", "start_beat": 0, "duration_beats": 3.8, "velocity": 0.7},
    {"bar": 2, "pitch": "A1", "start_beat": 4, "duration_beats": 3.8, "velocity": 0.7},
    {"bar": 3, "pitch": "F1", "start_beat": 8, "duration_beats": 3.8, "velocity": 0.7},
    {"bar": 4, "pitch": "G1", "start_beat": 12, "duration_beats": 3.8, "velocity": 0.7}
   ]
  }
 ]
}
```
