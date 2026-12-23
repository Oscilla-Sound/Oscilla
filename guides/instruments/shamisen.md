# shamisen — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Shamisen (三味線): three strings, a fretless neck and a skin-covered body, struck with a large plectrum (bachi). A dry snap, then a buzzing tail (sawari). Range C3–C6, best C3–C5.
Open strings (honchoshi): C3 F3 C4. `shamisen.root` on the track moves all three to the song's key.

## Key
- Set `"addons": { "shamisen.root": x }` on the track, x = semitones above C ÷ 10: C 0, D 0.2, E 0.4, F 0.5, G 0.7. String 1 is then the key note, and it buzzes along when the melody plays its harmonics (key note, fifth, major third above).
- The lowest note is then the open string 1 (D3 for D). Use it as a drone.

## Phrase
- Notes are short: write rhythm, not long lines. Repeat a note instead of holding it.
- Let the open low string answer the melody at the end of a phrase; its buzz fills the space.
- Mix hard strokes with quiet left-hand notes: that contrast is the style.

## Techniques
| Technique | Use for | JSON |
|---|---|---|
| tataki (Tsugaru stroke) | accents, drum-like snap | `"addons": { "shamisen.tataki": 0.8 }` |
| sukui (スクイ) | up-stroke, second of two quick notes | `"addons": { "shamisen.sukui": 1 }` |
| hajiki (ハジキ) | falling note, left-hand pluck | `"addons": { "shamisen.hajiki": 0.8 }` |
| uchi (ウチ) | rising note, left-hand hammer | `"addons": { "shamisen.uchi": 0.8 }` or `"articulation": "legato"` |
| suri (スリ) | slide up into a note | `"addons": { "shamisen.suri": 1 }` (0.5 = a semitone, 1 = a whole tone) |
| slide between notes | joining two notes | `"glide_beats": 0.3, "articulation": "legato"` on the second note |
| yuri (ユリ) | vibrato on a held note | `"addons": { "shamisen.yuri": 0.6 }` (1 = 70 cents each way) |
| keshi (消し) | stopping the string | `"addons": { "shamisen.keshi": 0.6 }` (1 = at once) |
| sawari (さわり) | the buzz | `"addons": { "shamisen.sawari": 0 }` = none; absent = 0.85 |

`tremolo` = fast down and up strokes, `accent` / `marcato` = harder strokes, `staccato` / `choke` = damped by hand. There is no vibrato by default.

## Avoid
- `sukui` and `tataki` on one note (the render refuses it).
- `tataki` on every note: the snap stops being an accent.
- `tataki` at full track volume in a sparse piece: its short peak pushes the limiter by 6–9 dB. `volume` 0.5 keeps the snap clean.
- Sustained pads or slow legato lines.

## When the rules change
Measured in Oscilla (voice output, one note at velocity 0.6–0.75, no reverb).
- **Ring time.** 20 dB down after about 0.48 s on C3, 0.56 s on C4, 0.36 s on G4, 0.34 s on C6. Below about 100 bpm a whole or half note is mostly silence: re-strike it or let the open string answer.
- **Ornaments come early.** `suri` reaches its note about 0.2 s after the stroke, when the note is 7–11 dB below its attack; `yuri` starts after 0.06 s. A score `vibrato` with a late `delay_sec` is heard only on the faded tail.
- **Loudness of the strokes** (first 45 ms, re. a normal stroke): `tataki` 1 = +6 to +8 dB, `sukui` −4 to −5 dB, `hajiki` −8 to −9 dB, `uchi` −9 to −12 dB. In a dense mix raise the velocity of left-hand notes.
- **Key matters.** In D minor, `shamisen.root` 0.2 instead of 0 raises the 3–8 kHz buzz 0.2–0.7 s after the stroke by 10–17 dB on D4 and 8–9 dB on A4 (velocity 0.6).
- **Where the buzz is.** Strongest on the open string 1 (3–8 kHz about 8 dB up in the first tenths of a second at velocity 0.8, about 16 dB at 0.35). On other notes it comes only through string 1, so it is smaller, clearest on soft notes and on the harmonics of the key note.
- **Other styles.** `retro` and `chip` have no sawari and ignore the `shamisen.*` settings.

## Sources
- Wikipedia, "Shamisen": build, bachi striking string and skin, tunings.
- Kokubun, Oe, Iwahara & Minorikawa, "Sound and Vibrational of SHAMISEN", JSME Kanto Branch 2012.18, 479; K. Oe, master's thesis, Hosei University 2010/2011: what the sawari does.
- Oscilla `examples/techniques/shamisen.json`. Phrasing advice is general guidance, not taken from one external source.

## Example (2 bars, 4/4, 112 bpm)
```json
{
 "bpm": 112,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.2,
 "length_beats": 10,
 "tracks": [
  {
   "name": "shamisen",
   "instrument": "shamisen",
   "volume": 0.5,
   "addons": { "shamisen.root": 0.2 },
   "notes": [
    { "pitch": "D3", "start_beat": 0, "duration_beats": 1, "velocity": 0.9, "addons": { "shamisen.tataki": 0.8 } },
    { "pitch": "D4", "start_beat": 1, "duration_beats": 0.5, "velocity": 0.8 },
    { "pitch": "D4", "start_beat": 1.5, "duration_beats": 0.5, "velocity": 0.65, "addons": { "shamisen.sukui": 1 } },
    { "pitch": "F4", "start_beat": 2, "duration_beats": 0.5, "velocity": 0.8 },
    { "pitch": "G4", "start_beat": 2.5, "duration_beats": 0.5, "velocity": 0.8, "addons": { "shamisen.uchi": 0.8 } },
    { "pitch": "A4", "start_beat": 3, "duration_beats": 1, "velocity": 0.85, "addons": { "shamisen.suri": 1 } },
    { "pitch": "G4", "start_beat": 4, "duration_beats": 0.5, "velocity": 0.8 },
    { "pitch": "F4", "start_beat": 4.5, "duration_beats": 0.5, "velocity": 0.8, "addons": { "shamisen.hajiki": 0.8 } },
    { "pitch": "D4", "start_beat": 5, "duration_beats": 1, "velocity": 0.8 },
    { "pitch": "D3", "start_beat": 6, "duration_beats": 3, "velocity": 0.95, "addons": { "shamisen.tataki": 1 } }
   ]
  }
 ]
}
```
