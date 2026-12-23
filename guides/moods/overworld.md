# overworld — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes.

## Purpose & feel
The world map or open field: the player travels, explores and returns here between towns and dungeons, often for a long time. The music says "go on, the world is big": forward motion, a confident tune you remember, steady pulse. A seamless loop (`loop: true`) that must survive dozens of repeats.

## Settings
- **bpm** 120–140; **meter** 4/4.
- **Mode**: major (C major, or any key via `transpose`). A bar of the relative minor (vi) adds longing without losing the brightness.
- **Length**: 8 bars minimum, 16–32 preferred for a cue heard this often (at 132 bpm, 16 bars ≈ 29 s).
- **Style**: `retro` for the classic synth-orchestra adventure, `chip` for pixel-art (the same score renders in both), `model` for an orchestral field theme.

## Palette & roles
| Role | `retro` / `chip` | `model` (orchestral) |
|---|---|---|
| Melody | `lead_8bit`, `violin`, `flute` | `violin` or `french_horn` (A), `trumpet` an octave up for the peak |
| Harmony | `synth_brass` stabs, `pad_strings` | `string_section` sustained, `french_horn` thirds |
| Busy layer | `bass_synth` octave eighths, or a `lead_8bit` arpeggio | `pizzicato` or `cello` eighths (bows at 130 bpm speak slowly; plucks don't) |
| Bass | `bass_synth` | `contrabass` (half notes), `timpani` on downbeats |
| Percussion | `drum_kit` rock pattern (kick 1/3, snare 2/4, hats on eighths) | `drum_kit` as snare-march or `timpani` + crash at section starts |

## Density targets (check with `check_score`, CLI `oscilla check`; targets, not hard rules)
- **Tracks**: 4–6 in `retro`/`chip` (the example has 4), 6–10 for an orchestral version; more than that belongs to an epic cue.
- **avg active** 2.5–4.5 in `retro`/`chip` (example 3.1: drum notes and stabs are short); the orchestral examples in `examples/` run about 4–10.
- **max busy** 2–3 including drums: bass eighths + drums, plus the lead in its busiest bars. A fourth busy layer is battle density.
- **Melody** 3–6 notes per bar (example 4.2), mixing eighths with held notes; it is the most rhythmic voice after the drums.
- **Whole ensemble silent** ≤ 1% (only the gaps between short notes; example 0.2%). The groove never stops.

## Form
- 8 bars: A (4) + A′ (4), A′ climbing higher than A; a pickup in the last bar into bar 1.
- 16–32 bars: A–A′–B–A″. B goes to IV or vi, drops the drums to hats or the melody to a lower instrument for 4–8 bars, then A″ returns with everything. Put the loop's biggest moment in the middle (B→A″), not in the last bar.
- Crash on beat 1 of a new section inside the loop, not on bar 1 of the loop itself (it would hit every repeat).

## Harmony & melody tips
- **I–V–vi–IV** (uplifting) is the default; **I–IV–V–I** for plain heroic; **IV–V–I** in the last bars to push back to the top. One chord per bar keeps the pulse clear.
- Open on a rising tonic-triad figure (C–E–G–C) and land on chord tones on each downbeat. Repeat the motif, vary its end, go higher in the second half.
- Brass or pad on chord tones in C4–A4, under the melody; bass roots in octave 1–2, octave-jumping eighths for drive.
- End on V, or put the leading tone (B in C) on the last offbeat so bar 1 resolves it.

## Notes, accidentals and meter
Write sharps as `#` and flats as `b` (`"F#5"`, `"Bb4"`); `"B4"` is B natural. Oscilla only hears the pitch, so spell in the key so chords are easy to check. For another key, write in C and set each pitched track's `transpose`.
- **Scales**: C major `C D E F G A B` (no accidentals); G major `G A B C D E F#`. B (in C) is the leading tone: it wants to go up to C, which is why a B on the last off-beat pulls the loop back to bar 1.
- **Mixolydian lift**: lower the 7th: C Mixolydian `C D E F G A Bb`. The Bb is the colour note, and its chord ♭VII (`Bb D F`) gives the open-road, wide-sky feel: **I–♭VII–IV–I** (C–Bb–F–C). In those bars the melody uses Bb, never B: a B in the tune over a Bb chord is a semitone clash.
- **Borrowed chords for a heroic return**: **♭VI–♭VII–I** (`Ab C Eb` → `Bb D F` → `C E G`) in the last two bars borrows Ab and Bb from C minor and lands on a bright tonic. Use it once, as the turnaround, not as the loop's main progression; the melody follows the borrowed notes (Ab, Eb, Bb) in those bars.
- **Chromatic notes**: passing or neighbour notes on off-beat eighths between chord tones, left by step (`F4 F#4 G4` on 2.5–3; `E5 D#5 E5`). On downbeats stay on chord tones; a held chromatic note on beat 1 sounds like an error in a bright loop.
- **Melody**: an octave to a 10th, e.g. `lead_8bit` or flute C5–E6. Open with a rising tonic-triad figure (C–E–G–C), mostly steps after it, leaps of a 4th–6th to start phrases. The highest note (e.g. E6 or A5) comes once, in A′ or the B→A″ return, not in the last bar.
- **Meter 4/4** (`"4/4"`, bpm in quarters): the melody mixes eighths and held notes (quarter, half). Drive comes from syncopation: anticipate a downbeat by an eighth (a note on 3.5 held through the barline), or put brass stabs on 1 and the and-of-2 (`0`, `1.5`).
- **Gallop / march**: dotted eighth + sixteenth (`dur 0.75` + `0.25`: notes on `0`, `0.75`, `1`, `1.75`) in snare or a trumpet call; keep it to one layer.
- **Tresillo** 3+3+2 (notes on `0`, `1.5`, `3` in eighths) in the bass or the stabs pushes against the 4/4 without breaking it.
- **Sailing / flying in 6/8 or 3/4**: `"6/8"` means `bpm` counts eighths and a bar has 6 beats (pulse on 0 and 3); a dotted-quarter pulse of 60–70 is bpm 180–210. In 3/4 a hemiola before the loop point (two bars regrouped as 2+2+2 beats) gives a lift without a fill.
- **No swing** in the main loop; a swung town or tavern variant belongs to the village guide.
- Oscilla adds no metric accent: give beat 0 the bass root, the kick and a higher `velocity`; keep off-beat hats softer.

## Avoid
- Minor-key ostinatos and harmonic-minor V chords: that is battle or dungeon.
- A big tom fill or crescendo in the last bar: the seam then shouts every 15–30 s.
- Busy everything: lead runs + arpeggio + bass eighths + 16th hats all at once.
- Slow-speaking instruments (horn, trombone, `string_section`) on fast eighths in `model`; give them held notes.

## When the rules change
- **Chip**: three melodic voices plus noise drums is the authentic size (lead, arpeggio or harmony, bass). Arpeggios can stand in for chords; `humanize` stays 0.
- **Orchestral (`model`)**: drop the rock kit, use pizzicato or cello eighths for the drive, horns for the theme, strings sustained above the brass; follow SKILL §4 "Orchestration for epic cues" at a lighter dynamic (mf, not ff).
- **Night or rain overworld**: 110–120 bpm, hats only, melody on `flute` or `oboe`, add `pad_strings`; it moves toward the village guide.
- **Sailing / flying**: 3/4 or 6/8 is common for a sweeping feel; the busy layer becomes a broken-chord arpeggio, the drums a soft waltz pattern.
- **Departure from basics.md**: no whole-ensemble breath; breathe by dropping a layer (drums to hats, lead resting a bar) inside the loop.

## Sources
- https://happymag.tv/continuous-atmosphere-the-art-of-looping-soundtracks-for-video-games/ (keep dynamic variation mid-loop, no dramatic fill or crescendo at the seam, a repetitive but stimulating groove)
- https://www.makeuseof.com/how-to-create-music-loop-video-games/ (checking a loop by playing it twice in a row; extra bars as a transition when the seam doesn't work)
- https://geekanduke.itch.io/fantasy-rpg-music-pack/devlog/213599/devlog-3-composing-another-loop-ostinatos-and-using-repetition-at-the-right-time (ostinatos and slight variation of repeats; adding layers in the B section)
- Density numbers: measured with `check_score` on the example below and the orchestral examples in `examples/`. Palette, chip size and variants: general guidance.
- Open Music Theory, Gotham & Lavengood, "Diatonic Modes": https://viva.pressbooks.pub/openmusictheory/chapter/diatonic-modes/ and Hamm, "Introduction to Diatonic Modes and the Chromatic Scale": https://viva.pressbooks.pub/openmusictheory/chapter/intro-to-diatonic-modes-and-the-chromatic-scale/ (colour notes: Lydian ♯4, Mixolydian ♭7, Dorian ♮6, Phrygian ♭2; major pentatonic = scale without 4 and 7).
- Open Music Theory, Jarvis, "Modal Mixture": https://viva.pressbooks.pub/openmusictheory/chapter/modal-mixture/ and *Integrated Music Theory* 16a, "An introduction to mode mixture": https://intmus.github.io/inttheory/16-mode-mixture/a1-ex-intromodemix.html (iv, ♭VI, ♭VII borrowed from the parallel minor keep their function; Picardy third).
- Open Music Theory, Peterson, "Embellishing Tones": https://viva.pressbooks.pub/openmusictheory/chapter/embellishing-tones/ (passing and neighbour notes by step; appoggiaturas and suspensions on the stronger beat, escape tones and anticipations on the weaker).
- Open Music Theory, Gotham, Hamm & Hughes, "Other Rhythmic Essentials": https://viva.pressbooks.pub/openmusictheory/chapter/other-rhythmic-essentials/ (syncopation by ties, dots and rests; triplets).
- Open Music Theory, Gotham & Hamm, "Compound Meter and Time Signatures": https://viva.pressbooks.pub/openmusictheory/chapter/compound-meters-and-time-signatures/ (6/8, 12/8: the beat divides in three).
- Open Music Theory, Gotham & Lavengood, "Metrical Dissonance": https://viva.pressbooks.pub/openmusictheory/chapter/metrical-dissonance/ (hemiola: two bars of 3 regrouped in 2s, often before cadences; tresillo 3+3+2; displacement).
- Pitch and meter section: ♭VI–♭VII–I as a heroic turnaround, the B-over-B♭ clash, melody ranges and the gallop figure: general guidance.

## Example (8-bar loop, C major, 132 bpm, `retro`; also renders in `chip`)
I–V–vi–IV twice. `lead_8bit` tune climbing higher in A′, `synth_brass` stabs on 1 and the and-of-2, octave-jumping `bass_synth` eighths, rock drums; the last offbeat is a B4 pickup into bar 1. `check_score`: 4 tracks, avg active 3.1, max busy 3, lead 4.2 notes/bar, ensemble silent 0.2%; render: no warnings, clipped 0, limiter 0 dB.

```json
{
 "title": "Open Road (overworld loop)",
 "bpm": 132,
 "time_signature": "4/4",
 "style": "retro",
 "reverb": 0.15,
 "loop": true,
 "length_beats": 32,
 "tracks": [
  {
   "name": "lead",
   "instrument": "lead_8bit",
   "volume": 0.75,
   "pan": 0,
   "notes": [
    {"bar": 1, "pitch": "C5", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.8, "//": "A: a rising call-to-adventure figure on the tonic"},
    {"bar": 1, "pitch": "E5", "start_beat": 0.5, "duration_beats": 0.5, "velocity": 0.75},
    {"bar": 1, "pitch": "G5", "start_beat": 1, "duration_beats": 1, "velocity": 0.8},
    {"bar": 1, "pitch": "C6", "start_beat": 2, "duration_beats": 1.5, "velocity": 0.85},
    {"bar": 1, "pitch": "B5", "start_beat": 3.5, "duration_beats": 0.5, "velocity": 0.72},
    {"bar": 2, "pitch": "B5", "start_beat": 4, "duration_beats": 1, "velocity": 0.8},
    {"bar": 2, "pitch": "G5", "start_beat": 5, "duration_beats": 1, "velocity": 0.75},
    {"bar": 2, "pitch": "D5", "start_beat": 6, "duration_beats": 2, "velocity": 0.75},
    {"bar": 3, "pitch": "C5", "start_beat": 8, "duration_beats": 0.5, "velocity": 0.78},
    {"bar": 3, "pitch": "E5", "start_beat": 8.5, "duration_beats": 0.5, "velocity": 0.75},
    {"bar": 3, "pitch": "A5", "start_beat": 9, "duration_beats": 1, "velocity": 0.8},
    {"bar": 3, "pitch": "C6", "start_beat": 10, "duration_beats": 1, "velocity": 0.82},
    {"bar": 3, "pitch": "B5", "start_beat": 11, "duration_beats": 0.5, "velocity": 0.72},
    {"bar": 3, "pitch": "A5", "start_beat": 11.5, "duration_beats": 0.5, "velocity": 0.72},
    {"bar": 4, "pitch": "A5", "start_beat": 12, "duration_beats": 1.5, "velocity": 0.8},
    {"bar": 4, "pitch": "G5", "start_beat": 13.5, "duration_beats": 0.5, "velocity": 0.72},
    {"bar": 4, "pitch": "F5", "start_beat": 14, "duration_beats": 1, "velocity": 0.75, "//": "phrase end: one beat of air in the lead"},
    {"bar": 5, "pitch": "C5", "start_beat": 16, "duration_beats": 0.5, "velocity": 0.8, "//": "A': same start, climbs higher"},
    {"bar": 5, "pitch": "E5", "start_beat": 16.5, "duration_beats": 0.5, "velocity": 0.75},
    {"bar": 5, "pitch": "G5", "start_beat": 17, "duration_beats": 1, "velocity": 0.8},
    {"bar": 5, "pitch": "C6", "start_beat": 18, "duration_beats": 1, "velocity": 0.85},
    {"bar": 5, "pitch": "E6", "start_beat": 19, "duration_beats": 1, "velocity": 0.88},
    {"bar": 6, "pitch": "D6", "start_beat": 20, "duration_beats": 1.5, "velocity": 0.85},
    {"bar": 6, "pitch": "B5", "start_beat": 21.5, "duration_beats": 0.5, "velocity": 0.75},
    {"bar": 6, "pitch": "G5", "start_beat": 22, "duration_beats": 2, "velocity": 0.78},
    {"bar": 7, "pitch": "A5", "start_beat": 24, "duration_beats": 0.5, "velocity": 0.78},
    {"bar": 7, "pitch": "B5", "start_beat": 24.5, "duration_beats": 0.5, "velocity": 0.78},
    {"bar": 7, "pitch": "C6", "start_beat": 25, "duration_beats": 1, "velocity": 0.82},
    {"bar": 7, "pitch": "E6", "start_beat": 26, "duration_beats": 1, "velocity": 0.88},
    {"bar": 7, "pitch": "D6", "start_beat": 27, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 7, "pitch": "C6", "start_beat": 27.5, "duration_beats": 0.5, "velocity": 0.78},
    {"bar": 8, "pitch": "A5", "start_beat": 28, "duration_beats": 2, "velocity": 0.8},
    {"bar": 8, "pitch": "G5", "start_beat": 30, "duration_beats": 1, "velocity": 0.75},
    {"bar": 8, "pitch": "B4", "start_beat": 31.5, "duration_beats": 0.5, "velocity": 0.7, "//": "pickup: the leading tone pulls back to C5 in bar 1"}
   ]
  },
  {
   "name": "brass stabs",
   "instrument": "synth_brass",
   "volume": 0.55,
   "pan": -0.3,
   "repeat": {"times": 2, "every_beats": 16},
   "notes": [
    {"bar": 1, "pitch": ["C4", "E4", "G4"], "start_beat": 0, "duration_beats": 1, "velocity": 0.62, "//": "stabs on 1 and the and-of-2; the gap between is the lead's space"},
    {"bar": 1, "pitch": ["C4", "E4", "G4"], "start_beat": 2.5, "duration_beats": 1, "velocity": 0.55},
    {"bar": 2, "pitch": ["B3", "D4", "G4"], "start_beat": 4, "duration_beats": 1, "velocity": 0.62},
    {"bar": 2, "pitch": ["B3", "D4", "G4"], "start_beat": 6.5, "duration_beats": 1, "velocity": 0.55},
    {"bar": 3, "pitch": ["C4", "E4", "A4"], "start_beat": 8, "duration_beats": 1, "velocity": 0.62},
    {"bar": 3, "pitch": ["C4", "E4", "A4"], "start_beat": 10.5, "duration_beats": 1, "velocity": 0.55},
    {"bar": 4, "pitch": ["C4", "F4", "A4"], "start_beat": 12, "duration_beats": 1, "velocity": 0.62},
    {"bar": 4, "pitch": ["C4", "F4", "A4"], "start_beat": 14.5, "duration_beats": 1, "velocity": 0.55}
   ]
  },
  {
   "name": "bass",
   "instrument": "bass_synth",
   "volume": 0.7,
   "pan": 0,
   "repeat": {"times": 2, "every_beats": 16},
   "notes": [
    {"bar": 1, "pitch": "C2", "start_beat": 0.0, "duration_beats": 0.45, "velocity": 0.78, "//": "the busy layer: octave-jumping eighths drive the walk"},
    {"bar": 1, "pitch": "C3", "start_beat": 0.5, "duration_beats": 0.45, "velocity": 0.62},
    {"bar": 1, "pitch": "C2", "start_beat": 1.0, "duration_beats": 0.45, "velocity": 0.78},
    {"bar": 1, "pitch": "C3", "start_beat": 1.5, "duration_beats": 0.45, "velocity": 0.62},
    {"bar": 1, "pitch": "C2", "start_beat": 2.0, "duration_beats": 0.45, "velocity": 0.78},
    {"bar": 1, "pitch": "C3", "start_beat": 2.5, "duration_beats": 0.45, "velocity": 0.62},
    {"bar": 1, "pitch": "C2", "start_beat": 3.0, "duration_beats": 0.45, "velocity": 0.78},
    {"bar": 1, "pitch": "C3", "start_beat": 3.5, "duration_beats": 0.45, "velocity": 0.62},
    {"bar": 2, "pitch": "G1", "start_beat": 4.0, "duration_beats": 0.45, "velocity": 0.78},
    {"bar": 2, "pitch": "G2", "start_beat": 4.5, "duration_beats": 0.45, "velocity": 0.62},
    {"bar": 2, "pitch": "G1", "start_beat": 5.0, "duration_beats": 0.45, "velocity": 0.78},
    {"bar": 2, "pitch": "G2", "start_beat": 5.5, "duration_beats": 0.45, "velocity": 0.62},
    {"bar": 2, "pitch": "G1", "start_beat": 6.0, "duration_beats": 0.45, "velocity": 0.78},
    {"bar": 2, "pitch": "G2", "start_beat": 6.5, "duration_beats": 0.45, "velocity": 0.62},
    {"bar": 2, "pitch": "G1", "start_beat": 7.0, "duration_beats": 0.45, "velocity": 0.78},
    {"bar": 2, "pitch": "G2", "start_beat": 7.5, "duration_beats": 0.45, "velocity": 0.62},
    {"bar": 3, "pitch": "A1", "start_beat": 8.0, "duration_beats": 0.45, "velocity": 0.78},
    {"bar": 3, "pitch": "A2", "start_beat": 8.5, "duration_beats": 0.45, "velocity": 0.62},
    {"bar": 3, "pitch": "A1", "start_beat": 9.0, "duration_beats": 0.45, "velocity": 0.78},
    {"bar": 3, "pitch": "A2", "start_beat": 9.5, "duration_beats": 0.45, "velocity": 0.62},
    {"bar": 3, "pitch": "A1", "start_beat": 10.0, "duration_beats": 0.45, "velocity": 0.78},
    {"bar": 3, "pitch": "A2", "start_beat": 10.5, "duration_beats": 0.45, "velocity": 0.62},
    {"bar": 3, "pitch": "A1", "start_beat": 11.0, "duration_beats": 0.45, "velocity": 0.78},
    {"bar": 3, "pitch": "A2", "start_beat": 11.5, "duration_beats": 0.45, "velocity": 0.62},
    {"bar": 4, "pitch": "F1", "start_beat": 12.0, "duration_beats": 0.45, "velocity": 0.78},
    {"bar": 4, "pitch": "F2", "start_beat": 12.5, "duration_beats": 0.45, "velocity": 0.62},
    {"bar": 4, "pitch": "F1", "start_beat": 13.0, "duration_beats": 0.45, "velocity": 0.78},
    {"bar": 4, "pitch": "F2", "start_beat": 13.5, "duration_beats": 0.45, "velocity": 0.62},
    {"bar": 4, "pitch": "F1", "start_beat": 14.0, "duration_beats": 0.45, "velocity": 0.78},
    {"bar": 4, "pitch": "F2", "start_beat": 14.5, "duration_beats": 0.45, "velocity": 0.62},
    {"bar": 4, "pitch": "F1", "start_beat": 15.0, "duration_beats": 0.45, "velocity": 0.78},
    {"bar": 4, "pitch": "F2", "start_beat": 15.5, "duration_beats": 0.45, "velocity": 0.62}
   ]
  },
  {
   "name": "drums",
   "instrument": "drum_kit",
   "volume": 0.65,
   "repeat": {"times": 8, "every_beats": 4},
   "notes": [
    {"bar": 1, "pitch": "C2", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.85, "//": "rock pattern: kick 1 and 3, snare 2 and 4, hats on eighths"},
    {"bar": 1, "pitch": "C2", "start_beat": 2, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 1, "pitch": "D2", "start_beat": 1, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 1, "pitch": "D2", "start_beat": 3, "duration_beats": 0.5, "velocity": 0.82},
    {"bar": 1, "pitch": "F#2", "start_beat": 0.0, "duration_beats": 0.25, "velocity": 0.5},
    {"bar": 1, "pitch": "F#2", "start_beat": 0.5, "duration_beats": 0.25, "velocity": 0.4},
    {"bar": 1, "pitch": "F#2", "start_beat": 1.0, "duration_beats": 0.25, "velocity": 0.5},
    {"bar": 1, "pitch": "F#2", "start_beat": 1.5, "duration_beats": 0.25, "velocity": 0.4},
    {"bar": 1, "pitch": "F#2", "start_beat": 2.0, "duration_beats": 0.25, "velocity": 0.5},
    {"bar": 1, "pitch": "F#2", "start_beat": 2.5, "duration_beats": 0.25, "velocity": 0.4},
    {"bar": 1, "pitch": "F#2", "start_beat": 3.0, "duration_beats": 0.25, "velocity": 0.5},
    {"bar": 1, "pitch": "F#2", "start_beat": 3.5, "duration_beats": 0.25, "velocity": 0.4}
   ]
  }
 ]
}
```
