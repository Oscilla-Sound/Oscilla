# xylophone — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Wooden bars struck with mallets. Range F4–C7. Instant attack, very short ring: every note is a dry "tock".

## Lines
- The xylophone shines at **fast, bouncy figures**: repeated notes, arpeggios, short scales and ostinatos in eighths or sixteenths.
- It usually cannot sing a slow melody: the bar rings only about 0.15–0.35 s (measured, see below), so a longer note is silence after the first instant. For a long note, roll it (`"articulation": "tremolo"`).
- One fast run per phrase is enough; keep the rest in a steady rhythmic figure.

## Strokes
| Idea | JSON |
|---|---|
| normal stroke | plain note, velocity 0.5–0.7 |
| bright, popping accent | `"accent"` (or `"marcato"` for harder) |
| roll on a long note | `"articulation": "tremolo"` |
| two-note double stop | `"pitch": ["C5", "E5"]` (thirds and sixths; not full chords) |

`legato`, `staccato` and `duration_beats` change nothing: the bar stops ringing by itself within about half a second (in `model`, `choke` can cut a short note even shorter).

## Dynamics
- Shape with velocity rather than long `dynamics` ramps: lean on the beat (0.7–0.8), lighter between (0.5–0.6).
- A rising run with growing velocity into an accent is the idiomatic climax.

## Partners
- Doubles a fast flute or high violin line an octave up for a crisp edge, or plays a counter-figure in the gaps of the melody.
- Light accompaniment: pizzicato, a soft bass, light drums. Its character is playful and comic, so it suits cartoonish or bouncy scenes.

## Avoid
- Slow, legato melodies without rolls (usually; exception: rolled melodies, see below).
- Soft low notes under a thick accompaniment: they get lost.
- Full chords on every beat (usually; three-note chords suit slow, solo passages).

## When the rules change
Measured with `renderMusicToFile` (reverb 0, humanize 0). "Ring" = time for one stroke to fall 20 / 40 dB below its peak; "rise" = how many dB each repeated stroke jumps above the previous one's tail (about 10 dB or more = separate, about 5 dB or less = a roll; rule of thumb).
- **Ring time depends on register, not tempo.** `model`: F4 0.34 / 0.76 s, C5 0.23 / 0.54 s, C6 0.14 / 0.30 s, C7 0.08 / 0.17 s. At 60 bpm a quarter note at C6 is a click then silence; at 200 bpm an eighth (0.15 s) sounds almost full. Think in seconds, not beats.
- **Very fast is fine.** Repeated C5 sixteenths stay separate up to 220 bpm (rise 11 dB at 132, 7 dB at 220); 32nds (57 ms at 132 bpm) turn into a roll (5–7 dB). Low notes (F4) blur sooner (7 dB at 180 bpm sixteenths). The xylophone takes the fastest writing of the mallets here.
- **Rolls are 15 strokes/s at any bpm** (engine code), so a roll shorter than ~0.07 s is one stroke.
- **Rolled melody.** A slow, lyrical line works when the long notes are rolled; real players often roll notes of moderate length even when unmarked.
- **`choke`** (`model` only) shortens a short note (C5, 0.25 beat at 60 bpm: 0.27 s instead of 0.54 s to −40 dB). It only matters for low notes at slow tempos.
- **`retro` / `chip`.** `retro` rings about as short as `model` (C5 0.19 / 0.38 s). `chip` is a 50% pulse blip of 0.12–0.14 s at every pitch: `choke` and `staccato` change nothing, `tremolo` still rolls.
- **No slides**: never use `pitch_bend` (fixed pitches). `glide_beats` plays a **glissando**: fast re-struck white-key steps (14–24 per second, a little softer) from the previous note to this one, then this note is struck at the end of the glide time (`"glide_beats": 0.5` = the sweep takes up to half a beat and the note sounds half a beat late).
- **Bass-less texture** (general guidance): in a light, playful cue the xylophone can carry the harmony alone with a broken-chord ostinato. Put the chord root on the beats; the bass and pizzicato can drop out for a few bars.
- **Doubling a slow melody** (general guidance): doubling only the attacks of a sustained flute or violin line (one stroke per melody note, no roll) gives a "pinged" edge without needing a sustain.

## Sources
- https://timbreandorchestration.org/isfee/extreme-orchestration/percussion/mallet-percussion (suits quick scales, arpeggios, repeated notes and tremolos; unsuitable for slow lyrical lines; rolls sustain; often doubles high violin or flute; players roll notes of moderate to long length even when unmarked; three-mallet chords only for solo writing at slow tempos)

## Example (4 bars, C major, 132 bpm)
A bouncy arpeggio ostinato, a sixteenth run rising into an accent, and a rolled final note; pizzicato bass below.

```json
{
 "bpm": 132,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.2,
 "length_beats": 16,
 "tracks": [
  {
   "name": "xylophone",
   "instrument": "xylophone",
   "volume": 0.75,
   "notes": [
    {"bar": 1, "pitch": "C5", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.8, "//": "bouncy eighths: the xylophone's natural speed"},
    {"bar": 1, "pitch": "E5", "start_beat": 0.5, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 1, "pitch": "G5", "start_beat": 1, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 1, "pitch": "E5", "start_beat": 1.5, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 1, "pitch": "C6", "start_beat": 2, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 1, "pitch": "G5", "start_beat": 2.5, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 1, "pitch": "E5", "start_beat": 3, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 1, "pitch": "G5", "start_beat": 3.5, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 2, "pitch": "D5", "start_beat": 4, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 2, "pitch": "F5", "start_beat": 4.5, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 2, "pitch": "A5", "start_beat": 5, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 2, "pitch": "F5", "start_beat": 5.5, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 2, "pitch": "B5", "start_beat": 6, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 2, "pitch": "G5", "start_beat": 6.5, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 2, "pitch": "D5", "start_beat": 7, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 2, "pitch": "B4", "start_beat": 7.5, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 3, "pitch": "C5", "start_beat": 8, "duration_beats": 0.25, "velocity": 0.55, "//": "one fast run per phrase, rising into the accent"},
    {"bar": 3, "pitch": "D5", "start_beat": 8.25, "duration_beats": 0.25, "velocity": 0.5900000000000001},
    {"bar": 3, "pitch": "E5", "start_beat": 8.5, "duration_beats": 0.25, "velocity": 0.63},
    {"bar": 3, "pitch": "F5", "start_beat": 8.75, "duration_beats": 0.25, "velocity": 0.67},
    {"bar": 3, "pitch": "G5", "start_beat": 9, "duration_beats": 0.25, "velocity": 0.7100000000000001},
    {"bar": 3, "pitch": "A5", "start_beat": 9.25, "duration_beats": 0.25, "velocity": 0.75},
    {"bar": 3, "pitch": "B5", "start_beat": 9.5, "duration_beats": 0.25, "velocity": 0.79},
    {"bar": 3, "pitch": "C6", "start_beat": 9.75, "duration_beats": 0.25, "velocity": 0.8300000000000001},
    {"bar": 3, "pitch": "E6", "start_beat": 10, "duration_beats": 0.5, "velocity": 0.9, "articulation": "accent"},
    {"bar": 3, "pitch": "D6", "start_beat": 11, "duration_beats": 0.5, "velocity": 0.7},
    {"bar": 4, "pitch": "C6", "start_beat": 12, "duration_beats": 3, "velocity": 0.7, "articulation": "tremolo", "//": "long note = roll; a single stroke would die at once"}
   ]
  },
  {
   "name": "bass",
   "instrument": "pizzicato",
   "volume": 0.6,
   "notes": [
    {"bar": 1, "pitch": "C3", "start_beat": 0, "duration_beats": 1, "velocity": 0.8},
    {"bar": 1, "pitch": "G2", "start_beat": 2, "duration_beats": 1, "velocity": 0.7},
    {"bar": 2, "pitch": "G2", "start_beat": 4, "duration_beats": 1, "velocity": 0.8},
    {"bar": 2, "pitch": "B2", "start_beat": 6, "duration_beats": 1, "velocity": 0.7},
    {"bar": 3, "pitch": "C3", "start_beat": 8, "duration_beats": 1, "velocity": 0.8},
    {"bar": 3, "pitch": "G2", "start_beat": 10, "duration_beats": 1, "velocity": 0.7},
    {"bar": 4, "pitch": "C3", "start_beat": 12, "duration_beats": 2, "velocity": 0.8}
   ]
  }
 ]
}
```
