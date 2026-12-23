# drum_kit — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

A physical acoustic kit. Pitch picks the drum (range B1–D#3); other pitches are skipped with a warning. `duration_beats` barely matters for hits; it matters for a choked crash.

## Groove
- In a rock/pop backbeat, the kick anchors the downbeats (beats 1 and 3), the snare plays the backbeat (2 and 4), the hi-hat keeps time in even eighths (other grooves: see *When the rules change*). Kick and snare alone already carry a groove; the hat adds motion.
- Write one bar and loop it with track `"repeat": { "times": N, "every_beats": 4 }`. Write a separate bar (or a second track) for fills and crashes.
- Vary the kick a little (an extra kick on the "and" of 3) rather than changing the snare: the backbeat is what listeners hold on to.

## Pieces
| Piece | Pitch | Use |
|---|---|---|
| kick | `C2` | downbeats; `"addons": {"kick.mute": 1}` for a short, dead thump |
| snare | `D2` | backbeat 0.8–1.0; ghost notes at 0.2–0.3 between hits |
| side stick / clap | `C#2` / `D#2` | soft ballad backbeat / pop backbeat |
| hi-hat | `F#2` closed, `G#2` pedal, `A#2` open | time; `"hat.open": 0.3–0.6` for a half-open wash |
| toms | `F2 G2 A2 B2 C3 D3` (low → high) | fills |
| crash / ride | `C#3` / `D#3` | crash at section starts; ride instead of hats for a bigger chorus |

## Dynamics and fills
- Hats 0.4–0.6, louder on the beat than off it; kick and snare 0.8–1.0. Hats at 1.0 sound harsh.
- Put a fill in the **last bar of a phrase** (every 4 or 8 bars), from a single beat up to a whole bar. Typical: snare sixteenths, then toms high → low, landing on crash + kick on the next downbeat.
- Snare rolls: `"articulation": "tremolo"` (single strokes) or add `"snare.buzz": 1` for a buzz roll; use track `dynamics` for a crescendo. `drum.flam` / `drum.drag` thicken single accents.
- `"articulation": "choke"` on a crash cuts it at the note end: a sharp stop.

## Partners
- Bass: put bass notes on the kick hits. Keep drums `volume` 0.6–0.8 so they sit under the melody.
- Sad or very quiet pieces: usually no drums, or only side stick and a soft closed hat.

## Avoid
- A fill in every bar, or a crash on every downbeat (usually; exception: a short climactic passage may crash every bar or two).
- All hits at the same velocity: it sounds like a drum machine (exception: when that is the point, as in four-on-the-floor or `chip`; then also set `humanize: 0`).
- Pitches outside the drum map: never (engine limit: they are skipped with a warning).

## When the rules change
Measured with `renderMusicToFile` (reverb 0, humanize 0, velocity 0.7–0.8). "Ring" = time for a single hit to fall 20 / 40 dB below its peak. "Rise" = how many dB each stroke of a repeated pattern jumps above the tail of the one before: about 10 dB or more reads as separate hits, about 5 dB or less runs together (rule of thumb).
- **Fast hats.** Closed hat `F#2` rings 0.03 / 0.06 s, so 16ths stay crisp at any tempo (rise 44 dB at 200 bpm; 25 dB even for 32nds at 170). Open hat `A#2` rings 0.27 / 0.5 s: open-hat 16ths at 170 bpm smear (rise 8 dB). For fast washy hats use `F#2` + `"hat.open": 0.5` (26 dB at 170).
- **Fast snare.** Snare 16ths stay clear up to 200 bpm (rise 12 dB, 75 ms apart); 32nds at 170 bpm (44 ms) already sound like a roll (6 dB).
- **Fast kick.** The `model` kick booms 0.82 / 1.85 s. Double-kick 16ths smear at 170–200 bpm (rise 6 / 4 dB); `"kick.mute": 1` roughly doubles the separation (11 / 10 dB). For metal-style double kick, mute the kick or keep it to eighths.
- **Rolls count in seconds, not beats.** `tremolo` re-strikes 15 times a second whatever the bpm (renderer code), so a roll shorter than ~0.07 s is one hit: at 170 bpm a sixteenth-note "roll" is a single stroke. Give rolls a beat or more, or write the strokes out.
- **`chip` / `retro`.** No physical kit: the add-ons (`hat.open`, `kick.mute`, `snare.buzz`, `drum.flam`, `drum.drag`, `snare.off`) and `choke` do nothing (the add-ons get a "had no effect" warning, `choke` none), and `duration_beats` never shortens a hit (measured: a crash rings 2.4 s in `retro`, 0.9 s in `chip`, choked or not). Use the open hat `A#2` instead of `hat.open`, write grace notes as separate hits, and leave space after crashes. `chip` drums are NES noise/triangle bursts; use `humanize: 0` for a tight machine groove.
- **Four-on-the-floor** (disco, house, techno, dance-pop): the kick plays every beat, snare or clap on 2 and 4, hats fill the eighths or sixteenths. Here the kick on every beat is the groove, not clutter.
- **Half-time feel**: same bpm, snare only on beat 3, a sparser kick, hats or ride keep steady eighths. A heavy, slower-feeling bridge without a tempo change.
- **Ballads and no-kick sections** (general guidance): side stick `C#2` instead of snare, ride or closed hat at 0.3–0.4, or hats alone for a verse; dropping kick and snare for a breakdown makes their return bigger. Oscilla has no brushes; side stick and soft hats are the closest.
- **Orchestral and cinematic music** (general guidance): no looping groove; the kit pieces act as orchestral percussion: single kick accents with the timpani, a snare roll crescendo into a section, a choked crash, a tom march pattern.

## Sources
- https://www.drumeo.com/beat/how-to-be-a-rock-drummer/ (kick/backbeat/hat roles, fills as transitions, fill lengths)
- https://www.soundbrenner.com/blogs/articles/four-on-the-floor (kick on every beat, snare/clap on 2 and 4, hats fill subdivisions; disco, house, techno, dance-pop)
- https://www.soundbrenner.com/blogs/articles/half-time-feel (snare to beat 3, opened-up kick, steady hats or ride, same tempo)
- https://timbreandorchestration.org/isfee/extreme-orchestration/percussion/drums (orchestral bass drum: single accents, often with timpani)

## Example (4 bars, 4/4, 100 bpm)
Two groove bars (crash to open, ghost notes and an open hat in bar 2), a half-bar fill in bar 3, crash + kick landing in bar 4.

```json
{
 "bpm": 100,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.18,
 "reverb_type": "room",
 "length_beats": 16,
 "tracks": [
  {
   "name": "drums",
   "instrument": "drum_kit",
   "volume": 0.6,
   "notes": [
    {"bar": 1, "pitch": "C#3", "start_beat": 0, "velocity": 0.8, "//": "crash on the first downbeat of the section"},
    {"bar": 1, "pitch": "C2", "start_beat": 0, "velocity": 0.95},
    {"bar": 1, "pitch": "F#2", "start_beat": 0.5, "velocity": 0.4},
    {"bar": 1, "pitch": "F#2", "start_beat": 1, "velocity": 0.55},
    {"bar": 1, "pitch": "D2", "start_beat": 1, "velocity": 0.9, "//": "backbeat: snare on 2 and 4"},
    {"bar": 1, "pitch": "F#2", "start_beat": 1.5, "velocity": 0.4},
    {"bar": 1, "pitch": "F#2", "start_beat": 2, "velocity": 0.55},
    {"bar": 1, "pitch": "C2", "start_beat": 2, "velocity": 0.85},
    {"bar": 1, "pitch": "F#2", "start_beat": 2.5, "velocity": 0.4},
    {"bar": 1, "pitch": "C2", "start_beat": 2.5, "velocity": 0.75},
    {"bar": 1, "pitch": "F#2", "start_beat": 3, "velocity": 0.55},
    {"bar": 1, "pitch": "D2", "start_beat": 3, "velocity": 0.9},
    {"bar": 1, "pitch": "F#2", "start_beat": 3.5, "velocity": 0.4},
    {"bar": 2, "pitch": "F#2", "start_beat": 4, "velocity": 0.55},
    {"bar": 2, "pitch": "C2", "start_beat": 4, "velocity": 0.95},
    {"bar": 2, "pitch": "F#2", "start_beat": 4.5, "velocity": 0.4},
    {"bar": 2, "pitch": "F#2", "start_beat": 5, "velocity": 0.55},
    {"bar": 2, "pitch": "D2", "start_beat": 5, "velocity": 0.9},
    {"bar": 2, "pitch": "F#2", "start_beat": 5.5, "velocity": 0.4},
    {"bar": 2, "pitch": "D2", "start_beat": 5.75, "velocity": 0.25, "//": "ghost note: very soft"},
    {"bar": 2, "pitch": "F#2", "start_beat": 6, "velocity": 0.55},
    {"bar": 2, "pitch": "C2", "start_beat": 6, "velocity": 0.85},
    {"bar": 2, "pitch": "F#2", "start_beat": 6.5, "velocity": 0.4},
    {"bar": 2, "pitch": "C2", "start_beat": 6.5, "velocity": 0.75},
    {"bar": 2, "pitch": "F#2", "start_beat": 7, "velocity": 0.55},
    {"bar": 2, "pitch": "D2", "start_beat": 7, "velocity": 0.9},
    {"bar": 2, "pitch": "A#2", "start_beat": 7.5, "velocity": 0.4, "//": "open hat on the last offbeat lifts into the fill"},
    {"bar": 2, "pitch": "D2", "start_beat": 7.75, "velocity": 0.25},
    {"bar": 3, "pitch": "F#2", "start_beat": 8, "velocity": 0.55},
    {"bar": 3, "pitch": "C2", "start_beat": 8, "velocity": 0.95},
    {"bar": 3, "pitch": "F#2", "start_beat": 8.5, "velocity": 0.4},
    {"bar": 3, "pitch": "F#2", "start_beat": 9, "velocity": 0.55},
    {"bar": 3, "pitch": "D2", "start_beat": 9, "velocity": 0.9},
    {"bar": 3, "pitch": "D2", "start_beat": 9.5, "velocity": 0.55, "//": "fill in the last bar of the phrase: snare, then toms high to low"},
    {"bar": 3, "pitch": "D2", "start_beat": 9.75, "velocity": 0.65},
    {"bar": 3, "pitch": "D3", "start_beat": 10, "velocity": 0.75},
    {"bar": 3, "pitch": "D3", "start_beat": 10.25, "velocity": 0.8},
    {"bar": 3, "pitch": "C3", "start_beat": 10.5, "velocity": 0.8},
    {"bar": 3, "pitch": "A2", "start_beat": 10.75, "velocity": 0.85},
    {"bar": 3, "pitch": "F2", "start_beat": 11, "velocity": 0.9},
    {"bar": 3, "pitch": "F2", "start_beat": 11.25, "velocity": 0.95},
    {"bar": 3, "pitch": "C2", "start_beat": 11.5, "velocity": 0.9},
    {"bar": 4, "pitch": "C#3", "start_beat": 12, "velocity": 0.85, "duration_beats": 2, "//": "crash + kick land the next section"},
    {"bar": 4, "pitch": "C2", "start_beat": 12, "velocity": 0.95}
   ]
  }
 ]
}
```
