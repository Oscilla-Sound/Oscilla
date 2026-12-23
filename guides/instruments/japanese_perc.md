# japanese_perc — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Four small Japanese percussion instruments on one stroke map. Notes are strokes, not pitches: no transpose, glide or bend.

## Strokes
| Instrument | Note | Sound and use |
|---|---|---|
| atarigane 当り鉦 (hand gong) | `C2` chan | open centre stroke: the bright beat of festival music |
| | `C#2` chi, `D2` ki | inner edge, short: fill the off-beats, "chan-chiki" |
| | `D#2` | muted by the hand |
| hyoshigi 拍子木 (clappers) | `E2` large, `F2` medium, `F#2` small | hard wooden crack: a signal, curtain up, scene change. One end touches a few ms before the whole face, so each clap is a tight double sound. Larger = lower and heavier |
| mokugyo 木魚 (hollow wood block) | `G2` large, `A2` medium, `B2` small | round hollow knock: chant pulse, temple, comedy |
| rin 鈴 (bowl bell) | `C3` large, `D3` small | metallic stroke, then a long, slowly beating ring: stillness, a beginning or an end |
| even roll | `"articulation": "tremolo"` | atarigane edge 12 strokes a second, hyoshigi 11, mokugyo 9 |
| quickening strokes | long note + `"addons": { "taiko.oroshi": 1 }` | hyoshigi before the curtain; also atarigane, mokugyo (not the rin) |

`staccato` / `choke` = stopped by the hand at the end of the written length, `accent` / `marcato` = harder.

## Pattern
- Atarigane: `C2` on the beat, `C#2 D2` as two sixteenths after it. Keep it under the drums (velocity 0.45–0.65): it cuts through anyway.
- Hyoshigi: alone, with silence after it. One or two strokes, or one quickening row.
- Mokugyo: one size, one steady pulse; it may speed up slowly over a long scene.
- Rin: one stroke every few bars.

## Partners
- Atarigane with shime-daiko (`taiko`) and flute = matsuri. Hyoshigi with tsuzumi = kabuki stage. Mokugyo and rin with low voices or a pad = temple.

## Avoid
- All four instruments in one scene: they belong to different places.
- Open `C2` on every sixteenth; the ring fills all gaps.
- Rin strokes closer than its ring; they pile up.

## When the rules change
Measured on the `model` voice itself (no reverb, no humanize, one stroke at velocity 0.7 unless noted). "Ring" = time until the level (50 ms RMS) stays 20 / 40 dB below its peak; "rise" = how far a repeated stroke stands above the tail of the one before (about 10 dB or more = separate, 5 dB or less = a blur; rule of thumb).
- **Ring.** Chan 0.39 / 0.81 s, chi and ki about 0.07 / 0.15 s, muted 0.02 / 0.04 s, hyoshigi 0.07 / 0.15 s (large), 0.06 / 0.13 (medium), 0.05 / 0.10 (small), mokugyo 0.07 / 0.14 s, large rin 1.7 / 4.1 s, small rin 1.5 / 3.2 s. Writing a short note does not shorten the rin: use `choke`.
- **Speed.** Open chan at four a second rises 11 dB, at eight a second 4 dB; chi / ki still rise 20 dB or more at eight a second.
- **Pitch.** They are not tuned to the key, but the ear hears a pitch in the rin (large 390 Hz, near G4, with a second strong tone near 1090 Hz; small 860 Hz, just under A5) and the mokugyo (290, 420, 610 Hz). In a tonal piece check that the rin does not rub against the chord.
- **Velocity.** 0.3 is 9–14 dB under 0.7, 1.0 is 4–5 dB above it. The gong and the clappers hardly change colour; the mokugyo gets brighter.
- **`retro` / `chip`.** Sines and a click / NES noise. The rin's long ring is gone in `chip`.

## Sources
- Vibration modes from textbook formulas (Fletcher & Rossing, "The Physics of Musical Instruments": free round plate, free bar, ring). Sizes, pitches and ring times are estimates, not measurements of real instruments.
- Playing advice is general practice, not taken from one source.

## Example (2 bars and a last stroke, 126 bpm)
Chan-chiki over a shime-daiko, closed by the clappers.

```json
{
 "bpm": 126,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.25,
 "length_beats": 12,
 "tracks": [
  {"name": "kane", "instrument": "japanese_perc", "volume": 0.8, "notes": [
   {"bar":1,"pitch":"C2","start_beat":0,"duration_beats":0.5,"velocity":0.65},
   {"bar":1,"pitch":"C#2","start_beat":0.5,"duration_beats":0.25,"velocity":0.45},
   {"bar":1,"pitch":"D2","start_beat":0.75,"duration_beats":0.25,"velocity":0.5},
   {"bar":1,"pitch":"C2","start_beat":1,"duration_beats":0.5,"velocity":0.55},
   {"bar":1,"pitch":"C#2","start_beat":1.5,"duration_beats":0.25,"velocity":0.45},
   {"bar":1,"pitch":"D2","start_beat":1.75,"duration_beats":0.25,"velocity":0.5},
   {"bar":1,"pitch":"C2","start_beat":2,"duration_beats":0.5,"velocity":0.55},
   {"bar":1,"pitch":"C#2","start_beat":2.5,"duration_beats":0.25,"velocity":0.45},
   {"bar":1,"pitch":"D2","start_beat":2.75,"duration_beats":0.25,"velocity":0.5},
   {"bar":1,"pitch":"C2","start_beat":3,"duration_beats":0.5,"velocity":0.55},
   {"bar":1,"pitch":"C#2","start_beat":3.5,"duration_beats":0.25,"velocity":0.45},
   {"bar":1,"pitch":"D2","start_beat":3.75,"duration_beats":0.25,"velocity":0.5},
   {"bar":2,"pitch":"C2","start_beat":4,"duration_beats":0.5,"velocity":0.65},
   {"bar":2,"pitch":"C#2","start_beat":4.5,"duration_beats":0.25,"velocity":0.45},
   {"bar":2,"pitch":"D2","start_beat":4.75,"duration_beats":0.25,"velocity":0.5},
   {"bar":2,"pitch":"C2","start_beat":5,"duration_beats":0.5,"velocity":0.55},
   {"bar":2,"pitch":"C#2","start_beat":5.5,"duration_beats":0.25,"velocity":0.45},
   {"bar":2,"pitch":"D2","start_beat":5.75,"duration_beats":0.25,"velocity":0.5},
   {"bar":2,"pitch":"C2","start_beat":6,"duration_beats":0.5,"velocity":0.55},
   {"bar":2,"pitch":"C#2","start_beat":6.5,"duration_beats":0.25,"velocity":0.45},
   {"bar":2,"pitch":"D2","start_beat":6.75,"duration_beats":0.25,"velocity":0.5},
   {"bar":2,"pitch":"C2","start_beat":7,"duration_beats":0.5,"velocity":0.55},
   {"bar":2,"pitch":"C#2","start_beat":7.5,"duration_beats":0.25,"velocity":0.45},
   {"bar":2,"pitch":"D2","start_beat":7.75,"duration_beats":0.25,"velocity":0.5},
   {"bar":3,"pitch":"C2","start_beat":8,"duration_beats":1,"velocity":0.7},
   {"bar":3,"pitch":"F2","start_beat":10,"duration_beats":1,"velocity":0.8,"//":"hyoshigi closes"}
  ]},
  {"name": "shime", "instrument": "taiko", "volume": 0.75, "pan": 0.25, "notes": [
   {"bar":1,"pitch":"C3","start_beat":0,"duration_beats":0.5,"velocity":0.65},
   {"bar":1,"pitch":"C#3","start_beat":0.5,"duration_beats":0.5,"velocity":0.45},
   {"bar":1,"pitch":"C3","start_beat":1,"duration_beats":0.5,"velocity":0.45},
   {"bar":1,"pitch":"C#3","start_beat":1.5,"duration_beats":0.5,"velocity":0.45},
   {"bar":1,"pitch":"C3","start_beat":2,"duration_beats":0.5,"velocity":0.65},
   {"bar":1,"pitch":"C#3","start_beat":2.5,"duration_beats":0.5,"velocity":0.45},
   {"bar":1,"pitch":"C3","start_beat":3,"duration_beats":0.5,"velocity":0.45},
   {"bar":1,"pitch":"C#3","start_beat":3.5,"duration_beats":0.5,"velocity":0.45},
   {"bar":2,"pitch":"C3","start_beat":4,"duration_beats":0.5,"velocity":0.65},
   {"bar":2,"pitch":"C#3","start_beat":4.5,"duration_beats":0.5,"velocity":0.45},
   {"bar":2,"pitch":"C3","start_beat":5,"duration_beats":0.5,"velocity":0.45},
   {"bar":2,"pitch":"C#3","start_beat":5.5,"duration_beats":0.5,"velocity":0.45},
   {"bar":2,"pitch":"C3","start_beat":6,"duration_beats":0.5,"velocity":0.65},
   {"bar":2,"pitch":"C#3","start_beat":6.5,"duration_beats":0.5,"velocity":0.45},
   {"bar":2,"pitch":"C3","start_beat":7,"duration_beats":0.5,"velocity":0.45},
   {"bar":2,"pitch":"C#3","start_beat":7.5,"duration_beats":0.5,"velocity":0.45},
   {"bar":3,"pitch":"D#3","start_beat":8,"duration_beats":1,"velocity":0.75}
  ]}
 ]
}
```
