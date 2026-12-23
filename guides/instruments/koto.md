# koto — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Koto (箏): 13 strings of one gauge over movable bridges (ji), plucked with hard fingerpicks (tsume) on thumb, index and middle finger. Range D3–C6, best G3–A5.
Open strings (hirajoshi 平調子): D3 G3 A3 Bb3 D4 Eb4 G4 A4 Bb4 D5 Eb5 G5 A5.
Against the gayageum: crisper and brighter at the pluck (measured 4–12 dB more energy above 2 kHz), longer ringing, and **no vibrato unless you write it**.

## Scale and key
The open strings hold five notes: **D Eb G A Bb**. The tuning is fixed in Oscilla: a real player moves the bridges for another key, here you move the piece.

| You want | Write it as | Pressed notes |
|---|---|---|
| hirajoshi, sad and calm | G A Bb D Eb, home note G | none |
| in scale (miyako-bushi), dark | D Eb G A Bb, home note D | none |
| ordinary minor / major with chords | G minor or Bb major (two flats) | C and F |
| Eb lydian, C dorian, D phrygian | same two flats, other home note | C and F |
| yo scale, bright, folk-like | F G Bb C D (home F), or D E G A B (home D) | two of the five in every key |

- **Another key: transpose the whole piece**, all instruments, so that its scale lands on two flats. A piece in A minor goes down a whole tone to G minor; D minor goes up a fourth or down a fifth.
- Keys far from two flats (E major, A major) leave only two open notes: almost every note is pressed, which no player would do. Retuning with `pitch_bend` on every note is not a way out: it is still pressing.
- Pressed notes (oshide 押し手) use the nearest open string below, 1–3 semitones up (F#3 is 4). Good ones: C (from Bb), F (from Eb), E and B (one semitone). Above A5 everything is pressed, so C6 is the top.
- `Eb` and `Bb` are the colour of the scale: let them fall a semitone to D and A.

## Phrase
- Think of the note *after* the pluck. Leave space (ma): the ring and the silence behind it belong to the melody.
- Mix one long, coloured note with a few plain short ones. One left-hand colour per bar is usually plenty.
- Repeat a note instead of holding it: a pluck is 20 dB down after about 0.6 s, so a "long note" is made by plucking again (sukui-zume for the second one).
- Phrases usually step through the open strings and leap by a 4th, 5th or octave. End on G or D, with the low octave.

## Right-hand techniques
| Technique | Use for | JSON |
|---|---|---|
| sukui-zume (すくい爪) | second of two quick plucks on one string: the back of the thumb pick scoops it, about 4 dB softer, a little thinner | `"addons": { "koto.sukui": 1 }` |
| awase-zume (合せ爪) | two strings together, usually an octave: strong points, endings | `"pitch": ["D4", "D5"]` |
| glissando | opening or closing a phrase, once in a while | open strings only, one note every 0.08–0.15 s, velocity 0.4 → 0.65 |
| tremolo | one held, tense note | `"articulation": "tremolo"` (about 13 plucks a second, level stays flat) |
| staccato / choke | dry, damped by the hand | `"articulation": "staccato"`; `"choke"` stops at the written end |
| harmonics | glassy, an octave above the written pitch, about 9 dB softer | `"articulation": "harmonics"` |
| accent | one stronger pluck (about +2 dB) | `"articulation": "accent"` |

## Left-hand techniques
| Technique | Use for | JSON |
|---|---|---|
| hiki-iro (引き色) | a sigh: the string is pulled toward the bridge, the pitch sinks and comes back | `"addons": { "koto.hikiiro": 1 }` (1 = a semitone, 0.5 = half of that) |
| tsuki-iro (突き色) | a quick jump up and back, the most typical koto colour | `"addons": { "koto.tsukiiro": 0.5 }` (0.5 = a semitone, 1 = a whole tone) |
| ato-oshi (後押し) | pressed up after the pluck, into a higher note | on a 1 s note: `"pitch_bend": [{"t":0,"cents":0},{"t":0.1,"cents":0},{"t":0.33,"cents":200},{"t":1,"cents":200}]` |
| oshi-hanashi (押し放し) | plucked pressed, then let go: a fall | on a 1 s note, lower note written: `"pitch_bend": [{"t":0,"cents":200},{"t":0.12,"cents":200},{"t":0.33,"cents":0},{"t":1,"cents":0}]` |
| yuri-iro (揺り色) | vibrato, upward only | `"vibrato": { "depth_cents": 45, "rate_hz": 5, "delay_sec": 0.05 }` |
| slide | joining two notes without a new pluck | `"glide_beats": 0.5`, `"articulation": "legato"` on the second note |

- **`t` in `pitch_bend` is a share of the note, not seconds.** Finish the bend within about 0.35 s: on a 3 s note that is `t` 0.12, not 0.35.
- `"vibrato": "normal"` is hardly audible here (numbers below). Write the wider, earlier one.
- `koto.hikiiro` and `koto.tsukiiro` cannot be on the same note (the render stops with an error). Bends are smooth up to 300 cents; wider ones step.

## Register and partners
| Range | Sound | Use |
|---|---|---|
| D3–Bb3 | full, longest ring | bass notes on strong beats, one every bar or two |
| D4–Bb4 | clear, singing | melody, all left-hand colours |
| D5–A5 | bright, short | peaks, answers, glissando tops |
| Bb5–C6 | pressed, dry | single notes only |

- Loudness differs from string to string: at one velocity G5 is about 5–10 dB louder than its neighbours, D3, D4 and D5 are the softest. Give these about 0.1 more velocity than the notes around them, G5 a little less.
- With `flute`: the usual pairing; the flute holds while the koto moves, and the other way round.
- With `cello` or `contrabass`: one or two long notes as a drone, `volume` about 0.4.
- With `pad_strings` or `choir`: keep the pad at `volume` 0.45 or less, and the koto fills the gaps with new plucks.
- Next to `gayageum`, `harp` or `acoustic_guitar`: same register and same kind of attack, so alternate, don't stack.

## Accompaniment patterns
- **Octave and answer:** low octave on beat 1, two or three soft middle notes, rest.
- **Broken figure:** low string, then D4 G4 A4 G4 D4 in eighths, velocity 0.45–0.6, no colours. Change one or two notes when the harmony changes.
- **Drone and repeat:** one string in slow quarters, every second one with `koto.sukui`.
- Keep the figure below the melody and stop it at the end of a phrase: a figure that never rests sounds like a harp.

## Avoid
- Colours that start late: after 0.6 s the string is nearly gone.
- A colour on every note, or a glissando in every bar.
- Glissando through pressed notes (C, F, E, B): the hand cannot press each string on the way.
- Long lines of Western block chords, or runs of semitones.

## When the rules change
Measured in Oscilla (`renderMusicToFile`, reverb 0, humanize 0, one note at velocity 0.75; pitch by autocorrelation and level by RMS in 40 ms frames; level relative to the pluck).

- **A colour must happen while the note is loud.** Pitch / level over time on A4, note 1.2 s:

| | 0.15 s | 0.2 s | 0.25 s | 0.3 s | 0.4 s | 0.5 s | 0.6 s |
|---|---|---|---|---|---|---|---|
| level, plain note | −4 dB | −6 | −8 | −10 | −14 | −17 | −21 |
| `koto.hikiiro` 1 | 0 c | 0 | −13 | −38 | −89 | −92 | −44 |
| `koto.tsukiiro` 1 | 0 c | +40 | +186 | +104 | 0 | 0 | 0 |
| ato-oshi, `t` 0.08 → 0.25 | +56 c | +105 | +154 | +197 | +202 | +201 | +201 |
| ato-oshi, `t` 0.35 → 0.6 (too late) | 0 c | 0 | 0 | 0 | 0 | +55 | +122 |
| yuri-iro 45 c, 5 Hz, 0.05 s | +38 c | +29 | +5 | +47 | +47 | +47 | +46 |
| `"vibrato": "normal"` | 0 c | 0 | 0 | +6 | +8 | +26 | +6 |

  (A plain note reads +5 to +1 cents, shown as 0. Yuri-iro keeps swaying between about 0 and +89 cents; the first full peak is at 0.35 s, −12 dB.) So tsuki-iro peaks at −9 dB, hiki-iro bottoms at −15 dB, and `"normal"` vibrato reaches its full 32 cents only at −18 dB.
- **Shortest note.** On shorter notes both iro start earlier and hiki-iro also moves faster, so they reach full depth even on 0.15 s notes (hiki-iro bottoms after 0.14 s, −4 dB), but there hiki-iro is over in 0.2 s: a quick flick, not a sigh. Our advice, not a measured limit: 0.5 s or more for hiki-iro, 0.3 s or more for tsuki-iro. Yuri-iro needs 0.4 s for its full 89 cents (0.2 s: 41 cents, one small bump).
- **Ring time** (seconds until 20 dB down): D3 0.85, G3 0.70, D4 0.68, Eb4 0.76, G4 0.59, A4 0.59, D5 0.50, A5 0.47, C6 0.38. The string rings on past the written length, so fast low notes blur; use `staccato` there.
- **Pressed or open.** F4 0.50 and F#4 0.44, against 0.76 on their own open string Eb4 and 0.59 on G4: clearly shorter. C4 (0.72) and C#5 (0.53) are close to their open neighbours. A passing C is free; a long F is not.
- **Loudness follows velocity:** 0.3 → −11 dB, 0.45 → −6 dB, 0.6 → −2.5 dB, 1 → +3 dB (against 0.75). Tone gets brighter only a little, so shape phrases with loudness and register.
- `tremolo` and `harmonics` ignore vibrato. `staccato` keeps hiki-iro but damps the note at its end.
- **Other styles.** In `retro` and `chip` the `koto.*` add-ons do nothing (the render warns). A score `vibrato` swings around the note (`"normal"`: about ±15 cents), not upward. `pitch_bend` works in both, so write ato-oshi that way. `retro` rings about as long as the model on low strings and shorter up high (−20 dB: D3 0.76 s, A4 0.45, A5 0.31); `chip` notes are all gone after 0.6 s whatever their pitch.

## Sources
- Oscilla `src/model/instruments/japanese_phys.ts`, `src/model/addons/japanese.ts` (tuning, depths, times) and `examples/techniques/koto.json`.
- Kawai Samisen & Koto blog: sukui-zume and hiki-iro https://kawai-samisen-koto-en.blogspot.com/2024/05/koto-tips-techniquesukui-zume-and-hiki.html ; yuri-iro, oshi-hanashi and tsuki-iro https://kawai-samisen-koto-en.blogspot.com/2024/05/koto-tips-techniquesyuri-iro-mute-oshi.html ; awase-zume and chords (thumb has the melody) https://kawai-samisen-koto-en.blogspot.com/2024/05/koto-tips-techniqueskotos-special-chord.html
- Stanford SPICE, Koto Music (13 strings, movable bridges, three picks): https://spice.fsi.stanford.edu/docs/124
- Wikipedia, In scale (D Eb G A Bb): https://en.wikipedia.org/wiki/In_scale ; Hirajōshi scale: https://en.wikipedia.org/wiki/Hiraj%C5%8Dshi_scale ; Yo scale (D E G A B): https://en.wikipedia.org/wiki/Yo_scale
- The key table, partners, patterns, velocities and "how many colours" are general guidance, not taken from one source.

## Example 1: solo (8 bars, 4/4, 66 bpm)
The main colours once each, on notes long enough for them; bar 4 is mostly silence.

```json
{
 "bpm": 66,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.3,
 "length_beats": 34,
 "tracks": [
  {"name": "koto", "instrument": "koto", "volume": 0.9, "notes": [
   {"bar":1, "pitch":["D3", "D4"], "start_beat":0, "duration_beats":2, "velocity":0.7, "//":"awase-zume: octave"},
   {"bar":1, "pitch":"A4", "start_beat":2, "duration_beats":1, "velocity":0.65},
   {"bar":1, "pitch":"Bb4", "start_beat":3, "duration_beats":1, "velocity":0.7},
   {"bar":2, "pitch":"A4", "start_beat":4, "duration_beats":2.5, "velocity":0.75, "addons":{"koto.tsukiiro":0.5}, "//":"tsuki-iro: a semitone up and back"},
   {"bar":2, "pitch":"G4", "start_beat":6.5, "duration_beats":0.5, "velocity":0.55},
   {"bar":3, "pitch":"Eb4", "start_beat":8, "duration_beats":0.5, "velocity":0.65},
   {"bar":3, "pitch":"Eb4", "start_beat":8.5, "duration_beats":0.5, "velocity":0.6, "addons":{"koto.sukui":1}, "//":"sukui-zume on the repeat"},
   {"bar":3, "pitch":"D4", "start_beat":9, "duration_beats":1.5, "velocity":0.75},
   {"bar":4, "pitch":"G4", "start_beat":12, "duration_beats":3, "velocity":0.7, "pitch_bend":[{"t":0, "cents":0},{"t":0.04, "cents":0},{"t":0.12, "cents":200},{"t":1, "cents":200}], "//":"ato-oshi: G4 pressed up to A4, 0.1-0.33 s after the pluck; then silence"},
   {"bar":5, "pitch":"D5", "start_beat":16, "duration_beats":1, "velocity":0.85},
   {"bar":5, "pitch":"Eb5", "start_beat":17, "duration_beats":0.5, "velocity":0.7},
   {"bar":5, "pitch":"D5", "start_beat":17.5, "duration_beats":0.5, "velocity":0.75},
   {"bar":5, "pitch":"Bb4", "start_beat":18, "duration_beats":1, "velocity":0.7},
   {"bar":5, "pitch":"A4", "start_beat":19, "duration_beats":1, "velocity":0.65},
   {"bar":6, "pitch":"Bb4", "start_beat":20, "duration_beats":3, "velocity":0.75, "addons":{"koto.hikiiro":1}, "//":"hiki-iro: sinks a semitone and returns"},
   {"bar":6, "pitch":"G3", "start_beat":22, "duration_beats":1, "velocity":0.5},
   {"bar":7, "pitch":"A5", "start_beat":24, "duration_beats":0.125, "velocity":0.4, "//":"glissando: open strings only, 0.11 s apart"},
   {"bar":7, "pitch":"G5", "start_beat":24.125, "duration_beats":0.125, "velocity":0.44},
   {"bar":7, "pitch":"Eb5", "start_beat":24.25, "duration_beats":0.125, "velocity":0.47},
   {"bar":7, "pitch":"D5", "start_beat":24.375, "duration_beats":0.125, "velocity":0.51},
   {"bar":7, "pitch":"Bb4", "start_beat":24.5, "duration_beats":0.125, "velocity":0.54},
   {"bar":7, "pitch":"A4", "start_beat":24.625, "duration_beats":0.125, "velocity":0.58},
   {"bar":7, "pitch":"G4", "start_beat":24.75, "duration_beats":0.125, "velocity":0.61},
   {"bar":7, "pitch":"Eb4", "start_beat":24.875, "duration_beats":0.5, "velocity":0.65},
   {"bar":7, "pitch":"D4", "start_beat":25.25, "duration_beats":2.5, "velocity":0.8, "vibrato":{"depth_cents":45, "rate_hz":5, "delay_sec":0.05}, "//":"yuri-iro, early and wide enough to be heard"},
   {"bar":8, "pitch":["D3", "D4"], "start_beat":28.5, "duration_beats":4, "velocity":0.65, "//":"last octave after a pause; it rings out"}
  ]}
 ]
}
```

## Example 2: accompaniment (4 bars, 4/4, 76 bpm)
The flute has the tune, the koto a broken figure below it that stops in the last bar, the cello a soft pedal.

```json
{
 "bpm": 76,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.3,
 "length_beats": 18,
 "tracks": [
  {"name": "flute", "instrument": "flute", "volume": 0.75, "notes": [
   {"bar":1, "pitch":"D5", "start_beat":0, "duration_beats":1.5, "velocity":0.65},
   {"bar":1, "pitch":"Eb5", "start_beat":1.5, "duration_beats":0.5, "velocity":0.6},
   {"bar":1, "pitch":"G5", "start_beat":2, "duration_beats":2, "velocity":0.7},
   {"bar":2, "pitch":"A5", "start_beat":4, "duration_beats":1, "velocity":0.7},
   {"bar":2, "pitch":"G5", "start_beat":5, "duration_beats":1, "velocity":0.65},
   {"bar":2, "pitch":"Eb5", "start_beat":6, "duration_beats":1.5, "velocity":0.65},
   {"bar":3, "pitch":"D5", "start_beat":8, "duration_beats":2, "velocity":0.65},
   {"bar":3, "pitch":"Bb4", "start_beat":10, "duration_beats":1, "velocity":0.6},
   {"bar":3, "pitch":"A4", "start_beat":11, "duration_beats":0.75, "velocity":0.6},
   {"bar":4, "pitch":"G4", "start_beat":12, "duration_beats":3.5, "velocity":0.65}
  ]},
  {"name": "koto", "instrument": "koto", "volume": 0.8, "notes": [
   {"bar":1, "pitch":"G3", "start_beat":0, "duration_beats":1, "velocity":0.6},
   {"bar":1, "pitch":"D4", "start_beat":0.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":1, "pitch":"G4", "start_beat":1, "duration_beats":0.5, "velocity":0.5},
   {"bar":1, "pitch":"A4", "start_beat":1.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":1, "pitch":"G4", "start_beat":2, "duration_beats":0.5, "velocity":0.5},
   {"bar":1, "pitch":"D4", "start_beat":2.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":2, "pitch":"G3", "start_beat":4, "duration_beats":1, "velocity":0.6},
   {"bar":2, "pitch":"Eb4", "start_beat":4.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":2, "pitch":"G4", "start_beat":5, "duration_beats":0.5, "velocity":0.5},
   {"bar":2, "pitch":"Bb4", "start_beat":5.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":2, "pitch":"G4", "start_beat":6, "duration_beats":0.5, "velocity":0.5},
   {"bar":2, "pitch":"Eb4", "start_beat":6.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":3, "pitch":"D3", "start_beat":8, "duration_beats":1, "velocity":0.6},
   {"bar":3, "pitch":"A3", "start_beat":8.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":3, "pitch":"D4", "start_beat":9, "duration_beats":0.5, "velocity":0.5},
   {"bar":3, "pitch":"G4", "start_beat":9.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":3, "pitch":"D4", "start_beat":10, "duration_beats":0.5, "velocity":0.5},
   {"bar":3, "pitch":"G3", "start_beat":10.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":4, "pitch":["G3", "G4"], "start_beat":12, "duration_beats":1, "velocity":0.6},
   {"bar":4, "pitch":"D4", "start_beat":13, "duration_beats":1, "velocity":0.45},
   {"bar":4, "pitch":"G4", "start_beat":14, "duration_beats":2, "velocity":0.55, "pitch_bend":[{"t":0, "cents":0},{"t":0.06, "cents":0},{"t":0.2, "cents":200},{"t":1, "cents":200}], "//":"the figure stops; one colour while the flute holds"}
  ]},
  {"name": "cello", "instrument": "cello", "volume": 0.4, "notes": [
   {"bar":1, "pitch":"G2", "start_beat":0, "duration_beats":7.5, "velocity":0.45, "//":"soft pedal under both"},
   {"bar":3, "pitch":"D3", "start_beat":8, "duration_beats":3.5, "velocity":0.45},
   {"bar":4, "pitch":"G2", "start_beat":12, "duration_beats":4, "velocity":0.45}
  ]}
 ]
}
```
