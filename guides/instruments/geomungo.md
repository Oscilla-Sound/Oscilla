# geomungo — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Geomungo (거문고): 6 thick silk strings struck with a bamboo stick (suldae, 술대). Range Eb2–Ab4, best Eb2–Eb4.
Open strings: Eb3 (munhyeon 문현) and Bb2 (gwaehacheong 괘하청, muhyeon 무현). The melody is fretted on yuhyeon (유현) and daehyeon (대현).

## Character
- Lower, darker and more percussive than the gayageum. A down-stroke also knocks the stick on the leather pad (daemo, 대모); the knock is part of the sound, not a fault.
- Velocity is the stroke: soft = dark, almost no knock; hard = bright with a big knock.

## Phrase
- Few notes, each one weighed. Let long notes ring and shape them with nonghyeon; fill between them with light strokes.
- Return to the open strings (Eb3, Bb2) at phrase ends and on strong beats: they anchor the mode.
- One stick technique change per bar is usually enough. Don't knock (marcato) every note; exception: a deliberate percussive ostinato (see below).

## Right hand (suldae)
| Technique | Use for | JSON |
|---|---|---|
| sojeom (소점), normal stroke | most notes | nothing; moderate `velocity` (0.5–0.7) |
| daejeom (대점), big stroke | accents, cadences, the strongest beat | `"articulation": "marcato"` |
| tteul (뜰), up-pluck | repeated notes, weak notes; no knock | `"addons": { "geomungo.stroke": 1 }` (0.5 = glancing) |
| sweep | one stroke across several strings, e.g. an opening | `"pitch": ["Bb2", "Eb3", "Bb3"], "addons": { "geomungo.sweep": 0.4 }` (1 = fast, 0 = slow) |
| jachul (자출), no stick | a small soft note after a struck one | `"addons": { "geomungo.jachul": 0.5 }` (not with stroke / sweep) |

## Left hand
| Technique | Use for | JSON |
|---|---|---|
| nonghyeon (농현) | long notes; on by default, upward only | `"addons": { "korean.nonghyeon": 0.7 }` deeper, `"vibrato": "none"` off |
| chuseong (추성) | rising into a stronger note | `"pitch_bend": [{"t":0,"cents":0},{"t":0.35,"cents":0},{"t":0.6,"cents":200},{"t":1,"cents":200}]`, `"vibrato": "none"` |
| toeseong (퇴성) | a fall at the phrase end | lower note with `"pitch_bend": [{"t":0,"cents":200},{"t":0.3,"cents":200},{"t":0.55,"cents":0}]` |
| slide | joining notes without a new stroke | `"glide_beats": 0.5`, `"articulation": "legato"` |

Bends are smooth up to 400 cents; wider ones step over the frets. In jeongak (slow court style) nonghyeon belongs on the last beat of a note two or more beats long; in sanjo it colours the whole note, so a deeper `korean.nonghyeon` fits sanjo (see below for how to write the jeongak version).

## Register and partners
| Range | Sound | Use |
|---|---|---|
| Eb2–Bb2 | deep, booming | bass notes, sweeps |
| Bb2–Eb4 | dark, singing | main melody |
| above Eb4 | thinner | short peaks only |

- Under a gayageum or taepyeongso it works as a bass line; keep it mostly on downbeats.
- With janggu, put daejeom on the cycle's strong beats.

## Avoid
- Fast runs, usually: the geomungo is a slow, weighty voice. Exception: the fast closing sections of sanjo and fusion riffs, kept short and low.
- `marcato` on many notes in a row; it turns into hammering.
- Long lines high above Eb4.

## When the rules change
Measured in Oscilla (`renderMusicToFile`, reverb 0, humanize 0, one note; pitch by autocorrelation in 40 ms frames, level by RMS).
- **Fast tempo: think in seconds.** Default nonghyeon is skipped on notes shorter than 0.5 s (engine). Measured on Eb3: no sway up to 0.5 s, the first rise peaks about 0.57 s after the stroke (~40 cents), one sway takes 0.45 s. At 132 bpm counted in eighths (0.45 s) a single eighth never sways; give shaped notes 0.8 s or more.
- `korean.nonghyeon` written on a note ignores the cutoff, but still starts 0.35 s after the stroke. `staccato`, `choke` and `tremolo` turn it off (engine).
- **Speaks at once, dies fast.** A down-stroke reaches its peak within about 2 ms; it falls 20 dB in 0.45 s on Eb3 and 0.54 s on Bb2. Fast notes are clear but dry, so a fast figure reads as percussion rather than melody.
- **Jeongak nonghyeon on the last beat.** The default sways from 0.35 s on, i.e. over the whole note (the sanjo way). For jeongak, give the note a score `vibrato` whose `delay_sec` reaches its last beat, e.g. a 1.5 s note: `{ "depth_cents": 12, "rate_hz": 2.2, "delay_sec": 1 }` (played upward at 2 × depth; checked: flat until the delay, then a ~25-cent rise). The modelled string is about 30 dB down after 0.8–0.9 s, so on longer notes the late sway is barely heard: re-strike the pitch softly on the last beat (`geomungo.stroke` 1) and let that note carry the nonghyeon. Keep depths low; jeongak nonghyeon is restrained.
- **Ostinato or bass in fusion and game music.** A repeating low figure on the open strings (Bb2, Eb3) with `tteul` on the weak notes and `marcato` only on the first beat of the loop; daejeom on every note still turns into hammering (general guidance).
- **Other styles.** In `retro` and `chip` there is no knock, sweep, tteul or jachul (the `geomungo.*` add-ons do nothing; the render warns that they had no effect) and no default nonghyeon (in `retro` measured 0 cents); a score `vibrato` is played around the note (`retro`: ±20 cents measured), not upward. Use velocity and `pitch_bend` instead.

## Sources
- Encyclopedia of Korean Culture, 거문고: https://encykorea.aks.ac.kr/Article/E0001820
- Wikipedia, Geomungo: https://en.wikipedia.org/wiki/Geomungo
- Encyclopedia of Korean Culture, 농현 (jeongak nonghyeon restrained, folk music wider): https://encykorea.aks.ac.kr/Article/E0013201
- The ostinato advice, the fast-section exception and the jeongak depth values are general guidance.

## Example (3 bars, 12/8, 132 bpm in eighths)
A slow sweep across the open strings, a tteul and a plain stroke, a long C4 with deep nonghyeon, a jachul, a toeseong fall Bb3 → Ab3, and a daejeom on the open Eb3 to close.

```json
{
 "bpm": 132,
 "time_signature": "12/8",
 "style": "model",
 "reverb": 0.3,
 "length_beats": 36,
 "tracks": [
  {
   "name": "geomungo",
   "instrument": "geomungo",
   "volume": 0.85,
   "notes": [
    {
     "bar": 1,
     "pitch": [
      "Bb2",
      "Eb3",
      "Bb3"
     ],
     "start_beat": 0,
     "duration_beats": 6,
     "velocity": 0.75,
     "addons": {
      "geomungo.sweep": 0.4
     },
     "//": "opening: one stroke across the strings, knock at the end"
    },
    {
     "bar": 1,
     "pitch": "Ab3",
     "start_beat": 6,
     "duration_beats": 3,
     "velocity": 0.55,
     "addons": {
      "geomungo.stroke": 1
     },
     "//": "tteul: light up-pluck, no knock"
    },
    {
     "bar": 1,
     "pitch": "Bb3",
     "start_beat": 9,
     "duration_beats": 3,
     "velocity": 0.65
    },
    {
     "bar": 2,
     "pitch": "C4",
     "start_beat": 12,
     "duration_beats": 6,
     "velocity": 0.7,
     "addons": {
      "korean.nonghyeon": 0.7
     },
     "//": "long note: deeper nonghyeon"
    },
    {
     "bar": 2,
     "pitch": "Bb3",
     "start_beat": 18,
     "duration_beats": 3,
     "velocity": 0.5,
     "addons": {
      "geomungo.jachul": 0.5
     },
     "//": "jachul: left-hand pluck, soft"
    },
    {
     "bar": 2,
     "pitch": "Ab3",
     "start_beat": 21,
     "duration_beats": 3,
     "velocity": 0.6
    },
    {
     "bar": 3,
     "pitch": "Ab3",
     "start_beat": 24,
     "duration_beats": 6,
     "velocity": 0.7,
     "vibrato": "none",
     "pitch_bend": [
      {
       "t": 0,
       "cents": 200
      },
      {
       "t": 0.3,
       "cents": 200
      },
      {
       "t": 0.55,
       "cents": 0
      }
     ],
     "//": "toeseong: pressed to Bb3, let go to Ab3"
    },
    {
     "bar": 3,
     "pitch": "Eb3",
     "start_beat": 30,
     "duration_beats": 6,
     "velocity": 0.85,
     "articulation": "marcato",
     "//": "daejeom on the open munhyeon closes the phrase"
    }
   ]
  }
 ]
}
```
