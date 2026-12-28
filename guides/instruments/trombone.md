# trombone — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Range E2–F5, sings best G2–D4. Broad and powerful low brass with a slide: the only orchestral brass in Oscilla that can really glide.

## Phrase
- Loud low brass uses a lot of air: keep `f` phrases short and leave rests.
- Trombones shine as a section: write chords (a `pitch` array, or several tracks) and solid unisons more than busy solos.
- Slow to medium lines usually suit it; it is slower than trumpet or horn in fast passages (measured limits under *When the rules change*).
- Breathe between phrases: end the last note ½ beat early or rest.
- **How to write the breath (`model`).** Leave a gap of 0.1 s or more: there is no "breathe" mark. The engine lets the air fade before the gap and starts fresh after it, so don't draw that fade with `dynamics`. For long held chords, put the voices on two tracks that breathe at different places. `check_score` lists a line under `no_breath` when it plays more than 10 s without a gap.

## Changing notes
- On a real trombone the slide moves between most notes, so players lightly tongue even "slurred" notes. In Oscilla, `"articulation": "legato"` is that smooth tongued legato; use it for lines.
- Separate chords and hits: default or `marcato` for weight.
- `glide_beats` is a true slide glissando. Keep it within a tritone (six semitones): one slide sweep covers about that much.

## Long notes
- Default vibrato is light; `"none"` for a solemn, organ-like chord.
- Swell chords with `dynamics`: `p` → `f` brightens the brass.

## Register
| Range | Sound | Use |
|---|---|---|
| E2–F3 | dark, heavy, menacing | roots, low chords |
| F3–Bb4 | the trombone's showcase: singing to blazing | solos, top of the section |
| above Bb4 | strained, less secure | rare peaks |

## Techniques
| Technique | Use for | JSON |
|---|---|---|
| slide glissando | comic, jazzy or lazy slides | `"glide_beats": 0.5` on the second note, interval ≤ a tritone |
| scoop into a note | blues, swing | `"pitch_bend": [{"t":0,"cents":-200},{"t":0.25,"cents":0}]` |
| fall-off | end of a jazzy note | `"pitch_bend": [{"t":0,"cents":0},{"t":0.6,"cents":0},{"t":1,"cents":-300}]` |
| weighty chords | stabs, menace | `"articulation": "marcato"` |
| mutes | straight (edgy), cup (soft), harmon (wah-like) | `"addons": { "mute.cup": 1 }` |
| flutter-tongue | growl | `"articulation": "flutter"` |

Mutes sound stuffy on the lowest notes; use them from about the middle up.

## Partners
- Under horns and trumpets, a trombone chord adds weight; the bass line goes to the lowest trombone, a contrabass or bass.
- With timpani on the same downbeats for dramatic hits.

## Avoid
- Fast slurred runs (fast `staccato` figures are the exception, below).
- Glides wider than a tritone, or a glide on every note.
- Mutes on very low notes.

## When the rules change
- **Fast tempo (count in seconds).** Measured in `model` (5 ms RMS, time to −6 dB of the held level): the tone builds in 10–305 ms (E2–A2 at `p` slowest, Bb4 fastest); every note is started early by up to 0.45 s, so first notes mostly reach −6 dB 15–40 ms after the beat (soft ones in the middle up to about 65 ms) and slurred ones 15–20 ms. Tongued and slurred notes, soft ones too, are started early by their own build-up, so don't move wind notes ahead of the beat yourself.
  - Slurred lines: clear at ~0.15 s per note and longer (81 % at 0.15 s, 71 % at 0.1 s; share of each note on its new pitch, 16-note scale around D3–D4, velocity 0.7, re-measured 2026-12-28); keep them longer in the low register.
  - Tongued lines: ≥ ~0.25 s around F3 and higher, longer in the low register.
  - Anything faster (e.g. an eighth-note bass line above ~120 bpm): `staccato`, which held 60–90 % on pitch at 0.1–0.25 s per note even around A2.
- **Tongued notes in a line (`model`).** When a tongued (non-`legato`) note follows another, the tongue stops the earlier note 30 ms before the new one (never more than 20% of the note), and the new one starts with its tongue push: each note is clearly separated (measured: the 3 ms RMS at the boundary of a 0.15–0.25 s scale dips about −13 dB; the bore rings on a little after the lips stop; slurred runs dip 0–10 dB). For no gap use `legato`. A note left to ring under the next one (two parts on one track) is not stopped. Measured 2026-12-22.
- **`chip` and `retro`.** Notes speak within ~25 ms. `glide_beats` and `pitch_bend` still sweep smoothly (measured in both). `retro` has a small built-in vibrato that `"none"` cannot remove. Mutes are `model` only; `trill` and `flutter` play as normal notes.
- **Bass line.** Usually harmony under horns and trumpets; exception: in a band, brass section or game track without a bass instrument, the trombone can carry the bass line in E2–Bb3: quarter notes or `staccato` eighths by the tempo rule, roots on strong beats, `accent` on the downbeat (general guidance).
- **Jazz and big band.** The trombone is the one brass here that can do the real effects with `pitch_bend`: scoop (from about −100 to −200 cents into the note), fall (a drop of 300–700 cents in the note's last third), doit (the same upwards), plop (start 200–300 cents above and drop in quickly). A shake (fast lip trill to the next natural note) is closest to `"articulation": "trill"` (whole tone, `model`). Growl: `flutter`; plunger-like wah: `mute.harmon` or `mute.cup`. Longer glides than a tritone are a jazz/comic effect: they work, but usually not more than one per phrase.
- **Solo ballad.** Usually a section instrument; exception: a slow solo in F3–Bb4 at `p`–`mf`, `legato`, default vibrato, optionally `mute.cup` (general guidance).
- **Orchestral vs band.** In the orchestra the trombones rest for long stretches and enter for chords and climaxes; in a big band they play almost all the time as a section, so keep their parts mid-range and not too loud (general guidance).

## Sources
- https://timbreandorchestration.org/isfee/extreme-orchestration/brass/trombone
- https://timbreandorchestration.org/isfee/extreme-orchestration/brass/introduction
- Jazz brass effects (fall, doit, shake, scoop, plop): https://www.evanrogersmusic.com/blog-contents/big-band-arranging/articulation
- Speech times and slur/tongue settling: measured by rendering single notes and 16-note scale runs in Oscilla (`renderMusicToFile`, 5 ms RMS envelope, 30 ms autocorrelation pitch tracker), 2026-12-22.

## Example (4 bars, G minor, 92 bpm)
Marcato chords for three trombones, a held dominant chord, then a single line that slides up a fourth and ends on a long D3 that falls off.

```json
{
 "bpm": 92,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.3,
 "length_beats": 16,
 "tracks": [
  {
   "name": "trombones",
   "instrument": "trombone",
   "volume": 0.65,
   "dynamics": [
    {
     "beat": 0,
     "level": "f"
    },
    {
     "beat": 8,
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
      "G2",
      "D3",
      "Bb3"
     ],
     "start_beat": 0,
     "duration_beats": 1,
     "articulation": "marcato",
     "//": "low brass chord, three players"
    },
    {
     "bar": 1,
     "pitch": [
      "G2",
      "D3",
      "Bb3"
     ],
     "start_beat": 2,
     "duration_beats": 1,
     "articulation": "marcato"
    },
    {
     "bar": 2,
     "pitch": [
      "Eb2",
      "Bb2",
      "G3"
     ],
     "start_beat": 4,
     "duration_beats": 1.5,
     "articulation": "marcato"
    },
    {
     "bar": 2,
     "pitch": [
      "D2",
      "A2",
      "F#3"
     ],
     "start_beat": 6,
     "duration_beats": 2
    },
    {
     "bar": 3,
     "pitch": "D3",
     "start_beat": 8,
     "duration_beats": 1.5
    },
    {
     "bar": 3,
     "pitch": "G3",
     "start_beat": 9.5,
     "duration_beats": 1.5,
     "glide_beats": 0.75,
     "//": "slide up a fourth: within a tritone"
    },
    {
     "bar": 3,
     "pitch": "F3",
     "start_beat": 11,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 4,
     "pitch": "D3",
     "start_beat": 12,
     "duration_beats": 3,
     "pitch_bend": [
      {
       "t": 0,
       "cents": 0
      },
      {
       "t": 0.6,
       "cents": 0
      },
      {
       "t": 1,
       "cents": -300
      }
     ],
     "//": "fall off the end"
    }
   ]
  }
 ]
}
```
