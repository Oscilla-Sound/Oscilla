# organ — how to play it

General writing guidance for Oscilla's `retro`, `chip` and `model` styles. Copy the ideas, not the notes.

Range C2–C6. The sound differs by style: `retro` is a drawbar organ (16'/8'/4'/2⅔'/2') with key click and tremolo; `chip` is a 50% (square) pulse; `model` is a pipe organ (flue pipes with a little chiff). Churches, castles, spooky dungeons.

## Role
- Sustained harmony or a pad; hymn-like chords; a grand or eerie lead.
- A full organ texture: melody, inner chords and a low "pedal" line as separate `organ` tracks.

## Sustain and loudness
- A note sounds at full level for exactly as long as it is held, then stops: no decay, no pedal.
- In `model`, velocity does not change the level (pipe wind is regulated). For more weight add notes or octaves, or raise track `volume`. In `retro` and `chip` velocity still changes the level.

## Phrase
- In hymns and slow pieces, phrasing comes from the release: hold notes `legato` inside a phrase, and lift the last chord a little early (¼ beat) before a cadence or a new phrase.
- Hold common tones between chords; move the other voices by step.
- Emphasis comes from the music: a longer note, a fresh attack after a lift, a peak in the line.

## Register
| Range | Sound | Use |
|---|---|---|
| C2–B2 | deep | pedal line, roots and fifths, long notes |
| C3–C5 | full | chords (three notes, inside an octave) |
| above C5 | bright, piping | melody, sparingly |

## Techniques
| Idea | JSON |
|---|---|
| hymn chord | `"pitch": ["F3","A3","D4"], "duration_beats": 3, "articulation": "legato"` |
| lift / breath | end the note ¼ beat before the next |
| pedal line | a separate `organ` track, one low note per bar |
| detached | `"articulation": "staccato"` for a spooky, dry figure |
| repeated chord | `"articulation": "tremolo"` |

## Partners
- `choir` and `pad_strings`: use one as the pad or put them an octave apart.
- `bell`, `harp` for sparkle above; `timpani` for drama.
- Reverb 0.4–0.5 for a church or castle hall.

## Avoid
- Stacked thirds below C3 (pedal plus a low chord note a third apart). A pedal line that steps through the third (passing note, inversion) is fine.
- Bends: never (fixed pitches). `glide_beats` plays a **glissando**: fast re-struck white-key steps (14–24 per second, a little softer) from the previous note to this one, then this note at the end of the glide time. A theatre-organ effect; a church organ rarely uses it.
- Usually: thick chords in every register at once, because the sustain stacks up. Exception: one "full organ" chord at a climax or final cadence (general guidance).

## When the rules change
Measured with `renderMusicToFile`, reverb 0, 5 ms RMS envelope, C4 and C2. The stab test repeats a C–E–G chord, each note half its slot.
- **Speech time by style.** `retro` reaches −6 dB in 5 ms, with key click. `chip` reaches −6 dB within 5 ms. `model` reaches −6 dB in 31 ms but comes within 1 dB of full only after 142 ms at C4 (52 ms at C2), because the pipe's fundamental builds last. The release falls 20 dB in 37 ms (`retro`), 58 ms (`chip`) and 59 ms (`model`).
- **Stabs are clean in every style.** Eighth-note stabs at 120 bpm drop to silence between hits, and sixteenths at 120 bpm still drop by 33 dB or more. In `model`, very short notes fall a little short: a 30 ms note reaches 2.7 dB under full, a 0.12 s note 1.1 dB, a 0.2 s note 0.4 dB. Fast `model` runs (under about 0.1 s per note) therefore sound lighter and more chiffy.
- **Rhythmic stabs (rock, gospel, soul) suit `retro`.** The `retro` drawbar sound fits short 2–3-note chords on offbeats with space between them, and swells through track `dynamics` (the expression pedal). Velocity accents work in `retro` and `chip`. In `model`, velocity does not change the level, so accent a stab by adding notes or holding it longer (general guidance for the genre advice).
- **The sustained hymn suits `model`.** Use the legato, common-tone phrasing above with a separate pedal track and reverb 0.4–0.5.
- **In `chip`** it is a square pulse with clean stops. It can play a second melody or an arpeggio next to `lead_8bit`; it doesn't have to be a pad.
- **Spooky dungeon.** Short, detached `staccato` single notes or thin intervals often work better than full chords (general guidance).

## Sources
- https://organ.byu.edu/organtutor/general_concepts/organ_tone/articulation/page2.htm
- https://organ.byu.edu/organtutor/general_concepts/touch/legato/page2.htm
- https://en.wikipedia.org/wiki/Expression_pedal

## Example (4 bars, D minor, 3/4, 72 bpm, `model`)
A hymn in three `organ` tracks: melody, held chords (common tone D kept), pedal roots. All parts lift a quarter beat before the final chord.

```json
{
 "bpm": 72,
 "time_signature": "3/4",
 "style": "model",
 "reverb": 0.45,
 "length_beats": 12,
 "tracks": [
  {
   "name": "organ melody",
   "instrument": "organ",
   "volume": 0.7,
   "notes": [
    {"bar": 1, "pitch": "A4", "start_beat": 0, "duration_beats": 1},
    {"bar": 1, "pitch": "D5", "start_beat": 1, "duration_beats": 1, "articulation": "legato"},
    {"bar": 1, "pitch": "C5", "start_beat": 2, "duration_beats": 1, "articulation": "legato"},
    {"bar": 2, "pitch": "Bb4", "start_beat": 3, "duration_beats": 1.5, "articulation": "legato"},
    {"bar": 2, "pitch": "A4", "start_beat": 4.5, "duration_beats": 0.5, "articulation": "legato"},
    {"bar": 2, "pitch": "G4", "start_beat": 5, "duration_beats": 1, "articulation": "legato"},
    {"bar": 3, "pitch": "A4", "start_beat": 6, "duration_beats": 2.75, "articulation": "legato", "//": "same early lift as the chords"},
    {"bar": 4, "pitch": "D4", "start_beat": 9, "duration_beats": 3, "//": "fresh attack after the lift"}
   ]
  },
  {
   "name": "organ chords",
   "instrument": "organ",
   "volume": 0.55,
   "notes": [
    {"bar": 1, "pitch": ["F3", "A3", "D4"], "start_beat": 0, "duration_beats": 3, "articulation": "legato", "//": "held chords: the pipe sounds as long as the key is down"},
    {"bar": 2, "pitch": ["G3", "Bb3", "D4"], "start_beat": 3, "duration_beats": 3, "articulation": "legato", "//": "D held as a common tone"},
    {"bar": 3, "pitch": ["E3", "A3", "C#4"], "start_beat": 6, "duration_beats": 2.75, "//": "lift a quarter-beat early: the organist's breath before the cadence"},
    {"bar": 4, "pitch": ["F3", "A3", "D4"], "start_beat": 9, "duration_beats": 3, "articulation": "legato"}
   ]
  },
  {
   "name": "organ pedal",
   "instrument": "organ",
   "volume": 0.6,
   "notes": [
    {"bar": 1, "pitch": "D2", "start_beat": 0, "duration_beats": 3},
    {"bar": 2, "pitch": "G2", "start_beat": 3, "duration_beats": 3, "articulation": "legato"},
    {"bar": 3, "pitch": "A2", "start_beat": 6, "duration_beats": 2.75, "articulation": "legato"},
    {"bar": 4, "pitch": "D2", "start_beat": 9, "duration_beats": 3}
   ]
  }
 ]
}
```
