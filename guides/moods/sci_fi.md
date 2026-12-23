# sci_fi — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes.

## Purpose & feel
A space station, a ship's bridge, a lab, a futuristic city, a first look at an alien world. The music sounds made by machines and a little strange: a steady arpeggio pulse, pads that open and close under a filter, a floating lead with wide vibrato and glides, and harmony that avoids the ordinary pull home. Usually a seamless loop.

## Settings
- **bpm** 96–124 for a working pulse (bridge, city, lab); 60–80 with no drums for wonder or deep space (see the calm_ambient guide).
- **Meter** 4/4; 7/8 or 5/4 for something alien (see the boss guide for odd groupings).
- **Mode**: Lydian (wonder, flight), whole-tone (weightless, unresolved), Phrygian or Aeolian (threat), and chords that move by a 3rd to an unrelated key (chromatic mediants).
- **Length** 8–16 bars per loop.
- **Style**: mix them on purpose. A `chip` arpeggio, a `retro` pad and lead (filter-like, analog colour) and a `model` bass (clean, deep) in one score; set `style` per track. `reverb` 0.25–0.35 and a score `delay` (`time_beats` 0.75, `feedback` ~0.35) on the lead.

## Palette & roles
| Role | First choice | Alternatives |
|---|---|---|
| Pulse (busy layer, one) | `lead_8bit` `chip` arpeggio in eighths or sixteenths | `fm_ep` (bell-like arpeggio), `xylophone`, `harp` `retro` |
| Pad (harmony bed) | `pad_strings` with a `filter` sweep and some `resonance` | `organ`, `choir` pp, `string_section` `tremolo` (hybrid) |
| Lead | `lead_8bit` `retro`, wide vibrato, `glide_beats` between long notes | `synth_brass` (`model`, `synth.*` add-ons), `voice` on `"u"`/`"m"`, `violin` with glides |
| Bass | `bass_synth` `model` pedal in eighths | `bass_synth` `retro` (darker), long roots |
| Percussion | `drum_kit` `chip`: a "heartbeat" kick and soft hats | `retro` kit, `timpani` for a hybrid score, none for space ambient |

## Density targets (check with `check_score`; targets, not hard rules)
- **Tracks** 4–6 (example 5).
- **avg active** 3–4.5 (example 3.4 → 3.7 with `section_bars: 4`).
- **max busy** ≤ 3: the arpeggio, the bass pulse and the drums (example 3). The lead and pad stay slow.
- **Lead** 1–2 notes per bar (example 1.1): long notes that glide; the arpeggio already moves.
- **Whole ensemble silent** 0% for a loop.
- **Filter movement** every loop: one sweep that opens over 4–8 bars and closes by the seam, or a slow open over a whole build cue.

## Form
- 8 bars: 2 bars of pulse alone (arpeggio, pad, bass, drums), lead in bars 3–8, a strange-harmony turn in bars 7–8 leading back.
- 16 bars: A (8) + B (8) where the arpeggio doubles to sixteenths or moves up an octave and the filter opens fully; drop the drums for 2–4 bars before the return.
- A one-shot cue: pulse → build (filter opening, faster arpeggio, `dynamics` crescendo) → one hit (kick + crash + low chord) → a held pad.

## Harmony & melody tips
- **Pedal + floating chords**: keep the bass on the tonic and move the chords above it: I → II/I (the Lydian major II) → ♭VI/I → whole-tone pair → I.
- **Chromatic mediants**: E major → C major or E → G# major: no shared function, sounds like a scene change in space.
- **Arpeggio**: chord tones in a fixed shape (1-2-3-4-3-2-3-4 of a 4-note chord), the shape kept while the chord changes. Change chords every 2 bars so the pattern has time to settle.
- **Lead**: few, long notes; land on the colour note (the Lydian #4, the whole-tone augmented 5th) on a strong beat; glide into it.
- **Filter**: `filter: [{beat 0, cutoff 0.4, resonance 0.45}, {beat 24, cutoff 0.82}, {beat 32, cutoff 0.45}]` opens a resonant pad over 6 bars and closes by the seam. Cutoff is log-scaled: 0.35 ≈ 220 Hz, 0.5 ≈ 630 Hz, 0.7 ≈ 2.5 kHz, 1 = open.

## Notes, accidentals and meter
Write sharps as `#` and flats as `b` (`"A#5"`, `"Bb3"`); `"C5"` is C natural. Oscilla only hears the pitch; spell in your mode so chords are easy to check.
- **E Lydian** `E F# G# A# B C# D#`: the A# (raised 4th) is the colour; the major II chord `F# A# C#` over an E bass is the signature sound.
- **Whole-tone** (two collections only): `C D E F# G# A#` and `C# D# F G A B`. Its chords are augmented triads (`E G# C`, `D F# A#`): no leading tone, no tonic. Use it for 1–2 bars, then return to the mode.
- **Threat**: E Phrygian `E F G A B C D` (the F a semitone above the tonic) or the octatonic `E F G G# A# B C# D` (half-whole) for a hostile machine.
- **Chromatic mediant**: E major → C major (`C E G`) keeps only E; G becomes natural for those bars.
- **Rhythm**: straight eighths or sixteenths in the pulse, no swing; a syncopated bass (`0`, `0.75`, `1.5`, `2.5`, `3`, `3.5`) adds drive under a straight arpeggio. Long, tied notes in the lead.
- **Odd meter**: 7/8 (`"7/8"`, bpm in eighths, groups 2+2+3) keeps a pulse feeling slightly off; keep the arpeggio grouped the same way.

## Avoid
- A V7–I cadence at the loop point; a "normal" pop progression (I–V–vi–IV) everywhere.
- Two arpeggios in the same octave and rhythm; a pad in the arpeggio's register.
- Fast notes on the lead: let glides and vibrato carry it.
- Resonance near 1 on a low cutoff with loud bass notes under it: a whistling peak (start with 0.3–0.5 and listen through `--check`).
- Changing the arpeggio shape every bar: the pulse stops being hypnotic.

## When the rules change
- **Deep space / wonder**: no drums and no bass pulse, 60–80 bpm, Lydian pad and a slow arpeggio on `fm_ep` or `harp` with long `delay`; follow the calm_ambient density targets.
- **Hybrid trailer**: add `string_section` `tremolo`, `timpani` and `french_horn` to the synths; follow the cinematic guide for the arc, keeping the arpeggio as the one busy layer.
- **Chase / action**: 130–160 bpm, sixteenth arpeggio, driving bass in eighths, four-on-the-floor or broken-beat drums; `duck` the pad on the kick (`amount_db` 4–6).
- **Retro computer / 8-bit**: all `chip`, a fast arpeggio as the harmony (no pad), `lead_8bit` melody; humanize 0.
- **Departure from basics.md**: a pedal bass under non-functional chords is normal here, and mixed styles in one score are encouraged.

## Sources
- Sound On Sound, "SOS For Artists: Writing A Cinematic Sci-Fi Cue": https://www.soundonsound.com/techniques/sos-artists-writing-cinematic-sci-fi-cue (eighth-note arpeggio first, a 16-note arpeggio to raise intensity later; sustained bass note under an arpeggiated pattern; one-bar "heartbeat" kick; filter automation on a sustained synth; a beatless middle section; build → hit structure).
- Soundfly Flypaper, "Sounds of the Future: A Historical Primer on Synths in Sci-Fi Movies": https://flypaper.soundfly.com/tips/sounds-future-history-primer-synths-sci-fi-movies/ (theremin-style lines with wide vibrato; synth pads and arpeggiated textures under a theme; reverb and delay on synths; synth–orchestra hybrids).
- Guitar Composer's Toolbox, "Scales for Film Composition": https://guitarcomposerstoolbox.com/scales-for-film-composition/ (Lydian floating, used for wonder and space; whole-tone weightless, no tonal centre; diminished scale for disorientation and dread).
- Wikipedia, "Whole-tone scale": https://en.wikipedia.org/wiki/Whole-tone_scale (no single tone stands out, little sense of tonic; the two complementary whole-tone collections).
- Filter scale values: SKILL.md (track `filter`). Arpeggio speed limits in `chip`: `guides/instruments/lead_8bit.md`. Density numbers: `check_score` and `render --check` on the example below.
- Chromatic mediants, the arpeggio shape advice and the variants: general guidance.

## Example (8-bar loop, E Lydian → whole-tone, 108 bpm, mixed styles)
Emaj7 (2) | F#/E (2) | Cmaj7-ish over E (2) | E+ | D+ over an E pedal. A `chip` eighth-note arpeggio, a `retro` pad with a resonant filter opening over 6 bars, a `model` bass pedal, a `chip` heartbeat kit, and a `retro` lead with 40-cent vibrato gliding between long notes from bar 3. `check_score` (`section_bars: 4`): 5 tracks, avg active 3.4 → 3.7, max busy 3, lead 1.1 notes/bar, ensemble silent 0.0%. Render: 17.8 s, no warnings, clipped 0, limiter 0 dB; loop seam: no click, level step 4.7 dB (other barlines 3.9–5.9).

```json
{
 "title": "Orbit Relay (sci-fi loop)",
 "bpm": 108,
 "time_signature": "4/4",
 "style": "retro",
 "reverb": 0.3,
 "delay": {"mix": 0.18, "time_beats": 0.75, "feedback": 0.35},
 "loop": true,
 "length_beats": 32,
 "tracks": [
  {
   "name": "lead",
   "instrument": "lead_8bit",
   "volume": 0.62,
   "delay_send": 0.5,
   "vibrato": {"depth_cents": 40, "rate_hz": 5.5, "delay_sec": 0.15},
   "notes": [
    {"bar": 3, "pitch": "E5", "start_beat": 8, "duration_beats": 2, "velocity": 0.6, "//": "theremin-like: wide slow vibrato, glides between long notes"},
    {"bar": 3, "pitch": "A#5", "start_beat": 10, "duration_beats": 2, "velocity": 0.65, "glide_beats": 0.5, "//": "A#: the raised 4th, the Lydian colour"},
    {"bar": 4, "pitch": "G#5", "start_beat": 12, "duration_beats": 4, "velocity": 0.6, "glide_beats": 0.5},
    {"bar": 5, "pitch": "B5", "start_beat": 16, "duration_beats": 3, "velocity": 0.65, "glide_beats": 0.75},
    {"bar": 6, "pitch": "G5", "start_beat": 20, "duration_beats": 2, "velocity": 0.6, "glide_beats": 0.5},
    {"bar": 6, "pitch": "E5", "start_beat": 22, "duration_beats": 2, "velocity": 0.55, "glide_beats": 0.5},
    {"bar": 7, "pitch": "C6", "start_beat": 24, "duration_beats": 2, "velocity": 0.65, "glide_beats": 0.5},
    {"bar": 7, "pitch": "A#5", "start_beat": 26, "duration_beats": 2, "velocity": 0.6, "glide_beats": 0.5},
    {"bar": 8, "pitch": "G#5", "start_beat": 28, "duration_beats": 3, "velocity": 0.55, "glide_beats": 0.5, "//": "rests a beat before the seam"}
   ]
  },
  {
   "name": "arp",
   "instrument": "lead_8bit",
   "style": "chip",
   "volume": 0.4,
   "pan": 0.3,
   "notes": [
    {"bar": 1, "pitch": "E4", "start_beat": 0, "duration_beats": 0.4, "velocity": 0.6, "//": "8th-note arpeggio, chip: the machine pulse"},
    {"bar": 1, "pitch": "G#4", "start_beat": 0.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 1, "pitch": "B4", "start_beat": 1, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 1, "pitch": "D#5", "start_beat": 1.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 1, "pitch": "B4", "start_beat": 2, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 1, "pitch": "G#4", "start_beat": 2.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 1, "pitch": "B4", "start_beat": 3, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 1, "pitch": "D#5", "start_beat": 3.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 2, "pitch": "E4", "start_beat": 4, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 2, "pitch": "G#4", "start_beat": 4.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 2, "pitch": "B4", "start_beat": 5, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 2, "pitch": "D#5", "start_beat": 5.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 2, "pitch": "B4", "start_beat": 6, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 2, "pitch": "G#4", "start_beat": 6.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 2, "pitch": "B4", "start_beat": 7, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 2, "pitch": "D#5", "start_beat": 7.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 3, "pitch": "F#4", "start_beat": 8, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 3, "pitch": "A#4", "start_beat": 8.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 3, "pitch": "C#5", "start_beat": 9, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 3, "pitch": "F#5", "start_beat": 9.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 3, "pitch": "C#5", "start_beat": 10, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 3, "pitch": "A#4", "start_beat": 10.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 3, "pitch": "C#5", "start_beat": 11, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 3, "pitch": "F#5", "start_beat": 11.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 4, "pitch": "F#4", "start_beat": 12, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 4, "pitch": "A#4", "start_beat": 12.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 4, "pitch": "C#5", "start_beat": 13, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 4, "pitch": "F#5", "start_beat": 13.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 4, "pitch": "C#5", "start_beat": 14, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 4, "pitch": "A#4", "start_beat": 14.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 4, "pitch": "C#5", "start_beat": 15, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 4, "pitch": "F#5", "start_beat": 15.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 5, "pitch": "E4", "start_beat": 16, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 5, "pitch": "G4", "start_beat": 16.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 5, "pitch": "B4", "start_beat": 17, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 5, "pitch": "C5", "start_beat": 17.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 5, "pitch": "B4", "start_beat": 18, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 5, "pitch": "G4", "start_beat": 18.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 5, "pitch": "B4", "start_beat": 19, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 5, "pitch": "C5", "start_beat": 19.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 6, "pitch": "E4", "start_beat": 20, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 6, "pitch": "G4", "start_beat": 20.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 6, "pitch": "B4", "start_beat": 21, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 6, "pitch": "C5", "start_beat": 21.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 6, "pitch": "B4", "start_beat": 22, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 6, "pitch": "G4", "start_beat": 22.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 6, "pitch": "B4", "start_beat": 23, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 6, "pitch": "C5", "start_beat": 23.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 7, "pitch": "E4", "start_beat": 24, "duration_beats": 0.4, "velocity": 0.6, "//": "whole-tone bars: no leading tone, no home"},
    {"bar": 7, "pitch": "G#4", "start_beat": 24.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 7, "pitch": "C5", "start_beat": 25, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 7, "pitch": "E5", "start_beat": 25.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 7, "pitch": "C5", "start_beat": 26, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 7, "pitch": "G#4", "start_beat": 26.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 7, "pitch": "C5", "start_beat": 27, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 7, "pitch": "E5", "start_beat": 27.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 8, "pitch": "D4", "start_beat": 28, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 8, "pitch": "F#4", "start_beat": 28.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 8, "pitch": "A#4", "start_beat": 29, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 8, "pitch": "D5", "start_beat": 29.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 8, "pitch": "A#4", "start_beat": 30, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 8, "pitch": "F#4", "start_beat": 30.5, "duration_beats": 0.4, "velocity": 0.45},
    {"bar": 8, "pitch": "A#4", "start_beat": 31, "duration_beats": 0.4, "velocity": 0.6},
    {"bar": 8, "pitch": "D5", "start_beat": 31.5, "duration_beats": 0.4, "velocity": 0.45}
   ]
  },
  {
   "name": "pad",
   "instrument": "pad_strings",
   "volume": 0.5,
   "pan": -0.2,
   "filter": [{"beat": 0, "cutoff": 0.4, "resonance": 0.45}, {"beat": 24, "cutoff": 0.82, "resonance": 0.45}, {"beat": 32, "cutoff": 0.45, "resonance": 0.45}],
   "notes": [
    {"bar": 1, "pitch": ["E3", "B3", "D#4"], "start_beat": 0, "duration_beats": 8, "velocity": 0.5, "//": "pad under a resonant filter that opens over 6 bars"},
    {"bar": 3, "pitch": ["F#3", "A#3", "C#4"], "start_beat": 8, "duration_beats": 8, "velocity": 0.5},
    {"bar": 5, "pitch": ["E3", "G3", "C4"], "start_beat": 16, "duration_beats": 8, "velocity": 0.5, "//": "C major over E: a chromatic-mediant shift"},
    {"bar": 7, "pitch": ["E3", "G#3", "C4"], "start_beat": 24, "duration_beats": 4, "velocity": 0.5},
    {"bar": 8, "pitch": ["D3", "F#3", "A#3"], "start_beat": 28, "duration_beats": 4, "velocity": 0.5}
   ]
  },
  {
   "name": "bass",
   "instrument": "bass_synth",
   "style": "model",
   "volume": 0.62,
   "repeat": {"times": 8, "every_beats": 4},
   "notes": [
    {"bar": 1, "pitch": "E1", "start_beat": 0, "duration_beats": 0.45, "velocity": 0.75, "//": "one-bar E pedal, repeated 8 times"},
    {"bar": 1, "pitch": "E2", "start_beat": 0.75, "duration_beats": 0.2, "velocity": 0.5},
    {"bar": 1, "pitch": "E1", "start_beat": 1.5, "duration_beats": 0.45, "velocity": 0.6},
    {"bar": 1, "pitch": "E2", "start_beat": 2.5, "duration_beats": 0.45, "velocity": 0.55},
    {"bar": 1, "pitch": "E1", "start_beat": 3, "duration_beats": 0.45, "velocity": 0.6},
    {"bar": 1, "pitch": "B1", "start_beat": 3.5, "duration_beats": 0.45, "velocity": 0.55}
   ]
  },
  {
   "name": "drums",
   "instrument": "drum_kit",
   "style": "chip",
   "volume": 0.5,
   "humanize": 0,
   "repeat": {"times": 8, "every_beats": 4},
   "notes": [
    {"bar": 1, "pitch": "C2", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.7, "//": "heartbeat kick; soft hats on the off-beats"},
    {"bar": 1, "pitch": "C2", "start_beat": 0.75, "duration_beats": 0.25, "velocity": 0.45},
    {"bar": 1, "pitch": "F#2", "start_beat": 0.5, "duration_beats": 0.25, "velocity": 0.35},
    {"bar": 1, "pitch": "F#2", "start_beat": 1.5, "duration_beats": 0.25, "velocity": 0.35},
    {"bar": 1, "pitch": "F#2", "start_beat": 2.5, "duration_beats": 0.25, "velocity": 0.35},
    {"bar": 1, "pitch": "F#2", "start_beat": 3.5, "duration_beats": 0.25, "velocity": 0.4}
   ]
  }
 ]
}
```
