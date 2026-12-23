# taiko — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Taiko (太鼓): three Japanese drums played with wooden sticks (bachi). Notes are strokes, not pitches: no transpose, glide or bend. One octave per drum, the same keys in each:

| Drum | Octave | Character |
|---|---|---|
| odaiko 大太鼓 (big, 120 cm) | C1–F1 | very deep, long boom |
| nagado-daiko 長胴太鼓 (medium, 48 cm) | C2–F2 | the main voice, full and warm |
| shime-daiko 締太鼓 (small, 27 cm) | C3–F3 | tight, high; keeps time |

## Strokes
| Stroke | Key | Use |
|---|---|---|
| don (centre, right hand; shime: ten) | `C` | the main stroke |
| don, left hand | `C#` | a little softer, on another spot; alternate `C C#` in fast figures (do-ko) |
| tsu | `D` | soft stroke, background pulse |
| rim shot | `D#` | head and rim together: the hard accent |
| ka | `E` | stick on the wooden rim: dry wood |
| damped don | `F` | the hand stops the head |
| even roll | any drum + `"articulation": "tremolo"` | hands alternate: 7 / 10 / 14 strokes a second (odaiko / nagado / shime) |
| oroshi (颪) | long note + `"addons": { "taiko.oroshi": 1 }` | accelerating, growing roll into a big stroke; 3 s or longer |

`accent` / `marcato` = harder, `staccato` / `choke` = damped at the end of the written length.

## Pattern
- Give each drum its own track and its own job: shime = steady time (eighths or sixteenths, low velocity), nagado = the rhythm the listener remembers, odaiko = few, heavy strokes.
- Answer don with ka: `C2 … E2 E2` is the simplest matsuri colour.
- Leave a hole before the biggest stroke. Silence makes a drum sound large.
- Shape in long waves: start at velocity 0.4–0.5 and grow over 4–8 bars.

## Partners
- Atarigane (`japanese_perc`) on top of the shime, flute as the festival fue, tsuzumi for a quiet break.
- With a drum kit: let the odaiko replace the kick (both live near 46–48 Hz), or keep them apart in time.
- With contrabass or bass: put odaiko strokes where the bass changes note.

## Avoid
- Odaiko eighth notes for whole sections: they melt into a low hum (numbers below).
- Every stroke at velocity 0.9; accents then disappear.
- Rim shots on every beat.

## When the rules change
Measured on the `model` voice itself (no reverb, no humanize, one stroke at velocity 0.7 unless noted). "Ring" = time until the level (50 ms RMS) stays 20 / 40 dB below its peak; "rise" = how far a repeated stroke stands above the tail of the one before (about 10 dB or more = separate, 5 dB or less = a blur; rule of thumb).
- **Ring.** Odaiko don 1.1 / 2.5 s, nagado don 0.55 / 1.2 s, shime ten 0.08 / 0.16 s, ka 0.03 / 0.07 s or less. Damped don: odaiko 0.19 / 0.31 s, nagado 0.12 / 0.17 s.
- **Speed.** At four strokes a second an odaiko stroke rises 7 dB, a nagado stroke 8 dB, a shime stroke 44 dB. At eight a second: 3, 3 and 18 dB. So fast figures belong on the shime (or on ka); use `F1` / `F2` or `staccato` when a fast low figure must stay clear.
- **Pitch.** Odaiko about 46 Hz with a second tone at 90 Hz; nagado about 84 Hz; shime about 385 Hz. On small speakers the odaiko is heard mostly through its first 50 ms, so double important strokes with `C2`.
- **Velocity.** 0.3 is about 9–11 dB under 0.7; 1.0 is 4–5 dB above it. Harder strokes are also brighter: in the odaiko's first 50 ms the 600–1200 Hz share grows 15 dB from 0.3 to 1.0. The nagado's pitch also falls a little at the start of a hard stroke; the odaiko's hardly moves.
- **Oroshi.** Weight 1 on a 6 s note starts with gaps near 0.9 s; the hands reach full speed over about the last fifth of the note. Under 3 s there is no time to accelerate: use `tremolo`.
- **`retro` / `chip`.** Decaying sines with a click / NES drum sounds. `taiko.oroshi` does nothing there (the render warns); write the strokes out.

## Sources
- Suzuki & Hwang 2008, Acoust. Sci. Tech. 29(3) 215: a nagado-daiko 48 cm wide, 50 cm long; the two heads couple through the air inside.
- Suzuki, Yamaguchi & Izumi 2009, Acoust. Sci. Tech. 30(5) 348: treated cowhide, Young's modulus about 3.5 GPa.
- Wikipedia, "Taiko": drum sizes. The model's tuning and ring times are estimates, not measurements of real drums.
- Stroke names and pattern advice are general taiko practice, not taken from one source.

## Example (2 bars and a final stroke, 120 bpm)
Shime keeps time, nagado speaks, odaiko marks the bar.

```json
{
 "bpm": 120,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.3,
 "length_beats": 12,
 "tracks": [
  {"name": "odaiko", "instrument": "taiko", "volume": 0.85, "notes": [
   {"bar":1,"pitch":"C1","start_beat":0,"duration_beats":2,"velocity":0.9},
   {"bar":2,"pitch":"C1","start_beat":4,"duration_beats":2,"velocity":0.85},
   {"bar":2,"pitch":"C#1","start_beat":7.5,"duration_beats":0.5,"velocity":0.6},
   {"bar":3,"pitch":"C1","start_beat":8,"duration_beats":3,"velocity":1,"articulation":"accent"}
  ]},
  {"name": "nagado", "instrument": "taiko", "volume": 0.8, "notes": [
   {"bar":1,"pitch":"C2","start_beat":0,"duration_beats":1,"velocity":0.8},
   {"bar":1,"pitch":"C2","start_beat":1,"duration_beats":0.25,"velocity":0.7},
   {"bar":1,"pitch":"C#2","start_beat":1.25,"duration_beats":0.25,"velocity":0.55,"//":"do-ko: right, left"},
   {"bar":1,"pitch":"C2","start_beat":1.5,"duration_beats":0.5,"velocity":0.7},
   {"bar":1,"pitch":"E2","start_beat":2.5,"duration_beats":0.5,"velocity":0.65,"//":"ka on the rim"},
   {"bar":1,"pitch":"E2","start_beat":3,"duration_beats":0.5,"velocity":0.6},
   {"bar":2,"pitch":"C2","start_beat":4,"duration_beats":1,"velocity":0.8},
   {"bar":2,"pitch":"C2","start_beat":5,"duration_beats":0.25,"velocity":0.7},
   {"bar":2,"pitch":"C#2","start_beat":5.25,"duration_beats":0.25,"velocity":0.55},
   {"bar":2,"pitch":"C2","start_beat":5.5,"duration_beats":0.5,"velocity":0.7},
   {"bar":2,"pitch":"D#2","start_beat":7,"duration_beats":0.5,"velocity":0.8,"//":"rim shot"},
   {"bar":3,"pitch":"C2","start_beat":8,"duration_beats":2,"velocity":0.95}
  ]},
  {"name": "shime", "instrument": "taiko", "volume": 0.7, "pan": 0.25, "notes": [
   {"bar":1,"pitch":"C3","start_beat":0,"duration_beats":0.25,"velocity":0.62},
   {"bar":1,"pitch":"C#3","start_beat":0.25,"duration_beats":0.25,"velocity":0.35},
   {"bar":1,"pitch":"C3","start_beat":0.5,"duration_beats":0.25,"velocity":0.5},
   {"bar":1,"pitch":"C#3","start_beat":0.75,"duration_beats":0.25,"velocity":0.35},
   {"bar":1,"pitch":"C3","start_beat":1,"duration_beats":0.25,"velocity":0.62},
   {"bar":1,"pitch":"C#3","start_beat":1.25,"duration_beats":0.25,"velocity":0.35},
   {"bar":1,"pitch":"C3","start_beat":1.5,"duration_beats":0.25,"velocity":0.5},
   {"bar":1,"pitch":"C#3","start_beat":1.75,"duration_beats":0.25,"velocity":0.35},
   {"bar":1,"pitch":"C3","start_beat":2,"duration_beats":0.25,"velocity":0.62},
   {"bar":1,"pitch":"C#3","start_beat":2.25,"duration_beats":0.25,"velocity":0.35},
   {"bar":1,"pitch":"C3","start_beat":2.5,"duration_beats":0.25,"velocity":0.5},
   {"bar":1,"pitch":"C#3","start_beat":2.75,"duration_beats":0.25,"velocity":0.35},
   {"bar":1,"pitch":"C3","start_beat":3,"duration_beats":0.25,"velocity":0.62},
   {"bar":1,"pitch":"C#3","start_beat":3.25,"duration_beats":0.25,"velocity":0.35},
   {"bar":1,"pitch":"C3","start_beat":3.5,"duration_beats":0.25,"velocity":0.5},
   {"bar":1,"pitch":"C#3","start_beat":3.75,"duration_beats":0.25,"velocity":0.35},
   {"bar":2,"pitch":"C3","start_beat":4,"duration_beats":0.25,"velocity":0.62},
   {"bar":2,"pitch":"C#3","start_beat":4.25,"duration_beats":0.25,"velocity":0.35},
   {"bar":2,"pitch":"C3","start_beat":4.5,"duration_beats":0.25,"velocity":0.5},
   {"bar":2,"pitch":"C#3","start_beat":4.75,"duration_beats":0.25,"velocity":0.35},
   {"bar":2,"pitch":"C3","start_beat":5,"duration_beats":0.25,"velocity":0.62},
   {"bar":2,"pitch":"C#3","start_beat":5.25,"duration_beats":0.25,"velocity":0.35},
   {"bar":2,"pitch":"C3","start_beat":5.5,"duration_beats":0.25,"velocity":0.5},
   {"bar":2,"pitch":"C#3","start_beat":5.75,"duration_beats":0.25,"velocity":0.35},
   {"bar":2,"pitch":"C3","start_beat":6,"duration_beats":1.9,"velocity":0.5,"articulation":"tremolo","//":"roll into the last stroke"},
   {"bar":3,"pitch":"C3","start_beat":8,"duration_beats":0.5,"velocity":0.8}
  ]}
 ]
}
```
