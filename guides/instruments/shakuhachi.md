# shakuhachi — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Shakuhachi (尺八): Japanese end-blown bamboo flute in D with five finger holes. Range D4–F6, best D4–A5. One note at a time.

## Scale
- Open notes D F G A C are full and bright. The notes between them (Eb E F# G# Bb B C#) are half-holed and blown with the chin down (meri): dimmer, Eb most of all. Use them on purpose, as shadows leaning on an open note (Eb → D, Bb → A).
- D F G A C sounds folk-like; D Eb G A Bb sounds dark and Japanese.

## Phrase
- One breath = one phrase, 4–8 seconds, then a real rest. Silence belongs to the melody.
- Long notes first: let a note begin still, open into yuri, and fade.
- Connect the notes of one breath with `"articulation": "legato"`. Play one or two ornaments per phrase, on long notes.
- **How to write the breath (`model`).** Leave a gap of 0.1 s or more: there is no "breathe" mark. The engine lets the air fade before the gap and starts fresh after it, so don't draw that fade with `dynamics`. `check_score` lists a line under `no_breath` when it plays more than 10 s without a gap.

## Techniques
| Technique | Use for | JSON |
|---|---|---|
| yuri | vibrato with the head; on by default (0.5) | `"addons": { "shaku.yuri": 1 }` deeper, `0` still |
| meri | sinking, dark, softer note | `"addons": { "shaku.meri": 0.5 }` (0.5 = a semitone below the written note, 1 = a whole tone) |
| kari | slightly sharp, bright, open | `"addons": { "shaku.kari": 1 }` (about 40 cents up) |
| nayashi | rising into a long note from below | `"addons": { "shaku.nayashi": 1 }` (1 = from a whole tone below) |
| suri | slide from the note before | `"glide_beats": 0.4` |
| fall | letting the end of a note sink | `"pitch_bend": [{"t":0,"cents":0},{"t":0.6,"cents":0},{"t":1,"cents":-200}]` |
| muraiki | an explosive breath, once in a piece | `"addons": { "shaku.muraiki": 1 }` with velocity 0.8 or more |
| komibuki | breath pulses on a long note | `"addons": { "shaku.komibuki": 1 }` |
| korokoro | bubbling trill of colour | `"addons": { "shaku.korokoro": 1 }` |
| atari | repeated notes, started by a finger | `"addons": { "shaku.atari": 1 }` |
| tamane | flutter | `"articulation": "flutter"` |

meri and kari exclude each other; so do muraiki and komibuki. With komibuki, korokoro or meri, `"shaku.yuri": 0` keeps the effect clear.

## Avoid
- Fast flute-like runs and many leaps: the instrument speaks through single notes.
- An ornament on every note, or muraiki more than once or twice.
- The vibrato presets: `"normal"` is only 16 cents deep, narrower than the default yuri. Use `shaku.yuri`; `"none"` works.

## When the rules change
Measured in `model` on single notes and pairs (no reverb), 2026-12-23.
- **Short notes.** A breathed note reaches −6 dB of its level 5–35 ms after the beat, a legato note about 10–20 ms. Tongued and slurred notes, soft ones too, are started early by their own build-up, so don't move wind notes ahead of the beat yourself.
- **Short ornaments.** Yuri waits 0.35 s, then swings about 3 times a second and reaches 4.6 after about 1.5 s, so notes under 0.8 s stay still. Default depth is about −45 / +33 cents (weight 1: about −80 / +65). Nayashi takes up to 0.45 s: use it on notes of 1 s or more.
- **Dynamics.** From velocity 0.3 to 1, A4 gets brighter (spectral centre 550 → 730 Hz). For a whisper use low velocity, not a low note.
- **High notes.** From D5 up head movements are smaller (at most about 120 cents down, 60 from D6 up); wider bends are played with the fingers and lose the dark colour.
- **korokoro on D4 or D5** is a wide yodel up to about F, because no hole is open there to roll on. Prefer G4, A4, C5, G5 and A5.
- **`retro` and `chip`** ignore the `shaku.*` add-ons.

## Sources
- Length, open notes, range and strong 2nd and 3rd harmonics: Wikipedia, "Shakuhachi". Effect of the face at the blowing edge: J. Wolfe, UNSW, "Some shakuhachi acoustics". Chu-meri and o-meri: WSF 2018 term list.
- Phrasing advice is general guidance, not taken from one external source. Depths and rates are Oscilla's design values.
- Oscilla `examples/techniques/shakuhachi.json`.

## Example (3 bars and a half, 4/4, 66 bpm)
```json
{
 "bpm": 66,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.35,
 "length_beats": 14,
 "tracks": [
  {
   "name": "shakuhachi",
   "instrument": "shakuhachi",
   "notes": [
    {"pitch": "A4", "start_beat": 0, "duration_beats": 3, "velocity": 0.65, "addons": {"shaku.nayashi": 1}},
    {"pitch": "C5", "start_beat": 3, "duration_beats": 1, "velocity": 0.68, "articulation": "legato"},
    {"pitch": "D5", "start_beat": 4, "duration_beats": 2.5, "velocity": 0.72, "articulation": "legato"},
    {"pitch": "C5", "start_beat": 7, "duration_beats": 0.5, "velocity": 0.65},
    {"pitch": "A4", "start_beat": 7.5, "duration_beats": 1, "velocity": 0.64, "articulation": "legato"},
    {"pitch": "G4", "start_beat": 8.5, "duration_beats": 1, "velocity": 0.62, "articulation": "legato"},
    {"pitch": "Eb4", "start_beat": 9.5, "duration_beats": 1, "velocity": 0.6, "articulation": "legato"},
    {"pitch": "D4", "start_beat": 10.5, "duration_beats": 3, "velocity": 0.66, "articulation": "legato"}
   ]
  }
 ]
}
```
