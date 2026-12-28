# clarinet — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Range D3–A#6 (sounding pitch), sings best D3–F#6. A single reed in a cylindrical bore: hollow and woody in the low notes, and in classical style played with no vibrato.

## Phrase
- Write 2–4 bars as one breath, slurred with `"articulation": "legato"`. Breathe between phrases: end the last note ½ beat early or rest.
- The clarinet has the widest soft-to-loud range of the woodwinds. It can start from almost nothing: begin a note at `ppp` in track `dynamics` and swell (niente crescendo).
- `fp` and `sfz`-like shapes work well: a loud start and a quick drop with two dynamics points close together.
- **How to write the breath (`model`).** Leave a gap of 0.1 s or more: there is no "breathe" mark. The engine lets the air fade before the gap and starts fresh after it, so don't draw that fade with `dynamics`. `check_score` lists a line under `no_breath` when it plays more than 16 s without a gap.

## Changing notes
- Steps, arpeggios and wide leaps all slur easily: `legato`.
- Phrase starts and repeated notes: default (tongued). Clarinet tonguing is softer than the oboe's, so `staccato` sounds round, not pointed; use `accent` for a firmer start (at `f`–`ff` it adds little, see *When the rules change*).
- Never use `glide_beats` or `pitch_bend`: the engine has no continuous slide for the clarinet and rounds bends to semitones.

## Long notes
- Plain, straight tone is the classical clarinet's style: usually no vibrato. Exception: jazz and folk styles (below).
- Shape held notes with `dynamics` instead: soft → swell → soft.

## Register (sounding pitch, B♭ clarinet)
| Range | Name | Sound | Use |
|---|---|---|---|
| D3–D#4 | chalumeau | dark, rich, hollow | moody melodies, quiet inner parts |
| E4–G#4 | throat tones | paler, weaker | usually pass through them; exception: a soft, veiled colour on purpose |
| A4–A#5 | clarion | bright, clear, carries over brass at `f` | main melody |
| above A#5 | altissimo | harder; shrill near the top | brief peaks |

## Techniques
| Technique | Use for | JSON |
|---|---|---|
| from nothing | a note that appears out of silence | track `dynamics`: `ppp` at the note start, `mf` later |
| slurred arpeggio | sweeping runs up and down | `"articulation": "legato"` on every note after the first |
| trill | ornament | `"articulation": "trill"` |
| flutter-tongue | rare effect | `"articulation": "flutter"` |

## Partners
- Good inner voice under a flute or violin melody; low chalumeau notes can carry a quiet bass line.
- Avoid unisons with the oboe; doubling a flute an octave lower works well.

## Avoid
- Vibrato in classical or orchestral writing.
- Long melodies sitting on the throat tones.
- Every note at the same dynamic: use the clarinet's soft end.

## When the rules change
- **Fast tempo (count in seconds).** Measured in `model` (5 ms RMS, time to −6 dB of the held level): the clarinet is the quickest of the physical winds. Its tone builds in 10–75 ms, tongued notes reach −6 dB 10–45 ms after the beat, slurred ones 10–15 ms, and even 50 ms notes reach full level. Tongued and slurred notes, soft ones too, are started early by their own build-up, so don't move wind notes ahead of the beat yourself.
  - Slurred and tongued runs stayed clear down to 0.1 s per note (sixteenths at 150 bpm in x/4; slurred 78 %, tongued 96 % of each note on its new pitch). For faster slurred runs keep the line stepwise or arpeggiated and let another instrument carry the beat.
- **Tongued notes in a line (`model`).** When a tongued (non-`legato`) note follows another, the tongue stops the earlier note 20 ms before the new one (never more than 20% of the note), and the new one starts with its tongue push: each note is clearly separated (measured: the 3 ms RMS at the boundary of a 0.15–0.25 s scale dips about −32 dB: the tongue on the reed stops it at once; slurred runs dip 0–10 dB). For no gap use `legato`. A note left to ring under the next one (two parts on one track) is not stopped. Measured 2026-12-22.
- **`accent` and `marcato` (model).** Both speak on the beat across the range (−6 dB within 5–40 ms, like tongued notes; C6 up to 75 ms, and the throat B♭4 is 40–100 ms with any articulation). In `model` they are a breath swell at the start: at `p`–`mf` the onset rises about 1–4 dB over the held level, but at `f`–`ff` the reed is already blown as hard as it plays, so accents sound almost like normal notes. For weight on loud notes use velocity and `dynamics` (`fp` shape).
- **`chip` and `retro`.** Notes speak within ~15 ms. Neither has built-in vibrato. The niente swell (from `ppp`) works only as a level change there, and in `chip` the volume moves in 16 steps, so it sounds stepped. `trill` and `flutter` play as normal notes.
- **Jazz, swing and klezmer.** Vibrato is part of the style: use `"normal"` or `"expressive"` (in `model` the reed plays it). Their smears, bends and glissandos (e.g. the long rising glissando opening) can't be played here: write a fast slurred chromatic or scale run into the target note instead.
- **Bass or accompaniment.** Usually melody or inner voice; exception: in a small wind group the chalumeau (D3–A3) can carry a soft bass line or arpeggio accompaniment, tongued and `p` (general guidance).
- **Duo with the oboe.** Avoid unisons, but parallel thirds or sixths below an oboe melody blend well (general guidance).

## Sources
- https://timbreandorchestration.org/isfee/extreme-orchestration/woodwinds/clarinet-family
- https://timbreandorchestration.org/isfee/extreme-orchestration/woodwinds/oboe-family
- Speech times, slur/tongue settling and `accent`/`marcato` onsets (re-measured after the engine fix): measured by rendering single notes and 16-note scale runs in Oscilla (`renderMusicToFile`, 5 ms RMS envelope, 30 ms autocorrelation pitch tracker), 2026-12-22.
- Jazz/klezmer vibrato and smears: general guidance.

## Example (4 bars, D minor, 66 bpm)
A low D3 that grows out of silence, a slurred arpeggio passing through the throat tones, then a tongued new phrase in the clarion that peaks at F5 and ends on a straight-toned D5.

```json
{
 "bpm": 66,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.3,
 "length_beats": 16,
 "tracks": [
  {
   "name": "clarinet",
   "instrument": "clarinet",
   "volume": 0.8,
   "dynamics": [
    {
     "beat": 0,
     "level": "ppp"
    },
    {
     "beat": 3,
     "level": "mf"
    },
    {
     "beat": 8,
     "level": "mp"
    },
    {
     "beat": 11,
     "level": "f"
    },
    {
     "beat": 13,
     "level": "mf"
    },
    {
     "beat": 16,
     "level": "pp"
    }
   ],
   "notes": [
    {
     "bar": 1,
     "pitch": "D3",
     "start_beat": 0,
     "duration_beats": 3,
     "//": "chalumeau: from nothing, swelling (niente crescendo)"
    },
    {
     "bar": 1,
     "pitch": "F3",
     "start_beat": 3,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 2,
     "pitch": "A3",
     "start_beat": 4,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 2,
     "pitch": "D4",
     "start_beat": 5,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 2,
     "pitch": "F4",
     "start_beat": 6,
     "duration_beats": 1.5,
     "articulation": "legato",
     "//": "throat tone: pass through, don't hold"
    },
    {
     "bar": 3,
     "pitch": "A4",
     "start_beat": 8,
     "duration_beats": 1,
     "//": "new phrase, tongued, now in the clarion"
    },
    {
     "bar": 3,
     "pitch": "C5",
     "start_beat": 9,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 3,
     "pitch": "D5",
     "start_beat": 10,
     "duration_beats": 0.5,
     "articulation": "legato"
    },
    {
     "bar": 3,
     "pitch": "E5",
     "start_beat": 10.5,
     "duration_beats": 0.5,
     "articulation": "legato"
    },
    {
     "bar": 3,
     "pitch": "F5",
     "start_beat": 11,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 4,
     "pitch": "E5",
     "start_beat": 12,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 4,
     "pitch": "D5",
     "start_beat": 13,
     "duration_beats": 3,
     "articulation": "legato",
     "//": "straight tone: no vibrato"
    }
   ]
  }
 ]
}
```
