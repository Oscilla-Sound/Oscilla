# synth_brass — how to play it

General playing guidance, tuned to how Oscilla's `retro` style responds (add-ons need `model`). Copy the ideas, not the notes.

Range F3–C6. A 16-bit synth brass: two saw waves with a filter that opens on each attack (the "blat"). Punchy, heroic, unmistakably synthetic.

## Phrase
- Its home is the stab: short triad chords on strong beats and syncopations, with rests between them.
- After a few stabs, hold one chord for a bar so the pattern breathes.
- As a melody it usually works for bold, simple fanfares; for a lyrical line pick a real brass or a lead synth (exceptions under *When the rules change*).

## Changing notes
- Stabs: `duration_beats` 0.25–0.5 with `"articulation": "accent"`; a held chord after them with no articulation.
- Voice chords close, in the middle (D4–D5): `["D4","F#4","A4"]`. Move each voice by small steps between chords.
- It is a synth, not a wind: `glide_beats` and `pitch_bend` slide smoothly (in `model` style), handy for a rising "swoop" into a chord.

## Long notes
- A held chord with track `dynamics` `mp` → `ff` makes the classic brass swell.
- Vibrato: `"none"` for stabs; the default or `"expressive"` only on a long melody note.

## Register
| Range | Sound | Use |
|---|---|---|
| F3–C4 | thick, can get muddy | roots, octave doubling |
| D4–D5 | punchy, full | chord stabs |
| above D5 | bright, piercing | fanfare tops |

## Techniques
| Technique | Use for | JSON |
|---|---|---|
| stab | rhythm and accents | `"duration_beats": 0.5`, `"articulation": "accent"` |
| swell | build-ups | held chord + track `dynamics` `mp` → `ff` |
| scoop / swoop | energy into a chord | `"pitch_bend": [{"t":0,"cents":-200},{"t":0.25,"cents":0}]` (style `model`) |
| filter pluck | short, snappy brass | `"addons": { "synth.filter": 1 }` (style `model`) |
| detuned unison | wide, chorused pad-brass | `"addons": { "synth.unison": 1 }` (style `model`) |
| slow attack | soft swelling pad | `"addons": { "synth.adsr": 1 }` (style `model`) |

## Partners
- `bass_synth` on the roots, hitting with the stabs; drums on the same accents.
- Under a `lead_8bit` or violin melody: stabs fill the gaps between melody notes.

## Avoid
- Holding chords all the time (it turns into a pad).
- Low, thick chords below C4.
- Stabs on every eighth note in an orchestral or JRPG-style track.

## When the rules change
- **Fast tempo.** No speed limit from the voice: measured (5 ms RMS, time to −6 dB of the held level) it speaks within 0–10 ms in `model` and `retro` and within ~5 ms in `chip`, with no breath or onset head start. Limits are musical. In `retro` the filter opens over the first 70 ms and velocity sets how far it opens (from the voice code), so stabs shorter than ~0.1 s or soft ones barely "blat": for fast riffs use velocity 0.7 or more.
- **`chip`.** The NES voice is a plain 25 % pulse with a short decay: no filter sweep, so no blat, and no add-ons. Chords sound thin; three or four separate tracks (or an arpeggio) read better. Glides and bends still sweep.
- **`retro` vs `model`.** `retro` (default) has the blat built in and no built-in vibrato. The add-ons (`synth.filter`, `synth.unison`, `synth.adsr`) and per-note filter control are `model` only and are ignored in the other styles.
- **Driving riffs.** Usually rests between stabs; exception: synthwave, eurobeat and 80s-action tracks use repeated eighth-note brass riffs on purpose. Keep them on one or two chords, `staccato` or 0.25-beat notes, with velocity accents on the off-beats, and leave the melody another register (general guidance).
- **Pad.** Usually not held for long; exception: in `model` with `"addons": { "synth.adsr": 1, "synth.unison": 1 }` and soft `dynamics`, long held chords make a warm 80s brass pad under a lead (general guidance).
- **Lead melody.** Fine as a lead in synth-pop and retro-game themes: one note at a time, D4–C6, default vibrato on held notes, a `pitch_bend` scoop into phrase starts (`model`) (general guidance).
- **Low register.** Chords below C4 are usually muddy; exception: single notes or octaves there, doubling the bass line for weight.

## Sources
- https://www.soundonsound.com/techniques/synthesizing-brass-instruments
- Speech times: measured by rendering single notes in each style (`renderMusicToFile`, 5 ms RMS envelope), 2026-12-22; filter timing from the `retro` voice code.

## Example (4 bars, D major, 4/4, 132 bpm, style retro)
Accented triad stabs on the beat and the "and" of 2, a held A chord, then a final D chord that swells from `mp` to `ff`, with a synth bass on the roots.

```json
{
 "bpm": 132,
 "time_signature": "4/4",
 "style": "retro",
 "length_beats": 16,
 "tracks": [
  {
   "name": "brass",
   "instrument": "synth_brass",
   "volume": 0.6,
   "dynamics": [
    {
     "beat": 0,
     "level": "f"
    },
    {
     "beat": 12,
     "level": "mp"
    },
    {
     "beat": 16,
     "level": "ff"
    }
   ],
   "notes": [
    {
     "bar": 1,
     "pitch": [
      "D4",
      "F#4",
      "A4"
     ],
     "start_beat": 0,
     "duration_beats": 0.5,
     "articulation": "accent",
     "//": "stab on the downbeat"
    },
    {
     "bar": 1,
     "pitch": [
      "D4",
      "F#4",
      "A4"
     ],
     "start_beat": 1.5,
     "duration_beats": 0.5,
     "articulation": "accent"
    },
    {
     "bar": 1,
     "pitch": [
      "E4",
      "G4",
      "B4"
     ],
     "start_beat": 3,
     "duration_beats": 1
    },
    {
     "bar": 2,
     "pitch": [
      "F#4",
      "A4",
      "D5"
     ],
     "start_beat": 4,
     "duration_beats": 0.5,
     "articulation": "accent"
    },
    {
     "bar": 2,
     "pitch": [
      "E4",
      "A4",
      "C#5"
     ],
     "start_beat": 5.5,
     "duration_beats": 0.5,
     "articulation": "accent"
    },
    {
     "bar": 2,
     "pitch": [
      "E4",
      "A4",
      "C#5"
     ],
     "start_beat": 6,
     "duration_beats": 2,
     "//": "held chord after the stabs"
    },
    {
     "bar": 3,
     "pitch": [
      "D4",
      "G4",
      "B4"
     ],
     "start_beat": 8,
     "duration_beats": 0.5,
     "articulation": "accent"
    },
    {
     "bar": 3,
     "pitch": [
      "D4",
      "G4",
      "B4"
     ],
     "start_beat": 9.5,
     "duration_beats": 0.5,
     "articulation": "accent"
    },
    {
     "bar": 3,
     "pitch": [
      "C#4",
      "E4",
      "A4"
     ],
     "start_beat": 11,
     "duration_beats": 1
    },
    {
     "bar": 4,
     "pitch": [
      "D4",
      "F#4",
      "A4"
     ],
     "start_beat": 12,
     "duration_beats": 4,
     "//": "swell: dynamics mp -> ff"
    }
   ]
  },
  {
   "name": "bass",
   "instrument": "bass_synth",
   "volume": 0.6,
   "notes": [
    {
     "bar": 1,
     "pitch": "D2",
     "start_beat": 0,
     "duration_beats": 1.5
    },
    {
     "bar": 1,
     "pitch": "D2",
     "start_beat": 1.5,
     "duration_beats": 1.5
    },
    {
     "bar": 1,
     "pitch": "E2",
     "start_beat": 3,
     "duration_beats": 1
    },
    {
     "bar": 2,
     "pitch": "F#2",
     "start_beat": 4,
     "duration_beats": 1.5
    },
    {
     "bar": 2,
     "pitch": "A1",
     "start_beat": 5.5,
     "duration_beats": 2.5
    },
    {
     "bar": 3,
     "pitch": "G2",
     "start_beat": 8,
     "duration_beats": 1.5
    },
    {
     "bar": 3,
     "pitch": "G2",
     "start_beat": 9.5,
     "duration_beats": 1.5
    },
    {
     "bar": 3,
     "pitch": "A2",
     "start_beat": 11,
     "duration_beats": 1
    },
    {
     "bar": 4,
     "pitch": "D2",
     "start_beat": 12,
     "duration_beats": 4
    }
   ]
  }
 ]
}
```
