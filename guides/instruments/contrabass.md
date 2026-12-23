# contrabass — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Orchestral double bass, range E1–G3. Open strings E1 A1 D2 G2. On paper a real bass sounds an octave lower than written; **in Oscilla write the pitch you want to hear** (it sounds where written). In `model` it is a physical bowed string with a dark, large body.

## Role
- The foundation: roots on strong beats, in half and whole notes. It mostly supports harmony and rhythm, and only now and then comes forward.
- A bass line on its own can sound unclear in a full texture. Double it: `cello` an octave higher (or in unison), `trombone`, or `timpani` on the roots.
- Below C3 a bass *chord* (double stop) is usually root + fifth or octave; stacked thirds there turn muddy. A bass *line* that lands on the third is normal: first-inversion chords and stepwise passing notes put the third in the bass on purpose.

## Changing notes
- It is the least agile string: big hand stretches, a shorter bow, and in `model` the slowest to speak (see "When the rules change"). Usually steps and roots; keep fast passages short and occasional.
- Default articulation (re-bowed) for roots; `"articulation": "legato"` for a slurred walking or stepwise line.
- End long notes a little before the bar line (e.g. 3.8 of 4 beats) so each new root speaks clearly.

## Long notes
- Long bowed roots carry the harmony; shape them with track `dynamics` rather than velocity.
- Default vibrato is a little slower and narrower than on the cello; `"vibrato": "none"` gives a darker, still pedal.

## Register
| Range | Sound | Use |
|---|---|---|
| E1–A1 | deep, felt more than heard | pedal points, final roots |
| A1–D3 | firm, clear | normal bass lines |
| above D3 | intense, thinner | rare solos; high writing is risky on a real bass |

## Techniques
| Technique | Use for | JSON |
|---|---|---|
| pizzicato | walking or pulsing bass; bass pizz rings and sustains more than any other string | `"articulation": "pizzicato"` |
| accent / marcato | heavy downbeat hits with the cellos | `"articulation": "marcato"` |
| bowed tremolo | rumbling tension under a crescendo | `"articulation": "tremolo"` with `dynamics` |
| natural harmonics | rare, soft high colour (easier on bass than on other strings) | `"articulation": "harmonics"`, `"vibrato": "none"` |
| glide | a slide into a root, sparingly | `"glide_beats": 0.5` |

## Partners
- `cello` an octave above is the standard pairing; `timpani` on the tonic and dominant roots.
- Keep it under the `bass_synth`/`bass_guitar` range in hybrid tracks, or use only one of them per section.

## Avoid
- Stacked thirds or close chords in the low register (a line through the third is fine).
- Busy sixteenth lines for long stretches (they don't speak; see below).
- An undoubled bass line under a loud full orchestra.

## When the rules change
- **Fast tempo, think in seconds.** Measured in `model` (single notes, humanize 0, no reverb; time for the 5 ms RMS to reach −6 dB of the held level): ~100 ms at E1, 190–280 ms on A1–A2; `accent` 155–240 ms. In repeated-note lines a plain or accented note got within 3 dB of full tone only at ~0.3 s; at 0.2 s it reached about −6 dB, at 0.1 s about −8 dB.
- So bowed notes want ~0.3 s or more: quarter notes up to ~200 bpm, eighths up to ~100 bpm (in x/4). Eighths at 160 bpm measured −7 dB, sixteenths −10 dB: they rumble instead of pulsing.
- **Battle ostinato at 150–180 bpm:** keep the bass on roots in quarters or half notes under a `cello`/`violin` ostinato; or write the driving part with `"articulation": "pizzicato"` (the pluck peaks at once, well above the bowed level, so lower its velocity); or hand the fast pulse to `bass_synth`, `timpani` or the kick and keep the bass sustained.
- Slurred notes skip the bow attack (4 ms ramp in the model), so a short stepwise run slurred into a root is cleaner than re-bowing each note.
- **Melodic solo (above D3):** possible and sometimes striking (a lonely, dark solo); give it long notes, `legato`, a light accompaniment with nothing else in its register, and `"vibrato": "normal"` or `"expressive"`.
- **Jazz / walking bass:** walking quarters are usually played pizzicato (`"articulation": "pizzicato"`), every beat a note, moving through chord tones and passing notes, not only roots and fifths.
- **`retro`:** the bass speaks faster than in `model`: plain notes 30–50 ms, `accent`/`marcato` 15–30 ms, so eighths at fast tempi work there. `vibrato: "none"` can't remove the built-in vibrato, and pizzicato, harmonics, col legno and sul ponticello play as normal bowed notes.
- **`chip`:** every articulation speaks within ~5 ms; techniques play as plain notes.

## Sources
- https://philharmonia.co.uk/resources/instruments/double-bass
- https://timbreandorchestration.org/isfee/extreme-orchestration/bowed-strings/instruments/bass
- https://timbreandorchestration.org/isfee/extreme-orchestration/bowed-strings/alternative-timbres
- https://musictheory.pugetsound.edu/mt21c/VoiceLeadingFirstInversionTriads.html (third in the bass: first inversion, stepwise bass lines)
- Speak times: measured with `renderMusicToFile` (see "When the rules change"). Battle-ostinato hand-off, solo and jazz walking-bass points: general guidance.

## Example (4 bars, E minor, 80 bpm)
Bowed roots one per bar, doubled by the cello an octave above; in the last bar the bass switches to pizzicato quarter notes while the cello holds B2.

```json
{
 "bpm": 80,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.3,
 "length_beats": 16,
 "tracks": [
  {
   "name": "contrabass",
   "instrument": "contrabass",
   "volume": 0.85,
   "dynamics": [
    {
     "beat": 0,
     "level": "mp"
    },
    {
     "beat": 11,
     "level": "mf"
    }
   ],
   "notes": [
    {
     "bar": 1,
     "pitch": "E1",
     "start_beat": 0,
     "duration_beats": 3.8,
     "velocity": 0.75,
     "//": "roots, one per bar, a little short of the bar line for the bow change"
    },
    {
     "bar": 2,
     "pitch": "C2",
     "start_beat": 4,
     "duration_beats": 3.8,
     "velocity": 0.75
    },
    {
     "bar": 3,
     "pitch": "A1",
     "start_beat": 8,
     "duration_beats": 3.8,
     "velocity": 0.75
    },
    {
     "bar": 4,
     "pitch": "B1",
     "start_beat": 12,
     "duration_beats": 1,
     "articulation": "pizzicato",
     "velocity": 0.75,
     "//": "last bar: pizzicato; the bass rings longest of all strings"
    },
    {
     "bar": 4,
     "pitch": "F#2",
     "start_beat": 13,
     "duration_beats": 1,
     "articulation": "pizzicato",
     "velocity": 0.75
    },
    {
     "bar": 4,
     "pitch": "B1",
     "start_beat": 14,
     "duration_beats": 1,
     "articulation": "pizzicato",
     "velocity": 0.75
    },
    {
     "bar": 4,
     "pitch": "F#2",
     "start_beat": 15,
     "duration_beats": 1,
     "articulation": "pizzicato",
     "velocity": 0.75
    }
   ]
  },
  {
   "name": "cello",
   "instrument": "cello",
   "volume": 0.6,
   "notes": [
    {
     "bar": 1,
     "pitch": "E2",
     "start_beat": 0,
     "duration_beats": 3.8,
     "velocity": 0.7,
     "//": "cello doubles the bass line an octave higher for definition"
    },
    {
     "bar": 2,
     "pitch": "C3",
     "start_beat": 4,
     "duration_beats": 3.8,
     "velocity": 0.7
    },
    {
     "bar": 3,
     "pitch": "A2",
     "start_beat": 8,
     "duration_beats": 3.8,
     "velocity": 0.7
    },
    {
     "bar": 4,
     "pitch": "B2",
     "start_beat": 12,
     "duration_beats": 4,
     "velocity": 0.7
    }
   ]
  }
 ]
}
```
