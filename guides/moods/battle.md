# battle — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes. Read `basics.md` first: this guide only sets the battle values and says where battle departs from it.

## Purpose & feel
Regular fights: urgent, driving, heroic rather than doomed. The player hears it for minutes, so it is a **seamless loop** (`"loop": true`) whose energy comes from a steady pulse and one clear theme, not from piling up parts. Boss fights have their own guide (`boss`).

## Settings
- **bpm** 140–170 in 4/4 (SKILL.md §4). Above ~160, count every short note in seconds (below).
- **Mode** natural or harmonic minor; Dorian for a folk or adventurous colour. Progressions: i–VI–VII–i, i–VI–III–VII, i–iv–V–i (SKILL.md §4).
- **Length** 8–24 bars per loop (about 15–35 s at 160 bpm). End on V or VII, or with a pickup into bar 1.
- **Style** `model` for orchestral, `retro` for a 16-bit fight, `chip` for 8-bit (see *When the rules change*). `reverb` 0.15–0.2: a regular fight stays close and clear; a grand one is `boss` or `cinematic`.

## Palette & roles
| Role | Good choices | At 150–170 bpm |
|---|---|---|
| Melody | horns, trumpet, violin, string_section unison, lead_8bit | horn and trombone notes ≥ ~0.25 s (quarters, not eighths) |
| Harmony bed (one) | string_section *or* choir *or* horns, C3–C5 | whole or half notes; `tremolo` for frantic colour |
| Busy layer, high | solo `violin` 16ths, D4–A5, `accent` on each beat | clear up to ~165 bpm, ~1 dB lighter at 180 |
| Busy layer, low | `cello` eighths with `accent` (−2 dB at 160 bpm) | not 16ths: −6 to −8 dB, a buzz |
| Bass | `contrabass` quarters or longer, or `pizzicato`, or `bass_synth` | bowed bass eighths at 160 bpm measured −7 dB |
| Percussion | drum_kit (kick/snare/toms), timpani on roots | timpani eighths stay clear to 160 bpm; 16ths need `staccato` |

`string_section` re-bowed notes need ~0.15 s (eighths to ~200 bpm, 16ths only to ~100). `staccato` on any bowed string measured 3–7 dB **quieter** and is no faster: it separates notes, it doesn't help them speak. Fast brass figures: `staccato` (horn stayed clear at 0.1 s in C3–C4; trombone held pitch at 0.1–0.25 s). All figures are from the instrument guides.

## Density targets
Check with `check_score` (`section_bars: 4` on short loops; CLI: `oscilla check score.json --section-bars 4`). Targets, from measuring good examples (the 4/4 epic example: 6.4–8.6 average active tracks, 3 busy) against a failed battle cue (10–10.8 average active for 16 bars, 6–7 busy, three beds):
- **Tracks:** 6–8 in the whole score. Average active per section about 4–6 outside the peak, at most ~7 at the peak.
- **Max busy** (`check_score` counts every track with ≥ 4 onsets in a bar, so drums, the pulse and a bar of melody quarters all count): ≤ 4. Of those, **at most two pitched fast figures** (`max_fast`: pitched tracks with 3 or more notes a second), and only if they differ in register and rhythm (high 16ths + low 8ths).
- **Beds:** one sustained chord layer per register band; its `mid(C3-C5)` sustained count should come mostly from that one bed plus the melody.
- **Silence:** 0–2 % is normal for a loop (basics.md's exception): breathe by dropping layers, not by stopping.
- **Tutti** (every track at once): one phrase of 4 bars, at most about a third of the loop.

## Form
- **A** (the fight): theme + bed + one or two busy layers + bass + drums.
- **A′ or peak**: the same with one doubling (trumpet on the theme) — the only place every track plays.
- **B, lighter**: drop the drums, the high ostinato and the doubling; a softer answer phrase over the low pulse; a timpani roll or drum fill pulls back into A at the loop point.

## Harmony, rhythm & melody
- A pedal ostinato (tonic and fifth, e.g. D/A) works over i, VI and VII: one figure, many chords, and the harmony changes in the bass and the bed.
- Rhythm: kick/snare or timpani carry the pulse; the melody moves in quarters and halves against it. A theme of long notes over a fast pulse sounds faster than a fast theme.
- Write the theme in 2- or 4-bar cells and repeat with a changed ending (SKILL.md §4 rules 5–7).

## Notes, accidentals and meter
Write sharps as `#` and flats as `b` (`"C#5"`, `"Bb4"`); `"B4"` is B natural. Oscilla only hears the pitch, so spell in the key you chose.
- **Scales on D**: natural minor `D E F G A Bb C` (the default, and what i–VI–VII–i uses: `D F A`, `Bb D F`, `C E G`); harmonic minor `D E F G A Bb C#`; Dorian `D E F G A B C` (B natural: folk or adventurous). E minor for a brighter, higher variant: `E F# G A B C D`, leading tone D#.
- **Raised 7th (C# in D minor)** only on the dominant: `A C# E` (V) or `C# E G` (vii°), in a cadence (i–iv–V–i) or the loop's turnaround bar. While VII (`C E G`) or VI sounds, the melody uses C natural: a C# over a C major chord is a semitone clash, the commonest wrong note in minor-key fights.
- **Fast runs** use melodic minor: up to the tonic `A B C# D`, down from it `D C Bb A`.
- **Dorian colour**: B over a G major chord (i–IV, Dm–G) gives the heroic-folk lift; don't put Bb and B in the same bar.
- **Borrowed weight**: ♭II (`Eb G Bb`) for one bar before V, or a Phrygian `Eb` neighbour in the ostinato (`D Eb D`), turns heroic into dangerous; more of it moves toward the boss guide.
- **Chromatic notes**: off-beat passing notes in fast figures are fine (`D C# C B` descending as 16ths in a run); keep chord tones on beats 1 and 3 of the theme.
- **Melody**: the theme moves in a 6th to a 10th (horns and the doubling trumpet D4–D5 in the example; SKILL.md's octave-up trumpet doubling sits in D5–A5). Open with a rising 4th or 5th (A3–D4, D4–A4) or the tonic triad (D–F–A), then steps; the highest note once, in the peak phrase (A′). Repeated notes are fine: they read as determination.
- **Meter 4/4** (`"4/4"`, 140–170 bpm): drums and ostinato in eighths/sixteenths, the theme in quarters, halves and dotted quarters (`dur 1.5` + `0.5`). Syncopation drives: stabs on the and-of-2 and the and-of-4 (`1.5`, `3.5`), or tresillo 3+3+2 eighths (`0`, `1.5`, `3`) in the bass and brass.
- **12/8 gallop** (`"12/8"`): `bpm` counts eighths, so a dotted-quarter pulse of 140–160 is bpm 420–480; a bar is 12 beats, pulses on `0 3 6 9`. Long-short (`dur 2` + `1`) figures in the ostinato.
- **Odd groupings without a meter change**: Oscilla has one `time_signature` per score, so write extra tension as grouping inside 4/4 (3+3+2) or as a 2-beat displaced riff, not as a 7/8 bar.
- **No swing.** Oscilla adds no accents: give the kick, bass and stab hits higher `velocity` (0.8–0.95) than the in-between notes (0.5–0.65).

## Avoid
- 10+ tracks playing for 16–32 bars, the whole ensemble silent under 2 % *and* never thinning: the loop becomes a wall.
- Three harmony beds in C3–C5 (string tremolo + choir + horn chords): pick one.
- Four busy layers at once (cello 16ths + harp 8th arpeggios + flute staccato + drums). A ringing harp counts as sustained too.
- The same 8th-note line on 5 instruments, or a 16th piano arpeggio running under everything.
- Cello or contrabass notes under ~0.2–0.3 s at 144+ bpm (hundreds of cello notes < 0.2 s is a buzz), and `staccato` used to "speed them up".
- Horn or trombone eighths at 160 bpm without `staccato`: low and slurred notes arrive late or never settle.

## When the rules change
- **`chip` battle**: every voice speaks in ~15–35 ms (string_section ~70–95 ms), so speed limits vanish: 16th arpeggios on `lead_8bit` and 8th bass are idiomatic. Keep 3–5 tracks; `humanize: 0`; tremolo plays one stroke on timpani/janggu in `chip`, write the strokes out.
- **`retro` battle**: bowed tracks fade in (violin plain notes ~100 ms): write `accent`/`marcato` on rhythmic string parts. Horn and trombone speak in ~25–30 ms there.
- **Rock / metal battle**: drum kit 8ths or 16ths on hats, bass guitar or bass_synth 8ths, guitar riff as the busy layer; double-kick 16ths smear at 170–200 bpm unless `"kick.mute": 1`.
- **Overworld-to-battle variant**: reuse the overworld theme in minor at battle tempo (general guidance).
- **Departs from basics.md**: no full stops in the loop; two busy layers are the norm rather than the maximum case.

## Sources
- Speak times, ring times and tempo limits: the Oscilla instrument guides (`violin`, `cello`, `contrabass`, `string_section`, `french_horn`, `trombone`, `timpani`, `drum_kit`), measured with `renderMusicToFile`.
- Density figures: `check_score` on `examples/epic_overture.json`, `examples/boss_battle_7_4.json`, a failed battle cue, and the example below.
- Loop design, form and the avoid list: general game-music arranging practice (general guidance).
- Open Music Theory, Hamm & Hughes, "Minor Scales, Scale Degrees, and Key Signatures": https://viva.pressbooks.pub/openmusictheory/chapter/minor-scales/ (harmonic minor's raised leading tone; melodic minor raised 6–7 up, natural down).
- Open Music Theory, Gotham & Lavengood, "Diatonic Modes": https://viva.pressbooks.pub/openmusictheory/chapter/diatonic-modes/ and Hamm, "Introduction to Diatonic Modes and the Chromatic Scale": https://viva.pressbooks.pub/openmusictheory/chapter/intro-to-diatonic-modes-and-the-chromatic-scale/ (colour notes: Lydian ♯4, Mixolydian ♭7, Dorian ♮6, Phrygian ♭2; major pentatonic = scale without 4 and 7).
- Open Music Theory, Peterson, "Embellishing Tones": https://viva.pressbooks.pub/openmusictheory/chapter/embellishing-tones/ (passing and neighbour notes by step; appoggiaturas and suspensions on the stronger beat, escape tones and anticipations on the weaker).
- Open Music Theory, Gotham, Hamm & Hughes, "Other Rhythmic Essentials": https://viva.pressbooks.pub/openmusictheory/chapter/other-rhythmic-essentials/ (syncopation by ties, dots and rests; triplets).
- Open Music Theory, Gotham & Lavengood, "Metrical Dissonance": https://viva.pressbooks.pub/openmusictheory/chapter/metrical-dissonance/ (hemiola: two bars of 3 regrouped in 2s, often before cadences; tresillo 3+3+2; displacement).
- Open Music Theory, Gotham & Hamm, "Compound Meter and Time Signatures": https://viva.pressbooks.pub/openmusictheory/chapter/compound-meters-and-time-signatures/ (6/8, 12/8: the beat divides in three).
- Pitch and meter section: the C♯-over-C clash, ♭II as danger colour, melody ranges and the 12/8 gallop: general guidance.

## Example (12 bars, 160 bpm, D minor, loop)
Theme in horns (quarters and longer), one bed, a high violin 16th pedal and a low cello 8th pulse, trumpet doubling only in bars 5–8, B section without drums. `check_score` (`section_bars: 4`): 8 tracks; average active 5.9 / 7.0 / 4.3 (bars 1–4 / 5–8 / 9–12); max busy 4 / 3 / 1; ensemble silent 0.0 %. Render: no warnings, 0 clipped, limiter 0.93 dB.

```json
{
 "title": "Battle loop (guide example)",
 "bpm": 160,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.18,
 "loop": true,
 "length_beats": 48,
 "tracks": [
  {"name": "violin ostinato", "instrument": "violin", "volume": 0.5, "vibrato": "none", "repeat": {"times": 8, "every_beats": 4}, "notes": [
   {"bar":1, "pitch":"D5", "start_beat":0.0, "duration_beats":0.25, "velocity":0.85, "articulation":"accent", "//":"high 16th pedal ostinato on D/A: fits Dm, Bb and C; accent each beat; repeats for bars 1-8"},
   {"bar":1, "pitch":"A5", "start_beat":0.25, "duration_beats":0.25, "velocity":0.6},
   {"bar":1, "pitch":"D5", "start_beat":0.5, "duration_beats":0.25, "velocity":0.6},
   {"bar":1, "pitch":"A5", "start_beat":0.75, "duration_beats":0.25, "velocity":0.6},
   {"bar":1, "pitch":"D5", "start_beat":1.0, "duration_beats":0.25, "velocity":0.85, "articulation":"accent"},
   {"bar":1, "pitch":"A5", "start_beat":1.25, "duration_beats":0.25, "velocity":0.6},
   {"bar":1, "pitch":"D5", "start_beat":1.5, "duration_beats":0.25, "velocity":0.6},
   {"bar":1, "pitch":"A5", "start_beat":1.75, "duration_beats":0.25, "velocity":0.6},
   {"bar":1, "pitch":"D5", "start_beat":2.0, "duration_beats":0.25, "velocity":0.85, "articulation":"accent"},
   {"bar":1, "pitch":"A5", "start_beat":2.25, "duration_beats":0.25, "velocity":0.6},
   {"bar":1, "pitch":"D5", "start_beat":2.5, "duration_beats":0.25, "velocity":0.6},
   {"bar":1, "pitch":"A5", "start_beat":2.75, "duration_beats":0.25, "velocity":0.6},
   {"bar":1, "pitch":"D6", "start_beat":3.0, "duration_beats":0.25, "velocity":0.85, "articulation":"accent"},
   {"bar":1, "pitch":"A5", "start_beat":3.25, "duration_beats":0.25, "velocity":0.6},
   {"bar":1, "pitch":"D5", "start_beat":3.5, "duration_beats":0.25, "velocity":0.6},
   {"bar":1, "pitch":"A5", "start_beat":3.75, "duration_beats":0.25, "velocity":0.6}
  ]},
  {"name": "horns", "instrument": "french_horn", "volume": 0.8, "dynamics": [{"beat": 0, "level": "f"}, {"beat": 32, "level": "f"}, {"beat": 32, "level": "mp"}, {"beat": 44, "level": "mp"}, {"beat": 48, "level": "f"}], "notes": [
   {"bar":1, "pitch":"D4", "start_beat":0, "duration_beats":2, "velocity":0.85, "//":"theme: quarters and longer only (a horn eighth at 160 bpm is 0.19 s, under its ~0.25 s)"},
   {"bar":1, "pitch":"F4", "start_beat":2, "duration_beats":1, "velocity":0.75},
   {"bar":1, "pitch":"A4", "start_beat":3, "duration_beats":1, "velocity":0.75},
   {"bar":2, "pitch":"D5", "start_beat":4, "duration_beats":3, "velocity":0.85},
   {"bar":2, "pitch":"C5", "start_beat":7, "duration_beats":1, "velocity":0.75},
   {"bar":3, "pitch":"Bb4", "start_beat":8, "duration_beats":1, "velocity":0.85},
   {"bar":3, "pitch":"A4", "start_beat":9, "duration_beats":1, "velocity":0.75},
   {"bar":3, "pitch":"G4", "start_beat":10, "duration_beats":1, "velocity":0.75},
   {"bar":3, "pitch":"F4", "start_beat":11, "duration_beats":1, "velocity":0.75},
   {"bar":4, "pitch":"G4", "start_beat":12, "duration_beats":3, "velocity":0.85},
   {"bar":5, "pitch":"D4", "start_beat":16, "duration_beats":2, "velocity":0.85},
   {"bar":5, "pitch":"F4", "start_beat":18, "duration_beats":1, "velocity":0.75},
   {"bar":5, "pitch":"A4", "start_beat":19, "duration_beats":1, "velocity":0.75},
   {"bar":6, "pitch":"D5", "start_beat":20, "duration_beats":2, "velocity":0.85},
   {"bar":6, "pitch":"C5", "start_beat":22, "duration_beats":1, "velocity":0.75},
   {"bar":6, "pitch":"D5", "start_beat":23, "duration_beats":1, "velocity":0.75},
   {"bar":7, "pitch":"Bb4", "start_beat":24, "duration_beats":2, "velocity":0.85},
   {"bar":7, "pitch":"A4", "start_beat":26, "duration_beats":2, "velocity":0.75},
   {"bar":8, "pitch":"G4", "start_beat":28, "duration_beats":2, "velocity":0.85},
   {"bar":8, "pitch":"E4", "start_beat":30, "duration_beats":2, "velocity":0.75},
   {"bar":9, "pitch":"F4", "start_beat":32, "duration_beats":2, "velocity":0.85, "//":"B: a softer answer, no violin, trumpet or drums"},
   {"bar":9, "pitch":"E4", "start_beat":34, "duration_beats":1, "velocity":0.75},
   {"bar":9, "pitch":"D4", "start_beat":35, "duration_beats":1, "velocity":0.75},
   {"bar":10, "pitch":"A4", "start_beat":36, "duration_beats":3, "velocity":0.85},
   {"bar":11, "pitch":"Bb4", "start_beat":40, "duration_beats":2, "velocity":0.85},
   {"bar":11, "pitch":"A4", "start_beat":42, "duration_beats":1, "velocity":0.75},
   {"bar":11, "pitch":"G4", "start_beat":43, "duration_beats":1, "velocity":0.75},
   {"bar":12, "pitch":"G4", "start_beat":44, "duration_beats":2, "velocity":0.85},
   {"bar":12, "pitch":"E4", "start_beat":46, "duration_beats":2, "velocity":0.75}
  ]},
  {"name": "trumpet", "instrument": "trumpet", "volume": 0.55, "notes": [
   {"bar":5, "pitch":"D4", "start_beat":16, "duration_beats":2, "velocity":0.85, "articulation":"accent", "//":"unison doubling only in bars 5-8: one doubling, one short peak"},
   {"bar":5, "pitch":"F4", "start_beat":18, "duration_beats":1, "velocity":0.7},
   {"bar":5, "pitch":"A4", "start_beat":19, "duration_beats":1, "velocity":0.7},
   {"bar":6, "pitch":"D5", "start_beat":20, "duration_beats":2, "velocity":0.85, "articulation":"accent"},
   {"bar":6, "pitch":"C5", "start_beat":22, "duration_beats":1, "velocity":0.7},
   {"bar":6, "pitch":"D5", "start_beat":23, "duration_beats":1, "velocity":0.7},
   {"bar":7, "pitch":"Bb4", "start_beat":24, "duration_beats":2, "velocity":0.85, "articulation":"accent"},
   {"bar":7, "pitch":"A4", "start_beat":26, "duration_beats":2, "velocity":0.7},
   {"bar":8, "pitch":"G4", "start_beat":28, "duration_beats":2, "velocity":0.85, "articulation":"accent"},
   {"bar":8, "pitch":"E4", "start_beat":30, "duration_beats":2, "velocity":0.7}
  ]},
  {"name": "strings", "instrument": "string_section", "volume": 0.5, "repeat": {"times": 3, "every_beats": 16}, "dynamics": [{"beat": 0, "level": "mp"}, {"beat": 16, "level": "mp"}, {"beat": 32, "level": "mf"}, {"beat": 32, "level": "p"}, {"beat": 48, "level": "mp"}], "notes": [
   {"bar":1, "pitch":["A3", "D4", "F4"], "start_beat":0, "duration_beats":4, "velocity":0.6, "//":"the one harmony bed: A3-F4, under the horn line; 4 bars x3"},
   {"bar":2, "pitch":["A3", "D4", "F4"], "start_beat":4, "duration_beats":4, "velocity":0.6},
   {"bar":3, "pitch":["Bb3", "D4", "F4"], "start_beat":8, "duration_beats":4, "velocity":0.6},
   {"bar":4, "pitch":["G3", "C4", "E4"], "start_beat":12, "duration_beats":4, "velocity":0.6}
  ]},
  {"name": "cello pulse", "instrument": "cello", "volume": 0.6, "vibrato": "none", "repeat": {"times": 12, "every_beats": 4}, "notes": [
   {"bar":1, "pitch":"D3", "start_beat":0, "duration_beats":1, "velocity":0.9, "articulation":"accent", "//":"low pedal pulse: quarters + accented eighths (cello eighths speak at 160 bpm, sixteenths don't); 1 bar x12"},
   {"bar":1, "pitch":"D3", "start_beat":1, "duration_beats":0.5, "velocity":0.7, "articulation":"accent"},
   {"bar":1, "pitch":"D3", "start_beat":1.5, "duration_beats":0.5, "velocity":0.7, "articulation":"accent"},
   {"bar":1, "pitch":"D3", "start_beat":2, "duration_beats":1, "velocity":0.9, "articulation":"accent"},
   {"bar":1, "pitch":"D3", "start_beat":3, "duration_beats":0.5, "velocity":0.7, "articulation":"accent"},
   {"bar":1, "pitch":"A2", "start_beat":3.5, "duration_beats":0.5, "velocity":0.7, "articulation":"accent"}
  ]},
  {"name": "contrabass", "instrument": "contrabass", "volume": 0.6, "repeat": {"times": 3, "every_beats": 16}, "notes": [
   {"bar":1, "pitch":"D2", "start_beat":0, "duration_beats":4, "velocity":0.75, "//":"whole-note roots: bowed bass needs ~0.3 s per note"},
   {"bar":2, "pitch":"D2", "start_beat":4, "duration_beats":4, "velocity":0.75},
   {"bar":3, "pitch":"Bb1", "start_beat":8, "duration_beats":4, "velocity":0.75},
   {"bar":4, "pitch":"C2", "start_beat":12, "duration_beats":4, "velocity":0.75}
  ]},
  {"name": "timpani", "instrument": "timpani", "volume": 0.6, "dynamics": [{"beat": 0, "level": "f"}, {"beat": 44, "level": "f"}, {"beat": 44, "level": "p"}, {"beat": 48, "level": "f"}], "notes": [
   {"bar":1, "pitch":"D2", "start_beat":0, "duration_beats":1, "velocity":0.85, "articulation":"staccato"},
   {"bar":2, "pitch":"D2", "start_beat":4, "duration_beats":1, "velocity":0.85, "articulation":"staccato"},
   {"bar":3, "pitch":"A2", "start_beat":8, "duration_beats":1, "velocity":0.85, "articulation":"staccato"},
   {"bar":4, "pitch":"A2", "start_beat":12, "duration_beats":1, "velocity":0.85, "articulation":"staccato"},
   {"bar":5, "pitch":"D2", "start_beat":16, "duration_beats":1, "velocity":0.85, "articulation":"staccato"},
   {"bar":6, "pitch":"D2", "start_beat":20, "duration_beats":1, "velocity":0.85, "articulation":"staccato"},
   {"bar":7, "pitch":"A2", "start_beat":24, "duration_beats":1, "velocity":0.85, "articulation":"staccato"},
   {"bar":8, "pitch":"A2", "start_beat":28, "duration_beats":1, "velocity":0.85, "articulation":"staccato"},
   {"bar":9, "pitch":"D2", "start_beat":32, "duration_beats":1, "velocity":0.65, "articulation":"staccato"},
   {"bar":11, "pitch":"A2", "start_beat":40, "duration_beats":1, "velocity":0.65, "articulation":"staccato"},
   {"bar":12, "pitch":"A2", "start_beat":44, "duration_beats":4, "velocity":0.6, "articulation":"tremolo", "//":"roll back into bar 1 of the loop"}
  ]},
  {"name": "drums", "instrument": "drum_kit", "volume": 0.6, "repeat": {"times": 8, "every_beats": 4}, "notes": [
   {"bar":1, "pitch":"C2", "start_beat":0, "duration_beats":0.5, "velocity":0.9, "//":"kick and snare only, 1 bar x8; out in B"},
   {"bar":1, "pitch":"D2", "start_beat":1, "duration_beats":0.5, "velocity":0.85},
   {"bar":1, "pitch":"C2", "start_beat":1.5, "duration_beats":0.5, "velocity":0.7},
   {"bar":1, "pitch":"C2", "start_beat":2, "duration_beats":0.5, "velocity":0.85},
   {"bar":1, "pitch":"D2", "start_beat":3, "duration_beats":0.5, "velocity":0.85},
   {"bar":1, "pitch":"D2", "start_beat":3.5, "duration_beats":0.5, "velocity":0.6}
  ]}
 ]
}
```
