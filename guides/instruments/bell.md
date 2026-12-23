# bell — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

A celesta / glockenspiel-like bell. Range C5–C8. Bright attack and a **long, shimmering ring**: every note keeps sounding after the next one starts.

## Lines
- Write few notes with space between them: a music-box tune, a sparkle at the end of a phrase, an answer in the melody's gaps.
- Fast passages blur, because the notes ring into each other. Keep runs short (a quick arpeggio as a flourish) and slow the rest.
- Stepwise and broken-chord lines work best; wide leaps sound like separate chimes.

## Strokes
| Idea | JSON |
|---|---|
| normal stroke | plain note, velocity 0.5–0.65 |
| a brighter, stronger chime | `"accent"` (sparingly) |
| shimmer | `"articulation": "tremolo"` on one note |
| chord | `"pitch": [...]`, two or three notes; the ring piles up quickly |

The ring (about 2 s) ignores `duration_beats`, `staccato` and `legato`, so leave room for it. The one way to damp it is `choke` in `model` (see *When the rules change*).

## Dynamics and register
- Keep velocities moderate: the bell is piercing and cuts through a full band even when soft. Track `volume` 0.4–0.6.
- Keep most of the line in C5–C7; save the top octave for a final sparkle.

## Partners
- Double a flute, violin or voice melody an octave up for a bright, chime-like colour, but only on key phrases: it wears thin when it plays all the time.
- Below it, harp or soft pads in octaves 3–4, so the bell has its register to itself.
- Raise `reverb` (0.3–0.45) for magic and dreamy scenes.

## Avoid
- Long sixteenth runs or dense chords: usually the ring turns them into a blur (exception: a deliberate shimmer or glissando wash).
- Playing every bar of the melody (usually; a music-box piece where the bell *is* the melody is the exception).
- Notes below C5: the catalog range is C5–C8. Like every instrument, the range check warns only more than 5 semitones outside it (from F#4 down), so G4–B4 render without a warning: check the range yourself.

## When the rules change
Measured with `renderMusicToFile` (reverb 0, humanize 0). "Ring" = time for one stroke to fall 20 / 40 dB below its peak; "rise" = how many dB each repeated stroke jumps above the previous one's tail (about 10 dB or more = separate, about 5 dB or less = a blur; rule of thumb).
- **Ring by register and style.** `model`: C5 1.4 / 2.9 s, C6 1.0 / 2.1 s, C7 0.7 / 1.5 s. `retro` rings longer (C5 2.5 / 5.1 s, C6 1.8 / 3.6 s). `chip` is a thin pulse that holds and then stops after about 0.5 s at every pitch.
- **Blur threshold in seconds.** Repeated C6 eighths stay clear at 84–120 bpm (rise ~8 dB, 0.25–0.36 s apart); eighths at 160 bpm (0.19 s) blur (5 dB); sixteenths at 120 bpm are a wash (3.5 dB). Keep clear chimes at least ~0.25 s apart. Any new pitch within ~1 s of the last one sounds with it.
- **Damping.** In `model`, `choke` stops the ring at the note end (C6 at 60 bpm: 0.28 s to −40 dB for a 0.25-beat note, 1.0 s for a 1-beat note, instead of 2.1 s), so a dry, damped line or a cut-off final chime is possible. It does not fix fast sixteenths (rise still 4 dB at 120 bpm), and in `retro` / `chip` it does nothing.
- **`chip` changes the blur.** The pulse holds for about 0.5 s and then stops, so nothing piles up beyond half a second; but notes closer than that barely re-attack (C6 sixteenths at 120 bpm: rise 3 dB). Space notes about 0.5 s apart in `chip`.
- **Rolls are 15 strokes/s at any bpm** (engine code). On a bell that ringing roll is a shimmering wash, not separate strokes; use it for one held note or a sparkle, not for rhythm.
- **Bell as pad** (general guidance): a two- or three-note chord re-struck once every bar or two at low velocity (0.3–0.4), or a soft `tremolo` on one or two notes, with `reverb` 0.4+, makes a glittering sustained layer above strings or pads. Keep it out of the melody's octave.
- **No slides**: never use `pitch_bend` (fixed pitches). `glide_beats` plays a **glissando**: fast re-struck white-key steps (14–24 per second, a little softer) from the previous note to this one, then this note is struck at the end of the glide time (`"glide_beats": 0.5` = the sweep takes up to half a beat and the note sounds half a beat late). The steps ring on and blur, on purpose.

## Sources
- https://timbreandorchestration.org/isfee/extreme-orchestration/percussion/mallet-percussion (glockenspiel: sparkling high doubling, carries over the orchestra, wears thin when overused, long ring blurs fast passages; single-note rolls and multi-note tremolos are possible)

## Example (4 bars, G major, 3/4, 84 bpm)
A sparse music-box line ending on a high tonic that rings out; harp arpeggios two octaves below.

```json
{
 "bpm": 84,
 "time_signature": "3/4",
 "style": "model",
 "reverb": 0.4,
 "length_beats": 15,
 "tracks": [
  {
   "name": "bell",
   "instrument": "bell",
   "volume": 0.6,
   "notes": [
    {"bar": 1, "pitch": "B5", "start_beat": 0, "duration_beats": 1, "velocity": 0.6, "//": "few notes, lots of space: each one rings for seconds"},
    {"bar": 1, "pitch": "D6", "start_beat": 1, "duration_beats": 1, "velocity": 0.55},
    {"bar": 1, "pitch": "G6", "start_beat": 2, "duration_beats": 1, "velocity": 0.65},
    {"bar": 2, "pitch": "F#6", "start_beat": 3, "duration_beats": 2, "velocity": 0.6},
    {"bar": 2, "pitch": "D6", "start_beat": 5, "duration_beats": 1, "velocity": 0.5},
    {"bar": 3, "pitch": "E6", "start_beat": 6, "duration_beats": 1, "velocity": 0.6},
    {"bar": 3, "pitch": "C6", "start_beat": 7, "duration_beats": 1, "velocity": 0.5},
    {"bar": 3, "pitch": "A5", "start_beat": 8, "duration_beats": 1, "velocity": 0.5},
    {"bar": 4, "pitch": "B5", "start_beat": 9, "duration_beats": 0.5, "velocity": 0.55},
    {"bar": 4, "pitch": "D6", "start_beat": 9.5, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 4, "pitch": "G6", "start_beat": 10, "duration_beats": 2, "velocity": 0.75, "//": "highest note last, on the tonic; let it ring out"}
   ]
  },
  {
   "name": "harp",
   "instrument": "harp",
   "volume": 0.6,
   "notes": [
    {"bar": 1, "pitch": "G3", "start_beat": 0, "duration_beats": 3, "velocity": 0.5, "//": "harp arpeggio two octaves below keeps out of the bell's register"},
    {"bar": 1, "pitch": "D4", "start_beat": 1, "duration_beats": 2, "velocity": 0.5},
    {"bar": 1, "pitch": "B4", "start_beat": 2, "duration_beats": 1, "velocity": 0.5},
    {"bar": 2, "pitch": "D3", "start_beat": 3, "duration_beats": 3, "velocity": 0.5},
    {"bar": 2, "pitch": "A3", "start_beat": 4, "duration_beats": 2, "velocity": 0.5},
    {"bar": 2, "pitch": "F#4", "start_beat": 5, "duration_beats": 1, "velocity": 0.5},
    {"bar": 3, "pitch": "C3", "start_beat": 6, "duration_beats": 3, "velocity": 0.5},
    {"bar": 3, "pitch": "G3", "start_beat": 7, "duration_beats": 2, "velocity": 0.5},
    {"bar": 3, "pitch": "E4", "start_beat": 8, "duration_beats": 1, "velocity": 0.5},
    {"bar": 4, "pitch": "G3", "start_beat": 9, "duration_beats": 3, "velocity": 0.5},
    {"bar": 4, "pitch": "D4", "start_beat": 10, "duration_beats": 2, "velocity": 0.5},
    {"bar": 4, "pitch": "B4", "start_beat": 11, "duration_beats": 1, "velocity": 0.5}
   ]
  }
 ]
}
```
