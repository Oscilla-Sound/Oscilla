# trumpet — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Range F#3–D6, sings best C4–C6. Lips buzzing into a bore and bell: louder is brighter, and loud attacks get a brassy bite. In orchestral writing, save it for fanfares and climaxes (other roles: *When the rules change*).

## Phrase
- Brass use more air than woodwinds, and loud playing uses it up faster. Keep loud phrases short (1–2 bars) with rests between them.
- High notes tire the player fast. One bar near the top is fine; many bars held high is not.
- A trumpet that plays all the time loses its impact. Let it rest, then enter at the important moment.
- **How to write the breath (`model`).** Leave a gap of 0.1 s or more: there is no "breathe" mark. The engine lets the air fade before the gap and starts fresh after it, so don't draw that fade with `dynamics`. Between short loud phrases ½ beat is enough. `check_score` lists a line under `no_breath` when it plays more than 12 s without a gap.

## Changing notes
- Fanfares: tongued notes (default), `accent` on the strong beats, arpeggios of the chord (the natural brass call).
- Repeated notes are the trumpet's rhythmic energy: write them short and tongued (fast triplets or sixteenths are fine).
- Lyrical lines: `"articulation": "legato"` on steps. Large leaps are harder on brass than on other instruments; usually don't string many together (exception: a fanfare arpeggio of the chord, which follows the brass's natural notes).
- Never use `glide_beats` or `pitch_bend`: the trumpet can't slide in Oscilla, and bends are rounded to semitone steps.

## Long notes
- Default vibrato is light; `"expressive"` for a singing climax note, `"none"` for a straight, solemn call.
- Shape with `dynamics`: a crescendo brightens the tone as it swells.

## Register
| Range | Sound | Use |
|---|---|---|
| F#3–B3 | thin, little body | quiet filler, blend with other brass |
| C4–G5 | flexible, warm to bright | melodies, fanfares |
| above G5 | powerful, hard to play soft | short climaxes; usually not `pp` |

## Techniques
| Technique | Use for | JSON |
|---|---|---|
| brassy attack | fanfare, hits | `"articulation": "accent"` or `"marcato"` at `f`–`ff` |
| straight mute | distant, edgy colour, about 7 dB quieter | `"addons": { "mute.straight": 1 }` |
| cup mute | dark, soft, blends with winds and strings | `"addons": { "mute.cup": 1 }` |
| harmon mute | thin, nasal, buzzy (jazz ballad colour) | `"addons": { "mute.harmon": 1 }` |
| flutter-tongue | growl, alarm | `"articulation": "flutter"` |
| trill | festive ornament | `"articulation": "trill"` |

Put a mute on a whole passage (track `addons`), not on single notes: a real player needs several seconds of rest to put a mute in or take it out.

## Partners
- Timpani and low brass on the same downbeats make a fanfare heavy.
- Over full strings it leads easily; under it, keep horns and trombones in the middle and low registers.

## Avoid
- Playing every bar of the piece.
- Long held notes at the top.
- Mutes switching on and off note by note.

## When the rules change
- **Fast tempo (count in seconds).** Measured in `model` (5 ms RMS, time to −6 dB of the held level): the tone builds in 15–155 ms (low and soft is slowest, around C4), and every note is started early by that much, so tongued notes reach −6 dB about 15–35 ms after the beat and slurred (`legato`) ones 15–20 ms. Tongued and slurred notes, soft ones too, are started early by their own build-up, so don't move wind notes ahead of the beat yourself.
  - Slurred lines stay clear down to about 0.1–0.15 s per note (85 % at 0.15 s, 74 % at 0.1 s; share of each note on its new pitch, 16-note scale around D4–D5, velocity 0.7, re-measured 2026-12-28).
  - Fast repeated notes and runs: tongued (default) down to ~0.15 s; below that `staccato`, which stayed clear at 0.1 s (sixteenths at 150 bpm; ~95 % on pitch).
- **Tongued notes in a line (`model`).** When a tongued (non-`legato`) note follows another, the tongue stops the earlier note 30 ms before the new one (never more than 20% of the note), and the new one starts with its tongue push: each note is clearly separated (measured: the 3 ms RMS at the boundary of a 0.15–0.25 s scale dips about −16 dB; the bore rings on a little after the lips stop; slurred runs dip 0–10 dB). For no gap use `legato`. A note left to ring under the next one (two parts on one track) is not stopped. Measured 2026-12-22.
- **`chip` and `retro`.** Notes speak within ~15 ms. Both have a built-in vibrato that `"none"` cannot remove, and the `chip` trumpet scoops slightly into each note. Mutes and other add-ons are `model` only; `trill` and `flutter` play as normal notes. The rest and endurance advice is only musical there.
- **Soft lyrical solo.** Usually the trumpet is for fanfares; exception: a slow, singing melody at `p`–`mf` in C4–C5 with `legato`, default vibrato, often with `mute.cup` or `mute.harmon` for a night or ballad colour (general guidance).
- **Brass section chords.** For full chords put the trumpets on top (C4–G5) with horns and trombones below, and write the chord notes as separate tracks so each part keeps its own line (general guidance).
- **Jazz and big band.** Falls (a fast descent after the note), doits (a rise after it), scoops (from about a half step below), plops (a drop onto the note from above) and shakes (a fast lip trill to the next natural note) are standard there. Oscilla can't sweep the trumpet's pitch, so write them as notes: a fall or doit as 3–5 quick slurred chromatic notes with a `dynamics` fade, a scoop as a short slurred grace note a half step below. A shake is closest to `"articulation": "trill"` (whole tone, `model`). Growl: `flutter`; ballads: `mute.harmon`. Swing eighths: write the long–short rhythm, and use `accent` on off-beats.
- **Film fanfare vs chamber.** Film and game fanfares use `accent`/`marcato` at `f`–`ff` and can play longer than the 1–2 bar rule, if other brass share the load; in chamber music the trumpet plays at `mp`–`mf`, often muted, with the rest rules as written (general guidance).

## Sources
- https://timbreandorchestration.org/isfee/extreme-orchestration/brass/trumpet
- https://timbreandorchestration.org/isfee/extreme-orchestration/brass/introduction
- Jazz brass effects (fall, doit, shake, scoop, plop): https://www.evanrogersmusic.com/blog-contents/big-band-arranging/articulation
- Speech times and slur/tongue settling: measured by rendering single notes and 16-note scale runs in Oscilla (`renderMusicToFile`, 5 ms RMS envelope, 30 ms autocorrelation pitch tracker), 2026-12-22.

## Example (4 bars, C major, 112 bpm)
An accented arpeggio fanfare, tongued triplet repeated notes into G5, a quieter slurred answer, and a final long E5 that swells to `ff` with expressive vibrato.

```json
{
 "bpm": 112,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.25,
 "length_beats": 16,
 "tracks": [
  {
   "name": "trumpet",
   "instrument": "trumpet",
   "volume": 0.75,
   "dynamics": [
    {
     "beat": 0,
     "level": "f"
    },
    {
     "beat": 8,
     "level": "mf"
    },
    {
     "beat": 12,
     "level": "mp"
    },
    {
     "beat": 15,
     "level": "ff"
    }
   ],
   "notes": [
    {
     "bar": 1,
     "pitch": "C4",
     "start_beat": 0,
     "duration_beats": 0.75,
     "articulation": "accent"
    },
    {
     "bar": 1,
     "pitch": "G4",
     "start_beat": 1,
     "duration_beats": 0.5
    },
    {
     "bar": 1,
     "pitch": "C5",
     "start_beat": 1.5,
     "duration_beats": 0.5,
     "//": "arpeggio = natural brass fanfare"
    },
    {
     "bar": 1,
     "pitch": "E5",
     "start_beat": 2,
     "duration_beats": 2,
     "articulation": "accent"
    },
    {
     "bar": 2,
     "pitch": "D5",
     "start_beat": 4,
     "duration_beats": 0.33
    },
    {
     "bar": 2,
     "pitch": "D5",
     "start_beat": 4.33,
     "duration_beats": 0.33
    },
    {
     "bar": 2,
     "pitch": "D5",
     "start_beat": 4.67,
     "duration_beats": 0.33,
     "//": "repeated notes tongued: brass energy"
    },
    {
     "bar": 2,
     "pitch": "G5",
     "start_beat": 5,
     "duration_beats": 2,
     "articulation": "accent"
    },
    {
     "bar": 3,
     "pitch": "E5",
     "start_beat": 8,
     "duration_beats": 1
    },
    {
     "bar": 3,
     "pitch": "D5",
     "start_beat": 9,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 3,
     "pitch": "C5",
     "start_beat": 10,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 3,
     "pitch": "D5",
     "start_beat": 11,
     "duration_beats": 1,
     "articulation": "legato"
    },
    {
     "bar": 4,
     "pitch": "E5",
     "start_beat": 12,
     "duration_beats": 3.5,
     "articulation": "legato",
     "vibrato": "expressive",
     "//": "swell on the last note, then rest"
    }
   ]
  }
 ]
}
```
