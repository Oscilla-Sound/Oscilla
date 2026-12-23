# lofi — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes.

## Purpose & feel
A lo-fi hip-hop "study beat": a desk at night, rain on the window, a cosy menu or a room the player idles in. Laid-back, warm and a little worn: swung drums played softly, jazzy 7th and 9th chords on electric piano, a simple bass, a short melodic phrase with lots of space, and everything slightly muffled. Always a seamless loop that can repeat for a long time.

**How it differs from hip-hop (genre guide):** hip-hop puts the drums and bass in front (punchy kick and snare, a hard backbeat, room for a rapper, 85–100 bpm). Lo-fi pushes the drums back and the chords forward: slower (70–85 bpm), softer velocities, a low-pass `filter` on every melodic track, jazz voicings instead of a sample-like riff, and a bass gently `duck`ed under the kick so the groove "breathes". Compared with calm_ambient it keeps a steady beat.

## Settings
- **bpm** 70–85 (sources range 60–90; above ~90 it stops sounding relaxed).
- **Meter** 4/4.
- **Swing**: score `"swing": 0.55–0.62` with `"swing_beats": 0.25` (swung sixteenths). Swing applies to every track: write straight, and put the off-beat 16ths (`x.25`, `x.75`) in the hats, ghost notes and chord pushes so the swing is heard.
- **Mode**: minor or Dorian-flavoured major: ii–V–I–vi, i–iv, IVmaj7–iii7 progressions, all as 7th/9th chords.
- **Length** 8 bars (24 s at 80 bpm) or 16.
- **Style** `model` (physical kit, fm_ep, bass_guitar, piano); `retro` keys sound more synthetic. `reverb` 0.18–0.25 with `reverb_type: "room"`: a small room, not a hall.

## Palette & roles
| Role | First choice | Alternatives |
|---|---|---|
| Chords (the heart) | `fm_ep`, rootless 7th/9th/13th voicings in E3–E4 | `piano` (soft, `staccato`-free), `electric_guitar` clean, `organ` soft |
| Melody (short phrases) | `piano` C5–C6, velocity 0.35–0.45 | `flute` p, `fm_ep` C5–C6, `voice` hum (`"m"`), `electric_guitar` |
| Bass | `bass_guitar` (fingers), roots + 5ths + a chromatic approach | `contrabass` `pizzicato`, `bass_synth` `retro` |
| Drums | `drum_kit` `model`: kick, snare/rimshot, soft 16th hats, a ghost snare | kick with `"kick.mute"` 0.5–0.7 for a short, padded thump |
| Texture | none available (see "When the rules change") | |

## Density targets (check with `check_score`; targets, not hard rules)
- **Tracks** 3–5 (example 4).
- **avg active** 2.5–3.5 (example 3.0 → 3.1 with `section_bars: 4`).
- **max busy** ≤ 2: the drums always (16 hats), the melody sometimes (example 1 → 2).
- **Melody** 1.5–3 notes per bar with whole bars of rest (example piano 2.3, resting in bars 4 and 8).
- **Chords** 1–2 attacks per bar: a held chord plus one swung push (example fm_ep 2.0).
- **Whole ensemble silent** 0%: a loop.
- **Level balance** (render `--check`, example): melody −0.8 dB of the whole, keys −4, drums −12, bass −16. Soft drums are the style; but if the drums fall below about −20 dB they disappear (the first draft measured −20 and was raised).

## Form
- 8 bars = the progression twice: bars 1–4 melody phrase + answer, bars 5–8 the same start with a new ending; leave the last bar's melody empty so the loop restarts cleanly.
- 16 bars: drop the drums (or kick and snare only) for 2–4 bars in the middle, or filter the whole band lower there and open it again.
- No fills, no crash at the seam; a vinyl-style "stop" (all but keys rest for a beat) at most once per 16 bars.

## Harmony & melody tips
- **ii9–V13–Imaj9–vi9** (Dm9 G13 Cmaj9 Am9) is the classic loop; **i9–iv9** (Am9 Dm9) for a darker one; **IVmaj7–iii7–ii7–Imaj7** descending.
- Voicings: the bass has the root, so the keys play 3rd, 7th and 9th (Dm9 = `F3 A3 C4 E4`; G13 = `F3 B3 E4`; Cmaj9 = `E3 G3 B3 D4`). Keep them between E3 and E4: one compact shape moving by small steps.
- Re-strike the chord on a swung 16th before beat 3 (`2.75`) or on the "and" of 4 so it anticipates the next chord.
- Melody: pentatonic or chord tones, 2–5 notes, then space; start on an off-beat (`0.5`, `0.75`).
- Bass: root on 1, 5th on the "and" of 3, a chromatic approach note into the next root on the "and" of 4 (offset 3.5).
- **Mix effects**: `filter` on keys (cutoff 0.7 ≈ 2.5 kHz), melody (0.74 ≈ 3.3 kHz) and drums (0.87 ≈ 8 kHz, brighter); `duck` the bass (or keys) on the kick: `{"source": "drums", "pitch": "C2", "amount_db": 4–6, "release_ms": 200–250}`, a gentle breath, not an EDM pump.

## Notes, accidentals and meter
Write sharps as `#` and flats as `b` (`"F#1"`, `"Bb1"`); `"B3"` is B natural. Oscilla only hears the pitch.
- **Keys**: C major / A minor (example), F major, D minor, Eb major. Chord tones of the 9th chords are the safe melody notes; the 13th (E over G7) and 9th are the colour.
- **Chromatic approach notes in the bass**: a semitone below or above the next root on the last 8th of the bar (`F#1` → `G1`, `Bb1` → `A1`).
- **Semitone "clashes"** that `check_score` flags inside G13 (F against E) or Cmaj7 (B against C) are the chord's colour; keep the melody note an octave or more away from the clashing voice.
- **Rhythm**: write everything straight on the 16th grid and let `swing` move the off-beats. Kick on 0 and 2.5, snare on 1 and 3, ghost snare at 3.75 (velocity ~0.2), hats on every 16th with the off-beat 16ths softer (0.24 vs 0.38).
- **Velocities**: kick 0.7–0.8, snare 0.7, hats 0.24–0.38, keys 0.38–0.5, melody 0.36–0.45. Soft velocities also sound darker in `model`.
- **Meter**: 4/4 only; a 6/8 or 12/8 shuffle is a different style.

## Avoid
- Bright, open sounds (no filter, high velocities, a `hall` reverb).
- An 808-style long, loud kick: in `model` the kick booms for ~0.8 s; mute it (`kick.mute`) or keep its velocity down, or the low end swamps the mix (the example's first render had 75% of its energy below 200 Hz; with `kick.mute` 0.6 it fell to 43%).
- Busy melodies or arpeggios: the chords are the hook.
- Hard ducking (10–12 dB): that is EDM.
- Swing over 0.65 on sixteenths: it turns into a shuffle.

## When the rules change
- **No vinyl crackle, tape hiss, wow/flutter or bit-crushing**: Oscilla has no noise layer or saturation effect, and `filter` is low-pass only (no high-pass "telephone" sound). Get the worn feel from the filter, soft velocities, the room reverb and the swing. A slow, shallow score `vibrato` on the keys might imitate tape wow (untested).
- **Jazzier / chillhop**: up to 90 bpm, `swing` 0.62–0.66, a walking `contrabass` `pizzicato` line, `electric_guitar` clean melody.
- **Sad lofi**: minor (Am9–Dm9–Fmaj7–E7), slower (70), piano melody even sparser; borders on the sad guide.
- **Retro game lofi**: the same score with `fm_ep` and `bass_synth` in `retro`; keep the `model` kit.
- **Departure from basics.md**: no density curve and no breath; the variation is in the melody's answer and the filter, not in adding layers.

## Sources
- Splice, "How to make lo-fi music: Tools, theory, and techniques": https://splice.com/blog/how-to-make-lofi-music/ (60–90 bpm; loose, unquantized rhythm; seventh chords and extensions; simple bass, modest acoustic kit and keys; rolled-off highs; tape hiss, crackle and wobble as texture).
- UJAM, "The Ultimate Guide to LoFi Hip Hop": https://www.ujam.com/tutorials/the-ultimate-guide-to-lofi-hip-hop/ (kick on 1, snare on 2 and 4, ghost kicks and snares between; in-between notes off the grid; low-pass filtering as essential; electric bass, simple line; sidechain from the kick; electric piano and guitar).
- Search-result summaries (not opened in full): Artistrack, "How to Make Lo-Fi Hip-Hop Beats: Chords, Swing & Vinyl Texture" https://artistrack.com/how-to-make-lo-fi-hip-hop-beats/ and Yamaha Hub, "How to create lo-fi" https://hub.yamaha.com/proaudio/recording/how-to-create-lo-fi (70–90 bpm; 55–62% swing on sixteenths; minor 7th/9th chords, Dm7–G7–Cmaj7 on electric piano; low-pass cutoffs quoted between ~2 and ~5 kHz, drums brighter). Treat these numbers as starting points; the example uses 0.58 swing and 2.5–3.3 kHz on the keys and melody.
- Filter scale, `duck` and `swing` behaviour: SKILL.md score table. Kick ring: `guides/instruments/drum_kit.md`. Density and level numbers: `check_score` and `render --check` on the example below.
- Voicings, the bass approach-note pattern, velocity ranges and the variants: general guidance. Mapping DAW swing percentages to `swing` assumes both measure the off-beat's position within the pair.

## Example (8-bar loop, C major, 80 bpm, `model`, 16th swing 0.58)
Dm9 | G13 | Cmaj9 | Am9, twice. Rootless fm_ep chords with a swung push at 2.75, bass_guitar roots + 5ths + chromatic approach ducked 5 dB on the kick, a muted kick, soft 16th hats and a ghost snare, and a filtered piano phrase that rests in bars 4 and 8. `check_score` (`section_bars: 4`): 4 tracks, avg active 3.0 → 3.1, max busy 1 → 2, piano 2.3 notes/bar, fm_ep 2.0, ensemble silent 0.0%, one intended E/F colour "clash" in G13. Render: 24 s, no warnings, clipped 0, limiter 0 dB; loop seam: no click.

```json
{
 "title": "Rainy Desk (lo-fi loop)",
 "bpm": 80,
 "time_signature": "4/4",
 "style": "model",
 "swing": 0.58,
 "swing_beats": 0.25,
 "reverb": 0.22,
 "reverb_type": "room",
 "loop": true,
 "length_beats": 32,
 "tracks": [
  {
   "name": "piano",
   "instrument": "piano",
   "volume": 0.5,
   "filter": [{"beat": 0, "cutoff": 0.74}],
   "notes": [
    {"bar": 1, "pitch": "E5", "start_beat": 0.5, "duration_beats": 0.5, "velocity": 0.42, "//": "short phrase, then a bar of space"},
    {"bar": 1, "pitch": "G5", "start_beat": 1, "duration_beats": 0.75, "velocity": 0.45},
    {"bar": 1, "pitch": "A5", "start_beat": 2, "duration_beats": 1.5, "velocity": 0.42},
    {"bar": 2, "pitch": "G5", "start_beat": 5.5, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 2, "pitch": "F5", "start_beat": 6, "duration_beats": 0.5, "velocity": 0.36},
    {"bar": 2, "pitch": "D5", "start_beat": 6.75, "duration_beats": 1.25, "velocity": 0.38},
    {"bar": 3, "pitch": "E5", "start_beat": 8.5, "duration_beats": 0.5, "velocity": 0.42},
    {"bar": 3, "pitch": "G5", "start_beat": 9, "duration_beats": 0.75, "velocity": 0.45},
    {"bar": 3, "pitch": "B5", "start_beat": 10, "duration_beats": 1.5, "velocity": 0.42},
    {"bar": 5, "pitch": "E5", "start_beat": 16.5, "duration_beats": 0.5, "velocity": 0.42, "//": "same start, new answer"},
    {"bar": 5, "pitch": "G5", "start_beat": 17, "duration_beats": 0.75, "velocity": 0.45},
    {"bar": 5, "pitch": "C6", "start_beat": 18, "duration_beats": 1, "velocity": 0.45},
    {"bar": 5, "pitch": "A5", "start_beat": 19, "duration_beats": 1, "velocity": 0.4},
    {"bar": 6, "pitch": "G5", "start_beat": 20.75, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 6, "pitch": "F5", "start_beat": 21.5, "duration_beats": 0.5, "velocity": 0.36},
    {"bar": 6, "pitch": "E5", "start_beat": 22, "duration_beats": 0.5, "velocity": 0.36},
    {"bar": 6, "pitch": "D5", "start_beat": 22.75, "duration_beats": 1.25, "velocity": 0.38},
    {"bar": 7, "pitch": "E5", "start_beat": 25, "duration_beats": 2.5, "velocity": 0.38}
   ]
  },
  {
   "name": "keys",
   "instrument": "fm_ep",
   "volume": 0.6,
   "filter": [{"beat": 0, "cutoff": 0.7}],
   "notes": [
    {"bar": 1, "pitch": ["F3", "A3", "C4", "E4"], "start_beat": 0, "duration_beats": 2.25, "velocity": 0.5, "//": "rootless 9th/13th voicings: the bass has the roots"},
    {"bar": 1, "pitch": ["F3", "A3", "C4", "E4"], "start_beat": 2.75, "duration_beats": 1, "velocity": 0.38, "//": "re-strike on the swung 16th before beat 3"},
    {"bar": 2, "pitch": ["F3", "B3", "E4"], "start_beat": 4, "duration_beats": 2.25, "velocity": 0.5},
    {"bar": 2, "pitch": ["F3", "B3", "E4"], "start_beat": 6.75, "duration_beats": 1, "velocity": 0.38},
    {"bar": 3, "pitch": ["E3", "G3", "B3", "D4"], "start_beat": 8, "duration_beats": 2.25, "velocity": 0.5},
    {"bar": 3, "pitch": ["E3", "G3", "B3", "D4"], "start_beat": 10.75, "duration_beats": 1, "velocity": 0.38},
    {"bar": 4, "pitch": ["G3", "B3", "C4", "E4"], "start_beat": 12, "duration_beats": 2.25, "velocity": 0.5},
    {"bar": 4, "pitch": ["G3", "B3", "C4", "E4"], "start_beat": 14, "duration_beats": 2, "velocity": 0.4},
    {"bar": 5, "pitch": ["F3", "A3", "C4", "E4"], "start_beat": 16, "duration_beats": 2.25, "velocity": 0.5},
    {"bar": 5, "pitch": ["F3", "A3", "C4", "E4"], "start_beat": 18.75, "duration_beats": 1, "velocity": 0.38},
    {"bar": 6, "pitch": ["F3", "B3", "E4"], "start_beat": 20, "duration_beats": 2.25, "velocity": 0.5},
    {"bar": 6, "pitch": ["F3", "B3", "E4"], "start_beat": 22.75, "duration_beats": 1, "velocity": 0.38},
    {"bar": 7, "pitch": ["E3", "G3", "B3", "D4"], "start_beat": 24, "duration_beats": 2.25, "velocity": 0.5},
    {"bar": 7, "pitch": ["E3", "G3", "B3", "D4"], "start_beat": 26.75, "duration_beats": 1, "velocity": 0.38},
    {"bar": 8, "pitch": ["G3", "B3", "C4", "E4"], "start_beat": 28, "duration_beats": 2.25, "velocity": 0.5},
    {"bar": 8, "pitch": ["G3", "B3", "C4", "E4"], "start_beat": 30, "duration_beats": 2, "velocity": 0.4}
   ]
  },
  {
   "name": "bass",
   "instrument": "bass_guitar",
   "volume": 0.9,
   "duck": {"source": "drums", "pitch": "C2", "amount_db": 5, "release_ms": 220},
   "notes": [
    {"bar": 1, "pitch": "D2", "start_beat": 0, "duration_beats": 1.5, "velocity": 0.7, "//": "roots on 1, the 5th on the and of 3, a chromatic step into the next root"},
    {"bar": 1, "pitch": "A1", "start_beat": 2.5, "duration_beats": 1, "velocity": 0.55},
    {"bar": 1, "pitch": "F#1", "start_beat": 3.5, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 2, "pitch": "G1", "start_beat": 4, "duration_beats": 1.5, "velocity": 0.7},
    {"bar": 2, "pitch": "D2", "start_beat": 6.5, "duration_beats": 1, "velocity": 0.55},
    {"bar": 2, "pitch": "B1", "start_beat": 7.5, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 3, "pitch": "C2", "start_beat": 8, "duration_beats": 1.5, "velocity": 0.7},
    {"bar": 3, "pitch": "G1", "start_beat": 10.5, "duration_beats": 1, "velocity": 0.55},
    {"bar": 3, "pitch": "Bb1", "start_beat": 11.5, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 4, "pitch": "A1", "start_beat": 12, "duration_beats": 1.5, "velocity": 0.7},
    {"bar": 4, "pitch": "E2", "start_beat": 14.5, "duration_beats": 1, "velocity": 0.55},
    {"bar": 4, "pitch": "C#2", "start_beat": 15.5, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 5, "pitch": "D2", "start_beat": 16, "duration_beats": 1.5, "velocity": 0.7},
    {"bar": 5, "pitch": "A1", "start_beat": 18.5, "duration_beats": 1, "velocity": 0.55},
    {"bar": 5, "pitch": "F#1", "start_beat": 19.5, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 6, "pitch": "G1", "start_beat": 20, "duration_beats": 1.5, "velocity": 0.7},
    {"bar": 6, "pitch": "D2", "start_beat": 22.5, "duration_beats": 1, "velocity": 0.55},
    {"bar": 6, "pitch": "B1", "start_beat": 23.5, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 7, "pitch": "C2", "start_beat": 24, "duration_beats": 1.5, "velocity": 0.7},
    {"bar": 7, "pitch": "G1", "start_beat": 26.5, "duration_beats": 1, "velocity": 0.55},
    {"bar": 7, "pitch": "Bb1", "start_beat": 27.5, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 8, "pitch": "A1", "start_beat": 28, "duration_beats": 1.5, "velocity": 0.7},
    {"bar": 8, "pitch": "E2", "start_beat": 30.5, "duration_beats": 1, "velocity": 0.55},
    {"bar": 8, "pitch": "C#2", "start_beat": 31.5, "duration_beats": 0.5, "velocity": 0.45}
   ]
  },
  {
   "name": "drums",
   "instrument": "drum_kit",
   "volume": 0.9,
   "filter": [{"beat": 0, "cutoff": 0.87}],
   "repeat": {"times": 8, "every_beats": 4},
   "notes": [
    {"bar": 1, "pitch": "C2", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.8, "addons": {"kick.mute": 0.6}, "//": "muted kick on 1 and the and of 3, snare 2 and 4, a ghost snare; 16th hats, swung"},
    {"bar": 1, "pitch": "C2", "start_beat": 2.5, "duration_beats": 0.5, "velocity": 0.7, "addons": {"kick.mute": 0.6}},
    {"bar": 1, "pitch": "D2", "start_beat": 1, "duration_beats": 0.5, "velocity": 0.7},
    {"bar": 1, "pitch": "D2", "start_beat": 3, "duration_beats": 0.5, "velocity": 0.72},
    {"bar": 1, "pitch": "D2", "start_beat": 3.75, "duration_beats": 0.25, "velocity": 0.22},
    {"bar": 1, "pitch": "F#2", "start_beat": 0, "duration_beats": 0.25, "velocity": 0.38},
    {"bar": 1, "pitch": "F#2", "start_beat": 0.5, "duration_beats": 0.25, "velocity": 0.38},
    {"bar": 1, "pitch": "F#2", "start_beat": 1, "duration_beats": 0.25, "velocity": 0.38},
    {"bar": 1, "pitch": "F#2", "start_beat": 1.5, "duration_beats": 0.25, "velocity": 0.38},
    {"bar": 1, "pitch": "F#2", "start_beat": 2, "duration_beats": 0.25, "velocity": 0.38},
    {"bar": 1, "pitch": "F#2", "start_beat": 2.5, "duration_beats": 0.25, "velocity": 0.38},
    {"bar": 1, "pitch": "F#2", "start_beat": 3, "duration_beats": 0.25, "velocity": 0.38},
    {"bar": 1, "pitch": "F#2", "start_beat": 3.5, "duration_beats": 0.25, "velocity": 0.38},
    {"bar": 1, "pitch": "F#2", "start_beat": 0.75, "duration_beats": 0.25, "velocity": 0.24},
    {"bar": 1, "pitch": "F#2", "start_beat": 1.75, "duration_beats": 0.25, "velocity": 0.24},
    {"bar": 1, "pitch": "F#2", "start_beat": 2.75, "duration_beats": 0.25, "velocity": 0.24}
   ]
  }
 ]
}
```
