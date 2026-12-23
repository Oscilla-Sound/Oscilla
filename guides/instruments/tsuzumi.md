# tsuzumi — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Tsuzumi (鼓): the two hourglass hand drums of noh and kabuki. Notes are strokes, not pitches: no transpose, glide or bend.
- Kotsuzumi 小鼓: on the shoulder, struck with the fingers; the other hand works the cords, so the pitch moves while it rings.
- Otsuzumi 大鼓: dried, very tight heads struck with hard finger caps: a dry, high crack.

## Strokes
| Stroke | Note | Use |
|---|---|---|
| pon | `C3` | low, dull thump with the slap of the fingers; the cords are gripped at the stroke and let go, so the pitch falls: the drum's signature |
| pu | `C#3` | soft and low, one finger, no slide |
| ta | `D3` | cords tight: high and strong |
| chi | `D#3` | high and light, before a pon |
| chon (otsuzumi) | `F3` | hard, dry crack |
| tsu (otsuzumi) | `F#3` | light answer |
| deeper or no slide | `"addons": { "tsuzumi.squeeze": 1 }` (0 = none, pon by itself = 0.5) | expressive pon; works on every kotsuzumi stroke |
| upward slide | `"addons": { "tsuzumi.rise": 0.6 }`, not together with `tsuzumi.squeeze` | a playful, comic effect; **not** the traditional pon, so keep it out of serious Japanese scenes |

`accent` / `marcato` = harder, `staccato` / `choke` = damped, `tremolo` = repeated strokes, 9 a second (rare on this drum).

## Phrase
- Space is the music: one or two strokes a bar, and silence around them. Leave about half a second after a pon, so its fall is heard.
- Let the two drums answer: otsuzumi chon on the strong place, kotsuzumi pon after it.
- Light `D#3` strokes lead into a `C3`.
- The tension comes from uneven waiting: place a stroke slightly later than expected instead of adding strokes.

## Partners
- Flute or voice with long notes, koto in slow tempo, a single odaiko tsu (`D1`) far behind.
- Break in a taiko piece: stop the big drums and leave the tsuzumi alone for two bars.

## Avoid
- Steady eighth notes: it stops sounding like a tsuzumi.
- Pon under loud drums or brass; its slide is masked.

## When the rules change
Measured on the `model` voice itself (no reverb, no humanize, one stroke at velocity 0.7 unless noted). "Ring" = time until the level (50 ms RMS) stays 20 / 40 dB below its peak; "rise" = how far a repeated stroke stands above the tail of the one before (about 10 dB or more = separate, 5 dB or less = a blur; rule of thumb).
- **The fall.** Pon at velocity 0.75: about 350 Hz at the stroke, 310 Hz at 40 ms (−5 dB), 273 Hz at 80 ms (−10 dB), then steady near 260 Hz (middle C). `tsuzumi.squeeze` 1 starts near 430 Hz; 0 starts near 300 Hz and only relaxes. `tsuzumi.rise` 0.6 climbs from about 310 to 354 Hz by 80 ms.
- **Ring.** Pon 0.17 / 0.45 s, pu 0.20 / 0.44 s, ta 0.08 / 0.17 s, chi 0.06 / 0.13 s, chon and tsu 0.05 / 0.09 s.
- **Speed.** At four a second a pon rises 26 dB above the last one, at eight a second 18 dB. Ta and chon stay separate at any musical speed (20 dB or more at eight a second).
- **Small room, much air.** The strokes are short, so reverb does a lot: 0.3–0.4 in the score suits a stage scene.
- **`retro` / `chip`.** Sines and a click (pon keeps its falling pitch) / NES drum sounds; `tsuzumi.squeeze` and `tsuzumi.rise` do nothing there.

## Sources
- Suzuki, Yamaguchi & Izumi 2009, Acoust. Sci. Tech. 30(5) 348: stiffness of treated cowhide (used for both drums; for the kotsuzumi's horsehide this is an assumption).
- Head materials (otsuzumi cowhide, kotsuzumi horsehide) from the project's research notes. Ring times, slap, wood level and the depth of the fall are estimates.
- The falling pon (cords loosened while striking) and its pitch near middle C: Theatre Nohgaku, https://theatrenohgaku.wordpress.com/2012/09/01/the-look-of-the-feel-pt-iv/
- Stroke names and phrasing are general practice, simplified; schools name and play them differently.

## Example (2 bars and a last pon, 72 bpm)
Otsuzumi calls, kotsuzumi answers.

```json
{
 "bpm": 72,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.35,
 "length_beats": 12,
 "tracks": [
  {"name": "tsuzumi", "instrument": "tsuzumi", "volume": 0.9, "notes": [
   {"bar":1,"pitch":"F3","start_beat":0,"duration_beats":1,"velocity":0.8,"//":"otsuzumi: chon"},
   {"bar":1,"pitch":"C3","start_beat":1.5,"duration_beats":1.5,"velocity":0.65,"//":"kotsuzumi: pon"},
   {"bar":1,"pitch":"F#3","start_beat":3,"duration_beats":0.5,"velocity":0.55},
   {"bar":2,"pitch":"F3","start_beat":4,"duration_beats":1,"velocity":0.8},
   {"bar":2,"pitch":"D#3","start_beat":5.5,"duration_beats":0.5,"velocity":0.55,"//":"chi, chi, then pon"},
   {"bar":2,"pitch":"D#3","start_beat":6,"duration_beats":0.5,"velocity":0.6},
   {"bar":2,"pitch":"C3","start_beat":7,"duration_beats":1,"velocity":0.7,"addons":{"tsuzumi.squeeze":1}},
   {"bar":3,"pitch":"C3","start_beat":9,"duration_beats":2,"velocity":0.6}
  ]}
 ]
}
```
