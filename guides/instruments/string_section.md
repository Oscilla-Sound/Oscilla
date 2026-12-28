# string_section — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

A whole string section on one track: in `model`, several bowed strings, each with its own timing, tuning and vibrato, spread in stereo. Range C3–A6. It blends rather than projects: its strokes are softer and slower than the solo `violin`. Use it for sustained chords, lush unison lines and tremolo; use `violin` or `cello` for a solo voice.

## Chords (divisi)
- Chords are welcome: a `pitch` array is played divided, like a real section splitting into divisi. Divisi does not make a section thin; up to `mf` it keeps its power.
- Voice chords within about an octave, above the bass, typically D4–A5 in an orchestral texture, and above any brass chords.
- Move from chord to chord by keeping common tones and stepping the other voices. Hold whole-bar or two-bar chords.
- Spread tones evenly; avoid a cluster of close notes at the bottom.

## Lines
- A melody on the section is a lush unison: slur with `"articulation": "legato"`, keep note lengths ½ beat or longer.
- Fast runs blur a little because the players are not exactly together, and the section speaks slower than a solo violin; keep them short or slur them (see "When the rules change").

## Dynamics
- The section lives on track `dynamics`: long `pp` → `f` swells, a sudden drop (two points on one beat) when a theme enters.
- In `model` a swell changes the section's loudness, not its colour (the solo `violin` and `cello` do get darker and brighter). For a darker soft passage use `"addons": {"mute.string": 1}` or a lower voicing.

## Room: when the section sounds thin
A section that sounds small or dry usually needs space, not volume. Leave its `volume` alone and set the room:

| Setting | Value | Why |
|---|---|---|
| score `reverb` | about 0.5 (from 0.3) | a longer hall: about 2.3 s instead of 1.9 s |
| section track `"row"` | `"middle"` | the players sit further back: less direct sound, more hall |
| solo track `reverb_send` | about 0.5 | the soloist stays close and clear in front of the section |

This is for slow and lyrical music. For fast eighths, stabs or battle ostinatos stay near `reverb` 0.15–0.3, or the hall smears the rhythm.

## Techniques
| Technique | Use for | JSON |
|---|---|---|
| tremolo | tension, excitement, tutti climaxes | `"articulation": "tremolo"` with a crescendo |
| sul ponticello tremolo | eerie, glassy suspense | `"articulation": "sul_ponticello"`, `"addons": {"tremolo": 1}` |
| con sordino | soft, veiled background | track `"addons": {"mute.string": 1}` |
| harmonics | airy, high, still | `"articulation": "harmonics"`, `"vibrato": "none"` |
| staccato / marcato | rhythmic chords, stabs | `"articulation": "staccato"` / `"marcato"` |
| trill | shimmer on a held note | `"articulation": "trill"` |
| col legno | ghostly ticking | `"articulation": "col_legno"` |
| pizzicato | the section plucks (violin body, a few players) | `"articulation": "pizzicato"`; for plucked parts across the whole range use the `pizzicato` instrument |

## Partners
- `contrabass` (and `cello`) on the roots below; the section takes the chord above.
- A solo `violin` or `flute` melody on top: keep the section an octave below it and softer.
- Choir or horns can share the chord; give them different octaves rather than doubling every note.

## Avoid
- Chord tones below C3 (the range ends at C3; leave the bass to `cello` and `contrabass`).
- Changing chord every beat in a slow pad (a hymn-like or driving rhythmic part can change faster).
- Tremolo through the whole piece; save it for sections that need tension.

## When the rules change
- **Fast tempo, think in seconds.** Measured in `model` (single notes, humanize 0, no reverb; time for the 5 ms RMS to reach −6 dB of the held level): 95–110 ms on D4–A4, ~50 ms at A5; `accent`/`marcato` 35–200 ms depending on register. In repeated-note figures a plain or accented note reached within ~1.5 dB of full tone at 0.15 s, but only −6.6 dB at 0.1 s and −12 dB at 0.07 s.
- So re-bowed section notes want ~0.15 s or more: eighths up to ~200 bpm, sixteenths only up to ~100 bpm (in x/4). `staccato` measured 5–7 dB quieter than plain notes at these lengths; it separates, it doesn't speed up the stroke.
- **Battle ostinato at 150–180 bpm:** write the section in eighths with `accent` on the beats (at 160 bpm plain eighths reached −1 dB), or hold the chord as `"tremolo"` with a `dynamics` crescendo for the frantic texture; put the actual sixteenth figure on a solo `violin` track (it speaks in 25–45 ms) doubled by the section in eighths or held notes.
- Slurred notes skip the bow attack (4 ms ramp in the model): fast scales slurred in groups of 4–8 come out cleaner than re-bowed ones.
- **Unison melody:** the section can carry the main tune (lush, epic); use `legato`, notes ½ beat or longer, and give it the loudest track. Doubling at the octave (two notes in a `pitch` array an octave apart) makes it bigger.
- **Chordal stabs:** short `marcato` chords on the off-beats are a normal action/pop texture, not only sustained pads.
- **`retro`:** the bowed attack is a slow fade-in: plain notes took 120–240 ms, `accent`/`marcato` 35–85 ms. Use accents for anything rhythmic there, or the `pad_strings` sound for pure pads. `vibrato: "none"` can't remove the built-in vibrato, and pizzicato, harmonics, col legno and sul ponticello play as normal bowed notes.
- **`chip`:** every articulation speaks in ~40–60 ms, so keep notes ¼ s or longer.

## Sources
- https://orchestrationonline.com/orchestration-tip-divisi-vs-double-stops/
- https://timbreandorchestration.org/isfee/extreme-orchestration/bowed-strings/alternative-timbres
- https://personal.stevens.edu/~abrick/orchestration1/files/HMU397_notes_02b.html
- Room settings: chosen by a listener over the drier version in a loudness-matched comparison (solo violin and section, 76 bpm).
- Speak times: measured with `renderMusicToFile` (see "When the rules change"). Unison melody, stabs and battle hand-off: general guidance.

## Example (4 bars, D major, 66 bpm)
Four whole-bar chords with smooth voice leading over contrabass roots, in a roomy hall with the section in the middle row, a swell from `pp` to `f`, then a sudden `p` and a tremolo crescendo to `ff` on the dominant.

```json
{
 "bpm": 66,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.5,
 "length_beats": 16,
 "tracks": [
  {
   "name": "strings",
   "instrument": "string_section",
   "row": "middle",
   "volume": 0.75,
   "dynamics": [
    {
     "beat": 0,
     "level": "pp"
    },
    {
     "beat": 8,
     "level": "mf"
    },
    {
     "beat": 12,
     "level": "f"
    },
    {
     "beat": 12,
     "level": "p"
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
      "A4",
      "D5"
     ],
     "start_beat": 0,
     "duration_beats": 4,
     "velocity": 0.6,
     "//": "close chord within an octave, above the bass; the section divides it"
    },
    {
     "bar": 2,
     "pitch": [
      "D4",
      "G4",
      "B4",
      "D5"
     ],
     "start_beat": 4,
     "duration_beats": 4,
     "velocity": 0.65,
     "//": "keep common tones, move the other voices by step"
    },
    {
     "bar": 3,
     "pitch": [
      "E4",
      "G4",
      "C#5",
      "E5"
     ],
     "start_beat": 8,
     "duration_beats": 4,
     "velocity": 0.7
    },
    {
     "bar": 4,
     "pitch": [
      "E4",
      "A4",
      "C#5",
      "E5"
     ],
     "start_beat": 12,
     "duration_beats": 4,
     "articulation": "tremolo",
     "velocity": 0.75,
     "//": "sudden p, then tremolo + crescendo: tension into the next section"
    }
   ]
  },
  {
   "name": "basses",
   "instrument": "contrabass",
   "volume": 0.6,
   "notes": [
    {
     "bar": 1,
     "pitch": "D2",
     "start_beat": 0,
     "duration_beats": 3.8
    },
    {
     "bar": 2,
     "pitch": "G1",
     "start_beat": 4,
     "duration_beats": 3.8
    },
    {
     "bar": 3,
     "pitch": "A1",
     "start_beat": 8,
     "duration_beats": 3.8
    },
    {
     "bar": 4,
     "pitch": "A1",
     "start_beat": 12,
     "duration_beats": 4,
     "articulation": "tremolo"
    }
   ]
  }
 ]
}
```
