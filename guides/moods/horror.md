# horror — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes. Read `basics.md` first: this guide sets the horror values and says where horror departs from it and from `dungeon`.

## Purpose & feel
Dread, not adventure: the player should feel that something is wrong before anything happens. Mood over melody, sound over tune, and **silence as an instrument**. Two kinds of piece:
1. **Dread bed** (loop): drone, unstable pitch, sparse extended-technique noises, no pulse, no resolution.
2. **Stinger** (one-shot cue, no loop): a cluster blast after a silence, for a jump scare or reveal.
How it differs from `dungeon`: the dungeon keeps a pulse, an ostinato and a mode the ear can settle in; horror removes the pulse, bends the tuning, uses clusters instead of chords, and lets the music stop. Dungeon *unease* versus horror *threat*.

## Settings
- **bpm** 50–70 (the beat is only a grid for writing; nothing should mark it), 4/4.
- **Pitch material**: one low pedal (E1, F1) plus semitone clusters and tritones above it; no key, no cadence. If a tune appears, it is a fragment, out of tune (`pitch_bend`) or a distorted memory of an innocent melody (a lullaby or music-box figure on `bell`/`xylophone`, slow).
- **Length**: dread bed 8–16 bars (32–64 s at 60); stinger 1–2 bars, or a 6–8 bar approach + stinger as in the example.
- **Style**: `model` (the extended techniques — `sul_ponticello`, `col_legno`, `harmonics`, `flutter` — exist only there; in `retro`/`chip` they play as plain notes). `reverb` 0.4–0.5.
- **`normalize`**: it only raises the peak to −1 dBFS. A quiet dread bed with no loud moment gets lifted to full level: set `"normalize": false` (and a lower `master_volume`) so it stays quiet. A cue with a stinger is normalized to the stinger, which keeps the build quiet: the example's build measures 15 dB under its stinger.

## Palette & roles
| Role | `model` choices | Technique |
|---|---|---|
| Floor / drone | `contrabass` E1–A1, `organ` low, `cello` | long notes, `dynamics` pp→mp, no vibrato |
| Cluster | `string_section` two or three notes a semitone apart, high (F5–G5) | `sul_ponticello` (glassy), `tremolo` (agitated), `harmonics` (thin) |
| Unstable line | solo `violin`/`cello`, `vibrato: "none"` | `pitch_bend` sag of 50–150 cents over a long note; `glide_beats` slide |
| Noise / ticks | `cello` or `violin` | `col_legno` taps off the grid, speeding up |
| Low strike | `piano` low cluster (3–6 adjacent semitones), `timpani` | one strike, left to ring |
| Stinger | all of the above at `ff`, `trombone` `flutter`, `drum_kit` crash + low tom | on an off-beat, after silence |

## Density targets (check with `check_score`, CLI `oscilla check`; targets, not hard rules)
- **Tracks**: 3–5 in a dread bed; up to 8 in a cue whose extra tracks play only the stinger (example 8; trombone and kit play one note each).
- **avg active** 2–3 in the build (example 2.0 / 2.5 / 3.8 in bars 1–2 / 3–4 / 5–6, `section_bars: 2`), rising only toward the stinger.
- **max busy** 0–1; **max fast** 0. A busy pattern is a pulse, and a pulse feels safe.
- **Melody** 0–1 notes per bar; long notes.
- **Whole ensemble silent**: 0 % in a loop bed (the drone is the floor), but a stinger cue *needs* a real gap: example 4.7 % = 1.5 beats of silence (1.5 s) before the hit.
- **Loudness**: build very quiet, stinger 12–15 dB louder (example −27 / −28 / −23 LUFS, then −12 LUFS in the stinger bars). Keep `limiter_max_reduction_db` < 6: the stinger hit 5.6 dB at `master_volume` 0.85, 3.9 dB at 0.7.

## Form
- **Bed loop**: drone throughout; a cluster fades in from ppp over 4+ bars and fades out before the seam; ticks and bends come and go irregularly (write them unevenly, never on a repeating grid).
- **Approach + stinger** (example): drone → bent violin notes → cluster enters → ticks accelerate and the cluster tremolos with a timpani roll crescendo → **everything stops** → a beat and a half of silence → the stinger on an off-beat → the drone returns pp as if nothing happened.
- Keep stingers out of loops: a jump scare that comes back every 40 s stops being a scare. The game should trigger it.

## Harmony & melody tips
- Dissonance works best precisely controlled and used sparingly; repeated clusters and dissonant swells build tension, and denying any sense of closure keeps it high ("creepy clusters" article, below).
- Relative silence, after tension has been built, is one of the strongest effects ("semi-silence" article, below).
- Serious horror leans on noises, clusters and textures over melody; repeated sounds that grow from soft to loud; strings in clusters and brass clusters; stingers are sudden blasts (horror vs horror article, below).

## Notes, accidentals and meter
Write sharps as `#` and flats as `b` (`"F#5"`, `"Bb4"`). Spelling hardly matters here: there is no key.
- **Clusters**: adjacent semitones in one `pitch` array: `["F5","F#5"]`, `["F5","F#5","G5"]`. Low clusters on the piano (`["E1","F1","F#1"]`) are a growl rather than a chord. `check_score` will list them as semitone clashes: that is the point.
- **Tritone over the drone**: Bb over E (6 semitones). The most "wrong" single interval against a pedal; hold it.
- **Pitch sag**: `"pitch_bend": [{"t":0,"cents":0},{"t":0.3,"cents":0},{"t":1,"cents":-100}]` holds, then sinks a semitone over the rest of the note. Bowed strings, trombone, choir and synths bend continuously; on winds and fixed-pitch instruments bends are rounded to semitones (SKILL.md), so don't use them there.
- **Slides**: `glide_beats` on strings is a quick shift at the end; for a slow siren, use `pitch_bend` over a long note instead.
- **Off the grid**: ticks at `1.75`, `3.25`, `0.5`… spaced unevenly; accelerate them before the stinger (gaps 1.5 → 0.5 beats).
- **Stinger timing**: on an off-beat (`x.5`) after a gap; the hit is a cluster plus the drone's tritone (Bb2 trombone against E).
- **Meter** is only a grid: 4/4 at 60 bpm makes beats = seconds, which is easiest for timing silences. No swing.

## Avoid
- A steady pulse or ostinato (that is `dungeon`), or a hummable tune.
- Constant dissonance at constant loudness: the ear gets used to it. Leave thin stretches.
- Stingers inside a loop, or more than one per cue.
- Bright, loud sparkle; drum grooves; crescendo into a loop seam.
- Pitch bends on piano, harp, bells, winds (rounded to semitones: it sounds like a wrong note, not a sag).
- Leaving `normalize` on for a quiet bed.

## When the rules change
- **Comic / cute horror** (a Halloween level, a friendly ghost): melody comes back; pizzicato, chimes, xylophone, organ; a waltz or march in minor; stinger = a quick cluster hit and a tom, then the tune resumes (horror vs horror article).
- **Chase**: pulse returns: low strings or timpani in fast `staccato` eighths, 140–170 bpm, clusters on top — closer to `battle`/`boss`, with the boss guide's speed limits.
- **Safe room**: a single soft, out-of-tune music-box line (`bell`, slow, a few notes) over silence; the horror is in what it lacks.
- **`retro`/`chip`**: techniques play as plain notes, so build dread from pitch (`pitch_bend` on synths), `filter` sweeps on `pad_strings`/`bass_synth` and silence.
- **Engine limits**: no noise, foley or prepared-piano sound inside a score (sound effects come from `generate_sfx`, mixed by the game); one tempo grid, so "free time" is written as long notes and uneven offsets.
- **Departure from basics.md**: silence is wanted, the melody is optional, and the climax is one hit.

## Sources
- "Composing video game music to build suspense, part 3: creepy clusters": https://gamedeveloper.com/audio/composing-video-game-music-to-build-suspense-part-3-creepy-clusters (slightly altered common intervals unsettle; repeating clusters and dissonant swells; no musical closure; dissonance is easy to overuse).
- "Composing video game music to build suspense, part 5: semi-silence": https://gamedeveloper.com/audio/composing-video-game-music-to-build-suspense-part-5-semi-silence (relative silence after built-up tension; music stopping abruptly at key moments).
- "Getting/Making Game Music that Fits – Horror vs Horror": https://gamedeveloper.com/audio/getting-making-game-music-that-fits---comparative-music-series---horror-vs-horror (serious horror: mood over melody, soft-to-loud repeated noises, string and brass clusters, stingers; cute horror: pizzicato, chimes, xylophone, organ).
- SKILL.md (techniques, `pitch_bend`, `normalize`); `timpani` guide (roll speed, ring) and the `string_section`/`cello` guides (speak times).
- Density, loudness and limiter figures: measured with `check_score` and `render --check` on the example. bpm range, the music-box idea, chase and safe-room variants: general guidance.

## Example (8 bars, 60 bpm, `model`, approach + stinger, no loop)
E1 drone; a violin that sags out of tune; a sul ponticello semitone cluster from bar 3 turning to tremolo in bar 5 with a timpani roll; col legno ticks that speed up; everything stops at bar 7, and after 1.5 beats of silence the stinger hits on an off-beat (string cluster `marcato`, piano low+high clusters, trombone `flutter` Bb2, timpani, crash + tom); the drone and a high harmonic return pp. `check_score` (`section_bars: 2`): 8 tracks, avg active 2.0 / 2.5 / 3.8 / 2.2, max busy ≤ 1, max fast 0, ensemble silent 4.7 %. Render (`master_volume` 0.7): 33.6 s, no warnings, clipped 0, limiter 3.9 dB; −26.9 / −28.3 / −23.4 / −12.2 LUFS; col legno taps heard 34 % (a texture under the drone).

```json
{
 "title": "Something in the Hall (horror cue)",
 "bpm": 60,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.45,
 "master_volume": 0.7,
 "loop": false,
 "length_beats": 32,
 "tracks": [
  {
   "name": "drone",
   "instrument": "contrabass",
   "volume": 0.65,
   "dynamics": [{"beat": 0, "level": "pp"}, {"beat": 23.9, "level": "mp"}, {"beat": 28, "level": "pp"}],
   "notes": [
    {"bar": 1, "pitch": "E1", "start_beat": 0, "duration_beats": 8, "velocity": 0.4, "//": "the floor: one low E, no pulse, cut dead at bar 7"},
    {"bar": 3, "pitch": "E1", "start_beat": 8, "duration_beats": 8, "velocity": 0.45},
    {"bar": 5, "pitch": "E1", "start_beat": 16, "duration_beats": 8, "velocity": 0.5},
    {"bar": 8, "pitch": "E1", "start_beat": 28, "duration_beats": 4, "velocity": 0.3, "//": "after the stinger: the drone again, as if nothing happened"}
   ]
  },
  {
   "name": "violin",
   "instrument": "violin",
   "volume": 0.55,
   "vibrato": "none",
   "notes": [
    {"bar": 2, "pitch": "C5", "start_beat": 4, "duration_beats": 4, "velocity": 0.35, "pitch_bend": [{"t": 0, "cents": 0}, {"t": 0.3, "cents": 0}, {"t": 1, "cents": -100}], "//": "a held note that sags a semitone: the tuning itself feels wrong"},
    {"bar": 4, "pitch": "G5", "start_beat": 13, "duration_beats": 3, "velocity": 0.35, "pitch_bend": [{"t": 0, "cents": 0}, {"t": 0.4, "cents": 0}, {"t": 1, "cents": -150}]},
    {"bar": 6, "pitch": "Bb4", "start_beat": 20, "duration_beats": 4, "velocity": 0.4, "pitch_bend": [{"t": 0, "cents": 0}, {"t": 1, "cents": -50}], "//": "Bb against the E drone: a tritone, bent a quarter tone flat"},
    {"bar": 8, "pitch": "F6", "start_beat": 28, "duration_beats": 4, "velocity": 0.25, "articulation": "harmonics"}
   ]
  },
  {
   "name": "cello taps",
   "instrument": "cello",
   "volume": 0.9,
   "notes": [
    {"bar": 2, "pitch": "F3", "start_beat": 5.75, "duration_beats": 0.25, "velocity": 0.6, "articulation": "col_legno", "//": "col legno ticks, off the grid and speeding up toward the cut"},
    {"bar": 3, "pitch": "E3", "start_beat": 8.5, "duration_beats": 0.25, "velocity": 0.625, "articulation": "col_legno"},
    {"bar": 3, "pitch": "F3", "start_beat": 11.25, "duration_beats": 0.25, "velocity": 0.65, "articulation": "col_legno"},
    {"bar": 4, "pitch": "E3", "start_beat": 14.5, "duration_beats": 0.25, "velocity": 0.675, "articulation": "col_legno"},
    {"bar": 5, "pitch": "F3", "start_beat": 16, "duration_beats": 0.25, "velocity": 0.7, "articulation": "col_legno"},
    {"bar": 5, "pitch": "E3", "start_beat": 17.75, "duration_beats": 0.25, "velocity": 0.725, "articulation": "col_legno"},
    {"bar": 5, "pitch": "F3", "start_beat": 19, "duration_beats": 0.25, "velocity": 0.75, "articulation": "col_legno"},
    {"bar": 6, "pitch": "E3", "start_beat": 20.5, "duration_beats": 0.25, "velocity": 0.775, "articulation": "col_legno"},
    {"bar": 6, "pitch": "F3", "start_beat": 21.25, "duration_beats": 0.25, "velocity": 0.8, "articulation": "col_legno"},
    {"bar": 6, "pitch": "E3", "start_beat": 22, "duration_beats": 0.25, "velocity": 0.825, "articulation": "col_legno"},
    {"bar": 6, "pitch": "F3", "start_beat": 22.75, "duration_beats": 0.25, "velocity": 0.85, "articulation": "col_legno"},
    {"bar": 6, "pitch": "E3", "start_beat": 23.25, "duration_beats": 0.25, "velocity": 0.875, "articulation": "col_legno"},
    {"bar": 6, "pitch": "F3", "start_beat": 23.75, "duration_beats": 0.25, "velocity": 0.9, "articulation": "col_legno"}
   ]
  },
  {
   "name": "cluster",
   "instrument": "string_section",
   "volume": 0.6,
   "dynamics": [{"beat": 8, "level": "ppp"}, {"beat": 23.9, "level": "mf"}, {"beat": 25.5, "level": "ff"}],
   "notes": [
    {"bar": 3, "pitch": ["F5", "F#5"], "start_beat": 8, "duration_beats": 8, "velocity": 0.3, "articulation": "sul_ponticello", "//": "semitone cluster, glassy, entering from nothing"},
    {"bar": 5, "pitch": ["F5", "F#5", "G5"], "start_beat": 16, "duration_beats": 8, "velocity": 0.35, "articulation": "tremolo"},
    {"bar": 7, "pitch": ["E5", "F5", "F#5", "G5", "Bb5"], "start_beat": 25.5, "duration_beats": 1, "velocity": 0.95, "articulation": "marcato", "//": "STINGER on an off-beat after 1.5 beats of silence"}
   ]
  },
  {
   "name": "piano",
   "instrument": "piano",
   "volume": 0.6,
   "notes": [
    {"bar": 1, "pitch": ["E1", "F1", "F#1"], "start_beat": 0, "duration_beats": 4, "velocity": 0.45, "//": "low cluster, struck once"},
    {"bar": 7, "pitch": ["E1", "F1", "F#1", "G1", "E2", "F2", "B5", "C6", "C#6"], "start_beat": 25.5, "duration_beats": 2, "velocity": 1}
   ]
  },
  {
   "name": "trombone",
   "instrument": "trombone",
   "volume": 0.6,
   "notes": [
    {"bar": 7, "pitch": "Bb2", "start_beat": 25.5, "duration_beats": 1.5, "velocity": 1, "articulation": "flutter"}
   ]
  },
  {
   "name": "timpani",
   "instrument": "timpani",
   "volume": 0.6,
   "dynamics": [{"beat": 16, "level": "pp"}, {"beat": 23.9, "level": "mf"}, {"beat": 25.5, "level": "ff"}],
   "notes": [
    {"bar": 5, "pitch": "E2", "start_beat": 16, "duration_beats": 8, "velocity": 0.5, "articulation": "tremolo"},
    {"bar": 7, "pitch": "E2", "start_beat": 25.5, "duration_beats": 2, "velocity": 1}
   ]
  },
  {
   "name": "hit",
   "instrument": "drum_kit",
   "volume": 0.6,
   "notes": [
    {"bar": 7, "pitch": "C#3", "start_beat": 25.5, "duration_beats": 3, "velocity": 1},
    {"bar": 7, "pitch": "F2", "start_beat": 25.5, "duration_beats": 1, "velocity": 1}
   ]
  }
 ]
}
```
