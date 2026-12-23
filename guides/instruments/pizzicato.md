# pizzicato — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

A plucked string section as its own instrument. Range G2–A5. In `model` a few players pluck each note, and the body follows the register: cello-like at the bottom, viola in the middle, violin at the top. It plays in every style (`retro` and `chip` give a synth pluck).

## `pizzicato` vs `"articulation": "pizzicato"`
- `pizzicato` (this instrument): a whole section across the full range, works in every style; use it for a dedicated plucked part.
- `"articulation": "pizzicato"` on `violin`, `cello`, `contrabass` or `string_section`: only in `model`; it plucks that one instrument (solo, or the section's violin body), and other styles play it bowed. Use it for a few plucked notes inside a bowed part.

## Phrase
- Plucks die away: a note rings on after its written length, so `duration_beats` barely matters. For dry, short plucks use `"articulation": "staccato"` (hand damping).
- Low notes ring longest, high notes shortest. Put long-value notes low, quick figures in the middle.
- Mix ringing notes with staccato ones; a phrase of equal plucks sounds mechanical.

## Changing notes
- It cannot slide: no `pitch_bend`. Each note is a new pluck. `glide_beats` plays a **glissando**: fast re-struck white-key steps (14–24 per second, a little softer) from the previous note to this one, then this note is struck at the end of the glide time (`"glide_beats": 0.5` = the sweep takes up to half a beat and the note sounds half a beat late).
- Real players find fast plucked sixteenths tiring and hard to keep clean (roughly above ♩=84); eighths are the natural speed for a realistic part. Leave rests in long plucked passages. (Oscilla itself plays fast plucks cleanly; see "When the rules change".)
- Chords: a `pitch` array plucks the notes together; for a strum, stagger `start_beat` by a few hundredths of a beat.

## Loudness
- Plucks are quieter than bowed strings at the same marking: next to bowed parts give this track a higher `volume` or one dynamic more.
- `accent` and `marcato` jump out a lot more than on bowed strings; use them rarely and at moderate velocity.

## Register
| Range | Sound | Use |
|---|---|---|
| G2–D3 | round, booming, long ring | bass notes, downbeats |
| D3–D4 | woody, warm | ostinatos, walking lines |
| above D4 | short, bright | tiptoe figures, sparkle |

## Techniques
| Technique | Use for | JSON |
|---|---|---|
| damped pluck | dry, sneaky, comic | `"articulation": "staccato"` |
| harder pluck | a single stressed note | `"articulation": "accent"` |
| repeated plucks | a strummed or nervous sustain | `"articulation": "tremolo"` |
| harmonics | soft bell-like plucks | `"articulation": "harmonics"` |

## Partners
- Under a `flute`, `clarinet` or `oboe` tune, or over a soft `string_section` pad.
- With `contrabass` arco roots or `timpani` on the downbeats for a sneaky march.

## Avoid
- Long runs of sixteenths in a realistic orchestral part.
- Equal velocities on every note.
- Long notes in the top register (they die almost at once).

## When the rules change
- **Fast tempo.** Measured in `model` (single notes, humanize 0, no reverb; time for the 5 ms RMS to reach −6 dB of the note's peak): 5–15 ms in every register and articulation (G2 slowest, A5 fastest). Speed is never the problem: sixteenths at 160 bpm (94 ms) were each clearly separate (~14 dB between notes plain, ~27 dB with `staccato`). The limits above are about realism, not the engine.
- **Battle or action ostinato at 150–180 bpm:** plucked eighths work and are a good way to add a fast pulse under bowed strings that can't speak that quickly. Sixteenths are fine for a toy-like, comic or game-style sound; for a realistic orchestral part, split them between two `pizzicato` tracks that alternate notes, or keep the pizz on eighths and give sixteenths to a bowed `violin`.
- **Pizzicato as melody:** normal for light, playful or sneaky tunes. Keep it in D3–D5 where notes still ring, move mostly in eighths and quarters (long values die), and leave space; a `flute` or `clarinet` doubling at the octave gives the tune a sustained line.
- **Pizzicato bass:** jazz-style walking quarters in G2–D3 sound natural on this track or with `contrabass` `"articulation": "pizzicato"`; play chord tones and passing notes, not only roots.
- **`retro` / `chip`:** a synth pluck that speaks at once (0–5 ms measured); `harmonics` plays as a normal pluck there, and the cello-to-violin body change across the range is a `model` feature.

## Sources
- https://timbreandorchestration.org/isfee/extreme-orchestration/bowed-strings/alternative-timbres
- https://personal.stevens.edu/~abrick/orchestration1/files/HMU397_notes_02b.html
- https://timbreandorchestration.org/isfee/extreme-orchestration/bowed-strings/instruments/bass
- Speak times: measured with `renderMusicToFile` (see "When the rules change"). Two alternating tracks, melody and walking-bass points: general guidance.

## Example (4 bars, G minor, 104 bpm)
A sneaky line: ringing quarter-note plucks in bars 1–2, a tiptoe staccato eighth run in bar 3 with one soft accent, and a ringing chord plus a low G to close.

```json
{
 "bpm": 104,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.25,
 "length_beats": 16,
 "tracks": [
  {
   "name": "pizz",
   "instrument": "pizzicato",
   "volume": 0.85,
   "notes": [
    {
     "bar": 1,
     "pitch": "G2",
     "start_beat": 0,
     "duration_beats": 0.5,
     "velocity": 0.8,
     "//": "low notes come from the cello end of the section and ring longest"
    },
    {
     "bar": 1,
     "pitch": "D3",
     "start_beat": 1,
     "duration_beats": 0.5,
     "velocity": 0.6
    },
    {
     "bar": 1,
     "pitch": "G3",
     "start_beat": 2,
     "duration_beats": 0.5,
     "velocity": 0.7
    },
    {
     "bar": 1,
     "pitch": "Bb3",
     "start_beat": 3,
     "duration_beats": 0.5,
     "velocity": 0.6
    },
    {
     "bar": 2,
     "pitch": "A3",
     "start_beat": 4,
     "duration_beats": 0.5,
     "velocity": 0.75
    },
    {
     "bar": 2,
     "pitch": "F#3",
     "start_beat": 5,
     "duration_beats": 0.5,
     "velocity": 0.6
    },
    {
     "bar": 2,
     "pitch": "D3",
     "start_beat": 6,
     "duration_beats": 1,
     "velocity": 0.7
    },
    {
     "bar": 3,
     "pitch": "G3",
     "start_beat": 8,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.7,
     "//": "staccato = damped by the hand: dry, on tiptoe"
    },
    {
     "bar": 3,
     "pitch": "A3",
     "start_beat": 8.5,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.55
    },
    {
     "bar": 3,
     "pitch": "Bb3",
     "start_beat": 9,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.65
    },
    {
     "bar": 3,
     "pitch": "C4",
     "start_beat": 9.5,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.55
    },
    {
     "bar": 3,
     "pitch": "D4",
     "start_beat": 10,
     "duration_beats": 0.5,
     "articulation": "accent",
     "velocity": 0.65,
     "//": "accent jumps out a lot on plucks: keep its velocity low"
    },
    {
     "bar": 3,
     "pitch": "Eb4",
     "start_beat": 11,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.6
    },
    {
     "bar": 3,
     "pitch": "D4",
     "start_beat": 11.5,
     "duration_beats": 0.5,
     "articulation": "staccato",
     "velocity": 0.55
    },
    {
     "bar": 4,
     "pitch": [
      "G3",
      "D4",
      "Bb4"
     ],
     "start_beat": 12,
     "duration_beats": 1,
     "velocity": 0.8,
     "//": "chord plucked together, left to ring"
    },
    {
     "bar": 4,
     "pitch": "G2",
     "start_beat": 14,
     "duration_beats": 1,
     "velocity": 0.75
    }
   ]
  }
 ]
}
```
