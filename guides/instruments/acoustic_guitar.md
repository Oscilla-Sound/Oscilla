# acoustic_guitar — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Steel-string acoustic guitar. Range E2–B5. Strings: E2 A2 D3 G3 B3 E4. Style `model` is a physical guitar: strings ring on after the written value, and each note is put on the string a player would use in first position.

## Chords
- Voice chords as real first-position shapes, one note per string, low to high, e.g. G = G2 B2 D3 G3 B3 G4, C = C3 E3 G3 C4 E4, D = D3 A3 D4 F#4, Em = E2 B2 E3 G3 B3 E4.
- A real guitar plays one note per string, so two notes of a chord on the same string are unplayable. Oscilla does not check strings per note in a chord and will render them anyway: keep to one note per string to sound idiomatic. Avoid close clusters below about C3.

## Strumming
- A strum is staggered notes, not a `pitch` array: each string starts 15–30 ms after the previous one (about 0.03 beat at 100 bpm).
- Down-strums on the beats, low → high, full chord. Up-strums on the off-beats, high → low and softer; in Oscilla, strumming only the top 3–4 strings (about 0.65 × the down velocity) keeps them light.
- A pattern feels alive when some strokes are skipped: e.g. down on 1, up on the "and" of 2, down on 3.
- A `pitch` array plays all strings at once: use it for a single stab or a final chord.

## Fingerpicking
- Set `"addons": { "guitar.pick": 0 }` (fingertip) on the notes or the track for a soft, round tone.
- Thumb alternates two bass notes on the beats (usually root and fifth, on different strings); the fingers play single notes on the top three strings, mostly on the off-beats.
- Pluck the bass and a top note together on beat 1.

## Techniques
| Technique | Use for | JSON |
|---|---|---|
| hammer-on / pull-off | fast, smooth melody notes | `"articulation": "legato"` on the second note (no new pick stroke) |
| slide | joining two melody notes | `"glide_beats": 0.25` + `"articulation": "legato"`; continuous up to a semitone, wider = fret steps |
| bend | a blues inflection | `"pitch_bend"` up to 100 cents and back |
| palm mute | short, dark, percussive strums | `"addons": { "guitar.palm_mute": 0.5 }` (1 = full chug) |
| staccato / choke | damped, rhythmic chords | `"articulation": "staccato"` or `"choke"` |
| harmonics | a chime | `"articulation": "harmonics"`, sounds an octave above the written pitch (write the note you'd fret) |

## Partners
- With a bass guitar, let the bass take the roots and strum lighter in the low strings.
- With piano, keep the guitar strumming and the piano on sustained chords or melody, not both strumming.

## Avoid
- Block chords for every strum.
- Every up-strum as loud as the down-strums.
- Chords no hand could finger (two notes on one string, spreads wider than the shapes above): they render, but sound unlike a guitar.

## When the rules change
Measured in Oscilla: one 0.5 s note, velocity 0.7, `reverb` 0, `humanize` 0; time from the onset until the level is 20 / 40 dB below its peak.
- **Ring.** `model`, plain note: E2 stays within 20 dB for 1.2 s, G3 1.1 s, E4 0.6 s, whatever the written length. `choke` stops it at the written end; `staccato` at 45% of it (≈0.25 s here); `guitar.palm_mute` 1 cuts it to about 0.1 s (0.5: about 0.13 s).
- **Fast passages.** Notes per second × ring time = notes ringing together. In a fast single-note melody (about 6+ notes per second) use `legato` hammer-ons/pull-offs or `staccato`/`palm_mute` on the passing notes; a fast arpeggio of one chord can ring (general guidance from the ring times above).
- **Acoustic guitar as melody.** Single notes in G3–E5, `guitar.pick` 0–0.3 for a soft fingerstyle lead or 0.7+ for a bright picked one; slides and hammer-ons make it sing. Keep the accompaniment (a second guitar, piano) below or sparse.
- **Percussive strumming.** Palm-muted or `staccato` down-strums on the beats (0.5–1 `guitar.palm_mute`) give a dry, driving rhythm in place of ringing chords.
- **`retro` / `chip`.** `legato` re-plucks the note instead of a hammer-on (measured: the onset jump is the same with and without `legato`). Add-ons (`guitar.pick`, `guitar.palm_mute`), `choke`, `harmonics` and in `retro` `staccato` change nothing (`retro` E2 rings 1.0 s, G3 0.7 s). In `chip` notes end at their written length, so durations set the ring.
- **Folk vs pop vs ballad.** Folk and ballads: open first-position shapes ringing. Busier pop/rock rhythm: shorter strums, more palm mute, fewer strings per up-strum (general guidance).

## Sources
- https://www.guitarworld.com/lessons/beginner-lessons/5-essential-strumming-patterns-for-acoustic-guitar
- https://www.musicradar.com/how-to/guitar-lesson-how-to-start-travis-picking-your-chords

## Example (4 bars, G major, 96 bpm)
Two strummed bars (G, C) with down-strums on 1 and 3 and a soft up-strum on the "and" of 2, then two fingerpicked bars (Em, D) with the thumb alternating root and fifth.

```json
{
 "bpm": 96,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.25,
 "length_beats": 17,
 "tracks": [
  {
   "name": "acoustic",
   "instrument": "acoustic_guitar",
   "volume": 0.85,
   "notes": [
    {"bar": 1, "pitch": "G2", "start_beat": 0, "duration_beats": 1.5, "velocity": 0.8, "//": "down-strum: low to high, one string every 0.03 beat"},
    {"bar": 1, "pitch": "B2", "start_beat": 0.03, "duration_beats": 1.47, "velocity": 0.8},
    {"bar": 1, "pitch": "D3", "start_beat": 0.06, "duration_beats": 1.44, "velocity": 0.8},
    {"bar": 1, "pitch": "G3", "start_beat": 0.09, "duration_beats": 1.41, "velocity": 0.8},
    {"bar": 1, "pitch": "B3", "start_beat": 0.12, "duration_beats": 1.38, "velocity": 0.8},
    {"bar": 1, "pitch": "G4", "start_beat": 0.15, "duration_beats": 1.35, "velocity": 0.8},
    {"bar": 1, "pitch": "G4", "start_beat": 1.5, "duration_beats": 0.5, "velocity": 0.488, "//": "up-strum on the off-beat: top strings only, high to low, softer"},
    {"bar": 1, "pitch": "B3", "start_beat": 1.53, "duration_beats": 0.47, "velocity": 0.488},
    {"bar": 1, "pitch": "G3", "start_beat": 1.56, "duration_beats": 0.44, "velocity": 0.488},
    {"bar": 1, "pitch": "G2", "start_beat": 2, "duration_beats": 2, "velocity": 0.78},
    {"bar": 1, "pitch": "B2", "start_beat": 2.03, "duration_beats": 1.97, "velocity": 0.78},
    {"bar": 1, "pitch": "D3", "start_beat": 2.06, "duration_beats": 1.94, "velocity": 0.78},
    {"bar": 1, "pitch": "G3", "start_beat": 2.09, "duration_beats": 1.91, "velocity": 0.78},
    {"bar": 1, "pitch": "B3", "start_beat": 2.12, "duration_beats": 1.88, "velocity": 0.78},
    {"bar": 1, "pitch": "G4", "start_beat": 2.15, "duration_beats": 1.85, "velocity": 0.78},
    {"bar": 2, "pitch": "C3", "start_beat": 4, "duration_beats": 1.5, "velocity": 0.8},
    {"bar": 2, "pitch": "E3", "start_beat": 4.03, "duration_beats": 1.47, "velocity": 0.8},
    {"bar": 2, "pitch": "G3", "start_beat": 4.06, "duration_beats": 1.44, "velocity": 0.8},
    {"bar": 2, "pitch": "C4", "start_beat": 4.09, "duration_beats": 1.41, "velocity": 0.8},
    {"bar": 2, "pitch": "E4", "start_beat": 4.12, "duration_beats": 1.38, "velocity": 0.8},
    {"bar": 2, "pitch": "E4", "start_beat": 5.5, "duration_beats": 0.5, "velocity": 0.488},
    {"bar": 2, "pitch": "C4", "start_beat": 5.53, "duration_beats": 0.47, "velocity": 0.488},
    {"bar": 2, "pitch": "G3", "start_beat": 5.56, "duration_beats": 0.44, "velocity": 0.488},
    {"bar": 2, "pitch": "C3", "start_beat": 6, "duration_beats": 2, "velocity": 0.78},
    {"bar": 2, "pitch": "E3", "start_beat": 6.03, "duration_beats": 1.97, "velocity": 0.78},
    {"bar": 2, "pitch": "G3", "start_beat": 6.06, "duration_beats": 1.94, "velocity": 0.78},
    {"bar": 2, "pitch": "C4", "start_beat": 6.09, "duration_beats": 1.91, "velocity": 0.78},
    {"bar": 2, "pitch": "E4", "start_beat": 6.12, "duration_beats": 1.88, "velocity": 0.78},
    {"bar": 3, "pitch": "E2", "start_beat": 8, "duration_beats": 1, "velocity": 0.7, "addons": {"guitar.pick": 0}, "//": "fingerpicking: thumb alternates root and fifth on the beats, fingers between"},
    {"bar": 3, "pitch": "E4", "start_beat": 8, "duration_beats": 1.5, "velocity": 0.6, "addons": {"guitar.pick": 0}},
    {"bar": 3, "pitch": "B2", "start_beat": 9, "duration_beats": 1, "velocity": 0.62, "addons": {"guitar.pick": 0}},
    {"bar": 3, "pitch": "G3", "start_beat": 9.5, "duration_beats": 1, "velocity": 0.5, "addons": {"guitar.pick": 0}},
    {"bar": 3, "pitch": "E2", "start_beat": 10, "duration_beats": 1, "velocity": 0.66, "addons": {"guitar.pick": 0}},
    {"bar": 3, "pitch": "B3", "start_beat": 10.5, "duration_beats": 1, "velocity": 0.52, "addons": {"guitar.pick": 0}},
    {"bar": 3, "pitch": "B2", "start_beat": 11, "duration_beats": 1, "velocity": 0.6, "addons": {"guitar.pick": 0}},
    {"bar": 3, "pitch": "G3", "start_beat": 11.5, "duration_beats": 0.5, "velocity": 0.48, "addons": {"guitar.pick": 0}},
    {"bar": 4, "pitch": "D3", "start_beat": 12, "duration_beats": 1, "velocity": 0.7, "addons": {"guitar.pick": 0}},
    {"bar": 4, "pitch": "F#4", "start_beat": 12, "duration_beats": 1.5, "velocity": 0.6, "addons": {"guitar.pick": 0}},
    {"bar": 4, "pitch": "A2", "start_beat": 13, "duration_beats": 1, "velocity": 0.62, "addons": {"guitar.pick": 0}},
    {"bar": 4, "pitch": "A3", "start_beat": 13.5, "duration_beats": 1, "velocity": 0.5, "addons": {"guitar.pick": 0}},
    {"bar": 4, "pitch": "D3", "start_beat": 14, "duration_beats": 1, "velocity": 0.66, "addons": {"guitar.pick": 0}},
    {"bar": 4, "pitch": "D4", "start_beat": 14.5, "duration_beats": 1, "velocity": 0.52, "addons": {"guitar.pick": 0}},
    {"bar": 4, "pitch": "A2", "start_beat": 15, "duration_beats": 1, "velocity": 0.6, "addons": {"guitar.pick": 0}},
    {"bar": 4, "pitch": "A3", "start_beat": 15.5, "duration_beats": 0.5, "velocity": 0.48, "addons": {"guitar.pick": 0}}
   ]
  }
 ]
}
```
