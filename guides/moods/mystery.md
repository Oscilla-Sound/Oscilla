# mystery — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes. Read `basics.md` first: this guide sets the mystery values and says where it departs from `dungeon` and `horror`.

## Purpose & feel
Investigation, deduction, puzzles, sneaking through a library at night: **curious, not scary**. The music asks a question and never quite answers it, keeps a light tiptoeing pulse so the player feels busy, and stays out of the way of thinking. A seamless loop (`"loop": true`).
How it differs: `dungeon` builds unease from a drone and slow harmony; `horror` removes the pulse and threatens; mystery keeps a **light, dry pulse** (pizzicato, staccato, soft hats), a small sly tune and harmony that moves by chromatic steps and ends on an open question.

## Settings
- **bpm** 92–112, 4/4 (general guidance): walking pace, a tiptoe rather than a march.
- **Mode**: natural or melodic minor (D minor, A minor); chromatic inner lines and a whole-tone bar for the "question". Dorian for a lighter detective feel.
- **Length**: 8 bars (≈18 s at 104) is the minimum; 16 bars tires less in a puzzle room the player may sit in for minutes.
- **Style**: `model` for chamber/noir (pizzicato, clarinet, xylophone), `retro` with `fm_ep`/`organ`, `chip` with a staccato triangle bass and a pulse lead. `reverb` 0.25–0.35: dry enough to keep the plucks crisp.

## Palette & roles
| Role | `model` | `retro` / `chip` |
|---|---|---|
| Ostinato (the one busy layer) | `pizzicato` eighths with `staccato`, D3–D4 | `fm_ep` or `bass_synth` staccato |
| Sly tune | `clarinet` low-middle (A3–A4), `oboe`, `flute` low, muted `trumpet` (`mute.harmon`) for noir | `lead_8bit` soft, `organ` |
| Answers | `xylophone` or `harp` harmonics in the tune's gaps | `xylophone` |
| Bass | `contrabass` with `"articulation": "pizzicato"`, half notes | `bass_synth` |
| Percussion | `drum_kit` soft closed hats on the off-beats, a rimshot now and then | noise hats |
| Optional bed | `string_section` `harmonics` or pp held notes in B only | `pad_strings` pp |

## Density targets (check with `check_score`, CLI `oscilla check`; targets, not hard rules)
- **Tracks**: 4–6 (example 5).
- **avg active** 2–3.5. Short plucked notes pull the average down: the example measures 2.2 in both halves although every track plays in every bar.
- **max busy** ≤ 3 counting the hats (example 3: pizzicato 5 notes/bar, hats 4, clarinet in its busiest bars); **max fast** 0: no run lasts.
- **Melody** 2.5–4 notes per bar (example clarinet 3.4), with a rest of a beat or more in most bars.
- **Whole ensemble silent** under 1 % (example 0.8 %): the pulse keeps going.
- **Sustained per band** ≤ 1 per band: plucks and short notes are the texture.

## Form
- **A (4 bars)**: tonic pedal, the chromatic inner line, the tune asks its question (ends on the 5th).
- **A′ (4 bars)**: subdominant area (iv, ♭VI), the tune answers lower, then a **whole-tone bar** before the seam so the loop wraps on a question.
- In 16 bars: add a B section with the tune in another instrument (xylophone, muted trumpet) or a soft string bed, and drop the hats for 4 bars.

## Harmony & melody tips
- The **line cliché**: hold one minor chord and walk an inner voice down by semitones, D–C#–C–B over Dm (Dm, Dm(maj7), Dm7, Dm6). One chord, four colours: harmony that moves without going anywhere.
- **Whole-tone colour**: the whole-tone scale has no leading tone and gives little sense of a tonic; its triads are all augmented, and its sound is "blurred" and neutral (Wikipedia, below). One bar of it before the seam (A7 with a raised 5th = `A C# F G`) makes the loop end on a question mark.
- The tune: short phrases with a semitone neighbour (A–Bb–A), a rest, a chromatic passing note on an off-beat (F–G#–A), and endings on the 5th or 2nd. Mallet answers fill the rests, never the tune's notes.

## Notes, accidentals and meter
Write sharps as `#` and flats as `b` (`"C#4"`, `"Bb3"`, `"D#4"`); `"B3"` is B natural. Oscilla only hears the pitch, so spell in the key you chose.
- **D minor** `D E F G A Bb C`; with the line cliché the inner voice brings **C#** (bar 2) and **B natural** (bar 4) over Dm. Keep the tune off those notes' neighbours in those bars (no C over the C#, no Bb over the B).
- **Whole-tone sets**: `C D E F# G# A#` and `C# D# F G A B` — only two exist. The A7(♯5) bar uses the second: A C# F G (and B, D# as passing notes: the example's run G4 F4 D#4 C#4 B3).
- **Augmented triad** (`A C# F`, `D F# A#`) = a whole-tone chord; it can stand for V before i.
- **Chromatic passing notes**: on off-beats, by step, between chord tones (F4–G#4–A4 over Dm6). `check_score` should show no semitone clashes (the example has none): a held clash sounds like dungeon or horror.
- **Tritone** used lightly: one in the tune (Bb4 → E4) at most per phrase.
- **Meter 4/4**, ostinato with notes on the off-beats (`0, 0.5, 1.5, 2.5, 3`): the gaps on beats 1 and 2 give the tiptoe. Staccato on the second note.
- **Swing**: a sly noir detective can use light swing (`"swing": 0.6`) for every track; leave it straight for a puzzle (general guidance).
- Oscilla adds no accents: the first pizzicato note of each bar at velocity ~0.7, the others ~0.5.

## Avoid
- Drones under everything and slow harmony (that is `dungeon`); clusters, bends and silence (that is `horror`).
- A busy, catchy tune that demands attention while the player is thinking.
- Two plucked ostinatos at once (pizzicato + harp), or hats louder than the plucks.
- A cadence into the seam (V–i at bar 8): the question gets answered every 18 s.
- Long xylophone or bell rolls: they turn curious into magical.

## When the rules change
- **Puzzle room** (concentration): no tune, or a 2-bar motif every 8 bars; `pizzicato` or `xylophone` ostinato on even eighths; 3–4 tracks; 16+ bars or layers the game can add over time. The `dungeon` guide's puzzle variant is the darker cousin.
- **Noir detective**: 84–96 bpm, light swing, muted trumpet or clarinet tune, a walking pizzicato bass in quarters, a soft snare (low velocity) on 2 and 4.
- **Comic sneaking**: faster (112–126), pizzicato tune with `staccato`, bassoon-like low clarinet answers, exaggerated rests. Pizzicato speaks in 5–15 ms, so speed is never the limit (from the `pizzicato` guide).
- **Clue found / deduction**: a 1-bar stinger in major (a harp glissando up and a bell) — see the `victory` guide for the short-cue shape.
- **`chip` mystery**: staccato triangle-style `bass_synth`, a soft `lead_8bit` tune, noise hats; `humanize: 0`.
- **Departure from basics.md**: the loop never cadences; the melody often answers itself with rests rather than with a second melodic voice.

## Sources
- https://en.wikipedia.org/wiki/Whole-tone_scale (six notes, two transpositions; only augmented triads; no leading tone and little sense of tonic; a "blurred, indistinct" and neutral effect).
- https://gamedeveloper.com/audio/rethinking-the-audio-loop-in-games (short loops repeated 3–5× and more risk becoming repetitive; muting the melody on some repeats).
- Stock-library descriptions of mystery/investigation cues, read as search-result summaries only (e.g. https://audiojungle.net/item/dark-puzzle/63502261): "inquisitive" pizzicato strings, sparse piano and celesta-like accents, quizzical mallets. These show common instrument choices, not rules.
- `pizzicato`, `xylophone` and `clarinet` guides (speak and ring times, measured).
- Density figures: measured with `check_score` and `render --check` on the example. The line cliché, the bpm range, noir and comic variants: general guidance.

## Example (8-bar loop, D minor, 104 bpm, `model`)
A pizzicato tiptoe figure whose third note walks D–C#–C–B over Dm (bars 1–4), then Gm, Gm6, Bb and a whole-tone A7(♯5) bar; a low clarinet tune of short questions; xylophone answers in its gaps; pizzicato contrabass on half notes; soft off-beat hats. `check_score` (`section_bars: 4`): 5 tracks, avg active 2.2 / 2.2, max busy 3, max fast 0, no semitone clashes, ensemble silent 0.8 %. Render: 18.5 s, no warnings, clipped 0, limiter 0 dB; −15.8 / −15.4 LUFS; clarinet heard 100 %, pizzicato 99 %, hats 46 %; loop seam no click.

```json
{
 "title": "Footprints in Chalk (mystery loop)",
 "bpm": 104,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.3,
 "loop": true,
 "length_beats": 32,
 "tracks": [
  {
   "name": "clarinet",
   "instrument": "clarinet",
   "volume": 0.65,
   "notes": [
    {"bar": 1, "pitch": "A3", "start_beat": 1, "duration_beats": 0.5, "velocity": 0.55, "//": "curious, not scary: short phrases, semitone neighbours, rests between"},
    {"bar": 1, "pitch": "Bb3", "start_beat": 1.5, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 1, "pitch": "A3", "start_beat": 2, "duration_beats": 1.5, "velocity": 0.55},
    {"bar": 2, "pitch": "E4", "start_beat": 4.5, "duration_beats": 0.5, "velocity": 0.55},
    {"bar": 2, "pitch": "F4", "start_beat": 5, "duration_beats": 0.5, "velocity": 0.58},
    {"bar": 2, "pitch": "E4", "start_beat": 5.5, "duration_beats": 0.5, "velocity": 0.55},
    {"bar": 2, "pitch": "C#4", "start_beat": 6, "duration_beats": 2, "velocity": 0.55},
    {"bar": 3, "pitch": "G4", "start_beat": 10, "duration_beats": 0.5, "velocity": 0.58},
    {"bar": 3, "pitch": "F4", "start_beat": 10.5, "duration_beats": 0.5, "velocity": 0.55},
    {"bar": 3, "pitch": "E4", "start_beat": 11, "duration_beats": 1, "velocity": 0.55},
    {"bar": 4, "pitch": "F4", "start_beat": 12, "duration_beats": 1.5, "velocity": 0.58},
    {"bar": 4, "pitch": "G#4", "start_beat": 13.5, "duration_beats": 0.5, "velocity": 0.55},
    {"bar": 4, "pitch": "A4", "start_beat": 14, "duration_beats": 2, "velocity": 0.6, "//": "phrase ends on the 5th: a question, not an answer"},
    {"bar": 5, "pitch": "Bb4", "start_beat": 17, "duration_beats": 1, "velocity": 0.6},
    {"bar": 5, "pitch": "A4", "start_beat": 18, "duration_beats": 0.5, "velocity": 0.56},
    {"bar": 5, "pitch": "G4", "start_beat": 18.5, "duration_beats": 0.5, "velocity": 0.55},
    {"bar": 5, "pitch": "D4", "start_beat": 19, "duration_beats": 1, "velocity": 0.55},
    {"bar": 6, "pitch": "E4", "start_beat": 20, "duration_beats": 1.5, "velocity": 0.56},
    {"bar": 6, "pitch": "F4", "start_beat": 21.5, "duration_beats": 0.5, "velocity": 0.55},
    {"bar": 6, "pitch": "G4", "start_beat": 22, "duration_beats": 2, "velocity": 0.58},
    {"bar": 7, "pitch": "A4", "start_beat": 26, "duration_beats": 1, "velocity": 0.58},
    {"bar": 7, "pitch": "F4", "start_beat": 27, "duration_beats": 1, "velocity": 0.55},
    {"bar": 8, "pitch": "G4", "start_beat": 28, "duration_beats": 0.5, "velocity": 0.58, "//": "whole-tone run down: no half steps, so no key is confirmed"},
    {"bar": 8, "pitch": "F4", "start_beat": 28.5, "duration_beats": 0.5, "velocity": 0.55},
    {"bar": 8, "pitch": "D#4", "start_beat": 29, "duration_beats": 0.5, "velocity": 0.55},
    {"bar": 8, "pitch": "C#4", "start_beat": 29.5, "duration_beats": 0.5, "velocity": 0.55},
    {"bar": 8, "pitch": "B3", "start_beat": 30, "duration_beats": 1.5, "velocity": 0.52}
   ]
  },
  {
   "name": "xylophone",
   "instrument": "xylophone",
   "volume": 0.3,
   "notes": [
    {"bar": 1, "pitch": "D6", "start_beat": 3, "duration_beats": 0.5, "velocity": 0.45, "//": "answers only in the clarinet's gaps"},
    {"bar": 1, "pitch": "A5", "start_beat": 3.5, "duration_beats": 0.5, "velocity": 0.4},
    {"bar": 3, "pitch": "F5", "start_beat": 8, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 3, "pitch": "E5", "start_beat": 8.5, "duration_beats": 0.5, "velocity": 0.4},
    {"bar": 3, "pitch": "D5", "start_beat": 9, "duration_beats": 0.5, "velocity": 0.42},
    {"bar": 3, "pitch": "C5", "start_beat": 9.5, "duration_beats": 0.5, "velocity": 0.4},
    {"bar": 7, "pitch": "D6", "start_beat": 24, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 7, "pitch": "A5", "start_beat": 24.5, "duration_beats": 0.5, "velocity": 0.4},
    {"bar": 7, "pitch": "F5", "start_beat": 25, "duration_beats": 0.5, "velocity": 0.42},
    {"bar": 7, "pitch": "D5", "start_beat": 25.5, "duration_beats": 0.5, "velocity": 0.4}
   ]
  },
  {
   "name": "pizzicato",
   "instrument": "pizzicato",
   "volume": 0.9,
   "notes": [
    {"bar": 1, "pitch": "D3", "start_beat": 0, "duration_beats": 0.45, "velocity": 0.7},
    {"bar": 1, "pitch": "A3", "start_beat": 0.5, "duration_beats": 0.45, "velocity": 0.5, "articulation": "staccato"},
    {"bar": 1, "pitch": "D4", "start_beat": 1.5, "duration_beats": 0.45, "velocity": 0.5, "//": "third note walks down D-C#-C-B over bars 1-4 (a line cliche on one Dm chord)"},
    {"bar": 1, "pitch": "A3", "start_beat": 2.5, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 1, "pitch": "F3", "start_beat": 3, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 2, "pitch": "D3", "start_beat": 4, "duration_beats": 0.45, "velocity": 0.7},
    {"bar": 2, "pitch": "A3", "start_beat": 4.5, "duration_beats": 0.45, "velocity": 0.5, "articulation": "staccato"},
    {"bar": 2, "pitch": "C#4", "start_beat": 5.5, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 2, "pitch": "A3", "start_beat": 6.5, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 2, "pitch": "F3", "start_beat": 7, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 3, "pitch": "D3", "start_beat": 8, "duration_beats": 0.45, "velocity": 0.7},
    {"bar": 3, "pitch": "A3", "start_beat": 8.5, "duration_beats": 0.45, "velocity": 0.5, "articulation": "staccato"},
    {"bar": 3, "pitch": "C4", "start_beat": 9.5, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 3, "pitch": "A3", "start_beat": 10.5, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 3, "pitch": "F3", "start_beat": 11, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 4, "pitch": "D3", "start_beat": 12, "duration_beats": 0.45, "velocity": 0.7},
    {"bar": 4, "pitch": "A3", "start_beat": 12.5, "duration_beats": 0.45, "velocity": 0.5, "articulation": "staccato"},
    {"bar": 4, "pitch": "B3", "start_beat": 13.5, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 4, "pitch": "A3", "start_beat": 14.5, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 4, "pitch": "F3", "start_beat": 15, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 5, "pitch": "G2", "start_beat": 16, "duration_beats": 0.45, "velocity": 0.7},
    {"bar": 5, "pitch": "D3", "start_beat": 16.5, "duration_beats": 0.45, "velocity": 0.5, "articulation": "staccato"},
    {"bar": 5, "pitch": "Bb3", "start_beat": 17.5, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 5, "pitch": "D3", "start_beat": 18.5, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 5, "pitch": "G3", "start_beat": 19, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 6, "pitch": "G2", "start_beat": 20, "duration_beats": 0.45, "velocity": 0.7},
    {"bar": 6, "pitch": "D3", "start_beat": 20.5, "duration_beats": 0.45, "velocity": 0.5, "articulation": "staccato"},
    {"bar": 6, "pitch": "E3", "start_beat": 21.5, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 6, "pitch": "D3", "start_beat": 22.5, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 6, "pitch": "Bb2", "start_beat": 23, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 7, "pitch": "Bb2", "start_beat": 24, "duration_beats": 0.45, "velocity": 0.7},
    {"bar": 7, "pitch": "F3", "start_beat": 24.5, "duration_beats": 0.45, "velocity": 0.5, "articulation": "staccato"},
    {"bar": 7, "pitch": "D4", "start_beat": 25.5, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 7, "pitch": "F3", "start_beat": 26.5, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 7, "pitch": "A3", "start_beat": 27, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 8, "pitch": "A2", "start_beat": 28, "duration_beats": 0.45, "velocity": 0.7, "//": "bar 8: A C# F G = a whole-tone chord (A7 with a raised 5th), the 'question' before the loop"},
    {"bar": 8, "pitch": "F3", "start_beat": 28.5, "duration_beats": 0.45, "velocity": 0.5, "articulation": "staccato"},
    {"bar": 8, "pitch": "C#4", "start_beat": 29.5, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 8, "pitch": "G3", "start_beat": 30.5, "duration_beats": 0.45, "velocity": 0.5},
    {"bar": 8, "pitch": "F3", "start_beat": 31, "duration_beats": 0.45, "velocity": 0.5}
   ]
  },
  {
   "name": "bass",
   "instrument": "contrabass",
   "volume": 0.55,
   "notes": [
    {"bar": 1, "pitch": "D2", "start_beat": 0, "duration_beats": 2, "velocity": 0.55, "articulation": "pizzicato"},
    {"bar": 2, "pitch": "D2", "start_beat": 4, "duration_beats": 2, "velocity": 0.55, "articulation": "pizzicato"},
    {"bar": 3, "pitch": "D2", "start_beat": 8, "duration_beats": 2, "velocity": 0.55, "articulation": "pizzicato"},
    {"bar": 4, "pitch": "D2", "start_beat": 12, "duration_beats": 2, "velocity": 0.55, "articulation": "pizzicato"},
    {"bar": 5, "pitch": "G1", "start_beat": 16, "duration_beats": 2, "velocity": 0.55, "articulation": "pizzicato"},
    {"bar": 6, "pitch": "G1", "start_beat": 20, "duration_beats": 2, "velocity": 0.55, "articulation": "pizzicato"},
    {"bar": 7, "pitch": "Bb1", "start_beat": 24, "duration_beats": 2, "velocity": 0.55, "articulation": "pizzicato"},
    {"bar": 8, "pitch": "A1", "start_beat": 28, "duration_beats": 2, "velocity": 0.55, "articulation": "pizzicato"}
   ]
  },
  {
   "name": "hats",
   "instrument": "drum_kit",
   "volume": 0.6,
   "repeat": {"times": 8, "every_beats": 4},
   "notes": [
    {"bar": 1, "pitch": "F#2", "start_beat": 0.5, "duration_beats": 0.25, "velocity": 0.3, "//": "soft closed hats on the off-beats: a tiptoe, not a groove"},
    {"bar": 1, "pitch": "F#2", "start_beat": 1.5, "duration_beats": 0.25, "velocity": 0.27},
    {"bar": 1, "pitch": "F#2", "start_beat": 2.5, "duration_beats": 0.25, "velocity": 0.3},
    {"bar": 1, "pitch": "F#2", "start_beat": 3.5, "duration_beats": 0.25, "velocity": 0.27}
   ]
  }
 ]
}
```
