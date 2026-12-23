# victory — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes. Read `basics.md` first: this guide sets the victory values and says where a jingle departs from it.

## Purpose & feel
The fight is won, the level is cleared, the item is found. Two separate pieces:
1. **The jingle** (fanfare): 2–8 bars, **no loop**, played once, ends on the tonic chord with a held note and its reverb tail. It must say "done, and well done" in a few seconds.
2. **The results screen** (optional): a light, looping piece under the XP/loot tally, written as its own score (`"loop": true`), in the jingle's key so it can follow it.
How it differs from a boss ending: the boss guide's last phase loops and builds; a victory jingle *releases* that tension at once, in major, and stops.

## Settings
- **bpm** 130–150, 4/4 (SKILL.md §4); a broadening ritardando on the last bar or two (`tempo_changes` with `ramp`, e.g. 140 → 118).
- **Mode**: major, even after a minor battle (the turn to major is the payoff). C, Bb, F or D suit brass.
- **Length**: 2–4 bars for a battle win or item get, up to 8 for a chapter or boss win. Under ~10 s with the tail.
- **Style**: `model` brass + strings, `retro` with `synth_brass`, `chip` with `lead_8bit` (SKILL.md: brass + lead_8bit). `reverb` 0.2–0.3; the tail is part of the ending.

## Palette & roles
| Role | `model` | `retro` / `chip` |
|---|---|---|
| Fanfare line | `trumpet` (`accent` on long notes) | `synth_brass`, `lead_8bit` |
| Harmony (3rds/6ths below) | `french_horn`, kept under the trumpet in level | `synth_brass` second track |
| Roots | `trombone` (`marcato` hits), `contrabass` | `bass_synth` |
| Bed / lift | `string_section` chords above the brass from bar 2; `tremolo` on the last chord | `pad_strings` |
| Flourish | `harp` glissando (`glide_beats`) into the last downbeat | arpeggio on `lead_8bit` |
| Percussion | `timpani` tonic/dominant + a roll into the end; `drum_kit` crash on bar 1 and the last bar | noise snare roll, crash |

## Density targets (check with `check_score`, CLI `oscilla check`; targets, not hard rules)
- **Tracks**: 4–7 (example 7). A jingle may be tutti: it is too short for a density curve (basics.md, *When the rules change*).
- **avg active** 4–6, rising toward the end (example 4.0 in bars 1–2, 5.5 in bars 3–4 with `section_bars: 2`).
- **max busy** ≤ 2, **max fast** 0–1: the speed is in dotted rhythms, not in runs.
- **Melody**: 3–4 notes per bar (example trumpet 3.8), then **one long note** of 2–4 beats to finish.
- **Whole ensemble silent**: only the tail after the last chord (example 3.1 %: the last half beat).
- **Loudness**: the ending louder than the call (example −16.3 → −14.0 LUFS).

## Form
- **Bar 1**: the call: a tonic-triad figure (G–C–E–G) with a dotted or short-long rhythm, crash and timpani on beat 1.
- **Bar 2**: answer over IV–V (or ii–V); strings enter.
- **Bar 3**: the lift: ♭VI–♭VII (Ab–Bb in C) or IV–V, snare and timpani roll, the ritardando starts.
- **Bar 4**: the tonic chord held, `ff`, harp glissando and crash on the downbeat; brass hold the 5th or root on top.
- **Results loop** (separate score): 8 bars at the same tempo or a little slower, I–IV–V–I in the same key, a light busy layer (pizzicato, harp, `fm_ep`), the fanfare motif quoted once in a softer instrument; village-like density (avg active 2.5–4).

## Harmony & melody tips
- Fanfare melodies outline the major triad and use dotted, "heroic" rhythms; brass and percussion are the classic sound (Wikipedia, below).
- Simple harmony, rhythm first; open 5ths and octaves in the low brass; the low brass can enter only for the last bar or two for weight (beatkitchen guide, below).
- ♭VI–♭VII–I is borrowed from the parallel minor (mode mixture): it keeps the forward drive into I; its broader, more cinematic sound is general guidance.

## Notes, accidentals and meter
Write sharps as `#` and flats as `b` (`"Eb5"`, `"Bb2"`); `"B4"` is B natural. Oscilla only hears the pitch, so spell in the key you chose.
- **C major** `C D E F G A B`; **Bb major** `Bb C D Eb F G A` (two flats, a comfortable brass key).
- **♭VI–♭VII in C**: Ab = `Ab C Eb`, Bb = `Bb D F`. While they sound, the melody uses **Eb** and **Ab/Bb**, not E and B: an E over the Ab chord is a semitone clash. The tonic chord after them brings E back: that return is the "sun coming out".
- **The final note**: tonic chord tones only (root, 3rd or 5th); the trumpet's top note is often the 5th (G5 in C) or the root. No 7ths or 9ths on the last chord in an orchestral jingle (a jazz jingle may add the 6th or 9th).
- **Dotted figures**: `dur 0.75 + 0.25` or `1.5 + 0.5`; a triplet pickup (`0.333` each) before the downbeat. At 140 bpm an eighth is 0.21 s, fine for tongued trumpet; sixteenths (0.11 s) need `staccato` (trumpet stayed clear at 0.1 s staccato, from the `trumpet` guide).
- **Range**: trumpet G4–C6 (example G4–A5), horn E4–D5 under it, trombone F2–C3 roots.
- **Meter 4/4** only, in practice; 6/8 or 12/8 gives a galloping fanfare (`bpm` in eighths). No swing.
- Oscilla adds no accents: use `accent` on the long trumpet notes and velocity 0.8–0.95 on downbeats.

## Avoid
- A loop flag on the jingle, or ending on V: it must stop on I.
- A long jingle (8+ bars) after an ordinary battle: the player wants the next screen.
- Horns louder than the trumpet (the example's first draft measured the horn about 4 dB above the trumpet; horn `volume` 0.7 → 0.35 put it 2.3 dB below).
- Fast runs on brass below ~0.15 s without `staccato`; low horn notes in fast figures (the horn speaks slowest of the brass).
- A minor final chord unless the "victory" is bittersweet (see below).

## When the rules change
- **`chip` / `retro` jingle**: SKILL.md's 2–4 bars of brass + `lead_8bit`; voices speak in ~15–35 ms, so sixteenth arpeggios and a fast triplet run are idiomatic; 3–4 tracks; `humanize: 0`.
- **Bittersweet win** (a cost was paid): end on I with an added 6th, or on a major chord after a minor iv (iv–I, a plagal close), slower (100–120 bpm), strings and horn instead of trumpet (general guidance).
- **Level-up / item get**: 1–2 bars, a rising arpeggio and one bell or xylophone strike; no drums.
- **Results loop**: follow the village or overworld guide for density; keep the fanfare instrument out or quiet so the jingle stays special.
- **Departure from basics.md**: no breath, no density curve, a tutti from bar 3 is normal; the tail of the reverb is the "rest".

## Sources
- https://en.wikipedia.org/wiki/Fanfare (short flourish; melody often on the major triad with "heroic dotted rhythms"; trumpets, horns or other brass, often with percussion).
- https://beatkitchen.io/guides/orchestral/08-writing-for-brass/ (fanfares: rhythm-driven, harmonically simple, root and fifth, open 5ths and octaves; short and decisive; low brass for the climactic last bar or two).
- *Integrated Music Theory* 16a, "An introduction to mode mixture": https://intmus.github.io/inttheory/16-mode-mixture/a1-ex-intromodemix.html (♭VI and ♭VII borrowed from the parallel minor keep their function and darken the colour).
- SKILL.md §4 (victory jingle 130–150 bpm, major, brass + lead_8bit, 2–4 bars, no loop); speak times from the `trumpet` and `french_horn` guides (measured).
- Density, loudness and balance figures: measured with `check_score` and `render --check` on the example. The results-loop design, the bittersweet and item-get variants: general guidance.

## Example (4 bars, C major, 140 → 118 bpm, `model`, no loop)
Trumpet call on the C triad, horn a 3rd below, trombone `marcato` roots, strings from bar 2, ♭VI–♭VII (Ab–Bb) in bar 3 with a timpani and snare roll, a harp glissando and crash into the final C chord, ritardando over bars 3–4. `check_score` (`section_bars: 2`): 7 tracks, avg active 4.0 → 5.5, max busy 1, max fast 0, ensemble silent 3.1 % (the tail). Render: 10.7 s with tail, no warnings, clipped 0, limiter 0 dB; −16.3 → −14.0 LUFS; trumpet heard 100 %, harp glissando heard 40 % (a colour under the brass).

```json
{
 "title": "Banner Raised (victory jingle)",
 "bpm": 140,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.25,
 "loop": false,
 "length_beats": 16,
 "tempo_changes": [{"beat": 10, "bpm": 140}, {"beat": 12, "bpm": 118, "ramp": true}],
 "tracks": [
  {
   "name": "trumpet",
   "instrument": "trumpet",
   "volume": 0.9,
   "dynamics": [{"beat": 0, "level": "f"}, {"beat": 12, "level": "ff"}],
   "notes": [
    {"bar": 1, "pitch": "G4", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.8, "//": "tonic-triad call: G-C-E-G, the last two long"},
    {"bar": 1, "pitch": "C5", "start_beat": 0.5, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 1, "pitch": "E5", "start_beat": 1, "duration_beats": 1, "velocity": 0.85, "articulation": "accent"},
    {"bar": 1, "pitch": "G5", "start_beat": 2, "duration_beats": 1.5, "velocity": 0.9, "articulation": "accent"},
    {"bar": 1, "pitch": "E5", "start_beat": 3.5, "duration_beats": 0.5, "velocity": 0.75},
    {"bar": 2, "pitch": "A5", "start_beat": 4, "duration_beats": 1, "velocity": 0.85, "articulation": "accent"},
    {"bar": 2, "pitch": "F5", "start_beat": 5, "duration_beats": 0.5, "velocity": 0.75},
    {"bar": 2, "pitch": "A5", "start_beat": 5.5, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 2, "pitch": "G5", "start_beat": 6, "duration_beats": 1.5, "velocity": 0.85},
    {"bar": 2, "pitch": "D5", "start_beat": 7.5, "duration_beats": 0.5, "velocity": 0.75},
    {"bar": 3, "pitch": "Eb5", "start_beat": 8, "duration_beats": 1.5, "velocity": 0.85, "articulation": "accent", "//": "borrowed bVI-bVII (Ab, Bb): Eb and F sit in those chords, not in C major"},
    {"bar": 3, "pitch": "Eb5", "start_beat": 9.5, "duration_beats": 0.5, "velocity": 0.75},
    {"bar": 3, "pitch": "F5", "start_beat": 10, "duration_beats": 1.5, "velocity": 0.88, "articulation": "accent"},
    {"bar": 3, "pitch": "F5", "start_beat": 11.5, "duration_beats": 0.5, "velocity": 0.8},
    {"bar": 4, "pitch": "G5", "start_beat": 12, "duration_beats": 3.5, "velocity": 0.95, "articulation": "accent", "//": "held to the end: the 5th on top of a full C major chord"}
   ]
  },
  {
   "name": "horn",
   "instrument": "french_horn",
   "volume": 0.35,
   "notes": [
    {"bar": 1, "pitch": "E4", "start_beat": 0, "duration_beats": 2, "velocity": 0.75},
    {"bar": 1, "pitch": "G4", "start_beat": 2, "duration_beats": 2, "velocity": 0.78},
    {"bar": 2, "pitch": "A4", "start_beat": 4, "duration_beats": 2, "velocity": 0.78},
    {"bar": 2, "pitch": "B4", "start_beat": 6, "duration_beats": 2, "velocity": 0.78},
    {"bar": 3, "pitch": "C5", "start_beat": 8, "duration_beats": 2, "velocity": 0.8, "//": "the 3rd of Ab and of Bb, a 3rd below the trumpet"},
    {"bar": 3, "pitch": "D5", "start_beat": 10, "duration_beats": 2, "velocity": 0.82},
    {"bar": 4, "pitch": "C5", "start_beat": 12, "duration_beats": 3.5, "velocity": 0.85}
   ]
  },
  {
   "name": "trombone",
   "instrument": "trombone",
   "volume": 0.65,
   "notes": [
    {"bar": 1, "pitch": "C3", "start_beat": 0, "duration_beats": 1.5, "velocity": 0.8, "articulation": "marcato"},
    {"bar": 1, "pitch": "C3", "start_beat": 2, "duration_beats": 1.5, "velocity": 0.8, "articulation": "marcato"},
    {"bar": 2, "pitch": "F2", "start_beat": 4, "duration_beats": 2, "velocity": 0.8},
    {"bar": 2, "pitch": "G2", "start_beat": 6, "duration_beats": 2, "velocity": 0.8},
    {"bar": 3, "pitch": "Ab2", "start_beat": 8, "duration_beats": 2, "velocity": 0.85, "articulation": "marcato"},
    {"bar": 3, "pitch": "Bb2", "start_beat": 10, "duration_beats": 2, "velocity": 0.85, "articulation": "marcato"},
    {"bar": 4, "pitch": "C3", "start_beat": 12, "duration_beats": 3.5, "velocity": 0.9}
   ]
  },
  {
   "name": "strings",
   "instrument": "string_section",
   "volume": 0.55,
   "dynamics": [{"beat": 4, "level": "mf"}, {"beat": 12, "level": "f"}],
   "notes": [
    {"bar": 2, "pitch": ["A4", "C5", "F5"], "start_beat": 4, "duration_beats": 2, "velocity": 0.6, "//": "strings join in bar 2, above the brass"},
    {"bar": 2, "pitch": ["B4", "D5", "G5"], "start_beat": 6, "duration_beats": 2, "velocity": 0.62},
    {"bar": 3, "pitch": ["Ab4", "C5", "Eb5"], "start_beat": 8, "duration_beats": 2, "velocity": 0.66},
    {"bar": 3, "pitch": ["Bb4", "D5", "F5"], "start_beat": 10, "duration_beats": 2, "velocity": 0.7},
    {"bar": 4, "pitch": ["G4", "C5", "E5"], "start_beat": 12, "duration_beats": 3.5, "velocity": 0.75, "articulation": "tremolo"}
   ]
  },
  {
   "name": "harp",
   "instrument": "harp",
   "volume": 0.6,
   "notes": [
    {"bar": 3, "pitch": "C4", "start_beat": 10, "duration_beats": 1, "velocity": 0.5},
    {"bar": 3, "pitch": "C6", "start_beat": 11, "duration_beats": 4, "velocity": 0.75, "glide_beats": 1, "//": "glissando: sweeps up the white keys and strikes C6 on bar 4's downbeat"}
   ]
  },
  {
   "name": "timpani",
   "instrument": "timpani",
   "volume": 0.7,
   "dynamics": [{"beat": 10, "level": "p"}, {"beat": 12, "level": "f"}],
   "notes": [
    {"bar": 1, "pitch": "C3", "start_beat": 0, "duration_beats": 1, "velocity": 0.8},
    {"bar": 1, "pitch": "G2", "start_beat": 2, "duration_beats": 1, "velocity": 0.7},
    {"bar": 3, "pitch": "G2", "start_beat": 10, "duration_beats": 2, "velocity": 0.6, "articulation": "tremolo", "//": "roll into the final chord"},
    {"bar": 4, "pitch": "C3", "start_beat": 12, "duration_beats": 2, "velocity": 0.9, "articulation": "accent"}
   ]
  },
  {
   "name": "drums",
   "instrument": "drum_kit",
   "volume": 0.6,
   "notes": [
    {"bar": 1, "pitch": "C#3", "start_beat": 0, "duration_beats": 2, "velocity": 0.7, "//": "crash on the first and last downbeat only"},
    {"bar": 2, "pitch": "D2", "start_beat": 7, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 2, "pitch": "D2", "start_beat": 7.5, "duration_beats": 0.5, "velocity": 0.7},
    {"bar": 3, "pitch": "D2", "start_beat": 10, "duration_beats": 2, "velocity": 0.55, "articulation": "tremolo"},
    {"bar": 4, "pitch": "C#3", "start_beat": 12, "duration_beats": 3, "velocity": 0.85},
    {"bar": 4, "pitch": "C2", "start_beat": 12, "duration_beats": 1, "velocity": 0.8}
   ]
  }
 ]
}
```
