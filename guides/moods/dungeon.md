# dungeon — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes.

## Purpose & feel
Caves, ruins, crypts, sewers: the player explores slowly, reads the room, solves things, waits for danger. The music builds unease and keeps it up without wearing out: atmosphere first, tune second (or not at all). A seamless loop (`loop: true`) that will run for many minutes.

## Settings
- **bpm** 80–100 (the pulse may be barely felt); **meter** 4/4.
- **Mode**: D Dorian (minor with a raised 6th, `B` in D) for a moody groove, natural minor for plain darkness, harmonic minor or chromatic neighbours for menace.
- **Length**: 8–16 bars; long notes make even 8 bars last 20+ s at 84 bpm.
- **Style**: `model` for stone-and-damp realism (`reverb` 0.4), `retro` with `organ` for the classic castle, `chip` for pixel-art (triangle drone, sparse noise).

## Palette & roles
| Role | `model` | `retro` / `chip` |
|---|---|---|
| Drone / pedal (bed) | `contrabass` or `cello` long tonic, `organ` low fifth | `organ`, `pad_strings`, `bass_synth` held |
| Busy layer (one) | `pizzicato` ostinato, low `harp`, `piano` low register | `pizzicato`, `organ` broken chords |
| Melody (fragments) | `clarinet` low, `oboe`, `cello`, `french_horn` p | `organ`, `flute` low |
| Colour / tension | `string_section` `sul_ponticello` or `tremolo` high, `bell` single notes | `pad_strings` high, `bell` |
| Percussion | `drum_kit` low tom `F2`, rimshot `C#2`, `timpani` soft | sparse kick or tom |

## Density targets (check with `check_score`, CLI `oscilla check`; targets, not hard rules)
- **Tracks**: 3–5 (example 5).
- **avg active** 2–3.5 (example 2.4 in bars 1–4, 3.3 in bars 5–8 with `section_bars: 4`).
- **max busy** ≤ 1, not counting a drum track with 1–2 hits per bar. The ostinato is the only motion.
- **Melody** 0–2 notes per bar (example 1.6), with whole bars of rest; melody can be absent.
- **Drone** sounding ~100% of the time; **whole ensemble silent** 0%.
- **Sustained per band**: low 1 (the drone), mid ≤ 2, high ≤ 1.

## Form
- A (4–8 bars): drone + ostinato + percussion; melody fragments enter late or not at all.
- A′: the same bed plus one tension layer (high strings, a bell) that leaves again before the seam, so the loop wraps from thin to thin.
- Change the chord over the drone every 2 bars (i–IV, i–VII, i–♭II) rather than every bar: slow harmony feels stuck, which is the point.

## Harmony & melody tips
- Dorian vamp **i–IV** (Dm–G) over a D pedal; the `B` in G is the colour note: put it in the ostinato.
- Darker: **i–VI–VII–i** or **i–♭II** (Dm–E♭) for a semitone shudder; menace: **i–iv–V–i** in harmonic minor.
- Write the ostinato off the grid (a note on 1.75 or 2.5) and mix staccato and ringing notes so it limps rather than marches.
- Melody: short fragments in the low-middle register (A3–F4 on clarinet), mostly steps and semitones, ending on unstable notes (2nd, 4th, 6th).

## Notes, accidentals and meter
Write sharps as `#` and flats as `b` (`"C#4"`, `"Eb3"`); `"B3"` is B natural. Oscilla only hears the pitch, so spell in the key you chose.
- **Scales on D** (the drone stays on D in all of them):
  - D natural minor `D E F G A Bb C`: plain darkness.
  - D Dorian `D E F G A B C`: the B (raised 6th) is the colour note; i–IV (Dm–G) puts it in the chord.
  - D Phrygian `D Eb F G A Bb C`: the Eb (lowered 2nd) a semitone above the tonic is the shudder; Dm–Eb (i–♭II) over the D pedal.
  - D harmonic minor `D E F G A Bb C#`: the C# leading tone; Bb–C# is an augmented 2nd (3 semitones) that sounds exotic and menacing.
- **Pick one 6th per section**: B (Dorian) or Bb (minor), not both in one bar; switching between them every 4–8 bars is a colour change. Likewise C (natural) over C or Am chords, C# only over A major (V) for menace: a C# in the melody over a C major chord clashes by a semitone.
- **Semitone neighbours** are the dungeon's main chromatic tool: `D–Eb–D`, `A–Bb–A`, `F–E–F` slowly, two beats or more each. Unlike the village, here a semitone may sit on the downbeat and resolve after it (a slow appoggiatura).
- **Tritone** (6 semitones): F–B is in D Dorian, G–C# in D harmonic minor. One tritone leap in a fragment (B3 down to F3, or a held G4/C#5 pair in the high strings) is enough unease; keep it out of the drone.
- **Melody fragments**: within a 5th or 6th, low-middle register (clarinet A3–F4, cello D3–A3); steps and semitones, at most one leap, ending on an unstable note (E, G, B/Bb). No climax note: the highest note may simply be F4 once.
- **Meter 4/4** (`"4/4"`): long values (2–8 beats) in the bed, an ostinato with notes off the grid (`1.75`, `2.5`). For a limp, write the ostinato as 3+3+2 eighths (`0`, `1.5`, `3`) against the 4/4 bar.
- **5/4 or 7/4** (`"5/4"` = 5 beats per bar, grouped 3+2: weight on `0` and `3`; `"7/4"` 2+2+3: `0`, `2`, `4`) makes the loop feel unbalanced without speed. Keep the drone a whole bar long so the odd length is felt in the ostinato only.
- **6/8 or 12/8** (`bpm` in eighths: a dotted-quarter pulse of 40–50 is bpm 120–150) gives a slow, swaying crawl.
- No swing and no syncopated groove (except the groove-dungeon variant). Oscilla adds no accents: a slightly louder first ostinato note per bar (`velocity` +0.1–0.15) is all the meter needs.

## Avoid
- A hummable, bar-filling tune: it wears out fast and turns the dungeon into a town.
- A drum accent on every beat: it wipes out the tension the drone builds.
- Sharp dissonant stabs in the loop itself: save them for a trap or a monster reveal (a separate cue).
- Two ostinatos, or the drone moving with the chords (a pedal must stay put).
- Bright high sparkle or loud dynamics: keep most tracks p–mp.

## When the rules change
- **Horror**: drop the pulse and the melody: a low drone, a slow high cluster (two string notes a semitone apart, `tremolo`, crescendo pp→mp over 4+ bars), and silence-like gaps of a single held tone. Density falls to 2–3 tracks; tempo hardly matters.
- **Puzzle room**: lighter and steadier — `pizzicato` or `xylophone` ostinato on even eighths, little dissonance, no melody hook; the player needs to think, not be scared.
- **Groove dungeon** (SKILL's "dungeon groove"): Dorian vamp with a walking `bass_synth`/`bass_guitar`, a soft kit backbeat and organ chords; busy layers 2 (bass + drums). Closer to overworld density.
- **Deep / final dungeon**: add `choir` or `organ` as a second bed one octave above the drone, slower (80), harmonic minor.
- **Departure from basics.md**: the melody isn't required, the ensemble never rests (the drone is the "figurative silence"), and the loop has no climax.

## Sources
- https://gamedeveloper.com/audio/video-game-active-ambient-music-and-figurative-silence (drone/pedal + percussion + ostinato layers, thin texture, melody sparing or absent, "figurative silence")
- https://gamedeveloper.com/audio/composing-video-game-music-to-build-suspense-part-4-drones-of-dread (sustained, unchanging low drones as the backbone of suspense)
- https://ivanduch.com/dnd-music/dungeon-music/ (long loopable ambience, tension without melody, sharper dissonant cues saved for traps and reveals)
- Density numbers: measured with `check_score` on the example below. Progressions beyond SKILL §4, horror/puzzle variants: general guidance.
- Open Music Theory, Gotham & Lavengood, "Diatonic Modes": https://viva.pressbooks.pub/openmusictheory/chapter/diatonic-modes/ and Hamm, "Introduction to Diatonic Modes and the Chromatic Scale": https://viva.pressbooks.pub/openmusictheory/chapter/intro-to-diatonic-modes-and-the-chromatic-scale/ (colour notes: Lydian ♯4, Mixolydian ♭7, Dorian ♮6, Phrygian ♭2; major pentatonic = scale without 4 and 7).
- Open Music Theory, Hamm & Hughes, "Minor Scales, Scale Degrees, and Key Signatures": https://viva.pressbooks.pub/openmusictheory/chapter/minor-scales/ (harmonic minor's raised leading tone; melodic minor raised 6–7 up, natural down).
- Open Music Theory, Peterson, "Embellishing Tones": https://viva.pressbooks.pub/openmusictheory/chapter/embellishing-tones/ (passing and neighbour notes by step; appoggiaturas and suspensions on the stronger beat, escape tones and anticipations on the weaker).
- Open Music Theory, Gotham & Lavengood, "Metrical Dissonance": https://viva.pressbooks.pub/openmusictheory/chapter/metrical-dissonance/ (hemiola: two bars of 3 regrouped in 2s, often before cadences; tresillo 3+3+2; displacement).
- Open Music Theory, Brady & Hamm, "Twentieth-Century Rhythmic Techniques": https://viva.pressbooks.pub/openmusictheory/chapter/twentieth-century-rhythmic-techniques/ (asymmetrical meters such as 5/8 and 7/8 grouped 2+2+3, 3+2).
- Open Music Theory, Gotham & Hamm, "Compound Meter and Time Signatures": https://viva.pressbooks.pub/openmusictheory/chapter/compound-meters-and-time-signatures/ (6/8, 12/8: the beat divides in three).
- Pitch and meter section: semitone neighbours on the beat, the tritone advice and the odd-meter ostinato: general guidance.

## Example (8-bar loop, D Dorian, 84 bpm, `model`)
Dm–Dm–G–G twice over a D pedal. A limping pizzicato figure (B natural under G), low clarinet fragments with whole bars of rest, a low tom every two bars, and glassy `sul_ponticello` fifths that enter in bar 5 and leave before the seam. `check_score`: 5 tracks, avg active 2.9 (2.4 → 3.3), max busy 1, clarinet 1.6 notes/bar, drone 100%, ensemble silent 0.0%; render: no warnings, clipped 0, limiter 0 dB.

```json
{
 "title": "Damp Stairwell (dungeon loop)",
 "bpm": 84,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.4,
 "loop": true,
 "length_beats": 32,
 "tracks": [
  {
   "name": "clarinet",
   "instrument": "clarinet",
   "volume": 0.75,
   "notes": [
    {"bar": 2, "pitch": "A3", "start_beat": 6, "duration_beats": 2, "velocity": 0.45, "//": "melody is fragments in the low register, with whole bars of rest"},
    {"bar": 3, "pitch": "B3", "start_beat": 8, "duration_beats": 1, "velocity": 0.48},
    {"bar": 3, "pitch": "C4", "start_beat": 9, "duration_beats": 1, "velocity": 0.5},
    {"bar": 3, "pitch": "D4", "start_beat": 10, "duration_beats": 2, "velocity": 0.52},
    {"bar": 4, "pitch": "C4", "start_beat": 12, "duration_beats": 1, "velocity": 0.46},
    {"bar": 4, "pitch": "A3", "start_beat": 13, "duration_beats": 2.5, "velocity": 0.42},
    {"bar": 6, "pitch": "D4", "start_beat": 22, "duration_beats": 2, "velocity": 0.48},
    {"bar": 7, "pitch": "E4", "start_beat": 24, "duration_beats": 1, "velocity": 0.5},
    {"bar": 7, "pitch": "F4", "start_beat": 25, "duration_beats": 1, "velocity": 0.52},
    {"bar": 7, "pitch": "E4", "start_beat": 26, "duration_beats": 2, "velocity": 0.5},
    {"bar": 8, "pitch": "D4", "start_beat": 28, "duration_beats": 1, "velocity": 0.45},
    {"bar": 8, "pitch": "C4", "start_beat": 29, "duration_beats": 1, "velocity": 0.42},
    {"bar": 8, "pitch": "A3", "start_beat": 30, "duration_beats": 1.5, "velocity": 0.4}
   ]
  },
  {
   "name": "pizzicato",
   "instrument": "pizzicato",
   "volume": 0.75,
   "repeat": {"times": 2, "every_beats": 16},
   "notes": [
    {"bar": 1, "pitch": "D3", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.62, "//": "the only busy layer: a limping 5-note figure, off the grid on 1.75"},
    {"bar": 1, "pitch": "A3", "start_beat": 0.75, "duration_beats": 0.5, "velocity": 0.45, "articulation": "staccato"},
    {"bar": 1, "pitch": "F3", "start_beat": 1.5, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 1, "pitch": "A3", "start_beat": 2, "duration_beats": 0.5, "velocity": 0.42, "articulation": "staccato"},
    {"bar": 1, "pitch": "E3", "start_beat": 3, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 2, "pitch": "D3", "start_beat": 4, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 2, "pitch": "A3", "start_beat": 4.75, "duration_beats": 0.5, "velocity": 0.45, "articulation": "staccato"},
    {"bar": 2, "pitch": "F3", "start_beat": 5.5, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 2, "pitch": "A3", "start_beat": 6, "duration_beats": 0.5, "velocity": 0.42, "articulation": "staccato"},
    {"bar": 2, "pitch": "E3", "start_beat": 7, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 3, "pitch": "D3", "start_beat": 8, "duration_beats": 0.5, "velocity": 0.62, "//": "B natural over G: the Dorian colour note"},
    {"bar": 3, "pitch": "B3", "start_beat": 8.75, "duration_beats": 0.5, "velocity": 0.45, "articulation": "staccato"},
    {"bar": 3, "pitch": "G3", "start_beat": 9.5, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 3, "pitch": "B3", "start_beat": 10, "duration_beats": 0.5, "velocity": 0.42, "articulation": "staccato"},
    {"bar": 3, "pitch": "A3", "start_beat": 11, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 4, "pitch": "D3", "start_beat": 12, "duration_beats": 0.5, "velocity": 0.62},
    {"bar": 4, "pitch": "B3", "start_beat": 12.75, "duration_beats": 0.5, "velocity": 0.45, "articulation": "staccato"},
    {"bar": 4, "pitch": "G3", "start_beat": 13.5, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 4, "pitch": "B3", "start_beat": 14, "duration_beats": 0.5, "velocity": 0.42, "articulation": "staccato"},
    {"bar": 4, "pitch": "A3", "start_beat": 15, "duration_beats": 0.5, "velocity": 0.5}
   ]
  },
  {
   "name": "high strings",
   "instrument": "string_section",
   "volume": 0.45,
   "dynamics": [{"beat": 16, "level": "pp"}, {"beat": 24, "level": "p"}, {"beat": 31.5, "level": "pp"}],
   "notes": [
    {"bar": 5, "pitch": ["A4", "E5"], "start_beat": 16, "duration_beats": 8, "velocity": 0.35, "articulation": "sul_ponticello", "//": "A' adds a glassy high fifth; it drops out at the seam"},
    {"bar": 7, "pitch": ["B4", "E5"], "start_beat": 24, "duration_beats": 7.5, "velocity": 0.35, "articulation": "sul_ponticello"}
   ]
  },
  {
   "name": "drone",
   "instrument": "contrabass",
   "volume": 0.6,
   "notes": [
    {"bar": 1, "pitch": "D2", "start_beat": 0, "duration_beats": 8, "velocity": 0.5, "//": "pedal: the tonic never leaves the bottom, even under G"},
    {"bar": 3, "pitch": "D2", "start_beat": 8, "duration_beats": 8, "velocity": 0.48},
    {"bar": 5, "pitch": "D2", "start_beat": 16, "duration_beats": 8, "velocity": 0.5},
    {"bar": 7, "pitch": "D2", "start_beat": 24, "duration_beats": 8, "velocity": 0.48}
   ]
  },
  {
   "name": "low tom",
   "instrument": "drum_kit",
   "volume": 0.5,
   "repeat": {"times": 4, "every_beats": 8},
   "notes": [
    {"bar": 1, "pitch": "F2", "start_beat": 0, "duration_beats": 1, "velocity": 0.45, "//": "one low tom per two bars and a ghost rimshot: pulse, not groove"},
    {"bar": 2, "pitch": "C#2", "start_beat": 6.5, "duration_beats": 0.25, "velocity": 0.22}
   ]
  }
 ]
}
```
