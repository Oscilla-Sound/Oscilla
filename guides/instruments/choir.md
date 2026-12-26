# choir — how to play the choir pad

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Range C3–C6, best D3–A5. A choir pad singing "aah": every note is sung by 8 slightly detuned singers spread across the stereo field in `model` (6 voices in `retro`, one pulse voice in `chip`).
There is no physical model yet (additive formant voices): the vowel is always "aah" (`vowel` works only on `voice`), and each chord swells in over about a third of a second.

**`choir` or `voice`?** `choir` is a background pad: long "aah" chords, a whole chord on one track. Use it for every choir colour. `voice` is an unfinished beta with unclear words: only when the user explicitly asked for singing, then with one track per part (`choir_soprano`, `choir_alto`, `choir_tenor`, `choir_bass`).

## Chords
- Write one note per chord with `"pitch": [...]`, bass to soprano, 3–4 notes.
- Keep the upper voices close (the common part-writing habit is no more than an octave between neighbours, bass free); usually don't let voices cross. Close spacing blends; wide gaps between a low bass and high sopranos sound unbalanced.
- Move each voice by step where you can, and usually change chords on strong beats.

## Phrase and breath
- Real singers need to breathe: end a phrase with a short gap or a rest every 2–4 bars, even in a pad (exception: a long pad can stagger breaths, so a soft held chord may run on).
- Connect chords inside a phrase with `"articulation": "legato"`. The soft attack means short plain chords (under about 0.25 s) barely speak; use the choir mostly for long values (exception: accented stabs, below).

## Dynamics
- Voices are louder high and softer low. For a crescendo, move the voices upward together with track `dynamics`, not downward.
- Shape swells with `dynamics` (`pp` → `f`); softer levels are also darker.
- Keep high, soft, long chords short: they are the hardest thing to sustain for real singers.

## Register
| Range | Sound | Use |
|---|---|---|
| C3–A3 | dark, male-sounding | bass and tenor notes, ominous colour |
| A3–E5 | warm, full | the body of the chord |
| F5–C6 | bright, intense | climaxes only |

## Techniques
| Effect | JSON |
|---|---|
| straight, still tone | `"vibrato": "none"` |
| warmer, wider vibrato at a climax | `"vibrato": "expressive"` |
| slide between chords | `"glide_beats": 0.5` (the choir can slide) |

## Partners
- With `string_section`: the choir sits above the brass and doubles or replaces the upper strings (D4–A5).
- Over `timpani` and brass for epic moments; under a solo `violin` or `oboe` for sacred ones (keep the choir `pp`–`mp` there).

## Avoid
- Fast notes, and plain (unaccented) stabs; accented or `marcato` stabs work (see below).
- Every voice high and loud for many bars.
- Chords wider than two octaves between bass and soprano.

## When the rules change
Measured in Oscilla (`renderMusicToFile`, reverb 0, humanize 0; level by RMS in 30 ms windows, since a chord of detuned singers beats and a 5 ms window flickers; "sustained" = the median level of a held chord).
- **Swell time.** A plain chord reaches −6 dB of its sustained level about 0.15 s after the written start and −1 dB at about 0.25 s; `accent` 0.10 / 0.15 s, `marcato` 0.07 / 0.12 s. (Against the 5 ms peak the plain chord needs about 0.35 s, as the old 1/3-second figure said.)
- **Short chords.** A plain 0.25 s chord peaks about 3 dB under the held level, a plain 0.125 s chord about 11 dB under; with `marcato` the 0.125 s chord is as loud as a held one. So below 0.25 s per chord, use `marcato` or `accent`, or don't use the choir.
- **Chord changes and tempo.** At each plain chord change the level dips about 11 dB (a new swell); with `legato` the dip is about 5.5 dB, measured the same from 60 to 160 bpm. Changing chords every beat therefore works with `legato` while the beat is 0.5 s or longer (up to 120 bpm); faster than that, change every 2 beats, or the chord spends most of its time swelling.
- **Rhythmic stabs (epic or game music).** Short `marcato` chords of 0.25 s or more on strong beats, under drums or brass, give a "hah!" hit. Keep them to accents of a phrase, not a running rhythm (general guidance).
- **Pad under a melody.** Close chords in A3–E5, `pp`–`mp`, `"vibrato": "none"` or default, `legato`, changes every 1–2 bars; keep the top voice below the melody (general guidance).
- **Chant-like vs cinematic.** Chant-like: unisons or open fifths and octaves, `"vibrato": "none"`, low register, little change in dynamics. Cinematic: the swell is the point; long `pp` → `f` dynamics while the voices climb, `"vibrato": "expressive"` only at the top (general guidance).
- **Other styles.** The vowel is "aah" in every style; `vowel` on a choir note is ignored without a warning. `retro` swells faster (−6 dB at 0.08 s, −1 dB at 0.18 s), `chip` at 0.10 / 0.16 s. `retro`/`chip` keep their own vibrato (`"none"` doesn't remove it); `pitch_bend` works in all styles.

## Sources
- Writing for the chorus (NewMusicBox): https://newmusicusa.org/nmbx/writing-for-the-chorus-text-dynamics-and-other-occupational-hazards/
- Wikipedia, Voice leading (avoid voice crossing): https://en.wikipedia.org/wiki/Voice_leading
- The stab, pad, chant-like, cinematic and staggered-breath advice is general guidance.

## Example (4 bars, 4/4, 60 bpm)
A D-minor phrase: close voicings, the voices climbing as the dynamics rise to `f`, and a cadence A → D major.

```json
{
 "bpm": 60,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.4,
 "length_beats": 17,
 "tracks": [
  {
   "name": "choir",
   "instrument": "choir",
   "volume": 0.75,
   "dynamics": [
    {
     "beat": 0,
     "level": "pp"
    },
    {
     "beat": 4,
     "level": "mp"
    },
    {
     "beat": 12,
     "level": "f"
    },
    {
     "beat": 16,
     "level": "mp"
    }
   ],
   "notes": [
    {
     "bar": 1,
     "pitch": [
      "D3",
      "A3",
      "F4",
      "A4"
     ],
     "start_beat": 0,
     "duration_beats": 4,
     "velocity": 0.6,
     "//": "close voicing, upper voices within an octave"
    },
    {
     "bar": 2,
     "pitch": [
      "D3",
      "Bb3",
      "F4",
      "Bb4"
     ],
     "start_beat": 4,
     "duration_beats": 4,
     "velocity": 0.65,
     "articulation": "legato"
    },
    {
     "bar": 3,
     "pitch": [
      "G3",
      "Bb3",
      "G4",
      "D5"
     ],
     "start_beat": 8,
     "duration_beats": 4,
     "velocity": 0.7,
     "articulation": "legato",
     "//": "crescendo: voices climb with the dynamics"
    },
    {
     "bar": 4,
     "pitch": [
      "A3",
      "E4",
      "A4",
      "C#5"
     ],
     "start_beat": 12,
     "duration_beats": 2,
     "velocity": 0.75,
     "articulation": "legato"
    },
    {
     "bar": 4,
     "pitch": [
      "D3",
      "A3",
      "F#4",
      "D5"
     ],
     "start_beat": 14,
     "duration_beats": 2,
     "velocity": 0.75,
     "articulation": "legato",
     "//": "bright major ending"
    }
   ]
  }
 ]
}
```
