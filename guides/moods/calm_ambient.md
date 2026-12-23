# calm_ambient — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes.

## Purpose & feel
Meditation, a title or pause menu, a save room, a quiet place to rest. The music should hardly ask to be listened to: long tones, slow change, lots of air, nothing that pulls the ear forward. Usually a seamless loop (`loop: true`) that can play for minutes without tiring.

**How it differs from village:** village is a tune you could hum over a steady accompaniment, with a pulse (bass on 1 and 3, often soft drums). calm_ambient has no groove and barely a tune: a held chord or drone does the work, a few melody notes float over it, and the reverb and delay fill the time between them. Contrast comes from colour (filter, dynamics, register), not from rhythm.

## Settings
- **bpm** 50–72. The bpm mainly sets how long a beat lasts when you write; the listener should not feel a pulse (no drums, no repeated short notes).
- **Meter** 4/4 (easiest to count long notes in); 3/4 or 6/8 change little here.
- **Mode**: major or Lydian for floating and bright, Dorian or Aeolian for a cooler, more introspective rest. Pentatonic melody notes never rub against the drone.
- **Length** 16–32 bars per loop (about 60–120 s at 60 bpm). Longer is better: a short ambient loop is easy to notice.
- **Effects**: `reverb` 0.4–0.55 (hall), score `delay` with a long `time_beats` (1–1.5) and `feedback` 0.35–0.45, `delay_send` high on the sparse melody and chimes, low on the pad and bass.
- **Style**: a `retro` `pad_strings` bed under `model` piano and bell works well; all-`model` (string_section, choir pp, harp) for an acoustic version.

## Palette & roles
| Role | First choice | Alternatives |
|---|---|---|
| Bed / drone (always on) | `pad_strings` (`retro`), whole chords 2–4 bars long | `string_section` pp, `choir` pp, `organ` soft |
| Low drone | `bass_synth` held roots, 4–8 bars each | `contrabass` long roots, or none (the pad's low note) |
| Sparse melody | `piano` (high, soft, long values) | `flute` pp, `harp` single notes, `fm_ep` C5–C6 |
| Chimes | `bell`, one strike every 2–4 bars | `xylophone` (`tremolo` soft), `harp` `harmonics` |
| Percussion | none | a very soft low tom or kick once every few bars, if any |

## Density targets (check with `check_score`; targets, not hard rules)
- **Tracks** 2–4 (example 4).
- **avg active** 2–3 (example 2.6 in every 4-bar section: the curve is flat on purpose).
- **max busy** 0. No track plays 4+ notes in a bar; at most one arpeggiating layer in a variant.
- **Melody** 0.5–1.5 notes per bar (example piano 0.8, bell 0.3).
- **Whole ensemble silent** 0%: the bed never stops. Silence lives inside the melody line (rests of a bar or more), not in the whole texture.
- **Harmonic rhythm** one chord every 2–4 bars (example: every 4 bars, each chord re-struck once).

## Form
- No sections in the usual sense. Plan 4-bar "rooms": each one changes one thing — the chord, the melody register, the filter, a chime.
- Melody phrases of 1–2 bars, followed by a bar or more of nothing (the delay repeats the last notes into that space).
- The loop's last chord should not be the tonic's dominant 7th: a sus chord or the IV leads back without a "cadence" you notice every time.

## Harmony & melody tips
- A tonic pedal under changing chords (I → II/I → vi → IV → sus) keeps the music still while colours change.
- Add 9ths and 6ths (`A3 D4 E4 F#4` = D add9) instead of more chords; avoid dominant 7ths and leading-tone pulls.
- Movement comes from automation, not new notes: a slow `filter` on the pad (e.g. cutoff 0.55 → 0.72 → 0.55 over the loop) and a gentle `dynamics` swell (mp → mf → mp).
- Melody: mostly chord tones and the 9th, long values (2–4 beats), small steps, high and soft (piano velocity 0.34–0.42).

## Notes, accidentals and meter
Write sharps as `#` and flats as `b` (`"G#5"`, `"Bb4"`); `"C5"` is C natural. Oscilla only hears the pitch, so spell in your key.
- **Scales**: D major `D E F# G A B C#`; D Lydian raises the 4th: `D E F# G# A B C#`. Use the G# over the tonic chord or the E-major chord above the D pedal (the example's bars 5–8).
- **Pentatonic melody**: D major pentatonic `D E F# A B` contains no half step against any chord here; it is the safest choice for a meditation loop.
- **Cool variant**: D Dorian `D E F G A B C`, pad Dm9 (`F3 A3 C4 E4`) to G/D; avoid the C# leading tone.
- **Chromatic notes**: none, or one passing note in the melody per loop. A held chromatic note against a held pad has nowhere to resolve.
- **Rhythm**: whole, half and dotted values; no syncopation, no swing. Do not start every note on beat 0: the example's melody starts on beats 0 and 2 and leaves whole bars empty.
- **Meter**: if you write 3/4 or 6/8, nobody will hear it without a pulse; choose the meter that makes your note values easiest to count.

## Avoid
- Drums, bass on every beat, arpeggios in eighths: they make a pulse.
- Changing chords every bar or using V7–I cadences.
- High, loud chimes or a bright pad (filter fully open, velocity high): it tires the ear in a long loop.
- Melody and bell in the same octave at the same time; let them take turns.
- A crescendo or a fill into the loop point.

## When the rules change
- **Meditation / breathing**: tie the harmonic rhythm to a slow breath, e.g. 4 bars at 60 bpm = 16 s; drop the melody entirely and keep pad, drone and a chime.
- **Menu / title screen**: up to 72 bpm, a slightly clearer tune (1.5 notes per bar) and a soft `harp` or `piano` broken chord in quarters as the one busy layer.
- **Dark ambient / space**: Aeolian or Phrygian (`E F G A B C D`), the pad's filter lower (0.4–0.5) with some `resonance`, bell lower (C5); borders on sci_fi and dungeon.
- **Pad tempo limits** (pad_strings guide): a `model` pad needs 0.3–0.4 s to reach full level and its chords blur if they change every beat above ~95 bpm. Here chords last bars, so nothing limits you; the blur is welcome.
- **Departure from basics.md**: no density curve and no ensemble breath; one chord can last four bars; the loop is "the same room with the light changing".

## Sources
- Splice, "How to make ambient music": https://splice.com/blog/how-to-make-ambient-music/ (slow tempos, minimal drums; one chord held for a long time, colour via extensions rather than chord changes; drone + pads added and removed over time; filter sweeps and volume fades on long notes; long reverb with high-feedback delay; long swells and silences).
- Density numbers and seam figures: measured with `check_score` and `render --check` on the example below. Pad and bell timings: `guides/instruments/pad_strings.md`, `guides/instruments/bell.md`.
- Palette table, the meditation/menu/dark variants, the pentatonic and "4-bar room" advice: general guidance.

## Example (16-bar loop, D Lydian colour, 60 bpm, `retro` pad + `model` piano and bell)
D add9 (4 bars) → E/D (4) → Bm7 (4) → Gmaj7 (2) → A sus (2), all over long held roots; the pad's filter opens to the middle of the loop and closes again. `check_score` (`section_bars: 4`): 4 tracks, avg active 2.6 in every section, max busy 0, piano 0.8 notes/bar, bell 0.3, ensemble silent 0.0%. Render: 64 s, no warnings, clipped 0, limiter 0 dB; loop seam: no click, level step 2.6 dB (other barlines −0.3 to 9.3).

```json
{
 "title": "Still Water (calm ambient loop)",
 "bpm": 60,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.5,
 "delay": {"mix": 0.22, "time_beats": 1.5, "feedback": 0.42},
 "loop": true,
 "length_beats": 64,
 "tracks": [
  {
   "name": "pad",
   "instrument": "pad_strings",
   "style": "retro",
   "volume": 0.5,
   "filter": [{"beat": 0, "cutoff": 0.55}, {"beat": 32, "cutoff": 0.72}, {"beat": 64, "cutoff": 0.55}],
   "dynamics": [{"beat": 0, "level": "mp"}, {"beat": 30, "level": "mf"}, {"beat": 60, "level": "mp"}],
   "notes": [
    {"bar": 1, "pitch": ["A3", "D4", "E4", "F#4"], "start_beat": 0, "duration_beats": 8, "velocity": 0.5, "//": "D add9 held 2 bars, restruck once: harmony changes every 4 bars"},
    {"bar": 3, "pitch": ["A3", "D4", "E4", "F#4"], "start_beat": 8, "duration_beats": 8, "velocity": 0.45},
    {"bar": 5, "pitch": ["G#3", "B3", "E4", "F#4"], "start_beat": 16, "duration_beats": 8, "velocity": 0.5, "//": "E add9 over the D pedal: the Lydian colour (G#)"},
    {"bar": 7, "pitch": ["G#3", "B3", "E4", "F#4"], "start_beat": 24, "duration_beats": 8, "velocity": 0.45},
    {"bar": 9, "pitch": ["A3", "B3", "D4", "F#4"], "start_beat": 32, "duration_beats": 8, "velocity": 0.5},
    {"bar": 11, "pitch": ["A3", "B3", "D4", "F#4"], "start_beat": 40, "duration_beats": 8, "velocity": 0.45},
    {"bar": 13, "pitch": ["F#3", "B3", "D4", "G4"], "start_beat": 48, "duration_beats": 8, "velocity": 0.5},
    {"bar": 15, "pitch": ["A3", "D4", "E4"], "start_beat": 56, "duration_beats": 8, "velocity": 0.45, "//": "A sus2-4: no leading tone, the loop floats back to bar 1"}
   ]
  },
  {
   "name": "drone bass",
   "instrument": "bass_synth",
   "style": "retro",
   "volume": 0.5,
   "notes": [
    {"bar": 1, "pitch": "D2", "start_beat": 0, "duration_beats": 16, "velocity": 0.5, "//": "a drone: one root for 8 bars, then two"},
    {"bar": 5, "pitch": "D2", "start_beat": 16, "duration_beats": 16, "velocity": 0.45},
    {"bar": 9, "pitch": "B1", "start_beat": 32, "duration_beats": 16, "velocity": 0.5},
    {"bar": 13, "pitch": "G1", "start_beat": 48, "duration_beats": 8, "velocity": 0.5},
    {"bar": 15, "pitch": "A1", "start_beat": 56, "duration_beats": 8, "velocity": 0.45}
   ]
  },
  {
   "name": "piano",
   "instrument": "piano",
   "volume": 0.6,
   "delay_send": 0.6,
   "notes": [
    {"bar": 2, "pitch": "A5", "start_beat": 4, "duration_beats": 3, "velocity": 0.42, "//": "about one note per bar; the delay fills the gaps"},
    {"bar": 3, "pitch": "F#5", "start_beat": 8, "duration_beats": 1.5, "velocity": 0.38},
    {"bar": 3, "pitch": "E5", "start_beat": 9.5, "duration_beats": 2.5, "velocity": 0.36},
    {"bar": 6, "pitch": "G#5", "start_beat": 20, "duration_beats": 2, "velocity": 0.4},
    {"bar": 6, "pitch": "B5", "start_beat": 22, "duration_beats": 2, "velocity": 0.38},
    {"bar": 7, "pitch": "F#5", "start_beat": 24, "duration_beats": 4, "velocity": 0.36},
    {"bar": 10, "pitch": "D6", "start_beat": 36, "duration_beats": 2, "velocity": 0.42},
    {"bar": 10, "pitch": "C#6", "start_beat": 38, "duration_beats": 1, "velocity": 0.38},
    {"bar": 10, "pitch": "B5", "start_beat": 39, "duration_beats": 1, "velocity": 0.36},
    {"bar": 11, "pitch": "A5", "start_beat": 40, "duration_beats": 4, "velocity": 0.38},
    {"bar": 14, "pitch": "B5", "start_beat": 52, "duration_beats": 2, "velocity": 0.4},
    {"bar": 14, "pitch": "F#5", "start_beat": 54, "duration_beats": 2, "velocity": 0.36},
    {"bar": 15, "pitch": "E5", "start_beat": 56, "duration_beats": 4, "velocity": 0.34}
   ]
  },
  {
   "name": "bell",
   "instrument": "bell",
   "volume": 0.4,
   "delay_send": 0.4,
   "notes": [
    {"bar": 4, "pitch": "F#6", "start_beat": 14, "duration_beats": 2, "velocity": 0.3, "//": "one chime per 4 bars, in the melody's rests"},
    {"bar": 8, "pitch": "E6", "start_beat": 29, "duration_beats": 2, "velocity": 0.28},
    {"bar": 12, "pitch": "C#6", "start_beat": 46, "duration_beats": 2, "velocity": 0.3},
    {"bar": 16, "pitch": "E6", "start_beat": 61, "duration_beats": 2, "velocity": 0.26}
   ]
  }
 ]
}
```
