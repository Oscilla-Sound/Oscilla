# cinematic — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes. Read `basics.md` first; SKILL.md §4 "Orchestration for epic or cinematic cues" gives the section-by-section table this guide builds on.

## Purpose & feel
Cutscenes, trailers, title screens, story beats: music that **goes somewhere**. One arc from quiet to a single peak and back (or to a final chord). Usually **not a loop**; it has a beginning and an ending, with a ritardando into the last chord.

## Settings
- **bpm** 60–100 for tender or noble cues, 100–130 for heroic or tense ones. Long notes carry the emotion, so slow tempos are the default (general guidance).
- **Meter** 4/4 or 3/4; 6/8 for a lilting, folk-like story.
- **Mode** major for hope (I–vi–IV–V, IV–V–vi), minor for loss or threat (i–VI–III–VII); a major tonic after a minor cue sounds triumphant (SKILL.md §4).
- **Length** 12–32 bars (30–90 s). `tempo_changes` with `ramp` for the last 2 bars.
- **Style** `model`. `reverb` 0.3–0.45 (hall).

## Palette & roles
- **Melody**: one voice per section, passed between colours: solo cello or oboe (tender) → horns (noble) → string_section in octaves (the peak). Moving the theme to a new instrument is the main development tool.
- **Countermelody**: the previous melody instrument, now holding while the new melody moves.
- **Harmony bed** (one at a time): piano broken chords (quiet start) → string_section chords → choir at the peak only. Strings and choir sit **above** the brass (SKILL.md §4).
- **Bass**: contrabass roots in whole notes; enters when the arc starts to rise.
- **Percussion**: timpani roll into the peak and one hit on it; drum_kit as orchestral percussion only (single hits, a snare roll), never a groove.
- At 60–100 bpm a beat lasts 0.6–1 s, so every instrument speaks in time; the slow tempo limits nothing except how long a harp, piano or timpani note rings over the next chord.

## Density targets
Targets, from measuring good examples (`check_score`): the epic example averages 6.4 active tracks rising to 8.6 in its last third; the 82-bar waltz example stays at about 5–9 for most of its length, reaches 14 in its two climax sections (bars 57–72) and then drops to 6; the example below goes 1.9 → 4.0 → 5.0 with 0–1 busy.
- **Opening:** 1–3 active tracks.
- **Peak:** about 5–8 active in a small orchestra, more only in a large late climax; it lasts 2–8 bars, in the last third.
- **Max busy:** 0–2. Cinematic energy comes from register, dynamics and doubling, not from ostinatos (except in the action variant).
- **Silence:** 1–5 %: a half-beat breath at phrase ends (bar 4, bar 8) plus the final release.
- **One peak:** the average active count should rise to one maximum, not plateau.

## Form
- **Intro** (2–4 bars): one colour, `p`–`mp`, theme or a fragment of it.
- **Statement** (4–8): theme in a fuller colour, bed and bass enter.
- **Build** (2–4): crescendo with `dynamics`, timpani or cymbal roll; optional key change up a step.
- **Peak** (2–8): theme in octaves, choir or brass bed, everything at `f`–`ff`.
- **Release** (2–4): drop most tracks at once; solo colour or piano; ritardando; final chord.

## Harmony, rhythm & melody tips
- A deceptive cadence (V–vi) just before the peak delays it; the peak lands on IV or I with the melody on its highest note.
- One rhythm motif (dotted quarter + eighth, or a rising fourth) repeated by each new colour ties the arc together.
- Shape long notes with `dynamics` (soft → loud → soft) rather than adding parts; soft also sounds darker in `model`.

## Notes, accidentals and meter
Write sharps as `#` and flats as `b` (`"C#5"`, `"Bb3"`); `"F4"` is F natural. Oscilla only hears the pitch, so spell in the key you chose.
- **Scales**: D major `D E F# G A B C#` (the example); D minor `D E F G A Bb C`, harmonic minor C#. For wonder or flight, D Lydian `D E F# G# A B C#`: the G# (raised 4th) over the tonic chord or II major (`E G# B`).
- **Borrowed chords in major** (from D minor; they keep their function, only the colour darkens):
  - iv `G Bb D` after IV (`G B D`): the Bb falling to A is the tender, wistful moment before the cadence.
  - ♭VI `Bb D F` and ♭VII `C E G`: **♭VI–♭VII–I** (Bb–C–D) is the broad, epic arrival; use it once, into the peak or the final chord. In those bars the melody uses Bb, F and C natural, not B, F# or C#.
- **Minor cue**: C# (raised 7th) only on V (`A C# E`) at cadences; up to the tonic `A B C# D`, down from it `D C Bb A`. End with a **Picardy third** (`D F# A`) when the story turns hopeful.
- **Key change at the build**: up a whole step, D major → E major `E F# G# A B C# D#` (adds G#, D#). Prepare it with the new key's V (`B D# F#`) in the bar before; one change per cue.
- **Expressive dissonance**: at the peak, an appoggiatura (the melody leaps to a non-chord note on the downbeat and steps down into the chord: E5 over a D chord → D5) or a suspension tied over the barline. The deceptive V–vi (A → `B D F#`) before the peak delays it.
- **Melody**: the theme spans a 9th–12th over the whole cue; it begins in the middle (cello D3–A3, oboe D5–A5) and only the peak reaches the top (strings in octaves, e.g. D5–A6 doubled below). Reach the highest note by a leap of a 6th or octave, then come down by step.
- **Meter**: 4/4 or 3/4 (`"3/4"`) for most cues; **6/8** (`"6/8"`, `bpm` in eighths, 6 beats per bar, pulse on `0` and `3`; a dotted-quarter pulse of 40–55 is bpm 120–165) for a lilting story.
- **Rhythm**: long notes carry the cue (halves, wholes, ties across the barline); the motif rhythm (dotted quarter + eighth: `dur 1.5` + `0.5`) recurs in each colour. **Triplets** in 4/4 (three notes per beat: `0`, `0.333`, `0.667`, or three quarters over two beats: `0`, `0.667`, `1.333`) broaden a line before the peak. In 3/4, a **hemiola** (two bars as 2+2+2 beats) before the final cadence.
- **Breath, not meter change**: Oscilla has one `time_signature` per score; for a held moment use a fermata-like long note plus `tempo_changes` (a ramp down and back) rather than an extra-long bar.
- No swing; no syncopated groove except in the action variant (then follow the battle guide's rhythm notes).

## Avoid
- A peak that starts in bar 1, or two equal peaks.
- Adding instruments every bar without removing any: contrast by thinning too.
- Melody, choir and string chords all in C4–C5 at the peak: move the melody to octaves above the bed.
- Drum-kit grooves or constant 8th ostinatos in a tender cue.
- Ending on a cut-off: give the last chord 1–2 bars and let reverb finish it.

## When the rules change
- **Tender** (memories, loss): 2–4 tracks throughout, no percussion, peak at `mf`–`f`; solo instruments with `"expressive"` vibrato on the high note.
- **Epic** (trailer, final victory): the SKILL.md §4 table applies in full: cello/contrabass ostinato, trombone `marcato`, choir + string bed, trumpets on the theme at the climax. Up to 2 busy layers here; above ~120 bpm count short notes in seconds: cello and section eighths with `accent`, bowed bass ≥ ~0.3 s, horn and trombone ≥ ~0.25 s or `staccato` (instrument guides).
- **Tension / horror**: no clear melody; string `tremolo` or `sul_ponticello` clusters, low timpani or kick hits, silences of a beat or more (more silence than the targets above).
- **Departs from basics.md**: not a loop, so the density curve and breaths are mandatory; the peak is the only place three instruments may share the melody.

## Sources
- Section roles, dynamics plan and register table: SKILL.md §4 "Orchestration for epic or cinematic cues".
- Density figures: `check_score` on `examples/epic_overture.json`, `examples/frost_palace_waltz.json` and the example below.
- Arc, colour hand-offs and the tender/epic/tension variants: general orchestration practice (general guidance).
- Open Music Theory, Gotham & Lavengood, "Diatonic Modes": https://viva.pressbooks.pub/openmusictheory/chapter/diatonic-modes/ and Hamm, "Introduction to Diatonic Modes and the Chromatic Scale": https://viva.pressbooks.pub/openmusictheory/chapter/intro-to-diatonic-modes-and-the-chromatic-scale/ (colour notes: Lydian ♯4, Mixolydian ♭7, Dorian ♮6, Phrygian ♭2; major pentatonic = scale without 4 and 7).
- Open Music Theory, Jarvis, "Modal Mixture": https://viva.pressbooks.pub/openmusictheory/chapter/modal-mixture/ and *Integrated Music Theory* 16a, "An introduction to mode mixture": https://intmus.github.io/inttheory/16-mode-mixture/a1-ex-intromodemix.html (iv, ♭VI, ♭VII borrowed from the parallel minor keep their function; Picardy third).
- Open Music Theory, Hamm & Hughes, "Minor Scales, Scale Degrees, and Key Signatures": https://viva.pressbooks.pub/openmusictheory/chapter/minor-scales/ (harmonic minor's raised leading tone; melodic minor raised 6–7 up, natural down).
- Open Music Theory, Peterson, "Embellishing Tones": https://viva.pressbooks.pub/openmusictheory/chapter/embellishing-tones/ (passing and neighbour notes by step; appoggiaturas and suspensions on the stronger beat, escape tones and anticipations on the weaker).
- Open Music Theory, Gotham, Hamm & Hughes, "Other Rhythmic Essentials": https://viva.pressbooks.pub/openmusictheory/chapter/other-rhythmic-essentials/ (syncopation by ties, dots and rests; triplets).
- Open Music Theory, Gotham & Lavengood, "Metrical Dissonance": https://viva.pressbooks.pub/openmusictheory/chapter/metrical-dissonance/ (hemiola: two bars of 3 regrouped in 2s, often before cadences; tresillo 3+3+2; displacement).
- Open Music Theory, Gotham & Hamm, "Compound Meter and Time Signatures": https://viva.pressbooks.pub/openmusictheory/chapter/compound-meters-and-time-signatures/ (6/8, 12/8: the beat divides in three).
- Pitch and meter section: ♭VI–♭VII–I as an epic arrival, preparing a key change with the new V, melody ranges and the fermata workaround: general guidance.

## Example (12 bars, 76 bpm, D major, tender opening → one peak)
Piano + solo cello (bars 1–4), horns take the theme over a string bed (5–8), strings in octaves with choir and timpani at the one peak (9–10), release with piano and a ritardando (11–12). `check_score` (`section_bars: 4`): 7 tracks; average active 1.9 / 4.0 / 5.0; max busy 1 / 0 / 0; ensemble silent 1.0 %. Render: no warnings, 0 clipped, limiter 0 dB.

```json
{
 "title": "Cinematic arc (guide example)",
 "bpm": 76,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.35,
 "length_beats": 48,
 "tempo_changes": [{"beat": 40, "bpm": 76}, {"beat": 48, "bpm": 60, "ramp": true}],
 "tracks": [
  {"name": "piano", "instrument": "piano", "volume": 0.55, "notes": [
   {"bar":1, "pitch":"D3", "start_beat":0, "duration_beats":1, "velocity":0.55, "//":"tender opening: broken chords, gone by bar 5"},
   {"bar":1, "pitch":"A3", "start_beat":1, "duration_beats":1, "velocity":0.45},
   {"bar":1, "pitch":"D4", "start_beat":2, "duration_beats":1, "velocity":0.45},
   {"bar":1, "pitch":"F#4", "start_beat":3, "duration_beats":1, "velocity":0.45},
   {"bar":2, "pitch":"B2", "start_beat":4, "duration_beats":1, "velocity":0.55},
   {"bar":2, "pitch":"F#3", "start_beat":5, "duration_beats":1, "velocity":0.45},
   {"bar":2, "pitch":"B3", "start_beat":6, "duration_beats":1, "velocity":0.45},
   {"bar":2, "pitch":"D4", "start_beat":7, "duration_beats":1, "velocity":0.45},
   {"bar":3, "pitch":"G2", "start_beat":8, "duration_beats":1, "velocity":0.55},
   {"bar":3, "pitch":"D3", "start_beat":9, "duration_beats":1, "velocity":0.45},
   {"bar":3, "pitch":"G3", "start_beat":10, "duration_beats":1, "velocity":0.45},
   {"bar":3, "pitch":"B3", "start_beat":11, "duration_beats":1, "velocity":0.45},
   {"bar":4, "pitch":"A2", "start_beat":12, "duration_beats":1, "velocity":0.55},
   {"bar":4, "pitch":"E3", "start_beat":13, "duration_beats":1, "velocity":0.45},
   {"bar":4, "pitch":"A3", "start_beat":14, "duration_beats":1, "velocity":0.45},
   {"bar":4, "pitch":"C#4", "start_beat":15, "duration_beats":0.5, "velocity":0.45, "//":"short last note: the phrase breathes"},
   {"bar":11, "pitch":["G2", "D3", "B3"], "start_beat":40, "duration_beats":4, "velocity":0.45},
   {"bar":12, "pitch":["D2", "A2", "F#3", "D4"], "start_beat":44, "duration_beats":4, "velocity":0.4, "//":"piano returns only for the release"}
  ]},
  {"name": "cello", "instrument": "cello", "volume": 0.7, "dynamics": [{"beat": 0, "level": "mp"}, {"beat": 16, "level": "mp"}, {"beat": 32, "level": "f"}, {"beat": 40, "level": "mf"}, {"beat": 48, "level": "p"}], "notes": [
   {"bar":1, "pitch":"F#4", "start_beat":0, "duration_beats":3, "velocity":0.7, "//":"theme, tender: solo cello in its tenor register"},
   {"bar":1, "pitch":"E4", "start_beat":3, "duration_beats":1, "velocity":0.7, "articulation":"legato"},
   {"bar":2, "pitch":"D4", "start_beat":4, "duration_beats":2, "velocity":0.7},
   {"bar":2, "pitch":"B3", "start_beat":6, "duration_beats":2, "velocity":0.7, "articulation":"legato"},
   {"bar":3, "pitch":"B3", "start_beat":8, "duration_beats":1.5, "velocity":0.7},
   {"bar":3, "pitch":"D4", "start_beat":9.5, "duration_beats":0.5, "velocity":0.7, "articulation":"legato"},
   {"bar":3, "pitch":"G4", "start_beat":10, "duration_beats":2, "velocity":0.7, "articulation":"legato"},
   {"bar":4, "pitch":"F#4", "start_beat":12, "duration_beats":2, "velocity":0.7},
   {"bar":4, "pitch":"E4", "start_beat":14, "duration_beats":1.5, "velocity":0.7, "articulation":"legato"},
   {"bar":5, "pitch":"A3", "start_beat":16, "duration_beats":4, "velocity":0.6, "//":"now a countermelody: holds while the horn moves"},
   {"bar":6, "pitch":"B3", "start_beat":20, "duration_beats":2, "velocity":0.6},
   {"bar":6, "pitch":"D4", "start_beat":22, "duration_beats":2, "velocity":0.6},
   {"bar":7, "pitch":"B3", "start_beat":24, "duration_beats":4, "velocity":0.6},
   {"bar":8, "pitch":"C#4", "start_beat":28, "duration_beats":3.5, "velocity":0.6},
   {"bar":9, "pitch":"G3", "start_beat":32, "duration_beats":2, "velocity":0.6},
   {"bar":9, "pitch":"A3", "start_beat":34, "duration_beats":2, "velocity":0.6},
   {"bar":10, "pitch":"A3", "start_beat":36, "duration_beats":4, "velocity":0.6},
   {"bar":11, "pitch":"B3", "start_beat":40, "duration_beats":4, "velocity":0.6},
   {"bar":12, "pitch":"A3", "start_beat":44, "duration_beats":4, "velocity":0.6}
  ]},
  {"name": "horns", "instrument": "french_horn", "volume": 0.75, "dynamics": [{"beat": 16, "level": "mf"}, {"beat": 32, "level": "f"}], "notes": [
   {"bar":5, "pitch":"F#4", "start_beat":16, "duration_beats":3, "velocity":0.75, "//":"the same theme, louder colour, bars 5-8"},
   {"bar":5, "pitch":"E4", "start_beat":19, "duration_beats":1, "velocity":0.75, "articulation":"legato"},
   {"bar":6, "pitch":"D4", "start_beat":20, "duration_beats":2, "velocity":0.75},
   {"bar":6, "pitch":"B3", "start_beat":22, "duration_beats":2, "velocity":0.75, "articulation":"legato"},
   {"bar":7, "pitch":"B3", "start_beat":24, "duration_beats":1.5, "velocity":0.75},
   {"bar":7, "pitch":"D4", "start_beat":25.5, "duration_beats":0.5, "velocity":0.75, "articulation":"legato"},
   {"bar":7, "pitch":"G4", "start_beat":26, "duration_beats":2, "velocity":0.75, "articulation":"legato"},
   {"bar":8, "pitch":"F#4", "start_beat":28, "duration_beats":2, "velocity":0.75},
   {"bar":8, "pitch":"E4", "start_beat":30, "duration_beats":1.5, "velocity":0.75, "articulation":"legato"},
   {"bar":9, "pitch":"D4", "start_beat":32, "duration_beats":4, "velocity":0.75, "//":"peak: horn steps down to harmony"},
   {"bar":10, "pitch":"C#4", "start_beat":36, "duration_beats":4, "velocity":0.75}
  ]},
  {"name": "strings", "instrument": "string_section", "volume": 0.65, "dynamics": [{"beat": 16, "level": "p"}, {"beat": 31, "level": "mf"}, {"beat": 36, "level": "ff"}, {"beat": 44, "level": "mf"}, {"beat": 48, "level": "pp"}], "notes": [
   {"bar":5, "pitch":["F#4", "A4", "D5"], "start_beat":16, "duration_beats":4, "velocity":0.6, "//":"bed above the horn theme"},
   {"bar":6, "pitch":["F#4", "B4", "D5"], "start_beat":20, "duration_beats":4, "velocity":0.6},
   {"bar":7, "pitch":["G4", "B4", "D5"], "start_beat":24, "duration_beats":4, "velocity":0.6},
   {"bar":8, "pitch":["E4", "A4", "C#5"], "start_beat":28, "duration_beats":3.5, "velocity":0.6},
   {"bar":9, "pitch":["B4", "B5"], "start_beat":32, "duration_beats":3, "velocity":0.8, "//":"the one peak: strings take the melody in octaves"},
   {"bar":9, "pitch":["A4", "A5"], "start_beat":35, "duration_beats":1, "velocity":0.8, "articulation":"legato"},
   {"bar":10, "pitch":["C#5", "C#6"], "start_beat":36, "duration_beats":2, "velocity":0.8},
   {"bar":10, "pitch":["E5", "E6"], "start_beat":38, "duration_beats":2, "velocity":0.8, "articulation":"legato"},
   {"bar":11, "pitch":["D5", "D6"], "start_beat":40, "duration_beats":4, "velocity":0.8},
   {"bar":12, "pitch":["F#4", "A4", "D5"], "start_beat":44, "duration_beats":4, "velocity":0.8}
  ]},
  {"name": "choir", "instrument": "choir", "volume": 0.5, "dynamics": [{"beat": 32, "level": "mf"}, {"beat": 36, "level": "f"}, {"beat": 40, "level": "mp"}], "notes": [
   {"bar":9, "pitch":["D4", "G4", "B4"], "start_beat":32, "duration_beats":4, "velocity":0.7, "//":"peak bed, bars 9-10 only"},
   {"bar":10, "pitch":["C#4", "E4", "A4"], "start_beat":36, "duration_beats":4, "velocity":0.7}
  ]},
  {"name": "contrabass", "instrument": "contrabass", "volume": 0.6, "dynamics": [{"beat": 16, "level": "mp"}, {"beat": 36, "level": "f"}, {"beat": 48, "level": "p"}], "notes": [
   {"bar":5, "pitch":"D2", "start_beat":16, "duration_beats":4, "velocity":0.7},
   {"bar":6, "pitch":"B1", "start_beat":20, "duration_beats":4, "velocity":0.7},
   {"bar":7, "pitch":"G1", "start_beat":24, "duration_beats":4, "velocity":0.7},
   {"bar":8, "pitch":"A1", "start_beat":28, "duration_beats":3.5, "velocity":0.7},
   {"bar":9, "pitch":"G1", "start_beat":32, "duration_beats":4, "velocity":0.7},
   {"bar":10, "pitch":"A1", "start_beat":36, "duration_beats":4, "velocity":0.7},
   {"bar":11, "pitch":"G1", "start_beat":40, "duration_beats":4, "velocity":0.7},
   {"bar":12, "pitch":"D2", "start_beat":44, "duration_beats":4, "velocity":0.7}
  ]},
  {"name": "timpani", "instrument": "timpani", "volume": 0.6, "dynamics": [{"beat": 30, "level": "pp"}, {"beat": 32, "level": "f"}], "notes": [
   {"bar":8, "pitch":"A2", "start_beat":30, "duration_beats":2, "velocity":0.6, "articulation":"tremolo", "//":"roll into the peak"},
   {"bar":9, "pitch":"G2", "start_beat":32, "duration_beats":2, "velocity":0.9},
   {"bar":10, "pitch":"A2", "start_beat":36, "duration_beats":2, "velocity":0.8},
   {"bar":12, "pitch":"D2", "start_beat":44, "duration_beats":4, "velocity":0.35}
  ]}
 ]
}
```
