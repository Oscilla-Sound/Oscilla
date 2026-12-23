# jazz — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes. Read `basics.md` first: this guide sets the values for a small swing combo (horn, piano, bass, drums) and says where jazz departs from basics.

## Purpose & feel
A lounge, a detective's office, a late-night bar scene: relaxed but alive. The groove comes from **swing eighths**, a **walking bass** with a note on every beat, the **ride cymbal** pattern, and **short piano chords** that answer the melody instead of holding under it. Harmony is seventh chords throughout; colour notes (9, 13) are normal, not clashes.

## Settings
- **bpm** 100–180 for medium to up swing; ballads 60–80 (then no walking, see below).
- **Swing** `"swing": 0.62–0.67` (`swing_beats` 0.5, the default). Swing is lighter at fast tempos (Open Music Theory): 0.67 around 100–130 bpm, 0.6–0.64 at 150+.
- **Forms**: 12-bar blues (F7 Bb7 F7 F7 | Bb7 Bdim7 F7 D7 | Gm7 C7 F7 D7 | Gm7 C7), a 4- or 8-bar ii–V–I loop (Gm7 C7 Fmaj7 Fmaj7), or a two-chord modal vamp (Dm7 Em7).
- **Keys** F, Bb, Eb, C (horn-friendly).
- **Style** `model` (pizzicato bass, piano, trumpet/trombone with mutes and the physical kit). `reverb` 0.18–0.3; `humanize` default (it adds the loose timing).

## Palette & roles
| Role | Instrument | How |
|---|---|---|
| Melody ("head") | `trumpet` (open, `mute.harmon` or `mute.cup` at night), `trombone`, `flute`, `clarinet`, `voice` scat syllables | D4–F5; riffs and answers, accents on off-beats |
| Comping | `piano` (or `fm_ep`, `organ` `retro`, clean `electric_guitar`) | rootless 4-note voicings A3–G4, 1–2 short hits a bar, rhythms that change every bar |
| Walking bass | `contrabass` with `"articulation": "pizzicato"` (or `bass_guitar`) | one note every beat, E1–Eb3 |
| Drums | `drum_kit` | ride `D#3` on 1, 2, and-of-2, 3, 4, and-of-4; pedal hat `G#2` on 2 and 4; feathered kick 0.2 with `kick.mute` |

Rootless voicings (the bass has the root): F7 `A3 D4 Eb4 G4` (3-13-7-9), Bb7 `Ab3 C4 D4 G4` (7-9-3-13), Gm7 `F3 A3 Bb3 D4`, C7 `E3 A3 Bb3 D4`, Cm7 `Bb3 D4 Eb4 G4`, D7 `F#3 B3 C4 E4`. Moving from one to the next, the 3rd of one chord becomes (or steps to) the 7th of the next.

## Density targets
Measured with `check_score` (`--section-bars 4`) on the example: 4 tracks; average active 3.2 / 3.1 / 3.3; max busy 3; max fast 0; ensemble silent 0.0 %. Piano 1.7 notes (chords) a bar, sounding 35 % of the time.
- **Tracks** 3–5 (trio + one or two horns).
- **Max busy** 3 is normal: ride, walking bass and the melody all have 4+ onsets a bar. The piano must stay under that (1–3 hits a bar).
- **Melody** 3–5 notes a bar with rests every 2 bars (the head breathes; the rhythm section doesn't).
- **Sustained** `mid(C3-C5)`: up to 2–3 counted, because the piano chords ring and the trumpet shares the band. Keep the comping short so the horn is heard (example: trumpet heard 96 %; even at volume 0.36 the piano measured −2.0 dB of the whole vs the trumpet −3.6 dB, so keep the piano volume low).

## Form
- **Head** (one chorus of the form), **solos** (the same form again with a new line; in a game loop, a second chorus with a different horn line), **head out**.
- Riff blues (AAB): a 2-bar riff in bars 1–2, the same riff in 3–4 and 5–6 moved to the new chord, a longer answering line over the ii–V in 9–12.
- Turnaround in the last 2 bars (F7 D7 | Gm7 C7) leads back to bar 1 of the loop.

## Harmony & melody tips
- Walking bass: root on beat 1, chord tones (5, 3, 7) on 2–3, and a note a half step above or below the next root on beat 4 (Yamaha: root, fifth, third, seventh as the priority; half-step approaches).
- Comping: short hits (0.5–1.5 beats) on off-beats (and-of-2, and-of-4) and the Charleston rhythm (1, and-of-2); change the pattern every bar.
- Melody: blues scale and chord tones; the blue 3rd (Ab over F7) slurred up to the major 3rd (A) is the signature gesture.
- Drums repeat one bar (`repeat`); the ride is the time, the kick only feathers.

## Notes, accidentals and meter
Write sharps as `#` and flats as `b`. Spell in the chord: F7 is `F A C Eb`, Bb7 `Bb D F Ab`, D7 `D F# A C`, C7 `C E G Bb`, Bdim7 `B D F Ab`.
- **Blue notes**: ♭3 (`Ab` in F), ♭5 (`B`/`Cb`), ♭7 (`Eb`) over the dominant chords; resolve ♭3 → 3 by a half step (`Ab A`).
- **Colour notes**: 9 and 13 on dominants (`G` and `D` over F7) and 9 on minor 7ths are standard; `check_score` lists the semitone inside a voicing (D/Eb, A/Bb) as a suspect — that's the voicing, leave it.
- **Avoid**: the major 7th (`E`) over F7, and the natural 4th held over a major or dominant chord (`Bb` over F7 on a strong beat).
- **Swing**: write straight eighths (`x.5`); `swing` places them. Long-short off-beat accents: give off-beat notes `accent` or higher velocity, not the downbeats.
- **Meter** 4/4; 3/4 jazz waltz works with the ride on 1, 2, 3 and the bass on 1 (and 3), `swing` the same.

## Avoid
- Held piano chords under a moving melody (a pad, not comping); comping in the melody's register.
- Root-position piano chords with the root in the left hand while the bass walks.
- Walking bass with rests or long notes at medium tempo; bass notes above ~D3 under the piano.
- Swing above 0.67 at 150+ bpm: it turns into a shuffle.
- Trumpet falls or scoops with `pitch_bend`: the trumpet can't sweep (trumpet guide); write them as slurred notes, or use the trombone, which bends.

## When the rules change
- **Ballad** (60–80 bpm): no walking; bass in half notes, piano holds chords with the pedal, ride or side stick very soft, `swing` 0.6–0.67 on any eighths, melody on muted trumpet or flute.
- **Latin / bossa**: straight eighths (`swing` 0.5), bass on 1 and the and-of-2 (or 1 and 3), side stick `C#2` pattern, guitar or piano syncopated comping.
- **Big band**: separate tracks for 3 trumpets and 2–3 trombones in close position; trombone scoops and falls with `pitch_bend` (trombone guide).
- **`chip` / `retro`**: no pizzicato or mutes; use `bass_synth` for the walk and `fm_ep` for comping; `swing` works in every style.
- **Departs from basics.md**: three busy layers (ride, bass, melody) and dissonant extensions are the style; breathe in the melody, never in the rhythm section.

## Sources
- Yamaha, "How to construct walking basslines": https://hub.yamaha.com/guitars/bass/how-to-construct-walking-basslines (one note per beat in 4/4; root first, then fifth, then 3rd and ♭7; passing notes a half or whole step from the target).
- Yamaha, "The well-rounded keyboardist: jazz voicings part 2": https://hub.yamaha.com/keyboards/k-how-to/the-well-rounded-keyboardist-jazz-voicings-part-2/ (rootless voicings 3-5-7-9; the root left to the bass; space for 9th, 11th, 13th).
- Keller, "Rootless voicings" (course handout): https://www.cs.hmc.edu/courses/2002/fall/mus84/rootless.pdf (A and B voicing types alternating through a ii–V–I; seen in a search summary).
- Open Music Theory, Lavengood, "Jazz voicings": https://viva.pressbooks.pub/openmusictheory/chapter/jazz-voicings/ (seen in a search summary: the bass assumed on the root; 3–7 guide-tone voice leading in ii–V–I).
- Open Music Theory, Lavengood, "Swing Rhythms": https://viva.pressbooks.pub/openmusictheory/chapter/swing-rhythms/ (swing eighths roughly 2:1, straighter at fast tempos; as cited in the village guide).
- Oscilla instrument guides `contrabass`, `piano`, `trumpet`, `trombone`, `drum_kit` (pizzicato walking, rootless comping, falls written as notes, trombone bends).
- The ride pattern, feathered kick, AAB riff blues, avoid list and ballad/latin variants: general guidance.

## Example (12-bar blues in F, 140 bpm, `model`, loop, swing 0.64)
Trumpet riff head (AAB) with the blue 3rd slurred up, rootless piano comping 1–2 hits a bar, a walking pizzicato bass with half-step approaches on beat 4, ride and hat foot repeated. `check_score`: 4 tracks, avg active 3.2 / 3.1 / 3.3, max busy 3, max fast 0, silent 0.0 %; two semitone suspects (bar 4 D/Eb, bar 9 A/Bb) are 13ths and 9ths of the voicings. Render: no warnings, clipped 0, limiter 0 dB; −15.4 / −16.3 / −15.0 LUFS; trumpet heard 96 %, no notes off pitch, loop seam without a click.

```json
{
 "title": "Late Set Blues (jazz guide example)",
 "bpm": 140,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.22,
 "swing": 0.64,
 "loop": true,
 "length_beats": 48,
 "tracks": [
  {"name": "drums", "instrument": "drum_kit", "volume": 0.75, "repeat": {"times": 12, "every_beats": 4}, "addons": {"kick.mute": 1}, "notes": [
   {"bar":1, "pitch":"D#3", "start_beat":0, "velocity":0.6, "//":"x12: ride pattern, hat foot on 2 and 4, feathered kick"},
   {"bar":1, "pitch":"D#3", "start_beat":1, "velocity":0.7},
   {"bar":1, "pitch":"D#3", "start_beat":1.5, "velocity":0.45},
   {"bar":1, "pitch":"D#3", "start_beat":2, "velocity":0.6},
   {"bar":1, "pitch":"D#3", "start_beat":3, "velocity":0.7},
   {"bar":1, "pitch":"D#3", "start_beat":3.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":1, "pitch":"G#2", "start_beat":1, "velocity":0.5},
   {"bar":1, "pitch":"G#2", "start_beat":3, "velocity":0.5},
   {"bar":1, "pitch":"C2", "start_beat":0, "velocity":0.2},
   {"bar":1, "pitch":"C2", "start_beat":1, "velocity":0.2},
   {"bar":1, "pitch":"C2", "start_beat":2, "velocity":0.2},
   {"bar":1, "pitch":"C2", "start_beat":3, "velocity":0.2}
  ]},
  {"name": "bass", "instrument": "contrabass", "volume": 0.8, "notes": [
   {"bar":1, "pitch":"F2", "start_beat":0, "articulation":"pizzicato", "//":"walk: root on 1, half-step approach on 4"},
   {"bar":1, "pitch":"A2", "start_beat":1, "articulation":"pizzicato"},
   {"bar":1, "pitch":"C3", "start_beat":2, "articulation":"pizzicato"},
   {"bar":1, "pitch":"B2", "start_beat":3, "articulation":"pizzicato"},
   {"bar":2, "pitch":"Bb1", "start_beat":4, "articulation":"pizzicato"},
   {"bar":2, "pitch":"D2", "start_beat":5, "articulation":"pizzicato"},
   {"bar":2, "pitch":"F2", "start_beat":6, "articulation":"pizzicato"},
   {"bar":2, "pitch":"E2", "start_beat":7, "articulation":"pizzicato"},
   {"bar":3, "pitch":"F2", "start_beat":8, "articulation":"pizzicato"},
   {"bar":3, "pitch":"G2", "start_beat":9, "articulation":"pizzicato"},
   {"bar":3, "pitch":"A2", "start_beat":10, "articulation":"pizzicato"},
   {"bar":3, "pitch":"B2", "start_beat":11, "articulation":"pizzicato"},
   {"bar":4, "pitch":"C3", "start_beat":12, "articulation":"pizzicato"},
   {"bar":4, "pitch":"G2", "start_beat":13, "articulation":"pizzicato"},
   {"bar":4, "pitch":"F2", "start_beat":14, "articulation":"pizzicato"},
   {"bar":4, "pitch":"A2", "start_beat":15, "articulation":"pizzicato"},
   {"bar":5, "pitch":"Bb1", "start_beat":16, "articulation":"pizzicato"},
   {"bar":5, "pitch":"C2", "start_beat":17, "articulation":"pizzicato"},
   {"bar":5, "pitch":"D2", "start_beat":18, "articulation":"pizzicato"},
   {"bar":5, "pitch":"Bb1", "start_beat":19, "articulation":"pizzicato"},
   {"bar":6, "pitch":"B1", "start_beat":20, "articulation":"pizzicato"},
   {"bar":6, "pitch":"D2", "start_beat":21, "articulation":"pizzicato"},
   {"bar":6, "pitch":"F2", "start_beat":22, "articulation":"pizzicato"},
   {"bar":6, "pitch":"E2", "start_beat":23, "articulation":"pizzicato"},
   {"bar":7, "pitch":"F2", "start_beat":24, "articulation":"pizzicato"},
   {"bar":7, "pitch":"A2", "start_beat":25, "articulation":"pizzicato"},
   {"bar":7, "pitch":"C3", "start_beat":26, "articulation":"pizzicato"},
   {"bar":7, "pitch":"Eb3", "start_beat":27, "articulation":"pizzicato"},
   {"bar":8, "pitch":"D3", "start_beat":28, "articulation":"pizzicato"},
   {"bar":8, "pitch":"C3", "start_beat":29, "articulation":"pizzicato"},
   {"bar":8, "pitch":"A2", "start_beat":30, "articulation":"pizzicato"},
   {"bar":8, "pitch":"Ab2", "start_beat":31, "articulation":"pizzicato"},
   {"bar":9, "pitch":"G2", "start_beat":32, "articulation":"pizzicato"},
   {"bar":9, "pitch":"A2", "start_beat":33, "articulation":"pizzicato"},
   {"bar":9, "pitch":"Bb2", "start_beat":34, "articulation":"pizzicato"},
   {"bar":9, "pitch":"B2", "start_beat":35, "articulation":"pizzicato"},
   {"bar":10, "pitch":"C3", "start_beat":36, "articulation":"pizzicato"},
   {"bar":10, "pitch":"Bb2", "start_beat":37, "articulation":"pizzicato"},
   {"bar":10, "pitch":"G2", "start_beat":38, "articulation":"pizzicato"},
   {"bar":10, "pitch":"E2", "start_beat":39, "articulation":"pizzicato"},
   {"bar":11, "pitch":"F2", "start_beat":40, "articulation":"pizzicato"},
   {"bar":11, "pitch":"A2", "start_beat":41, "articulation":"pizzicato"},
   {"bar":11, "pitch":"D2", "start_beat":42, "articulation":"pizzicato"},
   {"bar":11, "pitch":"F#2", "start_beat":43, "articulation":"pizzicato"},
   {"bar":12, "pitch":"G2", "start_beat":44, "articulation":"pizzicato"},
   {"bar":12, "pitch":"D2", "start_beat":45, "articulation":"pizzicato"},
   {"bar":12, "pitch":"C2", "start_beat":46, "articulation":"pizzicato"},
   {"bar":12, "pitch":"E2", "start_beat":47, "articulation":"pizzicato"}
  ]},
  {"name": "piano", "instrument": "piano", "volume": 0.36, "notes": [
   {"bar":1, "pitch":["A3", "D4", "Eb4", "G4"], "start_beat":0, "duration_beats":1.5, "//":"rootless voicings, short hits"},
   {"bar":1, "pitch":["A3", "D4", "Eb4", "G4"], "start_beat":2.5, "duration_beats":0.5},
   {"bar":2, "pitch":["Ab3", "C4", "D4", "G4"], "start_beat":5.5, "duration_beats":0.5},
   {"bar":3, "pitch":["A3", "D4", "Eb4", "G4"], "start_beat":8.5, "duration_beats":0.5},
   {"bar":3, "pitch":["A3", "D4", "Eb4", "G4"], "start_beat":10.5, "duration_beats":1},
   {"bar":4, "pitch":["Bb3", "D4", "Eb4", "G4"], "start_beat":12, "duration_beats":1},
   {"bar":4, "pitch":["A3", "D4", "Eb4", "G4"], "start_beat":14, "duration_beats":1},
   {"bar":5, "pitch":["Ab3", "C4", "D4", "G4"], "start_beat":16, "duration_beats":1.5},
   {"bar":5, "pitch":["Ab3", "C4", "D4", "G4"], "start_beat":18.5, "duration_beats":0.5},
   {"bar":6, "pitch":["B3", "D4", "F4", "Ab4"], "start_beat":21.5, "duration_beats":0.5},
   {"bar":7, "pitch":["A3", "D4", "Eb4", "G4"], "start_beat":24.5, "duration_beats":0.5},
   {"bar":7, "pitch":["A3", "D4", "Eb4", "G4"], "start_beat":26.5, "duration_beats":1},
   {"bar":8, "pitch":["F#3", "B3", "C4", "E4"], "start_beat":31.5, "duration_beats":0.5},
   {"bar":9, "pitch":["F3", "A3", "Bb3", "D4"], "start_beat":32, "duration_beats":1.5},
   {"bar":9, "pitch":["F3", "A3", "Bb3", "D4"], "start_beat":34.5, "duration_beats":0.5},
   {"bar":10, "pitch":["E3", "A3", "Bb3", "D4"], "start_beat":37.5, "duration_beats":0.5},
   {"bar":11, "pitch":["A3", "D4", "Eb4", "G4"], "start_beat":40, "duration_beats":1},
   {"bar":11, "pitch":["F#3", "B3", "C4", "E4"], "start_beat":42, "duration_beats":1},
   {"bar":12, "pitch":["F3", "A3", "Bb3", "D4"], "start_beat":44, "duration_beats":1},
   {"bar":12, "pitch":["E3", "A3", "Bb3", "D4"], "start_beat":46, "duration_beats":1}
  ]},
  {"name": "trumpet", "instrument": "trumpet", "volume": 0.75, "notes": [
   {"bar":1, "pitch":"F4", "start_beat":0.5, "duration_beats":0.5, "//":"riff: blue 3rd slurred up to A"},
   {"bar":1, "pitch":"Ab4", "start_beat":1, "duration_beats":0.5, "velocity":0.6},
   {"bar":1, "pitch":"A4", "start_beat":1.5, "duration_beats":0.5, "articulation":"legato"},
   {"bar":1, "pitch":"C5", "start_beat":2, "duration_beats":1.5, "articulation":"accent"},
   {"bar":2, "pitch":"D5", "start_beat":4, "duration_beats":1},
   {"bar":2, "pitch":"C5", "start_beat":5, "duration_beats":0.5, "velocity":0.6},
   {"bar":2, "pitch":"Ab4", "start_beat":5.5, "duration_beats":0.5},
   {"bar":2, "pitch":"F4", "start_beat":6, "duration_beats":1.5},
   {"bar":3, "pitch":"F4", "start_beat":8.5, "duration_beats":0.5},
   {"bar":3, "pitch":"Ab4", "start_beat":9, "duration_beats":0.5, "velocity":0.6},
   {"bar":3, "pitch":"A4", "start_beat":9.5, "duration_beats":0.5, "articulation":"legato"},
   {"bar":3, "pitch":"C5", "start_beat":10, "duration_beats":1.5, "articulation":"accent"},
   {"bar":4, "pitch":"Eb5", "start_beat":12, "duration_beats":1},
   {"bar":4, "pitch":"D5", "start_beat":13, "duration_beats":0.5, "velocity":0.6},
   {"bar":4, "pitch":"C5", "start_beat":14, "duration_beats":0.5},
   {"bar":4, "pitch":"A4", "start_beat":14.5, "duration_beats":1.5},
   {"bar":5, "pitch":"Bb4", "start_beat":16.5, "duration_beats":0.5},
   {"bar":5, "pitch":"Db5", "start_beat":17, "duration_beats":0.5, "velocity":0.6},
   {"bar":5, "pitch":"D5", "start_beat":17.5, "duration_beats":0.5, "articulation":"legato"},
   {"bar":5, "pitch":"F5", "start_beat":18, "duration_beats":1.5, "articulation":"accent"},
   {"bar":6, "pitch":"Ab4", "start_beat":20, "duration_beats":1.5},
   {"bar":6, "pitch":"F4", "start_beat":21.5, "duration_beats":0.5, "velocity":0.6},
   {"bar":6, "pitch":"D4", "start_beat":22, "duration_beats":1.5},
   {"bar":7, "pitch":"F4", "start_beat":24.5, "duration_beats":0.5},
   {"bar":7, "pitch":"Ab4", "start_beat":25, "duration_beats":0.5, "velocity":0.6},
   {"bar":7, "pitch":"A4", "start_beat":25.5, "duration_beats":0.5, "articulation":"legato"},
   {"bar":7, "pitch":"C5", "start_beat":26, "duration_beats":1.5, "articulation":"accent"},
   {"bar":8, "pitch":"C5", "start_beat":28, "duration_beats":1},
   {"bar":8, "pitch":"A4", "start_beat":29, "duration_beats":0.5, "velocity":0.6},
   {"bar":8, "pitch":"F#4", "start_beat":29.5, "duration_beats":0.5},
   {"bar":8, "pitch":"A4", "start_beat":30, "duration_beats":1.5},
   {"bar":9, "pitch":"Bb4", "start_beat":32, "duration_beats":1.5, "//":"longer line over the ii-V"},
   {"bar":9, "pitch":"A4", "start_beat":33.5, "duration_beats":0.5, "velocity":0.6},
   {"bar":9, "pitch":"G4", "start_beat":34, "duration_beats":0.5},
   {"bar":9, "pitch":"F4", "start_beat":34.5, "duration_beats":0.5, "velocity":0.6},
   {"bar":9, "pitch":"D4", "start_beat":35, "duration_beats":1},
   {"bar":10, "pitch":"E4", "start_beat":36, "duration_beats":1},
   {"bar":10, "pitch":"G4", "start_beat":37, "duration_beats":0.5, "velocity":0.6},
   {"bar":10, "pitch":"Bb4", "start_beat":37.5, "duration_beats":0.5},
   {"bar":10, "pitch":"D5", "start_beat":38, "duration_beats":1},
   {"bar":10, "pitch":"C5", "start_beat":39, "duration_beats":1},
   {"bar":11, "pitch":"A4", "start_beat":40, "duration_beats":1.5},
   {"bar":11, "pitch":"F4", "start_beat":41.5, "duration_beats":0.5, "velocity":0.6},
   {"bar":11, "pitch":"F#4", "start_beat":42, "duration_beats":1},
   {"bar":12, "pitch":"G4", "start_beat":44.5, "duration_beats":0.5, "velocity":0.6},
   {"bar":12, "pitch":"Bb4", "start_beat":45, "duration_beats":0.5, "velocity":0.6},
   {"bar":12, "pitch":"D5", "start_beat":45.5, "duration_beats":0.5},
   {"bar":12, "pitch":"E5", "start_beat":46, "duration_beats":1.5}
  ]}
 ]
}
```
