# boss — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes. Read `basics.md` first: this guide sets the boss values and says where boss music departs from it and from a regular battle.

## Purpose & feel
A single, dangerous opponent: heavier and darker than a regular battle, with a sense of scale and of stakes rising. Usually a **loop** (fights last minutes), often in **phases** that the game can switch between; a final phase may be a separate, bigger loop.

## Settings
- **bpm** 150–180 (SKILL.md §4). For a long fight, a slower, more ominous phase 1 and a faster phase 2 is a common shape (source below).
- **Meter** 7/4 (2+2+3) or 5/4 (3+2 or 2+3); accent the start of each group. 4/4 with off-beat brass hits is the fallback.
- **Mode** harmonic minor: i–iv–V–i, i–VI–iv–V, i–VII–VI–V; the raised 7th (D# in E minor) and the ♭6 over V give the menace.
- **Length** 8–16 bars per phase; 2 phases, or 3 with a short final one.
- **Style** `model` orchestral, `retro` for a 16-bit boss (see `examples/boss_battle_7_4.json`), `chip` for 8-bit. `reverb` 0.15–0.25 for a tight, fast fight; 0.4–0.5 with a full orchestra and a grand, tragic tone (see *Space* in `basics.md`).

## Palette & roles
SKILL.md lists "everything" for bosses: that means a wide palette **across phases**, not every instrument at once.
- **Melody**: unison horns (half notes on the groups); trumpet doubles in the last phase. A villain motif (3–5 notes) that returns in every phase.
- **Harmony bed** (one): string_section `tremolo` *or* choir *or* organ, mid register; trombone `marcato` root+fifth on the group starts adds weight without a second bed.
- **Busy layer**: one pitched ostinato in eighths (violin, or `retro`/`chip` arps), its accents on the 2+2+3 groups; plus drums. At 150–180 bpm the same speed limits as `battle` apply: cello and section 8ths with `accent`, bowed bass in quarters or longer, brass ≥ ~0.25 s or `staccato`.
- **Bass**: contrabass roots held a whole bar, or `bass_synth`/`pizzicato` for a pulse.
- **Percussion**: kick on each group start, snare between; timpani on tonic and dominant, a roll into each new phase.

## Density targets
From measurement (`check_score`): the 7/4 `retro` example has 7 tracks, 4.9 average active, 5 busy (drums, bass, arps, violin and stabs all count); the orchestral example below has 4.8 → 6.3 active and 2 busy.
- **Tracks:** 6–9 in all; phase 1 about 4–5 average active, the climax phase about 6–7. Over ~8 average for more than one phrase is a wall.
- **Max busy** ≤ 5 in `retro`/`chip` (thin voices), ≤ 4 in `model`; at most two pitched fast figures (`max_fast`), differing in register; the `retro` example has 3.
- **Silence:** 2–5 %: one or two **general pauses** (a beat or more where everything stops) before the phase change or at the loop point. The example measures 3.6 %.
- **Tutti:** only in the climax phase, and only on the strong groups.

## Form
- **Phase 1** (threat): bed, ostinato, motif in horns, drums; trombones, trumpet and choir held back.
- **General pause** with a timpani roll before it.
- **Phase 2** (climax): motif higher or doubled, trombones join, dynamics `f`–`ff`. The one peak.
- **Final phase** (optional, separate loop): a tempo increase or a key change (source below); one such change is usually enough, e.g. +5–10 bpm or a semitone up (general guidance).

## Harmony, rhythm & melody tips
- Keep the ostinato on tonic and fifth; let the bass and the bed carry the chord changes.
- Leave the last beat of a 7/4 bar open now and then: the gap makes the 3-group audible.
- Move the motif in long notes; the speed lives in the ostinato and drums.

## Notes, accidentals and meter
Write sharps as `#` and flats as `b` (`"D#4"`, `"Bb3"`); `"C5"` is C natural. Oscilla only hears the pitch, so spell in the key you chose.
- **Scales on E** (the example's key): harmonic minor `E F# G A B C D#`; natural minor `E F# G A B C D`; Phrygian `E F G A B C D` (F natural: a semitone above the tonic). D minor equivalents: `D E F G A Bb C#`, Phrygian Eb.
- **Leading tone D#**: on the dominant `B D# F#` (V) and the diminished `D# F# A` (vii°), at each cadence and at the end of a phase. The **augmented 2nd C–D#** (3 semitones, from harmonic minor) is the villain colour: let the motif or ostinato step through it (B C D# E). It sounds exotic, so use it at cadences and in the motif, not in every bar.
- **♭6 over V**: C natural sounding over the B major chord (a minor 9th above the root) is the menace the settings mention; resolve it down to B.
- **Tritone** (6 semitones): A–D# is inside E harmonic minor; E–Bb is outside it. A motif of 3–5 notes with one semitone and one tritone (e.g. `E4 F4 E4 Bb3`) is instantly threatening; a held tritone in the bed (A + D#) belongs before a phase change or a general pause.
- **Phrygian ♭II**: i–♭II (Em–F, `F A C`) as a two-chord vamp under the ostinato is darker than i–iv; keep the drone or bass on E.
- **Chromatic notes**: chromatic neighbours in the ostinato (`E F E D#`) on weak eighths; strong beats of the motif on chord tones or the leading tone.
- **Melody**: the motif in long notes in about an octave (horns E4–E5 in the example, the trumpet doubling it in phase 2); for more lift, the climax phase can take it an octave higher on trumpet. The highest note comes once, in the climax phase.
- **Meter 7/4 2+2+3** (`"7/4"`, bpm in quarters): group starts at bar offsets `0`, `2`, `4`; give those notes the kick and higher `velocity` (Oscilla adds no accents). **5/4** (`"5/4"`): 3+2 → `0`, `3`, or 2+3 → `0`, `2`. **7/8** (`"7/8"`, bpm in eighths) is the same groups at eighth-note speed.
- **Grouping dissonance in 4/4**: a 3-eighth ostinato cell (or 3+3+2: `0`, `1.5`, `3`) against the 4/4 drums, or brass hits displaced by an eighth, gives an odd-meter lurch without leaving 4/4.
- **Changes between phases**: Oscilla has one `time_signature` per score, so a phase in another meter is its own loop (phase 1 in 7/4, phase 2 in 4/4). A key change can be its own loop with every pitched track's `transpose` at +1 (drums ignore it); a speed change fits in one score with `tempo_changes`.
- **Rhythm**: the motif in halves and dotted halves; ostinato in eighths; dotted rhythms (`dur 0.75` + `0.25`) only in drums or brass hits. No swing.

## Avoid
- All tracks from bar 1: there is nowhere left to go when the boss changes phase.
- Odd meter with even accents (kick on every beat): it sounds like a dropped beat, not a 7.
- Choir + string tremolo + horn chords in the same octave: one bed.
- 10+ tracks for 16–32 bars, four busy layers at once (e.g. cello 16ths + harp arpeggios + flute staccato + drums), or the same 8th line on five instruments.
- Cello and contrabass notes under ~0.2–0.3 s at 150+ bpm; `staccato` makes bowed strings 3–7 dB quieter, not faster.
- A chromatic melody everywhere: use the harmonic-minor colour at cadences, not on every note.

## When the rules change
- **Phase 2 / desperation**: raise bpm or transpose for the last phase only; keep its track count within 1–2 of phase 1 and add weight by register (trumpet octave, trombones) instead.
- **Final boss / cinematic boss**: choir or organ as the bed, slower (120–140 bpm) and heavier; then the `cinematic` guide's arc applies inside each phase (general guidance).
- **`chip`/`retro` boss**: voices speak in ~15–35 ms and are thinner, so more busy parts fit: the shipped 7/4 `retro` example runs 5 busy tracks (drums, bass, arps, violin, stabs) over one pad. Keep `humanize: 0` in `chip`.
- **4/4 boss**: off-beat brass stabs and a half-time bridge give the odd-meter lurch (general guidance).
- **Departs from basics.md**: the general pause is the breath; a boss loop can stop dead for a beat, a regular battle loop should not.

## Sources
- https://www.gamedeveloper.com/audio/getting-making-game-music-that-fits-classic-genre-series-boss-music (long fights can start slower and speed up; phases raise intensity by instruments, dynamics, key or tempo; accented drums; a recurring villain motif).
- Meter, mode and progressions: SKILL.md §4. Speed limits: the Oscilla instrument guides (measured).
- Density figures: `check_score` on `examples/boss_battle_7_4.json` and the example below. The rest is general guidance.
- Open Music Theory, Hamm & Hughes, "Minor Scales, Scale Degrees, and Key Signatures": https://viva.pressbooks.pub/openmusictheory/chapter/minor-scales/ (harmonic minor's raised leading tone; melodic minor raised 6–7 up, natural down).
- Sharkey, *Equipping the Musical Ear* (LibreTexts), "Melodic Minor": https://human.libretexts.org/Courses/Sierra_College/Equipping_the_Musical_Ear/05%3A_Minor_Keys/5.02%3A_Three_Forms_of_the_Minor_Scale/5.2.03%3A_Melodic_Minor (the harmonic-minor augmented 2nd is hard to sing; why melodic minor raises 6 and 7 going up).
- Open Music Theory, Gotham & Lavengood, "Diatonic Modes": https://viva.pressbooks.pub/openmusictheory/chapter/diatonic-modes/ and Hamm, "Introduction to Diatonic Modes and the Chromatic Scale": https://viva.pressbooks.pub/openmusictheory/chapter/intro-to-diatonic-modes-and-the-chromatic-scale/ (colour notes: Lydian ♯4, Mixolydian ♭7, Dorian ♮6, Phrygian ♭2; major pentatonic = scale without 4 and 7).
- Open Music Theory, Peterson, "Embellishing Tones": https://viva.pressbooks.pub/openmusictheory/chapter/embellishing-tones/ (passing and neighbour notes by step; appoggiaturas and suspensions on the stronger beat, escape tones and anticipations on the weaker).
- Open Music Theory, Gotham & Lavengood, "Metrical Dissonance": https://viva.pressbooks.pub/openmusictheory/chapter/metrical-dissonance/ (hemiola: two bars of 3 regrouped in 2s, often before cadences; tresillo 3+3+2; displacement).
- Open Music Theory, Brady & Hamm, "Twentieth-Century Rhythmic Techniques": https://viva.pressbooks.pub/openmusictheory/chapter/twentieth-century-rhythmic-techniques/ (asymmetrical meters such as 5/8 and 7/8 grouped 2+2+3, 3+2).
- Pitch and meter section: the tritone motif, the ♭6-over-V menace, ♭II vamps and the phase/meter split: general guidance.

## Example (8 bars, 7/4, 152 bpm, E harmonic minor, loop)
Phase 1 (bars 1–4): horns, tremolo bed, violin 8ths in 2+2+3, drums; general pause on beat 7 of bar 4; phase 2 (bars 5–8) adds trumpet and trombones. `check_score` (`section_bars: 4`): 8 tracks; average active 4.8 / 6.3; max busy 2 / 2; ensemble silent 3.6 %. Render: no warnings, 0 clipped, limiter 0.62 dB.

```json
{
 "title": "Boss loop in 7/4 (guide example)",
 "bpm": 152,
 "time_signature": "7/4",
 "style": "model",
 "reverb": 0.2,
 "loop": true,
 "length_beats": 56,
 "master_volume": 0.8,
 "tracks": [
  {"name": "violin ostinato", "instrument": "violin", "volume": 0.5, "vibrato": "none", "repeat": {"times": 8, "every_beats": 7}, "notes": [
   {"bar":1, "pitch":"E5", "start_beat":0.0, "duration_beats":0.5, "velocity":0.85, "articulation":"accent", "//":"eighths grouped 2+2+3, accent on each group; beat 7 left empty every bar"},
   {"bar":1, "pitch":"B4", "start_beat":0.5, "duration_beats":0.5, "velocity":0.6},
   {"bar":1, "pitch":"E5", "start_beat":1.0, "duration_beats":0.5, "velocity":0.6},
   {"bar":1, "pitch":"B4", "start_beat":1.5, "duration_beats":0.5, "velocity":0.6},
   {"bar":1, "pitch":"G5", "start_beat":2.0, "duration_beats":0.5, "velocity":0.85, "articulation":"accent"},
   {"bar":1, "pitch":"B4", "start_beat":2.5, "duration_beats":0.5, "velocity":0.6},
   {"bar":1, "pitch":"G5", "start_beat":3.0, "duration_beats":0.5, "velocity":0.6},
   {"bar":1, "pitch":"B4", "start_beat":3.5, "duration_beats":0.5, "velocity":0.6},
   {"bar":1, "pitch":"E5", "start_beat":4.0, "duration_beats":0.5, "velocity":0.85, "articulation":"accent"},
   {"bar":1, "pitch":"B4", "start_beat":4.5, "duration_beats":0.5, "velocity":0.6},
   {"bar":1, "pitch":"E5", "start_beat":5.0, "duration_beats":0.5, "velocity":0.6},
   {"bar":1, "pitch":"B4", "start_beat":5.5, "duration_beats":0.5, "velocity":0.6}
  ]},
  {"name": "horns", "instrument": "french_horn", "volume": 0.8, "notes": [
   {"bar":1, "pitch":"E4", "start_beat":0, "duration_beats":2, "velocity":0.85, "//":"theme in half notes on the 2+2+3 groups"},
   {"bar":1, "pitch":"G4", "start_beat":2, "duration_beats":2, "velocity":0.75},
   {"bar":1, "pitch":"B4", "start_beat":4, "duration_beats":3, "velocity":0.75},
   {"bar":2, "pitch":"C5", "start_beat":7, "duration_beats":2, "velocity":0.85},
   {"bar":2, "pitch":"B4", "start_beat":9, "duration_beats":2, "velocity":0.75},
   {"bar":2, "pitch":"G4", "start_beat":11, "duration_beats":3, "velocity":0.75},
   {"bar":3, "pitch":"A4", "start_beat":14, "duration_beats":2, "velocity":0.85},
   {"bar":3, "pitch":"C5", "start_beat":16, "duration_beats":2, "velocity":0.75},
   {"bar":3, "pitch":"E5", "start_beat":18, "duration_beats":3, "velocity":0.75},
   {"bar":4, "pitch":"D#5", "start_beat":21, "duration_beats":2, "velocity":0.85},
   {"bar":4, "pitch":"B4", "start_beat":23, "duration_beats":2, "velocity":0.75},
   {"bar":4, "pitch":"F#4", "start_beat":25, "duration_beats":2, "velocity":0.75, "//":"ends a beat early: general pause before phase 2"},
   {"bar":5, "pitch":"B4", "start_beat":28, "duration_beats":2, "velocity":0.85},
   {"bar":5, "pitch":"E5", "start_beat":30, "duration_beats":2, "velocity":0.75},
   {"bar":5, "pitch":"B4", "start_beat":32, "duration_beats":3, "velocity":0.75},
   {"bar":6, "pitch":"C5", "start_beat":35, "duration_beats":2, "velocity":0.85},
   {"bar":6, "pitch":"E5", "start_beat":37, "duration_beats":2, "velocity":0.75},
   {"bar":6, "pitch":"C5", "start_beat":39, "duration_beats":3, "velocity":0.75},
   {"bar":7, "pitch":"A4", "start_beat":42, "duration_beats":2, "velocity":0.85},
   {"bar":7, "pitch":"C5", "start_beat":44, "duration_beats":2, "velocity":0.75},
   {"bar":7, "pitch":"E5", "start_beat":46, "duration_beats":3, "velocity":0.75},
   {"bar":8, "pitch":"D#5", "start_beat":49, "duration_beats":2, "velocity":0.85},
   {"bar":8, "pitch":"B4", "start_beat":51, "duration_beats":2, "velocity":0.75},
   {"bar":8, "pitch":"D#5", "start_beat":53, "duration_beats":2, "velocity":0.75}
  ]},
  {"name": "trumpet", "instrument": "trumpet", "volume": 0.55, "notes": [
   {"bar":5, "pitch":"B4", "start_beat":28, "duration_beats":2, "velocity":0.85, "articulation":"accent", "//":"phase 2: trumpet doubles the horns in unison"},
   {"bar":5, "pitch":"E5", "start_beat":30, "duration_beats":2, "velocity":0.85},
   {"bar":5, "pitch":"B4", "start_beat":32, "duration_beats":3, "velocity":0.85},
   {"bar":6, "pitch":"C5", "start_beat":35, "duration_beats":2, "velocity":0.85, "articulation":"accent"},
   {"bar":6, "pitch":"E5", "start_beat":37, "duration_beats":2, "velocity":0.85},
   {"bar":6, "pitch":"C5", "start_beat":39, "duration_beats":3, "velocity":0.85},
   {"bar":7, "pitch":"A4", "start_beat":42, "duration_beats":2, "velocity":0.85, "articulation":"accent"},
   {"bar":7, "pitch":"C5", "start_beat":44, "duration_beats":2, "velocity":0.85},
   {"bar":7, "pitch":"E5", "start_beat":46, "duration_beats":3, "velocity":0.85},
   {"bar":8, "pitch":"D#5", "start_beat":49, "duration_beats":2, "velocity":0.85, "articulation":"accent"},
   {"bar":8, "pitch":"B4", "start_beat":51, "duration_beats":2, "velocity":0.85},
   {"bar":8, "pitch":"D#5", "start_beat":53, "duration_beats":2, "velocity":0.85}
  ]},
  {"name": "trombones", "instrument": "trombone", "volume": 0.55, "notes": [
   {"bar":5, "pitch":["E2", "B2"], "start_beat":28, "duration_beats":1, "velocity":0.9, "articulation":"marcato", "//":"phase 2 only: marcato root+fifth on each group"},
   {"bar":5, "pitch":["E2", "B2"], "start_beat":30, "duration_beats":1, "velocity":0.75, "articulation":"marcato"},
   {"bar":5, "pitch":["E2", "B2"], "start_beat":32, "duration_beats":1, "velocity":0.75, "articulation":"marcato"},
   {"bar":6, "pitch":["C3", "G3"], "start_beat":35, "duration_beats":1, "velocity":0.9, "articulation":"marcato"},
   {"bar":6, "pitch":["C3", "G3"], "start_beat":37, "duration_beats":1, "velocity":0.75, "articulation":"marcato"},
   {"bar":6, "pitch":["C3", "G3"], "start_beat":39, "duration_beats":1, "velocity":0.75, "articulation":"marcato"},
   {"bar":7, "pitch":["A2", "E3"], "start_beat":42, "duration_beats":1, "velocity":0.9, "articulation":"marcato"},
   {"bar":7, "pitch":["A2", "E3"], "start_beat":44, "duration_beats":1, "velocity":0.75, "articulation":"marcato"},
   {"bar":7, "pitch":["A2", "E3"], "start_beat":46, "duration_beats":1, "velocity":0.75, "articulation":"marcato"},
   {"bar":8, "pitch":["B2", "F#3"], "start_beat":49, "duration_beats":1, "velocity":0.9, "articulation":"marcato"},
   {"bar":8, "pitch":["B2", "F#3"], "start_beat":51, "duration_beats":1, "velocity":0.75, "articulation":"marcato"},
   {"bar":8, "pitch":["B2", "F#3"], "start_beat":53, "duration_beats":1, "velocity":0.75, "articulation":"marcato"}
  ]},
  {"name": "strings", "instrument": "string_section", "volume": 0.5, "repeat": {"times": 2, "every_beats": 28}, "dynamics": [{"beat": 0, "level": "p"}, {"beat": 27, "level": "mf"}, {"beat": 28, "level": "f"}], "notes": [
   {"bar":1, "pitch":["G3", "B3", "E4"], "start_beat":0, "duration_beats":7, "velocity":0.6, "articulation":"tremolo", "//":"the one bed: tremolo G3-E4; 4 bars x2"},
   {"bar":2, "pitch":["G3", "C4", "E4"], "start_beat":7, "duration_beats":7, "velocity":0.6, "articulation":"tremolo"},
   {"bar":3, "pitch":["A3", "C4", "E4"], "start_beat":14, "duration_beats":7, "velocity":0.6, "articulation":"tremolo"},
   {"bar":4, "pitch":["F#3", "B3", "D#4"], "start_beat":21, "duration_beats":6, "velocity":0.6, "articulation":"tremolo"}
  ]},
  {"name": "contrabass", "instrument": "contrabass", "volume": 0.6, "repeat": {"times": 2, "every_beats": 28}, "notes": [
   {"bar":1, "pitch":"E2", "start_beat":0, "duration_beats":7, "velocity":0.8},
   {"bar":2, "pitch":"C2", "start_beat":7, "duration_beats":7, "velocity":0.8},
   {"bar":3, "pitch":"A1", "start_beat":14, "duration_beats":7, "velocity":0.8},
   {"bar":4, "pitch":"B1", "start_beat":21, "duration_beats":6, "velocity":0.8}
  ]},
  {"name": "timpani", "instrument": "timpani", "volume": 0.6, "notes": [
   {"bar":1, "pitch":"E2", "start_beat":0, "duration_beats":1, "velocity":0.9, "articulation":"staccato"},
   {"bar":2, "pitch":"E2", "start_beat":7, "duration_beats":1, "velocity":0.9, "articulation":"staccato"},
   {"bar":3, "pitch":"E2", "start_beat":14, "duration_beats":1, "velocity":0.9, "articulation":"staccato"},
   {"bar":4, "pitch":"B2", "start_beat":21, "duration_beats":1, "velocity":0.9, "articulation":"staccato"},
   {"bar":4, "pitch":"B2", "start_beat":25, "duration_beats":2, "velocity":0.6, "articulation":"tremolo", "//":"roll up to the pause"},
   {"bar":5, "pitch":"E2", "start_beat":28, "duration_beats":1, "velocity":0.9, "articulation":"staccato"},
   {"bar":5, "pitch":"B2", "start_beat":32, "duration_beats":1, "velocity":0.75, "articulation":"staccato"},
   {"bar":6, "pitch":"E2", "start_beat":35, "duration_beats":1, "velocity":0.9, "articulation":"staccato"},
   {"bar":6, "pitch":"B2", "start_beat":39, "duration_beats":1, "velocity":0.75, "articulation":"staccato"},
   {"bar":7, "pitch":"E2", "start_beat":42, "duration_beats":1, "velocity":0.9, "articulation":"staccato"},
   {"bar":7, "pitch":"B2", "start_beat":46, "duration_beats":1, "velocity":0.75, "articulation":"staccato"},
   {"bar":8, "pitch":"B2", "start_beat":49, "duration_beats":1, "velocity":0.9, "articulation":"staccato"},
   {"bar":8, "pitch":"B2", "start_beat":53, "duration_beats":2, "velocity":0.6, "articulation":"tremolo"}
  ]},
  {"name": "drums", "instrument": "drum_kit", "volume": 0.55, "repeat": {"times": 8, "every_beats": 7}, "notes": [
   {"bar":1, "pitch":"C2", "start_beat":0, "duration_beats":1, "velocity":0.9, "//":"kick on each group (2+2+3), snare between; beat 7 stays open; 1 bar x8"},
   {"bar":1, "pitch":"D2", "start_beat":1, "duration_beats":1, "velocity":0.8},
   {"bar":1, "pitch":"C2", "start_beat":2, "duration_beats":1, "velocity":0.9},
   {"bar":1, "pitch":"D2", "start_beat":3, "duration_beats":1, "velocity":0.8},
   {"bar":1, "pitch":"C2", "start_beat":4, "duration_beats":1, "velocity":0.9},
   {"bar":1, "pitch":"D2", "start_beat":5, "duration_beats":0.5, "velocity":0.8},
   {"bar":1, "pitch":"D2", "start_beat":5.5, "duration_beats":0.5, "velocity":0.6}
  ]}
 ]
}
```
