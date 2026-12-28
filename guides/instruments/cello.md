# cello — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Range C2–E5, best C3–A4. Open strings C2 G2 D3 A3. In `model` it is a physical bowed string: velocity and track `dynamics` set bow speed and pressure, so louder is also brighter. It can switch from bass line to melody within a piece; its clear attack suits crisp, driving rhythms and its broad vibrato suits warm or melancholy lines. Techniques need `"style": "model"`.

## Phrase
- Melodies: slur 2–6 notes with `"articulation": "legato"` (one bow, no new attack); re-bow (default articulation) where a new idea starts.
- Ostinatos: eighth notes with `"staccato"`, and `"accent"` on the beats that carry the pulse (above ~150 bpm see "When the rules change": plain or accented eighths speak better).
- Let lines breathe: the bow is shorter than a violin bow, so very long slurs sound unnatural.

## Changing notes
- Stepwise: `legato`. The cello is almost as agile as the violin, but wide leaps are harder than on the violin; melodies usually favour steps and modest leaps (a wide expressive leap now and then is idiomatic).
- Portamento for a singing, vocal moment: `"glide_beats": 0.25`–`0.5` plus `"articulation": "legato"`, once per phrase at most.

## Long notes
- Default vibrato is warm; `"expressive"` for the high point, `"none"` for a bare, cold tone.
- Shape with track `dynamics` inside the note; the tone darkens a little as it fades (less than on the violin).

## Register
| Range | Sound | Use |
|---|---|---|
| C2–G2 | dark, powerful | bass lines, doubling the contrabass |
| A2–A3 | full, round | ostinatos, inner harmony voices |
| A3–A4 | warm, singing tenor | countermelodies and melodies |
| above A4 | bright, intense | climaxes that sing over the strings |

## Techniques
| Technique | Use for | JSON |
|---|---|---|
| ostinato drive | rhythmic engine | `"articulation": "staccato"`, `"accent"` on strong beats |
| bowed tremolo | tension under a theme | `"articulation": "tremolo"` with a `dynamics` crescendo |
| pizzicato | walking or pulsing bass, rings longer than violin pizz | `"articulation": "pizzicato"` |
| harmonics | clear, flute-like high notes (speak easily on the cello) | `"articulation": "harmonics"`, `"vibrato": "none"` |
| con sordino | soft, veiled colour | `"addons": {"mute.string": 1}` (on a track: all notes) |
| sul ponticello / col legno | eerie or percussive effects | `"articulation": "sul_ponticello"` / `"col_legno"` |
| trill | ornament | `"articulation": "trill"` |
| flick ending | a sharp finish: the bow speeds up and flies off the string | `"addons": {"bow.flick": 1}` on the last note, with a rest after it |
| lifted notes (portato) | gently separated repeated notes: the bow lifts for a moment and lands softly | `"addons": {"bow.lift": 1}` on each note, not `legato`; best on notes of 0.3 s or longer |

## Partners
- `contrabass` an octave below on the same bass line gives the classic orchestral bass.
- Under a `violin` or `flute` melody: long notes or a slow countermelody, not a second busy line.
- Chords below C3: usually roots and fifths, since stacked thirds down there turn muddy. This is about chord voicing; a bass *line* that steps through the third (first inversion, passing notes) is normal.

## Avoid
- A melody parked in C2–G2: it is too heavy to sing there.
- Ostinatos with every note at the same velocity.
- Glides on every interval.

## When the rules change
- **Fast tempo, think in seconds.** Measured in `model` (single notes, humanize 0, no reverb; time for the 5 ms RMS to reach −6 dB of the held level): 75–120 ms on C2–A3, 35–45 ms at A4. In repeated-note ostinatos a plain note reached within 3 dB of full tone only at ~0.3 s; with `accent` it got there at ~0.15 s (−2.4 dB).
- So in the low and middle register: notes shorter than ~0.15 s (sixteenths above ~100 bpm, eighths above ~200 bpm in x/4) don't speak fully. Sixteenths at 160 bpm measured −8 dB (plain) / −6 dB (`accent`) with only ~7–8 dB between notes: a blurred buzz rather than a pulse.
- **Battle ostinato at 150–180 bpm:** give the cello eighths with `accent` (at 160 bpm they reached −2 dB), let the `violin` carry the sixteenths, or move the cello figure up to A3–A4 where it speaks in ~40 ms. `staccato` separates notes more but measured 3–5 dB quieter; it doesn't make the stroke faster.
- Slurred notes skip the bow attack (4 ms ramp in the model): a fast run slurred in groups of 4 is clean even where re-bowed notes blur.
- **High melody (A4–E5):** normal in romantic and cinematic writing for a passionate solo; give it `f`, `"expressive"` vibrato on the peaks, and keep the accompaniment below it.
- **Cinematic ostinato vs romantic line:** ostinatos want `"vibrato": "none"` or `"subtle"`, short notes and accents; lyrical lines want long slurs and vibrato. Don't mix both styles in one part without a phrase break.
- **`retro`:** the attack is a fade-in, but a short one: plain notes took 35–110 ms (slowest at A4), `accent`/`marcato` 15–35 ms. `vibrato: "none"` can't remove the built-in vibrato there, and pizzicato, harmonics, col legno and sul ponticello play as normal bowed notes.
- **`chip`:** every articulation speaks in ~10–20 ms; techniques play as plain notes.

## Sources
- https://philharmonia.co.uk/resources/instruments/cello
- https://timbreandorchestration.org/isfee/extreme-orchestration/bowed-strings/instruments/cello
- https://timbreandorchestration.org/isfee/extreme-orchestration/bowed-strings/alternative-timbres
- https://personal.stevens.edu/~abrick/orchestration1/files/HMU397_notes_02b.html
- https://musictheory.pugetsound.edu/mt21c/VoiceLeadingFirstInversionTriads.html (third in the bass: first inversion, stepwise bass lines)
- Speak times: measured with `renderMusicToFile` (see "When the rules change"). Ostinato vs lyrical style: general guidance.

## Example (4 bars, D minor, 96 bpm)
Two bars of eighth-note ostinato (staccato, accents every half bar), then the cello rises into its tenor register for a slurred phrase that ends on D4 with expressive vibrato.

```json
{
 "bpm": 96,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.28,
 "length_beats": 16,
 "tracks": [
  {
   "name": "cello",
   "instrument": "cello",
   "volume": 0.8,
   "dynamics": [
    {
     "beat": 0,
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
     "beat": 16,
     "level": "mp"
    }
   ],
   "notes": [
    {
     "bar": 1,
     "pitch": "D3",
     "start_beat": 0,
     "duration_beats": 0.5,
     "articulation": "accent",
     "velocity": 0.8,
     "//": "eighth-note ostinato: staccato, accent on each half bar"
    },
    {
     "bar": 1,
     "pitch": "D3",
     "start_beat": 0.5,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.62
    },
    {
     "bar": 1,
     "pitch": "A3",
     "start_beat": 1,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.62
    },
    {
     "bar": 1,
     "pitch": "D3",
     "start_beat": 1.5,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.62
    },
    {
     "bar": 1,
     "pitch": "F3",
     "start_beat": 2,
     "duration_beats": 0.5,
     "articulation": "accent",
     "velocity": 0.8
    },
    {
     "bar": 1,
     "pitch": "D3",
     "start_beat": 2.5,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.62
    },
    {
     "bar": 1,
     "pitch": "A3",
     "start_beat": 3,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.62
    },
    {
     "bar": 1,
     "pitch": "D3",
     "start_beat": 3.5,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.62
    },
    {
     "bar": 2,
     "pitch": "Bb2",
     "start_beat": 4,
     "duration_beats": 0.5,
     "articulation": "accent",
     "velocity": 0.8
    },
    {
     "bar": 2,
     "pitch": "Bb2",
     "start_beat": 4.5,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.62
    },
    {
     "bar": 2,
     "pitch": "F3",
     "start_beat": 5,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.62
    },
    {
     "bar": 2,
     "pitch": "Bb2",
     "start_beat": 5.5,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.62
    },
    {
     "bar": 2,
     "pitch": "D3",
     "start_beat": 6,
     "duration_beats": 0.5,
     "articulation": "accent",
     "velocity": 0.8
    },
    {
     "bar": 2,
     "pitch": "Bb2",
     "start_beat": 6.5,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.62
    },
    {
     "bar": 2,
     "pitch": "F3",
     "start_beat": 7,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.62
    },
    {
     "bar": 2,
     "pitch": "Bb2",
     "start_beat": 7.5,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.62
    },
    {
     "bar": 3,
     "pitch": "A3",
     "start_beat": 8,
     "duration_beats": 1,
     "velocity": 0.7,
     "//": "tenor melody in the warm middle register, slurred"
    },
    {
     "bar": 3,
     "pitch": "D4",
     "start_beat": 9,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 3,
     "pitch": "F4",
     "start_beat": 10,
     "duration_beats": 1.5,
     "articulation": "legato"
    },
    {
     "bar": 3,
     "pitch": "E4",
     "start_beat": 11.5,
     "duration_beats": 0.5,
     "articulation": "legato"
    },
    {
     "bar": 4,
     "pitch": "D4",
     "start_beat": 12,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 4,
     "pitch": "C#4",
     "start_beat": 13,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 4,
     "pitch": "D4",
     "start_beat": 14,
     "duration_beats": 2,
     "articulation": "legato",
     "vibrato": "expressive"
    }
   ]
  }
 ]
}
```
