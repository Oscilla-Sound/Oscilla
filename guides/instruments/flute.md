# flute — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Range C4–C7, sings best C5–C6. Style `model` follows velocity and `dynamics`: soft and airy → warm → bright.

## Phrase
- Write 2–4 bars as one breath. Connect the notes inside a phrase with `"articulation": "legato"`.
- Breathe between phrases: end the last note ¼–½ beat early, or put a rest there.
- Usually don't run more than about 8 bars without a breath: it sounds mechanical. Exception: a soft, repeated ostinato figure (see below), where short gaps between figures count as breaths.
- **How to write the breath (`model`).** Leave a gap of 0.1 s or more: there is no "breathe" mark. The engine lets the air fade before the gap and starts fresh after it, so don't draw that fade with `dynamics`. `check_score` lists a line under `no_breath` when it plays more than 12 s without a gap.

## Changing notes
- Stepwise and leaping notes inside a phrase: `legato` (slurred, the new note speaks at once).
- Phrase starts and repeated notes: default articulation (tongued, a fresh start).
- Never use `glide_beats` or `pitch_bend` on a flute: the engine rounds flute bends to semitone steps (measured in `model` and `retro`), so there is no smooth slide.

## Long notes
- Let vibrato start late (the default does). Use `"expressive"` on the climax only, and `"none"` for a still, pure tone.
- Shape long notes and phrases with track `dynamics`: rise with the line, fall at the phrase end.

## Register
| Range | Sound | Use |
|---|---|---|
| C4–G4 | soft, breathy, weak | quiet colour; keep the accompaniment thin |
| A4–C6 | warm, singing | main melody |
| above C6 | bright, loud | climaxes; usually not `pp` (exception: a brief, distant high note over a very thin texture) |

## Fast notes
The flute is agile: runs and arpeggios work, unlike the violin. Usually use one or two per phrase and keep the rest long; how fast they can go depends on the articulation (next section).

## Avoid
- No breath for 8+ bars.
- Every note at the same velocity.
- Vibrato on short notes.

## When the rules change
- **Fast tempo (count in seconds).** Measured in `model` (5 ms RMS, time to −6 dB of the held level): a flute tone takes 75–300 ms to build (soft and low is slowest), but every note is started early by that much, so tongued notes reach −6 dB about 10–50 ms after the beat and slurred (`legato`) notes 10–20 ms. Tongued and slurred notes, soft ones too, are started early by their own build-up, so don't move wind notes ahead of the beat yourself.
  - Slurred runs stay clear down to about 0.1 s per note (sixteenths at 150 bpm in x/4): 87 % at 0.15 s, 80 % at 0.1 s, 75 % at 0.08 s (share of each note on its new pitch, 16-note scale around C5–C6, velocity 0.7, re-measured 2026-12-28).
  - Tongued runs are a little crisper at the same speed (89 % at 0.1 s); `staccato` is the lightest.
  - Soft and low (C4–G4, velocity ~0.4): notes shorter than ~0.1 s lose 2–7 dB and sound weak. Give such figures more velocity or move them up.
- **Tongued notes in a line (`model`).** When a tongued (non-`legato`) note follows another, the tongue stops the earlier note 20 ms before the new one (never more than 20% of the note), and the new one starts with its tongue push: each note is clearly separated (measured: the 3 ms RMS at the boundary of a 0.15–0.25 s scale dips about −19 dB, a soft "t"; slurred runs dip 0–10 dB). For no gap use `legato`. A note left to ring under the next one (two parts on one track) is not stopped. Measured 2026-12-22.
- **`chip` and `retro`.** Every note speaks within ~15 ms (measured), so the speed limits above don't apply. There is no breath or air-column physics: the phrase-length advice is only musical. `retro` has a built-in 5.2 Hz vibrato that `"none"` cannot remove. `trill` and `flutter` play as normal notes, and a crescendo inside a note changes only the level (the brightening is a `model` feature).
- **Ostinato or trill bed under a melody.** Usually the flute leads; exception: soft repeated figures (broken chords, a `trill` on a held note, in `model`) in the A4–C6 range under a slower melody on another instrument. Keep its velocity below the melody's and tongue or staccato the notes, by the tempo rule above.
- **Low register as a solo colour.** The C4–G4 range is usually too weak to lead; exception: a slow, exposed melody over almost nothing (a held string note or silence), where its breathy colour is the point (general guidance).
- **Pop, game and folk styles.** Short, tongued riffs with `accent` replace the long slurred phrase; vibrato `"none"` on short notes, default vibrato only on held ones (general guidance).

## Sources
- Oscilla `SKILL.md` (Expression, glide and `pitch_bend` rules, flute row) and the flute model's behaviour.
- The rest is general wind-playing practice, not taken from one external source.
- Speech times and slur/tongue settling: measured by rendering single notes and 16-note scale runs in Oscilla (`renderMusicToFile`, 5 ms RMS envelope, 30 ms autocorrelation pitch tracker), 2026-12-22.

## Example (4 bars, D major, 84 bpm)
Two phrases. Phrase 1 ends half a beat early to breathe; phrase 2 starts tongued, repeats A5 tongued, peaks at D6 together with the dynamics, and ends on a long D5 that fades.

```json
{
 "bpm": 84,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.3,
 "length_beats": 16,
 "tracks": [
  {
   "name": "flute",
   "instrument": "flute",
   "volume": 0.8,
   "dynamics": [
    {
     "beat": 0,
     "level": "mp"
    },
    {
     "beat": 11,
     "level": "f"
    },
    {
     "beat": 13,
     "level": "mf"
    },
    {
     "beat": 16,
     "level": "p"
    }
   ],
   "notes": [
    {
     "bar": 1,
     "pitch": "D5",
     "start_beat": 0,
     "duration_beats": 1
    },
    {
     "bar": 1,
     "pitch": "E5",
     "start_beat": 1,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 1,
     "pitch": "F#5",
     "start_beat": 2,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 1,
     "pitch": "A5",
     "start_beat": 3,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 2,
     "pitch": "G5",
     "start_beat": 4,
     "duration_beats": 2,
     "articulation": "legato"
    },
    {
     "bar": 2,
     "pitch": "F#5",
     "start_beat": 6,
     "duration_beats": 1.5,
     "articulation": "legato",
     "//": "phrase end: 0.5 beat short = breath"
    },
    {
     "bar": 3,
     "pitch": "A5",
     "start_beat": 8,
     "duration_beats": 1
    },
    {
     "bar": 3,
     "pitch": "A5",
     "start_beat": 9,
     "duration_beats": 1,
     "//": "repeated note: tongued, not legato"
    },
    {
     "bar": 3,
     "pitch": "B5",
     "start_beat": 10,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 3,
     "pitch": "D6",
     "start_beat": 11,
     "duration_beats": 1,
     "articulation": "legato",
     "//": "peak of the line = peak of the dynamics"
    },
    {
     "bar": 4,
     "pitch": "E5",
     "start_beat": 12,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 4,
     "pitch": "D5",
     "start_beat": 13,
     "duration_beats": 3,
     "articulation": "legato",
     "vibrato": "expressive"
    }
   ]
  }
 ]
}
```
