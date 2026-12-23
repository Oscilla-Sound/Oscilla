# title_menu — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes. Read `basics.md` first: this guide sets the title-screen values and says where a menu loop departs from it.

## Purpose & feel
The first music the player hears, playing under the title, the main menu, options and save screens. It has two jobs that pull against each other: **invite** (state the game's main theme and its core feeling within the first bars) and **not tire** (the player may sit in menus for minutes, and returns to them for the whole life of the game). A seamless loop (`"loop": true`) that sounds like an opening, not like a level.

## Settings
- **bpm** 80–112, 4/4 or 3/4 (general guidance): calmer than overworld, a steady, unhurried pulse the ear can rest on.
- **Mode**: the game's own. A bright adventure uses major (C, F, G or Bb); a dark game uses minor or Dorian; a horror game's menu is a quiet version of the horror guide. A borrowed ♭VI or iv once per loop gives a hopeful-wistful edge without leaving major.
- **Length**: 16 bars or more (40–60 s at 88 bpm). Longer than a level loop: a menu is heard over and over, and the loop article below finds 3–5 repeats of a track already risk sounding repetitive.
- **Style**: `model` orchestral/acoustic, `retro` for a 16-bit title, `chip` for 8-bit. `reverb` 0.3–0.4: an opening wants space.

## Palette & roles
| Role | `model` | `retro` / `chip` |
|---|---|---|
| Theme (A only) | `flute`, `french_horn`, `violin`, `oboe`; trumpet only for a heroic game | `lead_8bit`, `flute`, `synth_brass` |
| Counter-line (B only) | `cello` or `clarinet` in long notes | `organ`, `pad_strings` held line |
| Busy layer (one) | `harp` or `piano` broken chord in quarters or eighths | `harp` arps, `fm_ep` |
| Bed (optional) | `string_section` p–pp under the theme | `pad_strings` |
| Bass | `contrabass` whole notes, or the piano's left hand | `bass_synth` soft |
| Sparkle | `bell`, `xylophone` in the theme's gaps | same |
| Percussion | none, or a soft timpani/kick on bar 1 of each half | soft kick or none |

## Density targets (check with `check_score`, CLI `oscilla check`; targets, not hard rules)
- **Tracks**: 4–6 (example 6).
- **avg active** 3–4.5; the theme half about one track fuller than the other half (example 4.0 in bars 1–8, 3.1 in 9–16 with `section_bars: 8`).
- **max busy** ≤ 2; **max fast** 0: nothing that hurries.
- **Melody** about 3–3.5 notes per bar where it plays (example 3.25 in A) and **absent for a third to a half of the loop** (example: bars 9–16).
- **Whole ensemble silent** 0 %; **sustained per band** ≤ 2 in mid and high.
- **Loudness**: the theme half louder than the other by a few dB (example −11.5 vs −14.9 LUFS), so each pass breathes.

## Form
- **A (8 bars)**: the theme, once, over the busy layer and bass; it is the game's "logo in sound". A short opening gesture (a rising 4th–6th) in its first bar.
- **B (8 bars)**: the theme rests. The same harmony (reuse the harp/bass with `repeat`) carries a slow counter-line in a lower register, plus a little sparkle. This is the fatigue fix: a menu loop that sings all the time wears out fastest.
- **Seam**: B ends on V or a half cadence (bar 16 over C in F), so bar 1's theme feels like a return, not a restart. No fill or crescendo at the seam.
- Optional 2–4 bar intro (bed only) **outside** the loop, if the game can play it once.

## Harmony & melody tips
- Steady, singable progressions, one chord per bar: I–V⁶–vi–IV (F–C/E–Dm–Bb, the stepwise bass F–E–D–B♭ is the "opening" sound), I–IV–vi–V, or i–VI–III–VII in minor.
- The theme: a clear head motif (3–5 notes) heard twice in A with a different ending; one climax note in A, nothing higher in B.
- The counter-line in B moves only when nothing else does: half and whole notes, chord tones on beat 1.

## Notes, accidentals and meter
Write sharps as `#` and flats as `b` (`"Bb4"`, `"F#5"`); `"B4"` is B natural. Oscilla only hears the pitch, so spell in the key you chose.
- **Scales**: F major `F G A Bb C D E` (one flat), G major `G A B C D E F#`, C major for `chip`. Major pentatonic (F `F G A C D`) for the theme makes it nearly clash-proof against the arpeggio.
- **Slash chords**: `C/E` means a C chord over E in the bass: write the bass (and the harp's lowest note) as E. Stepwise bass lines (F E D Bb) sound purposeful under a still melody.
- **Borrowed colour** (once per loop, at most): iv (Bbm, `Bb Db F` in F) or ♭VI (`Db F Ab`) for a bar before I: wistful, the "long journey ahead" turn. Return to the diatonic notes at once.
- **Passing notes** on the off-beat (`x.5`) only: the check flags them as semitone clashes (E/F in bars 2 and 6 of the example, against the bed): look, then keep them if they pass by step.
- **Melody range**: an octave to a 10th (flute C5–D6 in the example); open with a leap of a 4th–6th, then steps back down. Highest note once, in the second phrase of A or its middle.
- **3/4** (`"3/4"`) suits a gentle fairy-tale menu: harp on 0-1-2, theme in dotted halves and half + quarter.
- No swing, no syncopated groove (that belongs to an in-game theme); velocity accents only on the bar's first harp/bass note (+0.1).

## Avoid
- A full tutti from bar 1: there is nowhere to go, and the menu ends up louder than the game it opens.
- An 8-bar loop with the theme in every bar.
- Drums with a backbeat, or fast ostinatos: menus are for reading and choosing.
- A crescendo, fill or cymbal into the loop point; a sudden key change at the seam.
- Sparkle in the theme's register while the theme sings.

## When the rules change
- **Heroic / epic title**: horns (unison theme) and trumpet doubling, timpani on bar 1 of each half, 92–112 bpm; keep the B half thinner. Horn notes ≥ ~0.25 s (eighths up to ~120 bpm, from the `french_horn` guide).
- **Dark / horror game**: no theme at all, or two notes of it; a drone and one unsettling colour from the `horror` guide, `normalize: false` so the menu stays quiet.
- **Cosy / casual game**: `piano` or `fm_ep` busy layer, soft kick on 1, village-like density (2.5–4 avg active).
- **`chip` title**: 3–4 tracks (lead, arpeggio, bass, noise), `humanize: 0`; the arpeggio is the bed.
- **Pause menu**: not this guide: it is usually the level music made quieter or muffled by the game itself (general guidance); for a synth score a duplicate render with a `filter` lane at a low `cutoff` (0.5 ≈ 630 Hz) gives the muffled version.
- **Departure from basics.md**: no single peak; contrast comes from the theme leaving for half the loop.

## Sources
- https://gamedeveloper.com/audio/rethinking-the-audio-loop-in-games (a track repeated 2× is tolerable, 3–5× risks being too repetitive; short loops make contrast harder; mitigations: mute the melody on some repeats, insert silence, pair tense and soft sections).
- https://gamedeveloper.com/audio/creating-winning-video-game-theme-songs-part-2 (a theme song or main theme may play on the title screen; hooks come from a strong concept; repeat with variation, not duplication).
- *Integrated Music Theory* 16a, "An introduction to mode mixture": https://intmus.github.io/inttheory/16-mode-mixture/a1-ex-intromodemix.html (iv, ♭VI, ♭VII, ♭III borrowed from the parallel minor keep their function and darken the sound).
- Density and loudness figures: measured with `check_score` and `render --check` on the example below. Palette, bpm range, the slash-chord bass and the pause-menu variant: general guidance.

## Example (16-bar loop, F major, 88 bpm, `model`)
Theme on flute in bars 1–8 over a harp broken chord, a pp string bed and contrabass whole notes; in bars 9–16 the theme and bed rest and a cello counter-line sings over the same harp and bass (both use `repeat`). Bell answers only in the gaps. `check_score` (`section_bars: 8`): 6 tracks, avg active 4.0 → 3.1, max busy 2 / 1, max fast 0, ensemble silent 0.0 %. Render: 43.6 s, no warnings, clipped 0, limiter 0 dB; −11.5 / −14.9 LUFS; flute heard 100 %; loop seam no click (step 2.1 dB, normal).

```json
{
 "title": "Lantern Gate (title menu loop)",
 "bpm": 88,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.35,
 "loop": true,
 "length_beats": 64,
 "tracks": [
  {
   "name": "flute",
   "instrument": "flute",
   "volume": 0.8,
   "notes": [
    {"bar": 1, "pitch": "C5", "start_beat": 0, "duration_beats": 1, "velocity": 0.62, "//": "theme: a rising 6th (C5 to A5) opens it; stated once per loop, bars 1-8 only"},
    {"bar": 1, "pitch": "A5", "start_beat": 1, "duration_beats": 2, "velocity": 0.7},
    {"bar": 1, "pitch": "G5", "start_beat": 3, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 1, "pitch": "F5", "start_beat": 3.5, "duration_beats": 0.5, "velocity": 0.58},
    {"bar": 2, "pitch": "E5", "start_beat": 4, "duration_beats": 1.5, "velocity": 0.62},
    {"bar": 2, "pitch": "F5", "start_beat": 5.5, "duration_beats": 0.5, "velocity": 0.58},
    {"bar": 2, "pitch": "G5", "start_beat": 6, "duration_beats": 2, "velocity": 0.64},
    {"bar": 3, "pitch": "A5", "start_beat": 8, "duration_beats": 1, "velocity": 0.66},
    {"bar": 3, "pitch": "D6", "start_beat": 9, "duration_beats": 2, "velocity": 0.74, "//": "the highest note, once"},
    {"bar": 3, "pitch": "C6", "start_beat": 11, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 3, "pitch": "Bb5", "start_beat": 11.5, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 4, "pitch": "A5", "start_beat": 12, "duration_beats": 3, "velocity": 0.64},
    {"bar": 5, "pitch": "C5", "start_beat": 16, "duration_beats": 1, "velocity": 0.62},
    {"bar": 5, "pitch": "A5", "start_beat": 17, "duration_beats": 2, "velocity": 0.7},
    {"bar": 5, "pitch": "G5", "start_beat": 19, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 5, "pitch": "F5", "start_beat": 19.5, "duration_beats": 0.5, "velocity": 0.58},
    {"bar": 6, "pitch": "E5", "start_beat": 20, "duration_beats": 1.5, "velocity": 0.62},
    {"bar": 6, "pitch": "F5", "start_beat": 21.5, "duration_beats": 0.5, "velocity": 0.58},
    {"bar": 6, "pitch": "G5", "start_beat": 22, "duration_beats": 1, "velocity": 0.64},
    {"bar": 6, "pitch": "C6", "start_beat": 23, "duration_beats": 1, "velocity": 0.66},
    {"bar": 7, "pitch": "Bb5", "start_beat": 24, "duration_beats": 1.5, "velocity": 0.64},
    {"bar": 7, "pitch": "A5", "start_beat": 25.5, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 7, "pitch": "G5", "start_beat": 26, "duration_beats": 1, "velocity": 0.6},
    {"bar": 7, "pitch": "F5", "start_beat": 27, "duration_beats": 1, "velocity": 0.58},
    {"bar": 8, "pitch": "G5", "start_beat": 28, "duration_beats": 3, "velocity": 0.6, "//": "ends on the 5th over C: the loop wraps into bar 1 without a cadence"}
   ]
  },
  {
   "name": "cello",
   "instrument": "cello",
   "volume": 0.7,
   "notes": [
    {"bar": 9, "pitch": "A3", "start_beat": 32, "duration_beats": 4, "velocity": 0.5, "//": "B: the theme rests (less fatigue); a slow counter-line takes its place"},
    {"bar": 10, "pitch": "G3", "start_beat": 36, "duration_beats": 2, "velocity": 0.48},
    {"bar": 10, "pitch": "C4", "start_beat": 38, "duration_beats": 2, "velocity": 0.5},
    {"bar": 11, "pitch": "D4", "start_beat": 40, "duration_beats": 3, "velocity": 0.54},
    {"bar": 11, "pitch": "C4", "start_beat": 43, "duration_beats": 1, "velocity": 0.48},
    {"bar": 12, "pitch": "Bb3", "start_beat": 44, "duration_beats": 2, "velocity": 0.5},
    {"bar": 12, "pitch": "D4", "start_beat": 46, "duration_beats": 2, "velocity": 0.52},
    {"bar": 13, "pitch": "C4", "start_beat": 48, "duration_beats": 3, "velocity": 0.5},
    {"bar": 13, "pitch": "A3", "start_beat": 51, "duration_beats": 1, "velocity": 0.46},
    {"bar": 14, "pitch": "G3", "start_beat": 52, "duration_beats": 2, "velocity": 0.48},
    {"bar": 14, "pitch": "C4", "start_beat": 54, "duration_beats": 2, "velocity": 0.5},
    {"bar": 15, "pitch": "D4", "start_beat": 56, "duration_beats": 2, "velocity": 0.52},
    {"bar": 15, "pitch": "F4", "start_beat": 58, "duration_beats": 2, "velocity": 0.55},
    {"bar": 16, "pitch": "E4", "start_beat": 60, "duration_beats": 3, "velocity": 0.48}
   ]
  },
  {
   "name": "harp",
   "instrument": "harp",
   "volume": 0.6,
   "repeat": {"times": 2, "every_beats": 32},
   "notes": [
    {"bar": 1, "pitch": "F3", "start_beat": 0, "duration_beats": 1, "velocity": 0.55, "//": "the one busy layer: a quarter-note broken chord, bars 1-8 repeated for 9-16"},
    {"bar": 1, "pitch": "C4", "start_beat": 1, "duration_beats": 1, "velocity": 0.45},
    {"bar": 1, "pitch": "A4", "start_beat": 2, "duration_beats": 1, "velocity": 0.45},
    {"bar": 1, "pitch": "C5", "start_beat": 3, "duration_beats": 1, "velocity": 0.45},
    {"bar": 2, "pitch": "E3", "start_beat": 4, "duration_beats": 1, "velocity": 0.55},
    {"bar": 2, "pitch": "C4", "start_beat": 5, "duration_beats": 1, "velocity": 0.45},
    {"bar": 2, "pitch": "G4", "start_beat": 6, "duration_beats": 1, "velocity": 0.45},
    {"bar": 2, "pitch": "C5", "start_beat": 7, "duration_beats": 1, "velocity": 0.45},
    {"bar": 3, "pitch": "D3", "start_beat": 8, "duration_beats": 1, "velocity": 0.55},
    {"bar": 3, "pitch": "A3", "start_beat": 9, "duration_beats": 1, "velocity": 0.45},
    {"bar": 3, "pitch": "F4", "start_beat": 10, "duration_beats": 1, "velocity": 0.45},
    {"bar": 3, "pitch": "A4", "start_beat": 11, "duration_beats": 1, "velocity": 0.45},
    {"bar": 4, "pitch": "D3", "start_beat": 12, "duration_beats": 1, "velocity": 0.55},
    {"bar": 4, "pitch": "Bb3", "start_beat": 13, "duration_beats": 1, "velocity": 0.45},
    {"bar": 4, "pitch": "F4", "start_beat": 14, "duration_beats": 1, "velocity": 0.45},
    {"bar": 4, "pitch": "Bb4", "start_beat": 15, "duration_beats": 1, "velocity": 0.45},
    {"bar": 5, "pitch": "F3", "start_beat": 16, "duration_beats": 1, "velocity": 0.55},
    {"bar": 5, "pitch": "C4", "start_beat": 17, "duration_beats": 1, "velocity": 0.45},
    {"bar": 5, "pitch": "A4", "start_beat": 18, "duration_beats": 1, "velocity": 0.45},
    {"bar": 5, "pitch": "C5", "start_beat": 19, "duration_beats": 1, "velocity": 0.45},
    {"bar": 6, "pitch": "E3", "start_beat": 20, "duration_beats": 1, "velocity": 0.55},
    {"bar": 6, "pitch": "C4", "start_beat": 21, "duration_beats": 1, "velocity": 0.45},
    {"bar": 6, "pitch": "G4", "start_beat": 22, "duration_beats": 1, "velocity": 0.45},
    {"bar": 6, "pitch": "C5", "start_beat": 23, "duration_beats": 1, "velocity": 0.45},
    {"bar": 7, "pitch": "D3", "start_beat": 24, "duration_beats": 1, "velocity": 0.55},
    {"bar": 7, "pitch": "Bb3", "start_beat": 25, "duration_beats": 1, "velocity": 0.45},
    {"bar": 7, "pitch": "F4", "start_beat": 26, "duration_beats": 1, "velocity": 0.45},
    {"bar": 7, "pitch": "Bb4", "start_beat": 27, "duration_beats": 1, "velocity": 0.45},
    {"bar": 8, "pitch": "C3", "start_beat": 28, "duration_beats": 1, "velocity": 0.55},
    {"bar": 8, "pitch": "G3", "start_beat": 29, "duration_beats": 1, "velocity": 0.45},
    {"bar": 8, "pitch": "E4", "start_beat": 30, "duration_beats": 1, "velocity": 0.45},
    {"bar": 8, "pitch": "G4", "start_beat": 31, "duration_beats": 1, "velocity": 0.45}
   ]
  },
  {
   "name": "strings",
   "instrument": "string_section",
   "volume": 0.45,
   "dynamics": [{"beat": 0, "level": "pp"}, {"beat": 16, "level": "p"}, {"beat": 31, "level": "pp"}],
   "notes": [
    {"bar": 1, "pitch": ["A3", "C4", "F4"], "start_beat": 0, "duration_beats": 4, "velocity": 0.4, "//": "bed under the theme in A only; it gives way to the cello in B"},
    {"bar": 2, "pitch": ["G3", "C4", "E4"], "start_beat": 4, "duration_beats": 4, "velocity": 0.4},
    {"bar": 3, "pitch": ["A3", "D4", "F4"], "start_beat": 8, "duration_beats": 4, "velocity": 0.4},
    {"bar": 4, "pitch": ["Bb3", "D4", "F4"], "start_beat": 12, "duration_beats": 4, "velocity": 0.4},
    {"bar": 5, "pitch": ["A3", "C4", "F4"], "start_beat": 16, "duration_beats": 4, "velocity": 0.4},
    {"bar": 6, "pitch": ["G3", "C4", "E4"], "start_beat": 20, "duration_beats": 4, "velocity": 0.4},
    {"bar": 7, "pitch": ["Bb3", "D4", "F4"], "start_beat": 24, "duration_beats": 4, "velocity": 0.4},
    {"bar": 8, "pitch": ["G3", "C4", "E4"], "start_beat": 28, "duration_beats": 4, "velocity": 0.4}
   ]
  },
  {
   "name": "bass",
   "instrument": "contrabass",
   "volume": 0.45,
   "repeat": {"times": 2, "every_beats": 32},
   "notes": [
    {"bar": 1, "pitch": "F2", "start_beat": 0, "duration_beats": 4, "velocity": 0.45},
    {"bar": 2, "pitch": "E2", "start_beat": 4, "duration_beats": 4, "velocity": 0.45},
    {"bar": 3, "pitch": "D2", "start_beat": 8, "duration_beats": 4, "velocity": 0.45},
    {"bar": 4, "pitch": "Bb1", "start_beat": 12, "duration_beats": 4, "velocity": 0.45},
    {"bar": 5, "pitch": "F2", "start_beat": 16, "duration_beats": 4, "velocity": 0.45},
    {"bar": 6, "pitch": "E2", "start_beat": 20, "duration_beats": 4, "velocity": 0.45},
    {"bar": 7, "pitch": "Bb1", "start_beat": 24, "duration_beats": 4, "velocity": 0.45},
    {"bar": 8, "pitch": "C2", "start_beat": 28, "duration_beats": 4, "velocity": 0.45}
   ]
  },
  {
   "name": "bell",
   "instrument": "bell",
   "volume": 0.4,
   "notes": [
    {"bar": 4, "pitch": "F6", "start_beat": 15, "duration_beats": 1, "velocity": 0.35, "//": "sparkle only in the theme's gaps"},
    {"bar": 8, "pitch": "E6", "start_beat": 31, "duration_beats": 0.5, "velocity": 0.33},
    {"bar": 8, "pitch": "G6", "start_beat": 31.5, "duration_beats": 0.5, "velocity": 0.3},
    {"bar": 12, "pitch": "D6", "start_beat": 46, "duration_beats": 1, "velocity": 0.32},
    {"bar": 12, "pitch": "F6", "start_beat": 47, "duration_beats": 1, "velocity": 0.3},
    {"bar": 16, "pitch": "E6", "start_beat": 62, "duration_beats": 1, "velocity": 0.3}
   ]
  }
 ]
}
```
