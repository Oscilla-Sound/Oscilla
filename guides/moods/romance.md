# romance — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes.

## Purpose & feel
A confession, a dance, two characters finally meeting, a quiet moment between them. Warm, tender and a little aching: one singing melody, rich chords with 7ths and 9ths, and a second voice that answers the first. Usually a cue with an ending; a date-scene loop is the variant.

**How it differs from sad and cinematic:** sad is minor-leaning, falls and stays small (peak at mf at most). Romance is major with warm colour chords (maj7, add9) and only a passing touch of minor; the line rises toward the peak and the arrangement swells to `f` once. Compared with cinematic, it is intimate: 3–5 tracks, no brass and no percussion, one melody instrument for the whole cue (the theme is not passed around), and the second voice is a **duet** partner (countermelody), not a new colour for the same tune.

## Settings
- **bpm** 66–84; **meter** 4/4, or 3/4 for a dance (waltz).
- **Mode**: major. Borrow one minor chord (iv) for a bittersweet bar; return to major at once.
- **Length** 8–16 bars for a cue (30–60 s), with a ritardando into the last chord.
- **Style** `model`; `reverb` 0.32–0.42 (hall). `retro` for a 16-bit love scene (same roles).

## Palette & roles
| Role | First choice | Alternatives |
|---|---|---|
| Melody (one, singing) | `violin`, `vibrato: "subtle"`, `"expressive"` on the peak | `cello` (lower, warmer), `flute`, `oboe`, `voice` (legato, `"a"`/`"o"`), `piano` alone |
| Countermelody (duet) | `cello` in A2–E4 | `clarinet` (thirds/sixths below), `french_horn` soft |
| Accompaniment (busy layer, one) | `piano` broken chords, notes held to the barline | `harp` arpeggios, `acoustic_guitar` fingerpicked |
| Lush bed (late) | `string_section` p → mf, whole-bar chords C4–A4 | `pad_strings`, strings `tremolo` pp under a quiet passage |
| Bass | the piano's left-hand roots | `contrabass` long roots in the last third |
| Sparkle | none, or `harp`/`bell` once at the peak | |

## Density targets (check with `check_score`; targets, not hard rules)
- **Tracks** 3–5 (example 4; the bundled piano ballad 4).
- **avg active** 1.5–2 at the start, 3.5–4.5 at the peak (example 1.8 → 2.9 → 4.0 with `section_bars: 4`; piano ballad 3.0 → 4.0).
- **max busy** ≤ 2: the accompaniment plus the melody (example 2 → 2 → 1).
- **Melody** 2.5–3.5 notes per bar (example violin 2.7), long notes on phrase ends.
- **Whole ensemble silent** 0–1% (example 0%): the piano keeps ringing through the melody's breaths.
- **Loudness rises once**: example sections −16.7 → −15.2 → −12.4 LUFS (render `--check`).

## Form
- Intro, 1 bar: accompaniment alone. A (bars 2–4): the theme, ending open on a sus or V chord with a breath. A′ (5–8): the theme again with the duet voice entering. Peak (9–10): one leap to the highest note, the bed swelling in. Close (11–12): the line falls, the counterline resolves, ritardando, a maj7 or add9 final chord.
- The peak lands on vi or IV (a deceptive move), not on I: the tonic is saved for the last bar.

## Harmony & melody tips
- Progressions with colour: **Imaj7–ii7–IVmaj7–V7sus4** (Fmaj7 Dm7 Bbmaj7 C7sus4), **Imaj7–iii7–IVmaj7–iv6–I** (the borrowed iv6 is the bittersweet moment), **IV–V–iii–vi**.
- **Appoggiaturas** are the tender sound: the melody lands on a non-chord tone on the strong beat (by leap) and steps down into the chord: C6 over Bbmaj7 → Bb5, G5 over Fmaj7 → F5. One or two per phrase.
- **Suspensions**: hold a melody note across the barline while the chord changes, then step down.
- Open phrases with a rising 6th (C5 → A5): a wide, longing interval. Put the one big leap (a 6th or octave) at the peak.
- Duet rule (basics.md): the countermelody **holds while the melody moves, moves while it holds**, and stays an octave or more below. Its 7th-to-3rd resolution (Bb2 → A2 under C7 → F) closes the cue.

## Notes, accidentals and meter
Write sharps as `#` and flats as `b` (`"Bb5"`, `"Db4"`); `"B4"` is B natural. Oscilla only hears the pitch, so spell in your key.
- **Scales**: F major `F G A Bb C D E` (example); Eb major `Eb F G Ab Bb C D` and D major `D E F# G A B C#` sit well for violin and cello too.
- **Colour chords** in F: Fmaj7 `F A C E`, Dm7 `D F A C`, Bbmaj7 `Bb D F A`, C7sus4 `C F G Bb` → C7 `C E G Bb`, Fmaj9 `F A C E G`. Rootless upper voices in the piano or strings; roots below C3.
- **Borrowed iv**: Bbm6 `Bb Db F G` after Bbmaj7; the Db steps down to C. Use it once, then major again.
- **Chromatic appoggiatura**: a semitone below a chord tone on the beat (`G#4` → `A4` over F) is sweeter still; keep it short.
- **Melody**: range a 10th–12th (violin C5–F6 in the example), the top note once. Phrases of 2–4 bars, long values (halves, dotted quarters), the dotted quarter + eighth (`1.5` + `0.5`) for the appoggiatura sigh.
- **Meter**: 4/4 or 3/4 waltz (bass on 0, chord on 1 and 2; melody in dotted halves and quarter pickups). No swing; one ritardando at the end (`tempo_changes` with `ramp`).
- **Semitone "clashes"** that `check_score` reports between the melody and a maj7 chord (E against F in Fmaj7, A against Bb in Bbmaj7) are the colour you wanted; keep them a 7th or 9th apart, not a semitone in the same octave.

## Avoid
- Drums, staccato and accents; brass fanfares.
- Two equal melodies at once (the countermelody must hold while the tune moves).
- The bed in the melody's octave, or entering at the start (save it for the peak).
- Ending on a dry V–I in root position at full volume: let a soft maj7 or add9 ring.
- `"expressive"` vibrato on every note.

## When the rules change
- **Waltz / ballroom**: 3/4, 84–100 bpm (quarters), harp or piano oom-pah-pah, melody a little more ornamented; the bed may play from the start.
- **Date-scene loop** (`loop: true`): 8 bars, no ritardando, the last bar on V7sus4 with the melody resting; the countermelody can drop out.
- **Bittersweet / farewell**: more minor borrowing (iv, ♭VI), the peak at mf, end on a Picardy-style major chord; it borders on the sad guide.
- **Retro / chip love theme**: `retro` `flute` or `lead_8bit` melody, `fm_ep` chords with 7ths, `pad_strings` under; the same roles.
- **Departure from basics.md**: the density curve is small (≈2 → 4 active) and the peak is one bar long.

## Sources
- Game Developer, "Getting Making Game Music That Fits — World Tour Series — Romantic Music": https://gamedeveloper.com/audio/getting-making-game-music-that-fits---world-tour-series---romantic-music (moderately slow tempo; major key with brief borrowing from the parallel minor; major 7ths as a signature, major 6ths at phrase ends; harp, solo violin, chimes; one memorable lead; tremolo strings for low-intensity background).
- Open Music Theory, Peterson, "Embellishing Tones": https://viva.pressbooks.pub/openmusictheory/chapter/embellishing-tones/ (appoggiaturas and suspensions on the stronger beat, resolving by step; also cited in sad.md).
- Density numbers and loudness per section: `check_score` and `render --check` on `examples/piano_ballad.json` and the example below.
- Opening 6th, the duet hold/move rule, the deceptive peak and the variants: general guidance.

## Example (12 bars, F major, 72 bpm, `model`, not looping)
Fmaj7 | Dm7 | Bbmaj7 | C7sus4 || Fmaj7 | Am7 | Bbmaj7–Bbm6 | C7 || Dm7 | Bbmaj7 | Gm7–C7 | Fmaj9. Piano alone in bar 1; the violin enters from a pickup with a rising 6th and appoggiaturas in bars 3 and 5; the cello duet joins in bar 5; strings swell in for the one peak (F6 on Dm7, bar 9); ritardando into Fmaj9. `check_score` (`section_bars: 4`): 4 tracks, avg active 1.8 / 2.9 / 4.0, max busy 2 / 2 / 1, violin 2.7 notes/bar, ensemble silent 0.0%, two maj7 "clashes" (intended). Render: 42.7 s, no warnings, clipped 0, limiter 0 dB; loudness −16.7 / −15.2 / −12.4 LUFS.

```json
{
 "title": "Two Lanterns (romance cue)",
 "bpm": 72,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.38,
 "length_beats": 48,
 "tempo_changes": [{"beat": 40, "bpm": 72},{"beat": 48, "bpm": 56, "ramp": true}],
 "tracks": [
  {
   "name": "violin",
   "instrument": "violin",
   "volume": 0.8,
   "vibrato": "subtle",
   "dynamics": [{"beat": 0, "level": "mp"}, {"beat": 32, "level": "mf"}, {"beat": 37, "level": "f"}, {"beat": 44, "level": "mp"}],
   "notes": [
    {"bar": 1, "pitch": "C5", "start_beat": 3, "duration_beats": 1, "velocity": 0.5, "//": "pickup; bar 1 is the piano alone"},
    {"bar": 2, "pitch": "A5", "start_beat": 4, "duration_beats": 2, "velocity": 0.58, "//": "opens with a leap of a 6th, the longing interval"},
    {"bar": 2, "pitch": "G5", "start_beat": 6, "duration_beats": 1, "velocity": 0.52},
    {"bar": 2, "pitch": "F5", "start_beat": 7, "duration_beats": 1, "velocity": 0.5},
    {"bar": 3, "pitch": "C6", "start_beat": 8, "duration_beats": 1.5, "velocity": 0.6, "//": "appoggiatura: C over Bbmaj7 on the downbeat, falls to Bb"},
    {"bar": 3, "pitch": "Bb5", "start_beat": 9.5, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 3, "pitch": "A5", "start_beat": 10, "duration_beats": 1, "velocity": 0.52},
    {"bar": 3, "pitch": "F5", "start_beat": 11, "duration_beats": 1, "velocity": 0.5},
    {"bar": 4, "pitch": "G5", "start_beat": 12, "duration_beats": 3, "velocity": 0.52, "//": "ends open on the sus chord; one beat to breathe"},
    {"bar": 5, "pitch": "G5", "start_beat": 16, "duration_beats": 1, "velocity": 0.56, "//": "appoggiatura G over Fmaj7 -> F"},
    {"bar": 5, "pitch": "F5", "start_beat": 17, "duration_beats": 1, "velocity": 0.5},
    {"bar": 5, "pitch": "A5", "start_beat": 18, "duration_beats": 1, "velocity": 0.54},
    {"bar": 5, "pitch": "C6", "start_beat": 19, "duration_beats": 1, "velocity": 0.58},
    {"bar": 6, "pitch": "D6", "start_beat": 20, "duration_beats": 1.5, "velocity": 0.6},
    {"bar": 6, "pitch": "C6", "start_beat": 21.5, "duration_beats": 0.5, "velocity": 0.52},
    {"bar": 6, "pitch": "A5", "start_beat": 22, "duration_beats": 1, "velocity": 0.54},
    {"bar": 6, "pitch": "E5", "start_beat": 23, "duration_beats": 1, "velocity": 0.5},
    {"bar": 7, "pitch": "F5", "start_beat": 24, "duration_beats": 2, "velocity": 0.54},
    {"bar": 7, "pitch": "Db5", "start_beat": 26, "duration_beats": 1, "velocity": 0.5, "//": "Db from the borrowed iv (Bbm6): the bittersweet turn"},
    {"bar": 7, "pitch": "C5", "start_beat": 27, "duration_beats": 1, "velocity": 0.48},
    {"bar": 8, "pitch": "C5", "start_beat": 28, "duration_beats": 2.5, "velocity": 0.48},
    {"bar": 8, "pitch": "E5", "start_beat": 31.5, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 9, "pitch": "A5", "start_beat": 32, "duration_beats": 1, "velocity": 0.6},
    {"bar": 9, "pitch": "F6", "start_beat": 33, "duration_beats": 2, "velocity": 0.72, "vibrato": "expressive", "//": "the peak: one leap of a 6th, on Dm7 (deceptive, not I)"},
    {"bar": 9, "pitch": "E6", "start_beat": 35, "duration_beats": 1, "velocity": 0.66},
    {"bar": 10, "pitch": "D6", "start_beat": 36, "duration_beats": 2, "velocity": 0.68},
    {"bar": 10, "pitch": "C6", "start_beat": 38, "duration_beats": 1, "velocity": 0.6},
    {"bar": 10, "pitch": "Bb5", "start_beat": 39, "duration_beats": 1, "velocity": 0.56},
    {"bar": 11, "pitch": "A5", "start_beat": 40, "duration_beats": 2, "velocity": 0.55},
    {"bar": 11, "pitch": "G5", "start_beat": 42, "duration_beats": 1, "velocity": 0.5},
    {"bar": 11, "pitch": "E5", "start_beat": 43, "duration_beats": 1, "velocity": 0.48},
    {"bar": 12, "pitch": "F5", "start_beat": 44, "duration_beats": 4, "velocity": 0.48}
   ]
  },
  {
   "name": "piano",
   "instrument": "piano",
   "volume": 0.55,
   "notes": [
    {"bar": 1, "pitch": "F2", "start_beat": 0, "duration_beats": 4, "velocity": 0.5, "//": "root, 5th, 7th/3rd on the beats, each held to the barline"},
    {"bar": 1, "pitch": "C3", "start_beat": 1, "duration_beats": 3, "velocity": 0.4},
    {"bar": 1, "pitch": "E3", "start_beat": 2, "duration_beats": 2, "velocity": 0.4},
    {"bar": 1, "pitch": "A3", "start_beat": 3, "duration_beats": 1, "velocity": 0.4},
    {"bar": 2, "pitch": "D2", "start_beat": 4, "duration_beats": 4, "velocity": 0.5},
    {"bar": 2, "pitch": "A2", "start_beat": 5, "duration_beats": 3, "velocity": 0.4},
    {"bar": 2, "pitch": "C3", "start_beat": 6, "duration_beats": 2, "velocity": 0.4},
    {"bar": 2, "pitch": "F3", "start_beat": 7, "duration_beats": 1, "velocity": 0.4},
    {"bar": 3, "pitch": "Bb1", "start_beat": 8, "duration_beats": 4, "velocity": 0.5},
    {"bar": 3, "pitch": "F2", "start_beat": 9, "duration_beats": 3, "velocity": 0.4},
    {"bar": 3, "pitch": "A2", "start_beat": 10, "duration_beats": 2, "velocity": 0.4},
    {"bar": 3, "pitch": "D3", "start_beat": 11, "duration_beats": 1, "velocity": 0.4},
    {"bar": 4, "pitch": "C2", "start_beat": 12, "duration_beats": 4, "velocity": 0.5},
    {"bar": 4, "pitch": "G2", "start_beat": 13, "duration_beats": 3, "velocity": 0.4},
    {"bar": 4, "pitch": "Bb2", "start_beat": 14, "duration_beats": 2, "velocity": 0.4},
    {"bar": 4, "pitch": "E3", "start_beat": 15, "duration_beats": 1, "velocity": 0.4},
    {"bar": 5, "pitch": "F2", "start_beat": 16, "duration_beats": 4, "velocity": 0.5},
    {"bar": 5, "pitch": "C3", "start_beat": 17, "duration_beats": 3, "velocity": 0.4},
    {"bar": 5, "pitch": "E3", "start_beat": 18, "duration_beats": 2, "velocity": 0.4},
    {"bar": 5, "pitch": "A3", "start_beat": 19, "duration_beats": 1, "velocity": 0.4},
    {"bar": 6, "pitch": "A1", "start_beat": 20, "duration_beats": 4, "velocity": 0.5},
    {"bar": 6, "pitch": "E2", "start_beat": 21, "duration_beats": 3, "velocity": 0.4},
    {"bar": 6, "pitch": "G2", "start_beat": 22, "duration_beats": 2, "velocity": 0.4},
    {"bar": 6, "pitch": "C3", "start_beat": 23, "duration_beats": 1, "velocity": 0.4},
    {"bar": 7, "pitch": "Bb1", "start_beat": 24, "duration_beats": 4, "velocity": 0.5, "//": "Bbmaj7 then Bbm6: D3 stops before Db3 enters"},
    {"bar": 7, "pitch": "D3", "start_beat": 25, "duration_beats": 1, "velocity": 0.4},
    {"bar": 7, "pitch": "Db3", "start_beat": 26, "duration_beats": 2, "velocity": 0.42},
    {"bar": 7, "pitch": "G3", "start_beat": 27, "duration_beats": 1, "velocity": 0.4},
    {"bar": 8, "pitch": "C2", "start_beat": 28, "duration_beats": 4, "velocity": 0.5},
    {"bar": 8, "pitch": "G2", "start_beat": 29, "duration_beats": 3, "velocity": 0.4},
    {"bar": 8, "pitch": "Bb2", "start_beat": 30, "duration_beats": 2, "velocity": 0.4},
    {"bar": 8, "pitch": "E3", "start_beat": 31, "duration_beats": 1, "velocity": 0.4},
    {"bar": 9, "pitch": "D2", "start_beat": 32, "duration_beats": 4, "velocity": 0.5},
    {"bar": 9, "pitch": "A2", "start_beat": 33, "duration_beats": 3, "velocity": 0.4},
    {"bar": 9, "pitch": "C3", "start_beat": 34, "duration_beats": 2, "velocity": 0.4},
    {"bar": 9, "pitch": "F3", "start_beat": 35, "duration_beats": 1, "velocity": 0.4},
    {"bar": 10, "pitch": "Bb1", "start_beat": 36, "duration_beats": 4, "velocity": 0.5},
    {"bar": 10, "pitch": "F2", "start_beat": 37, "duration_beats": 3, "velocity": 0.4},
    {"bar": 10, "pitch": "A2", "start_beat": 38, "duration_beats": 2, "velocity": 0.4},
    {"bar": 10, "pitch": "D3", "start_beat": 39, "duration_beats": 1, "velocity": 0.4},
    {"bar": 11, "pitch": "G1", "start_beat": 40, "duration_beats": 2, "velocity": 0.5},
    {"bar": 11, "pitch": "D3", "start_beat": 41, "duration_beats": 1, "velocity": 0.4},
    {"bar": 11, "pitch": "C2", "start_beat": 42, "duration_beats": 2, "velocity": 0.48},
    {"bar": 11, "pitch": "Bb2", "start_beat": 43, "duration_beats": 1, "velocity": 0.4},
    {"bar": 12, "pitch": "F2", "start_beat": 44, "duration_beats": 4, "velocity": 0.45, "//": "final Fmaj9, rolled"},
    {"bar": 12, "pitch": "C3", "start_beat": 44.15, "duration_beats": 3.85, "velocity": 0.38},
    {"bar": 12, "pitch": "E3", "start_beat": 44.3, "duration_beats": 3.7, "velocity": 0.36},
    {"bar": 12, "pitch": "G3", "start_beat": 44.45, "duration_beats": 3.55, "velocity": 0.36},
    {"bar": 12, "pitch": "A3", "start_beat": 44.6, "duration_beats": 3.4, "velocity": 0.36}
   ]
  },
  {
   "name": "cello",
   "instrument": "cello",
   "volume": 0.6,
   "vibrato": "subtle",
   "notes": [
    {"bar": 5, "pitch": "A3", "start_beat": 16, "duration_beats": 4, "velocity": 0.5, "//": "countermelody: holds while the violin moves, moves while it holds"},
    {"bar": 6, "pitch": "G3", "start_beat": 20, "duration_beats": 2, "velocity": 0.5},
    {"bar": 6, "pitch": "E3", "start_beat": 22, "duration_beats": 2, "velocity": 0.48},
    {"bar": 7, "pitch": "F3", "start_beat": 24, "duration_beats": 1, "velocity": 0.5},
    {"bar": 7, "pitch": "A3", "start_beat": 25, "duration_beats": 1, "velocity": 0.5},
    {"bar": 7, "pitch": "Db4", "start_beat": 26, "duration_beats": 1, "velocity": 0.52},
    {"bar": 7, "pitch": "Bb3", "start_beat": 27, "duration_beats": 1, "velocity": 0.5},
    {"bar": 8, "pitch": "Bb3", "start_beat": 28, "duration_beats": 2, "velocity": 0.5},
    {"bar": 8, "pitch": "G3", "start_beat": 30, "duration_beats": 1, "velocity": 0.48},
    {"bar": 8, "pitch": "E3", "start_beat": 31, "duration_beats": 1, "velocity": 0.46},
    {"bar": 9, "pitch": "F3", "start_beat": 32, "duration_beats": 4, "velocity": 0.55},
    {"bar": 10, "pitch": "D3", "start_beat": 36, "duration_beats": 2, "velocity": 0.55},
    {"bar": 10, "pitch": "F3", "start_beat": 38, "duration_beats": 2, "velocity": 0.55},
    {"bar": 11, "pitch": "Bb2", "start_beat": 40, "duration_beats": 4, "velocity": 0.52, "//": "7th of C7 falls to the 3rd of F"},
    {"bar": 12, "pitch": "A2", "start_beat": 44, "duration_beats": 4, "velocity": 0.48}
   ]
  },
  {
   "name": "strings",
   "instrument": "string_section",
   "volume": 0.5,
   "dynamics": [{"beat": 32, "level": "p"}, {"beat": 37, "level": "mf"}, {"beat": 44, "level": "p"}],
   "notes": [
    {"bar": 9, "pitch": ["C4", "F4", "A4"], "start_beat": 32, "duration_beats": 4, "velocity": 0.5, "//": "the lush bed arrives only for the peak"},
    {"bar": 10, "pitch": ["D4", "F4", "A4"], "start_beat": 36, "duration_beats": 4, "velocity": 0.55},
    {"bar": 11, "pitch": ["D4", "F4", "Bb4"], "start_beat": 40, "duration_beats": 2, "velocity": 0.5},
    {"bar": 11, "pitch": ["E4", "G4", "Bb4"], "start_beat": 42, "duration_beats": 2, "velocity": 0.48},
    {"bar": 12, "pitch": ["C4", "E4", "A4"], "start_beat": 44, "duration_beats": 4, "velocity": 0.42}
   ]
  }
 ]
}
```
