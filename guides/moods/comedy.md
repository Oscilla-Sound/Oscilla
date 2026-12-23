# comedy — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes.

## Purpose & feel
A clumsy character, a sneaking thief, a mini-game, a funny cutscene, a "something went wrong" moment. The music is light on its feet: short notes, lots of space, a tune that tiptoes, and a few jokes that land because the texture is thin enough to hear them (a slide, a sudden stop, a wrong-sounding note that turns out right). A loop for a scene, or a short cue matched to the action.

## Settings
- **bpm** 112–144 for bouncy and busy; 88–104 for a sneaky tiptoe.
- **Meter** 4/4 (oom-pah on 1 and 3, pah on 2 and 4) or 2/4 feel; 3/4 for a clumsy waltz; 6/8 for a galumphing march.
- **Mode**: major for silly and cheerful; minor (or major with chromatic neighbours) for sneaky.
- **Length** 8–16 bars per loop; a single gag can be 1–2 bars (a "sting").
- **Style** `model` (pizzicato, clarinet, trombone and xylophone have real articulation there); `chip` for a cartoon game (fast arps and pitch slides on `lead_8bit`).
- `reverb` 0.12–0.2: a dry, close room keeps staccato crisp.

## Palette & roles
Oscilla has **no bassoon and no tuba**. Use what plays their parts:
| Role | First choice | Alternatives |
|---|---|---|
| Tiptoe melody (the "bassoon" line) | `clarinet` low (C4–A4 chalumeau and throat), `staccato` | `cello` `staccato` (C3–A4), `pizzicato`, `oboe` staccato for a nasal joke |
| Oom (the "tuba" part) | `trombone` `staccato` on 1 and 3 (F2–C3) | `contrabass` `pizzicato`, `bass_synth` short notes |
| Pah (afterbeats) | `pizzicato` two-note chords on 2 and 4 | `piano` `staccato` chords, `acoustic_guitar` `staccato` |
| Answers / jokes | `xylophone` (glissando with `glide_beats`), trombone slide (`pitch_bend`) | `harp` glissando, `lead_8bit` pitch bend (slide-whistle), `flute` trill |
| Percussion | optional and light: rimshot `C#2`, closed hat; a single kick or crash as a "bonk" | none (the example has none) |

## Density targets (check with `check_score`; targets, not hard rules)
- **Tracks** 3–5 (example 4).
- **avg active** 1–2 (example 1.3 → 0.9 with `section_bars: 4`). Staccato notes sound for 45% of their length, so the numbers stay low even when every beat has a note.
- **max busy** ≤ 2 (example 1: only the melody has 4+ notes in a bar).
- **Melody** 3–5 notes per bar (example clarinet 4.1), most of them short.
- **Whole ensemble silent** 15–30% (example 25.6%): unusually high on purpose. Comedy lives in the gaps between short notes and in the one full stop.
- **Jokes**: one per 4 bars at most (example: the trombone slide in bar 4, the full stop and xylophone glissando in bar 7). A gag repeated too often stops being funny; vary it the second time.

## Form
- 8 bars: A (4) ending with a gag, A′ (4) that climbs, stops dead, and recovers. 16 bars: A A′ B A″, B in the relative minor or with the melody passed to another instrument.
- The **surprise rest**: everyone hits beat 1 together (`accent`), then a beat or more of silence, then one small sound (a glissando, a single pluck) before the tune resumes.
- In a cue matched to action, put a hit (accent, chord, cymbal) on each event; between events, keep the tiptoe going.

## Harmony & melody tips
- Plain harmony makes the jokes readable: I–V7 (oom-pah), I–IV–V7–I, a ii–V for a cheeky turn. One chord per bar.
- Chromatic neighbour notes on the off-beat (`A4 G#4 A4`) give the "sneaky" sound; a chromatic run down into the cadence gives the "oops".
- Leaps of an octave or more in the melody, followed by a step back, sound clumsy in a good way.
- A deliberate "wrong" note (a semitone off the expected cadence note, held for an eighth) followed by the right one is a classic musical joke: once per piece.

## Notes, accidentals and meter
Write sharps as `#` and flats as `b` (`"G#4"`, `"Bb2"`); `"F4"` is F natural. Oscilla only hears the pitch, so spell in your key.
- **Scales**: F major `F G A Bb C D E` (example); C major for the simplest sound. Major pentatonic (`F G A C D`) for an innocent tune.
- **Chromatic neighbours and passing notes**: on the weak half of the beat (`x.5`), left by step: `A4 G#4 A4`, `E5 Eb5 D5`. They are the comedy colour here; up to one per bar is fine.
- **Sneaky minor**: D minor `D E F G A Bb C` with C# only on the V chord (`A C# E`); a tiptoe in staccato quarters on 1 and 3 with pizz afterbeats.
- **Slides**: on `trombone` (and strings, voice, synths) a long comic slide is a `pitch_bend` across a held note, e.g. `[{"t":0,"cents":0},{"t":0.3,"cents":0},{"t":1,"cents":-700}]` (holds, then falls a 5th). `glide_beats` alone moves to the new pitch quickly (≤ 0.12 s) at the end of the glide time, so it sounds like a slur, not a "wah-wahh". On `xylophone`, `piano`, `harp` and `pizzicato`, `glide_beats` plays a **white-key glissando** into the note.
- **Rhythm**: eighths at 90% length or `staccato`, quarter-note oom-pah, a dotted eighth + sixteenth (`0.75` + `0.25`) for a skip. Light swing (`"swing": 0.6`) gives a jaunty strut; it applies to every track.
- **Meter**: 4/4 or 2/4 by default; 3/4 waltz-time with the oom on 1 and a heavy accent makes an elephant dance.

## Avoid
- Sustained brass or pad chords under the tune: they weigh the texture down.
- Reverb over ~0.25: staccato turns into mush.
- Two busy lines in the same register (clarinet tune plus a clarinet-range ostinato).
- Every joke at full volume: a gag is funnier when the surroundings are soft.
- Long trombone or bass notes at 130+ bpm without `staccato`: the trombone guide asks for ≥ ~0.25 s per tongued note around F3, longer lower.

## When the rules change
- **Slapstick / chase**: 150–180 bpm, the pizzicato or `xylophone` takes sixteenths (both speak in 5–15 ms; pizzicato guide), a snare roll into each hit, more percussion.
- **Sneaky / heist**: 88–104 bpm, minor, the "bassoon" line on `clarinet` or `cello` `staccato` in the low register, a walking pizzicato bass, fewer gags.
- **Awkward silence / fail sting**: 2 bars; a descending trombone `pitch_bend` (three notes, each sagging, the last one falling) or a chip `lead_8bit` sliding down.
- **Cartoon chip**: `chip`, `lead_8bit` melody with octave leaps, `bass_synth` octave oom-pah, `pitch_bend` slide-whistle on a second `lead_8bit`; humanize 0.
- **Departure from basics.md**: much more silence than usual (15–30%); the "breath" is a joke, not a phrase end.

## Sources
- Alan Belkin, "Orchestration – An Orchestral Character Glossary": https://alanbelkinmusic.com/orchestration-an-orchestral-character-glossary/ (playful/funny: lightness, lots of rests, high staccato, pizzicato strings, bassoon staccato, no sustained brass; caricature by giving one instrument another's typical line).
- Music Files, "Humour in Music": https://www.mfiles.co.uk/humour-in-music.htm (surprise, anti-climax, deliberate wrong notes, exaggerated tempo, mickey-mousing, sliding effects such as trombone slides and slide whistles).
- Soundfly Flypaper, "When Film Music Is a Mickey Mouse Operation": https://flypaper.soundfly.com/write/film-music-mickey-mouse-operation/ (a musical accent for each on-screen action, hits timed to punches).
- Instrument limits: `guides/instruments/trombone.md` (tongued note lengths, `staccato` at speed, `pitch_bend` falls and scoops), `guides/instruments/pizzicato.md`, `guides/instruments/clarinet.md`. `glide_beats` / glissando behaviour: SKILL.md score table.
- Density numbers: measured with `check_score` and `render --check` on the example below. Instrument substitutions, joke frequency and the variants: general guidance.

## Example (8-bar loop, F major, 132 bpm, `model`)
F | C7 | F | (gag) || F | Bb | C7 (full stop) | F–C7. Low clarinet tiptoes in staccato with chromatic neighbours; trombone oom on 1 and 3 with a slow `pitch_bend` slide down a 5th in bar 4; pizzicato afterbeats; in bar 7 clarinet and trombone hit beat 1 and stop, and a xylophone glissando (`glide_beats`) from C5 up to C7 picks the tune up again. `check_score` (`section_bars: 4`): 4 tracks, avg active 1.3 → 0.9, max busy 1, clarinet 4.1 notes/bar, ensemble silent 25.6%. Render: 14.5 s, no warnings, clipped 0, limiter 0 dB; loop seam: no click.

```json
{
 "title": "Pickpocket Penguin (comedy loop)",
 "bpm": 132,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.18,
 "loop": true,
 "length_beats": 32,
 "tracks": [
  {
   "name": "clarinet",
   "instrument": "clarinet",
   "volume": 0.8,
   "notes": [
    {"bar": 1, "pitch": "C4", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.7, "articulation": "staccato", "//": "low clarinet, staccato: the bassoon-like tiptoe line"},
    {"bar": 1, "pitch": "F4", "start_beat": 0.5, "duration_beats": 0.5, "velocity": 0.6, "articulation": "staccato"},
    {"bar": 1, "pitch": "A4", "start_beat": 1, "duration_beats": 0.5, "velocity": 0.65, "articulation": "staccato"},
    {"bar": 1, "pitch": "G#4", "start_beat": 1.5, "duration_beats": 0.5, "velocity": 0.55, "articulation": "staccato", "//": "chromatic neighbour on the off-beat"},
    {"bar": 1, "pitch": "A4", "start_beat": 2, "duration_beats": 0.5, "velocity": 0.65, "articulation": "staccato"},
    {"bar": 1, "pitch": "F4", "start_beat": 3, "duration_beats": 0.5, "velocity": 0.6, "articulation": "staccato"},
    {"bar": 2, "pitch": "E4", "start_beat": 4, "duration_beats": 0.5, "velocity": 0.65, "articulation": "staccato"},
    {"bar": 2, "pitch": "G4", "start_beat": 4.5, "duration_beats": 0.5, "velocity": 0.55, "articulation": "staccato"},
    {"bar": 2, "pitch": "Bb4", "start_beat": 5, "duration_beats": 0.5, "velocity": 0.65, "articulation": "staccato"},
    {"bar": 2, "pitch": "A4", "start_beat": 5.5, "duration_beats": 0.5, "velocity": 0.55, "articulation": "staccato"},
    {"bar": 2, "pitch": "G4", "start_beat": 6, "duration_beats": 1, "velocity": 0.6, "articulation": "staccato"},
    {"bar": 3, "pitch": "C4", "start_beat": 8, "duration_beats": 0.5, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 3, "pitch": "F4", "start_beat": 8.5, "duration_beats": 0.5, "velocity": 0.6, "articulation": "staccato"},
    {"bar": 3, "pitch": "A4", "start_beat": 9, "duration_beats": 0.5, "velocity": 0.65, "articulation": "staccato"},
    {"bar": 3, "pitch": "G#4", "start_beat": 9.5, "duration_beats": 0.5, "velocity": 0.55, "articulation": "staccato"},
    {"bar": 3, "pitch": "A4", "start_beat": 10, "duration_beats": 0.5, "velocity": 0.65, "articulation": "staccato"},
    {"bar": 3, "pitch": "C5", "start_beat": 10.5, "duration_beats": 0.5, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 3, "pitch": "F5", "start_beat": 11, "duration_beats": 0.5, "velocity": 0.8, "articulation": "accent"},
    {"bar": 5, "pitch": "A4", "start_beat": 16, "duration_beats": 0.5, "velocity": 0.7, "articulation": "staccato", "//": "A': same tiptoe, now climbing"},
    {"bar": 5, "pitch": "C5", "start_beat": 16.5, "duration_beats": 0.5, "velocity": 0.6, "articulation": "staccato"},
    {"bar": 5, "pitch": "F5", "start_beat": 17, "duration_beats": 0.5, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 5, "pitch": "E5", "start_beat": 18, "duration_beats": 0.5, "velocity": 0.6, "articulation": "staccato"},
    {"bar": 5, "pitch": "Eb5", "start_beat": 18.5, "duration_beats": 0.5, "velocity": 0.55, "articulation": "staccato"},
    {"bar": 5, "pitch": "D5", "start_beat": 19, "duration_beats": 0.5, "velocity": 0.65, "articulation": "staccato"},
    {"bar": 6, "pitch": "D5", "start_beat": 20, "duration_beats": 0.5, "velocity": 0.65, "articulation": "staccato"},
    {"bar": 6, "pitch": "Bb4", "start_beat": 20.5, "duration_beats": 0.5, "velocity": 0.55, "articulation": "staccato"},
    {"bar": 6, "pitch": "F4", "start_beat": 21, "duration_beats": 0.5, "velocity": 0.6, "articulation": "staccato"},
    {"bar": 6, "pitch": "D4", "start_beat": 21.5, "duration_beats": 0.5, "velocity": 0.55, "articulation": "staccato"},
    {"bar": 7, "pitch": "C4", "start_beat": 24, "duration_beats": 0.5, "velocity": 0.75, "articulation": "accent"},
    {"bar": 8, "pitch": "F4", "start_beat": 28, "duration_beats": 0.5, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 8, "pitch": "A4", "start_beat": 29, "duration_beats": 0.5, "velocity": 0.6, "articulation": "staccato"},
    {"bar": 8, "pitch": "G4", "start_beat": 30, "duration_beats": 0.5, "velocity": 0.6, "articulation": "staccato"},
    {"bar": 8, "pitch": "E4", "start_beat": 30.5, "duration_beats": 0.5, "velocity": 0.55, "articulation": "staccato"}
   ]
  },
  {
   "name": "oom trombone",
   "instrument": "trombone",
   "volume": 0.6,
   "notes": [
    {"bar": 1, "pitch": "F2", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.7, "articulation": "staccato", "//": "oom on 1 and 3: the trombone plays the tuba's part"},
    {"bar": 1, "pitch": "C3", "start_beat": 2, "duration_beats": 0.5, "velocity": 0.6, "articulation": "staccato"},
    {"bar": 2, "pitch": "C3", "start_beat": 4, "duration_beats": 0.5, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 2, "pitch": "G2", "start_beat": 6, "duration_beats": 0.5, "velocity": 0.6, "articulation": "staccato"},
    {"bar": 3, "pitch": "F2", "start_beat": 8, "duration_beats": 0.5, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 3, "pitch": "C3", "start_beat": 10, "duration_beats": 0.5, "velocity": 0.6, "articulation": "staccato"},
    {"bar": 4, "pitch": "C3", "start_beat": 12, "duration_beats": 0.5, "velocity": 0.65, "articulation": "staccato"},
    {"bar": 4, "pitch": "F3", "start_beat": 13, "duration_beats": 2.8, "velocity": 0.7, "pitch_bend": [{"t": 0, "cents": 0},{"t": 0.3, "cents": 0},{"t": 1, "cents": -700}], "//": "the gag: hold, then a slow slide down a fifth (pitch_bend)"},
    {"bar": 5, "pitch": "F2", "start_beat": 16, "duration_beats": 0.5, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 5, "pitch": "C3", "start_beat": 18, "duration_beats": 0.5, "velocity": 0.6, "articulation": "staccato"},
    {"bar": 6, "pitch": "Bb2", "start_beat": 20, "duration_beats": 0.5, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 6, "pitch": "F2", "start_beat": 22, "duration_beats": 0.5, "velocity": 0.6, "articulation": "staccato"},
    {"bar": 7, "pitch": "C3", "start_beat": 24, "duration_beats": 0.5, "velocity": 0.75, "articulation": "accent", "//": "bar 7: everyone hits beat 1, then a full stop"},
    {"bar": 8, "pitch": "F2", "start_beat": 28, "duration_beats": 0.5, "velocity": 0.7, "articulation": "staccato"},
    {"bar": 8, "pitch": "C3", "start_beat": 30, "duration_beats": 0.5, "velocity": 0.6, "articulation": "staccato"}
   ]
  },
  {
   "name": "pah pizz",
   "instrument": "pizzicato",
   "volume": 0.55,
   "notes": [
    {"bar": 1, "pitch": ["A3", "C4"], "start_beat": 1, "duration_beats": 0.5, "velocity": 0.5, "//": "pah on 2 and 4"},
    {"bar": 1, "pitch": ["A3", "C4"], "start_beat": 3, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 2, "pitch": ["G3", "Bb3"], "start_beat": 5, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 2, "pitch": ["G3", "Bb3"], "start_beat": 7, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 3, "pitch": ["A3", "C4"], "start_beat": 9, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 3, "pitch": ["A3", "C4"], "start_beat": 11, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 4, "pitch": ["G3", "Bb3"], "start_beat": 13, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 4, "pitch": ["G3", "Bb3"], "start_beat": 15, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 5, "pitch": ["A3", "C4"], "start_beat": 17, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 5, "pitch": ["A3", "C4"], "start_beat": 19, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 6, "pitch": ["F3", "D4"], "start_beat": 21, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 6, "pitch": ["F3", "D4"], "start_beat": 23, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 8, "pitch": ["A3", "C4"], "start_beat": 29, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 8, "pitch": ["A3", "C4"], "start_beat": 31, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 8, "pitch": ["G3", "Bb3", "E4"], "start_beat": 31, "duration_beats": 0.5, "velocity": 0.5}
   ]
  },
  {
   "name": "xylophone",
   "instrument": "xylophone",
   "volume": 0.4,
   "notes": [
    {"bar": 4, "pitch": "C6", "start_beat": 12, "duration_beats": 0.5, "velocity": 0.55, "//": "answer while the trombone slides"},
    {"bar": 4, "pitch": "A5", "start_beat": 12.5, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 7, "pitch": "C5", "start_beat": 25.5, "duration_beats": 0.5, "velocity": 0.45, "//": "after the full stop: a glissando up"},
    {"bar": 7, "pitch": "C7", "start_beat": 27, "duration_beats": 0.5, "velocity": 0.6, "glide_beats": 0.75}
   ]
  }
 ]
}
```
