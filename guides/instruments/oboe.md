# oboe — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Range Bb3–G6, sings best D4–D6. A double reed: nasal, focused, with vibrato. It speaks clearly at any level but does not get much louder in a full tutti.

## Phrase
- The oboe uses very little air, so it can play long lines on one breath, but the player must also let stale air out. Write phrases of 2–4 bars, then a clear gap: end the last note ½ beat early or add a rest.
- Usually don't chain long phrases back to back; give it a bar of rest now and then.
- Its tone switches on and off more than it fades: usually start phrases at `p` or `mp`, not `ppp`. Exception: in the middle register (about F4–C6) a `pp` entry under a quiet texture is possible for a real player; keep it short.
- **How to write the breath (`model`).** Leave a gap of 0.1 s or more: there is no "breathe" mark. The engine lets the air fade before the gap and starts fresh after it, so don't draw that fade with `dynamics`. `check_score` lists a line under `no_breath` when it plays more than 20 s without a gap.

## Changing notes
- Steps and small leaps inside a phrase: `"articulation": "legato"`.
- Phrase starts and repeated notes: default (tongued). The oboe's `staccato` is crisp and pointed: good for playful or pastoral figures.
- Big leaps down into the lowest notes or up into the top are hard to slur; tongue them instead.
- Never use `glide_beats` or `pitch_bend` on the oboe: the engine has no continuous slide for it and rounds bends to semitones.

## Long notes
- The default vibrato suits singing notes. `"expressive"` on the climax or the last long note; `"none"` for a still, plain colour.
- Small dynamic swells usually work best: `mp` → `mf` → `p` across a phrase. Big dramatic jumps don't project.

## Register
| Range | Sound | Use |
|---|---|---|
| Bb3–C#4 | coarse, hard to keep soft | short, firm notes; avoid soft held notes |
| D4–D6 | the reedy, singing oboe colour | melodies, solos |
| above D6 | thinner, pure, pinched near the top | brief peaks only |

## Techniques
| Technique | Use for | JSON |
|---|---|---|
| slur | singing lines | `"articulation": "legato"` |
| tongued staccato | light, rustic figures | `"articulation": "staccato"` |
| trill | ornament on a held note | `"articulation": "trill"` (whole tone above) |
| flutter-tongue | a rough, effect note | `"articulation": "flutter"` |
| swell on one note | messa di voce | track `dynamics`: `pp` at the start, `mf` in the middle, `pp` at the end |

## Partners
- Over soft strings or a quiet pad it is clearly heard; keep the accompaniment below the oboe's register.
- Blends well with flute. An oboe and clarinet in unison can sound harsh: give them different notes.

## Avoid
- Soft, held notes on the lowest four notes.
- Very long phrases without gaps.
- Counting on `ff` to cut through a loud full orchestra.

## When the rules change
- **Fast tempo (count in seconds).** Measured in `model` (5 ms RMS, time to −6 dB of the held level): the oboe is the quickest-speaking of the physical winds after the clarinet. Its tone builds in 15–50 ms, and tongued notes mostly reach −6 dB 10–35 ms after the beat, slurred ones 10–30 ms. Tongued and slurred notes, soft ones too, are started early by their own build-up, so don't move wind notes ahead of the beat yourself.
  - Slurred and tongued runs both stayed clear down to 0.1 s per note (sixteenths at 150 bpm in x/4; slurred 81 %, tongued 97 % of each note on its new pitch), so fast pastoral figures are fine.
  - Below that, or soft and low (D4 at velocity ~0.4), notes shorter than ~0.1 s lose 2.5–4.5 dB: use `staccato` with a bit more velocity.
  - `accent` and `marcato` speak on the beat (−6 dB within 5–40 ms; only the top G6 is 40–80 ms with any articulation). They are a breath swell at the start: noticeable at `p`–`mf`, close to normal at `f`–`ff`, where velocity and `dynamics` carry the weight.
- **Tongued notes in a line (`model`).** When a tongued (non-`legato`) note follows another, the tongue stops the earlier note 20 ms before the new one (never more than 20% of the note), and the new one starts with its tongue push: each note is clearly separated (measured: the 3 ms RMS at the boundary of a 0.15–0.25 s scale dips about −31 dB: the tongue on the reed stops it at once; slurred runs dip 0–10 dB). For no gap use `legato`. A note left to ring under the next one (two parts on one track) is not stopped. Measured 2026-12-22.
- **`chip` and `retro`.** Notes speak within ~15 ms, so there is no speed limit from the voice. Both have a built-in vibrato (`retro` 5.5 Hz) that `"none"` cannot remove, so a "still" oboe needs `model`. `trill` and `flutter` play as normal notes; the phrase and breath advice is only musical there.
- **Inner voice or drone.** Usually a solo melody; exception: a held oboe note or slow pedal under a flute or violin line works as a reedy colour. Keep it in D4–A5 at `p`–`mp`, `vibrato: "none"`, and give it breaks (general guidance).
- **Lowest notes loud.** Bb3–C#4 are usually avoided when soft; exception: short, firm, `accent` notes there for a rustic or grotesque, bassoon-like bite (general guidance).
- **Folk and outdoor styles.** Shorter phrases, more tongued and `staccato` notes, and less vibrato than the singing classical solo. For a piercing shawm sound with real bends, use `taepyeongso` instead (it slides up to a whole tone).

## Sources
- https://timbreandorchestration.org/isfee/extreme-orchestration/woodwinds/oboe-family
- https://orchestrationonline.com/oboe-phrasing/
- Speech times and slur/tongue settling: measured by rendering single notes and 16-note scale runs in Oscilla (`renderMusicToFile`, 5 ms RMS envelope, 30 ms autocorrelation pitch tracker), 2026-12-22.

## Example (4 bars, E minor, 72 bpm)
A slurred phrase that breathes half a beat early, then two tongued staccato E5s, a rise to G5 and a long E5 with expressive vibrato over a soft string chord per bar.

```json
{
 "bpm": 72,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.3,
 "length_beats": 16,
 "tracks": [
  {
   "name": "oboe",
   "instrument": "oboe",
   "volume": 0.8,
   "dynamics": [
    {
     "beat": 0,
     "level": "mp"
    },
    {
     "beat": 10,
     "level": "mf"
    },
    {
     "beat": 12,
     "level": "mp"
    },
    {
     "beat": 16,
     "level": "p"
    }
   ],
   "notes": [
    {
     "bar": 1,
     "pitch": "B4",
     "start_beat": 0,
     "duration_beats": 1.5
    },
    {
     "bar": 1,
     "pitch": "C5",
     "start_beat": 1.5,
     "duration_beats": 0.5,
     "articulation": "legato"
    },
    {
     "bar": 1,
     "pitch": "B4",
     "start_beat": 2,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 1,
     "pitch": "A4",
     "start_beat": 3,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 2,
     "pitch": "G4",
     "start_beat": 4,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 2,
     "pitch": "F#4",
     "start_beat": 5,
     "duration_beats": 2.5,
     "articulation": "legato",
     "//": "phrase end: 0.5 beat short = breath"
    },
    {
     "bar": 3,
     "pitch": "E5",
     "start_beat": 8,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "//": "tongued staccato: crisp on the oboe"
    },
    {
     "bar": 3,
     "pitch": "E5",
     "start_beat": 8.5,
     "duration_beats": 0.5,
     "articulation": "staccato"
    },
    {
     "bar": 3,
     "pitch": "F#5",
     "start_beat": 9,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 3,
     "pitch": "G5",
     "start_beat": 10,
     "duration_beats": 2,
     "articulation": "legato",
     "//": "peak inside the staff, not above it"
    },
    {
     "bar": 4,
     "pitch": "F#5",
     "start_beat": 12,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 4,
     "pitch": "E5",
     "start_beat": 13,
     "duration_beats": 3,
     "articulation": "legato",
     "vibrato": "expressive"
    }
   ]
  },
  {
   "name": "strings",
   "instrument": "string_section",
   "volume": 0.45,
   "notes": [
    {
     "bar": 1,
     "pitch": [
      "E3",
      "G3",
      "B3"
     ],
     "start_beat": 0,
     "duration_beats": 4
    },
    {
     "bar": 2,
     "pitch": [
      "D3",
      "F#3",
      "A3"
     ],
     "start_beat": 4,
     "duration_beats": 4
    },
    {
     "bar": 3,
     "pitch": [
      "C3",
      "E3",
      "G3"
     ],
     "start_beat": 8,
     "duration_beats": 4
    },
    {
     "bar": 4,
     "pitch": [
      "E3",
      "G3",
      "B3"
     ],
     "start_beat": 12,
     "duration_beats": 4
    }
   ]
  }
 ]
}
```
