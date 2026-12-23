# bass_guitar — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

4-string electric bass, played with the fingers. Range E1–C4, open strings E1 A1 D2 G2. Style `model` is a physical bass into a DI. Usually write single notes, not chords (double stops are the exception, see below).

## The line
- Usually play the chord root on beat 1 of every chord change, and repeat it on the downbeat when a chord lasts several bars. Exceptions: inversions and pedal points (below).
- After the root, the fifth and the octave are the safest notes. Root–fifth–octave lines fit almost any chord.
- Approach the next root from a semitone below or above on the last off-beat of the bar.
- Lock the rhythm to the kick drum: put bass notes where the kick plays. Rests and short notes make the groove.
- Stay mostly in E1–G2. Higher notes thin the bottom of the mix and can clash with guitars or the melody; short fills and melodic answers up there are fine.

## Note length
- Note length is part of the groove: long notes for ballads, `staccato` (fretting-hand damp) for funk and dance.
- A root held across the bar fills space; a short root plus rests leaves room for the drums.

## Tone
| Add-on | Values | Use |
|---|---|---|
| `guitar.pick` | 0 fingers (default) … 1 pick | pick = brighter, clearer attack for rock |
| `guitar.pickup` | 0 neck … 1 bridge | neck = round, deep; bridge = growly, cutting |
| `guitar.palm_mute` | 0 … 1 | muted, thumpy notes |
| `guitar.drive` | 0 … 1 | DI gain: grit for rock |
| `bass.slap` / `bass.pop` | 0 … 1 | thumb slap on low roots, pop on the octave (one or the other per note) |

## Techniques
| Technique | JSON |
|---|---|
| hammer-on / pull-off | `"articulation": "legato"` on the second note |
| slide into a note | `"glide_beats": 0.25` + `"articulation": "legato"` (a semitone is continuous, wider = fret steps) |
| ghost note | `"articulation": "staccato"`, velocity about 0.35 |
| choke | `"articulation": "choke"` |
| harmonics | `"articulation": "harmonics"`, sounds an octave above the written pitch (write the note you'd fret) |

Slap groove: thumb on the root (`bass.slap`), pop the octave (`bass.pop`), soft staccato slaps as ghost notes, `legato` for hammer-ons.

## Partners
- Bass and kick are one unit; write them together, before the chords.
- Keyboards and guitars should leave the bass register free: no piano left hand on the same roots in the same octave.

## Avoid
- Stacked thirds in a chord below about A2 (e.g. `["A1","C#2"]`) and busy fills below A1: they turn into rumble. A *line* that steps onto the third is different (see below).
- A note on every eighth with no rests (usually; driving rock and dance 8ths are the exception).
- Lines that drift above C3 for long, unless the bass is the solo voice.

## When the rules change
Measured in Oscilla: one 0.5 s note, velocity 0.7, `reverb` 0, `humanize` 0; time from the onset until the level is 20 / 40 dB below its peak.
- **Ring.** `model`, plain note: E1 stays within 20 dB for 1.8 s, A1 1.6 s, D2 1.5 s, whatever the written length; `guitar.drive` 0.8 adds a little (E1 2.1 s). `choke` stops at the written end, `staccato` at 45% of it, `guitar.palm_mute` 1 at about 0.1 s (0.5: 0.13–0.18 s).
- **Fast lines.** Two low notes ringing over each other muddy the bottom. For 16th-note or fast 8th lines, write each note no longer than its spacing and use `staccato` or `palm_mute` on most of them; at slow tempos let roots ring (general guidance from the ring times above).
- **The third in the line.** A bass note on the chord's third is normal: first inversion (C/E: E under a C chord), passing notes in a walking line, a stepwise descent (C–B–A). Only stacking the third *on top of* a low root in a chord muddies.
- **Pedal point.** Holding or repeating one note (usually the tonic or the dominant) while the chords change above it builds tension; then the root-on-beat-1 rule is suspended on purpose.
- **Walking bass (jazz, swing).** Quarter notes every beat, root on beat 1, chord tones and chromatic approach notes on 2–4, no rests: the "leave space" advice flips here.
- **Melodic fills and solos.** At the end of a phrase or section, a short fill in A1–C3, or a melody up to C4 with `legato` hammer-ons and slides. Double stops (fifths or tenths, e.g. `["D2","A2"]`, `["C2","E3"]`) render cleanly above about C2.
- **Pick, finger, slap.** `guitar.pick` 1 for a bright rock or punk 8th-note line; fingers (0) for soul, ballads and reggae; `bass.slap` / `bass.pop` for funk.
- **`retro` / `chip`.** Add-ons (`guitar.pick`, `palm_mute`, `drive`, `bass.slap` / `bass.pop`), `choke` and harmonics are `model` only, and `legato` re-plucks instead of a hammer-on. `retro` notes are short by themselves (E1: 0.8 s to −20 dB); in `chip` they end at the written length.

## Sources
- https://www.guitarworld.com/lessons/guitarists-guide-playing-bass
- https://www.premierguitar.com/articles/A_Walking_Tour_of_Bass_Lines
- https://hub.yamaha.com/guitars/bass/how-to-construct-walking-basslines
- https://en.wikipedia.org/wiki/Pedal_point

## Example (4 bars, A minor, 100 bpm)
Am–F–C–G with kick and snare. Each bar: root with the kick, a short repeat, the fifth, the octave, then a semitone approach note into the next root.

```json
{
 "bpm": 100,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.15,
 "length_beats": 16,
 "tracks": [
  {
   "name": "bass",
   "instrument": "bass_guitar",
   "volume": 0.85,
   "notes": [
    {"bar": 1, "pitch": "A1", "start_beat": 0, "duration_beats": 1.25, "velocity": 0.85, "//": "root on the downbeat, with the kick"},
    {"bar": 1, "pitch": "A1", "start_beat": 1.5, "duration_beats": 0.4, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 1, "pitch": "E2", "start_beat": 2, "duration_beats": 0.9, "velocity": 0.75, "//": "fifth: the safest note after the root"},
    {"bar": 1, "pitch": "A2", "start_beat": 3, "duration_beats": 0.45, "velocity": 0.72},
    {"bar": 1, "pitch": "E1", "start_beat": 3.5, "duration_beats": 0.45, "velocity": 0.68, "//": "approach note a semitone from the next root (F1)"},
    {"bar": 2, "pitch": "F1", "start_beat": 4, "duration_beats": 1.25, "velocity": 0.85},
    {"bar": 2, "pitch": "F1", "start_beat": 5.5, "duration_beats": 0.4, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 2, "pitch": "C2", "start_beat": 6, "duration_beats": 0.9, "velocity": 0.75},
    {"bar": 2, "pitch": "F2", "start_beat": 7, "duration_beats": 0.45, "velocity": 0.72},
    {"bar": 2, "pitch": "B1", "start_beat": 7.5, "duration_beats": 0.45, "velocity": 0.68},
    {"bar": 3, "pitch": "C2", "start_beat": 8, "duration_beats": 1.25, "velocity": 0.85},
    {"bar": 3, "pitch": "C2", "start_beat": 9.5, "duration_beats": 0.4, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 3, "pitch": "G2", "start_beat": 10, "duration_beats": 0.9, "velocity": 0.75},
    {"bar": 3, "pitch": "C3", "start_beat": 11, "duration_beats": 0.45, "velocity": 0.72},
    {"bar": 3, "pitch": "F#1", "start_beat": 11.5, "duration_beats": 0.45, "velocity": 0.68},
    {"bar": 4, "pitch": "G1", "start_beat": 12, "duration_beats": 1.25, "velocity": 0.85},
    {"bar": 4, "pitch": "G1", "start_beat": 13.5, "duration_beats": 0.4, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 4, "pitch": "D2", "start_beat": 14, "duration_beats": 0.9, "velocity": 0.75},
    {"bar": 4, "pitch": "G2", "start_beat": 15, "duration_beats": 0.45, "velocity": 0.72},
    {"bar": 4, "pitch": "G#1", "start_beat": 15.5, "duration_beats": 0.45, "velocity": 0.68, "//": "semitone below A1: leads back to bar 1"}
   ]
  },
  {
   "name": "drums",
   "instrument": "drum_kit",
   "volume": 0.6,
   "notes": [
    {"bar": 1, "pitch": "C2", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.85},
    {"bar": 1, "pitch": "D2", "start_beat": 1, "duration_beats": 0.5, "velocity": 0.75},
    {"bar": 1, "pitch": "C2", "start_beat": 1.5, "duration_beats": 0.5, "velocity": 0.7},
    {"bar": 1, "pitch": "C2", "start_beat": 2.5, "duration_beats": 0.5, "velocity": 0.65},
    {"bar": 1, "pitch": "D2", "start_beat": 3, "duration_beats": 0.5, "velocity": 0.78},
    {"bar": 2, "pitch": "C2", "start_beat": 4, "duration_beats": 0.5, "velocity": 0.85},
    {"bar": 2, "pitch": "D2", "start_beat": 5, "duration_beats": 0.5, "velocity": 0.75},
    {"bar": 2, "pitch": "C2", "start_beat": 5.5, "duration_beats": 0.5, "velocity": 0.7},
    {"bar": 2, "pitch": "C2", "start_beat": 6.5, "duration_beats": 0.5, "velocity": 0.65},
    {"bar": 2, "pitch": "D2", "start_beat": 7, "duration_beats": 0.5, "velocity": 0.78},
    {"bar": 3, "pitch": "C2", "start_beat": 8, "duration_beats": 0.5, "velocity": 0.85},
    {"bar": 3, "pitch": "D2", "start_beat": 9, "duration_beats": 0.5, "velocity": 0.75},
    {"bar": 3, "pitch": "C2", "start_beat": 9.5, "duration_beats": 0.5, "velocity": 0.7},
    {"bar": 3, "pitch": "C2", "start_beat": 10.5, "duration_beats": 0.5, "velocity": 0.65},
    {"bar": 3, "pitch": "D2", "start_beat": 11, "duration_beats": 0.5, "velocity": 0.78},
    {"bar": 4, "pitch": "C2", "start_beat": 12, "duration_beats": 0.5, "velocity": 0.85},
    {"bar": 4, "pitch": "D2", "start_beat": 13, "duration_beats": 0.5, "velocity": 0.75},
    {"bar": 4, "pitch": "C2", "start_beat": 13.5, "duration_beats": 0.5, "velocity": 0.7},
    {"bar": 4, "pitch": "C2", "start_beat": 14.5, "duration_beats": 0.5, "velocity": 0.65},
    {"bar": 4, "pitch": "D2", "start_beat": 15, "duration_beats": 0.5, "velocity": 0.78}
   ]
  }
 ]
}
```
