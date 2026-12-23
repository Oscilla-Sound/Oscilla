# village — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes.

## Purpose & feel
A town, shop, farm or home base: the player stays a long time, talks, buys, rests. The music says "safe here" and must not tire: warm, unhurried, a tune you could hum, nothing that demands attention. Almost always a seamless loop (`loop: true`).

## Settings
- **bpm** 90–112; **meter** 4/4, or 3/4 for a gentle lilt.
- **Mode**: major or major pentatonic. For an airy, floating town, major with a raised 4th (Lydian, e.g. G A B C# D E F#) works.
- **Length**: 8–16 bars per loop (16–40 s). Longer loops tire less: 16 bars as A–A′ or A–B is a good default.
- **Style**: `model` for acoustic folk (flute, guitar, pizzicato, harp), `retro` for the classic synth-orchestra town, `chip` for pixel-art games. The same roles work in all three.

## Palette & roles
| Role | `model` | `retro` / `chip` |
|---|---|---|
| Melody | `flute`, `clarinet`, `oboe`, `violin` (warm, low dynamics) | `flute`, `lead_8bit`, `xylophone` |
| Busy layer (one) | `acoustic_guitar` or `harp` broken chords, `pizzicato` | `harp` arps, `xylophone`, `fm_ep` |
| Harmony bed (optional) | quiet `string_section` in B only | `pad_strings` |
| Bass | `contrabass` with `"articulation": "pizzicato"`, `bass_guitar` | `bass_synth` (soft, quarters) |
| Percussion | soft `drum_kit`: kick on 1, hats on offbeats (SKILL "Cozy" pattern) | same, velocities 0.3–0.45 |
| Sparkle | `xylophone`, `bell` in the melody's gaps | same |

## Density targets (check with `check_score`, CLI `oscilla check`; targets, not hard rules)
- **Tracks**: 3–5 in a loop. The bundled cozy village loop has 5; the example below has 5.
- **avg active** 2.5–4 (cozy village 3.8, example 2.9). Short drum notes and gaps pull this below the track count.
- **max busy** ≤ 3 including the drum track. Cozy village reaches 4 (flute, xylophone, harp, hats): that is the ceiling.
- **Melody** 2.5–4 notes per bar (cozy village 3.5, example 3.2).
- **Whole ensemble silent** ~0%: a loop keeps a bed; the melody breathes, the guitar/harp doesn't.
- **Sustained per band**: one per band; the arpeggio is your mid-register bed, so add a pad only where the arpeggio drops out.

## Form
- 8 bars: A (4) + A′ (4) — same opening rhythm, new ending, last bar leads back to bar 1.
- 16 bars: A (8) + B (8), B moving the melody lower or to another instrument (a counter-line from the guitar or clarinet) and adding one layer.
- Add or swap one small element every ~4 bars (a sparkle answer, a counter-melody, the bass walking) so repeats don't feel static.
- Optional intro of 2–4 bars (accompaniment only) outside the loop if the game can skip it; otherwise start the loop with the tune.

## Harmony & melody tips
- Progressions: **I–vi–IV–V** (nostalgic town), **I–V–vi–IV**, or simply I–IV–I–V. One chord per bar, steady.
- Melody mostly in steps with one leap per phrase, long notes at phrase ends, in C5–C6 for flute. Leave a beat or two at the end of each 4-bar phrase and let a xylophone or bell answer there.
- The bass plays roots on 1 and fifths on 3; a passing note into the next bar is the most it needs.
- End the loop on V, or stop the tune one step away from bar 1's first note so the wrap sounds like the next step of the line.

## Notes, accidentals and meter
Write sharps as `#` and flats as `b` (`"F#5"`, `"Bb4"`); there is no natural sign: `"C5"` is C natural. Oscilla only hears the pitch (`"G#4"` = `"Ab4"`), so spell in the key so chords are easy to check.
- **Scales**: G major `G A B C D E F#` (one sharp, F#); F major `F G A Bb C D E` (one flat, Bb). Major pentatonic leaves out the 4th and 7th: G `G A B D E`, F `F G A C D`; it has no half steps, so a melody on it hardly ever rubs against I, IV, V or vi.
- **Lydian town**: raise the 4th. G Lydian `G A B C# D E F#`, F Lydian `F G A B C D E` (the white notes from F). The raised 4th (C# in G, B in F) is the colour note: sound it over the tonic chord, on a long note or the top of an arpeggio. Once you choose Lydian, the plain 4th and the IV chord (C major in G) leave; use I and II major (A C# E in G) instead.
- **Chromatic notes**: only as passing or neighbour notes between two chord tones, on the weak half of a beat (`x.5`), left by step: `G4 G#4 A4` on beats 1, 1.5, 2. Not on beat 1 of a bar and not held: at village tempos a wrong-sounding long note on a downbeat reads as a mistake.
- **Borrowed colour** (at most once per loop): the minor iv (`C Eb G` in G major) for a bar before I gives a warm, homesick turn; it borrows Eb from G minor and still works as a IV. Return to Eb→D or E at once.
- **Melody**: a range of an octave to a 10th (flute D5–F#6 in G, A4–C6 in F). Mostly steps, one leap of a 3rd–6th per phrase, then step back the other way. Put chord tones on beats 1 and 3; the highest note once, in the second half (A′ or B). End the loop's last phrase on the 2nd or 5th (A or D in G) over V so bar 1 resolves it.
- **Meter 4/4** (`"4/4"`, bpm in quarters): quarters and eighths, a half or dotted half at each phrase end, a dotted quarter + eighth (`dur 1.5` then `0.5`) for a gentle lilt. Syncopation light: at most one tied-over or anticipated note per phrase.
- **Meter 3/4** (`"3/4"`, 3 beats per bar): bass on beat 0, chord or guitar on 1 and 2; melody often a dotted half or half + quarter. A hemiola (two bars of 3 heard as three groups of 2: notes on 0, 2, 4 of the pair) suits the bar before a cadence, not the whole loop.
- **Meter 6/8** (`"6/8"`): a beat is an eighth, so `bpm` counts eighths and a bar has 6 beats; the felt pulse is on 0 and 3. A dotted-quarter pulse of 50–60 means bpm 150–180. Melody in quarter + eighth (`dur 2` + `1`) pairs.
- **Swing / shuffle** for a tavern: write the eighths straight (`x.5`) and set the score's `"swing": 0.67` (full triplet swing; `swing_beats` stays 0.5 for swung eighths). Keep it lighter (`0.6`) at the faster end of the range. Swing applies to every track, so a straight-feel part needs its own score.
- Oscilla adds no metric accent of its own: the downbeat is heard because the bass, kick and longer melody notes fall there and get higher `velocity` (e.g. 0.7 on beat 0, 0.5 between).

## Avoid
- Driving eighth-note bass or backbeat snare: that is overworld, not home.
- Two arpeggiating instruments at once (guitar + harp), or harp + piano both ringing in the same octave.
- A big fill or crescendo into the loop point: it marks the seam every time it comes round.
- Hats or kick above velocity ~0.5; high, loud sparkle that competes with the melody.

## When the rules change
- **Shop / interior**: smaller still — 2–3 tracks (melody, one plucked accompaniment, bass), slightly faster (105–112) and lighter, no drums. A shopkeeper loop is short (8 bars) but should still vary its second half.
- **Night village / home after a sad event**: 3/4, ~90 bpm, drop the drums, swap the flute for `clarinet` or `oboe` in its low-middle range; it borders on the sad guide.
- **Festival / market day**: up to 112+ bpm, add a light backbeat (rimshot `C#2`, clap `D#2`) and a second melodic voice in thirds. Busy layers can reach 3 here, still differing in register and rhythm.
- **Chip**: arpeggios become the harmony (one fast arpeggio track replaces the bed), drums are noise; keep humanize 0.
- **Departure from basics.md**: no density curve inside a short loop and no whole-ensemble breath; contrast comes from swapping colours, not from a climax.

## Sources
- https://itch.io/devlog/211613/devlog-2-creating-the-first-track-town-theme.amp (town theme: Lydian, harp arpeggios + flute + bowed bass, intro–A–A′–B, a new element every ~4 bars, loop ending on V or I)
- https://happymag.tv/continuous-atmosphere-the-art-of-looping-soundtracks-for-video-games/ (no dramatic fill or crescendo at the loop point; start and end on the same or related chord)
- https://gamedeveloper.com/audio/video-game-active-ambient-music-and-figurative-silence (thin textures and simple melodies for background music)
- Density numbers: measured with `check_score` on `examples/cozy_village.json` and the example below. Palette table and shop/festival variants: general guidance.
- Open Music Theory, Gotham & Lavengood, "Diatonic Modes": https://viva.pressbooks.pub/openmusictheory/chapter/diatonic-modes/ and Hamm, "Introduction to Diatonic Modes and the Chromatic Scale": https://viva.pressbooks.pub/openmusictheory/chapter/intro-to-diatonic-modes-and-the-chromatic-scale/ (colour notes: Lydian ♯4, Mixolydian ♭7, Dorian ♮6, Phrygian ♭2; major pentatonic = scale without 4 and 7).
- Open Music Theory, Jarvis, "Modal Mixture": https://viva.pressbooks.pub/openmusictheory/chapter/modal-mixture/ and *Integrated Music Theory* 16a, "An introduction to mode mixture": https://intmus.github.io/inttheory/16-mode-mixture/a1-ex-intromodemix.html (iv, ♭VI, ♭VII borrowed from the parallel minor keep their function; Picardy third).
- Open Music Theory, Peterson, "Embellishing Tones": https://viva.pressbooks.pub/openmusictheory/chapter/embellishing-tones/ (passing and neighbour notes by step; appoggiaturas and suspensions on the stronger beat, escape tones and anticipations on the weaker).
- Open Music Theory, Gotham, Hamm & Hughes, "Other Rhythmic Essentials": https://viva.pressbooks.pub/openmusictheory/chapter/other-rhythmic-essentials/ (syncopation by ties, dots and rests; triplets).
- Open Music Theory, Lavengood, "Swing Rhythms": https://viva.pressbooks.pub/openmusictheory/chapter/swing-rhythms/ (swing eighths roughly 2:1, straighter at fast tempos).
- Open Music Theory, Gotham & Hamm, "Compound Meter and Time Signatures": https://viva.pressbooks.pub/openmusictheory/chapter/compound-meters-and-time-signatures/ (6/8, 12/8: the beat divides in three).
- Open Music Theory, Gotham & Lavengood, "Metrical Dissonance": https://viva.pressbooks.pub/openmusictheory/chapter/metrical-dissonance/ (hemiola: two bars of 3 regrouped in 2s, often before cadences; tresillo 3+3+2; displacement).
- Pitch and meter section: melody ranges, the chromatic-note rule for loops, the `swing` setting values and the velocity accents: general guidance.

## Example (8-bar loop, G major, 100 bpm, `model`)
I–vi–IV–V twice. Flute tune with xylophone answers in bars 4 and 8, a guitar broken-chord pattern written once and repeated, pizzicato bass roots and fifths, and the cozy kick-and-hat pattern. `check_score`: 5 tracks, avg active 2.9, max busy 3, flute 3.2 notes/bar, ensemble silent 0.0%; render: no warnings, clipped 0, limiter 0 dB.

```json
{
 "title": "Bakery Corner (village loop)",
 "bpm": 100,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.3,
 "loop": true,
 "length_beats": 32,
 "tracks": [
  {
   "name": "flute",
   "instrument": "flute",
   "volume": 0.8,
   "notes": [
    {"bar": 1, "pitch": "D5", "start_beat": 0, "duration_beats": 1, "velocity": 0.62, "//": "A: the tune states itself in steps and small leaps"},
    {"bar": 1, "pitch": "G5", "start_beat": 1, "duration_beats": 1, "velocity": 0.66},
    {"bar": 1, "pitch": "B5", "start_beat": 2, "duration_beats": 1.5, "velocity": 0.7},
    {"bar": 1, "pitch": "A5", "start_beat": 3.5, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 2, "pitch": "G5", "start_beat": 4, "duration_beats": 1.5, "velocity": 0.66},
    {"bar": 2, "pitch": "F#5", "start_beat": 5.5, "duration_beats": 0.5, "velocity": 0.58},
    {"bar": 2, "pitch": "E5", "start_beat": 6, "duration_beats": 2, "velocity": 0.62},
    {"bar": 3, "pitch": "E5", "start_beat": 8, "duration_beats": 1, "velocity": 0.62},
    {"bar": 3, "pitch": "G5", "start_beat": 9, "duration_beats": 1, "velocity": 0.66},
    {"bar": 3, "pitch": "C6", "start_beat": 10, "duration_beats": 1.5, "velocity": 0.72},
    {"bar": 3, "pitch": "B5", "start_beat": 11.5, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 4, "pitch": "A5", "start_beat": 12, "duration_beats": 2.5, "velocity": 0.66, "//": "held note, then a gap for the xylophone to answer"},
    {"bar": 5, "pitch": "B5", "start_beat": 16, "duration_beats": 1, "velocity": 0.68, "//": "A': same opening rhythm, new contour"},
    {"bar": 5, "pitch": "D6", "start_beat": 17, "duration_beats": 1, "velocity": 0.72},
    {"bar": 5, "pitch": "B5", "start_beat": 18, "duration_beats": 1, "velocity": 0.66},
    {"bar": 5, "pitch": "G5", "start_beat": 19, "duration_beats": 1, "velocity": 0.62},
    {"bar": 6, "pitch": "A5", "start_beat": 20, "duration_beats": 1.5, "velocity": 0.66},
    {"bar": 6, "pitch": "G5", "start_beat": 21.5, "duration_beats": 0.5, "velocity": 0.58},
    {"bar": 6, "pitch": "E5", "start_beat": 22, "duration_beats": 2, "velocity": 0.62},
    {"bar": 7, "pitch": "C6", "start_beat": 24, "duration_beats": 1.5, "velocity": 0.7},
    {"bar": 7, "pitch": "B5", "start_beat": 25.5, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 7, "pitch": "A5", "start_beat": 26, "duration_beats": 1, "velocity": 0.64},
    {"bar": 7, "pitch": "G5", "start_beat": 27, "duration_beats": 1, "velocity": 0.6},
    {"bar": 8, "pitch": "A5", "start_beat": 28, "duration_beats": 1, "velocity": 0.64},
    {"bar": 8, "pitch": "F#5", "start_beat": 29, "duration_beats": 1, "velocity": 0.6},
    {"bar": 8, "pitch": "E5", "start_beat": 30, "duration_beats": 1, "velocity": 0.58, "//": "stops on beat 3: the loop restarts on D5, a step away"}
   ]
  },
  {
   "name": "xylophone answers",
   "instrument": "xylophone",
   "volume": 0.5,
   "notes": [
    {"bar": 4, "pitch": "D6", "start_beat": 14.5, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 4, "pitch": "F#6", "start_beat": 15, "duration_beats": 0.5, "velocity": 0.42},
    {"bar": 4, "pitch": "A6", "start_beat": 15.5, "duration_beats": 0.5, "velocity": 0.4},
    {"bar": 8, "pitch": "F#6", "start_beat": 31, "duration_beats": 0.5, "velocity": 0.42},
    {"bar": 8, "pitch": "A6", "start_beat": 31.5, "duration_beats": 0.5, "velocity": 0.4}
   ]
  },
  {
   "name": "guitar",
   "instrument": "acoustic_guitar",
   "volume": 0.55,
   "repeat": {"times": 2, "every_beats": 16},
   "notes": [
    {"bar": 1, "pitch": "G3", "start_beat": 0.0, "duration_beats": 0.5, "velocity": 0.5, "//": "busy layer: one broken-chord pattern, written once, repeated for A'"},
    {"bar": 1, "pitch": "D4", "start_beat": 0.5, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 1, "pitch": "B3", "start_beat": 1.0, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 1, "pitch": "D4", "start_beat": 1.5, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 1, "pitch": "G3", "start_beat": 2.0, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 1, "pitch": "D4", "start_beat": 2.5, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 1, "pitch": "B3", "start_beat": 3.0, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 1, "pitch": "D4", "start_beat": 3.5, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 2, "pitch": "G3", "start_beat": 4.0, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 2, "pitch": "E4", "start_beat": 4.5, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 2, "pitch": "B3", "start_beat": 5.0, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 2, "pitch": "E4", "start_beat": 5.5, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 2, "pitch": "G3", "start_beat": 6.0, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 2, "pitch": "E4", "start_beat": 6.5, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 2, "pitch": "B3", "start_beat": 7.0, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 2, "pitch": "E4", "start_beat": 7.5, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 3, "pitch": "G3", "start_beat": 8.0, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 3, "pitch": "E4", "start_beat": 8.5, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 3, "pitch": "C4", "start_beat": 9.0, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 3, "pitch": "E4", "start_beat": 9.5, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 3, "pitch": "G3", "start_beat": 10.0, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 3, "pitch": "E4", "start_beat": 10.5, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 3, "pitch": "C4", "start_beat": 11.0, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 3, "pitch": "E4", "start_beat": 11.5, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 4, "pitch": "F#3", "start_beat": 12.0, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 4, "pitch": "D4", "start_beat": 12.5, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 4, "pitch": "A3", "start_beat": 13.0, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 4, "pitch": "D4", "start_beat": 13.5, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 4, "pitch": "F#3", "start_beat": 14.0, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 4, "pitch": "D4", "start_beat": 14.5, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 4, "pitch": "A3", "start_beat": 15.0, "duration_beats": 0.5, "velocity": 0.38},
    {"bar": 4, "pitch": "D4", "start_beat": 15.5, "duration_beats": 0.5, "velocity": 0.38}
   ]
  },
  {
   "name": "bass",
   "instrument": "contrabass",
   "volume": 0.7,
   "notes": [
    {"bar": 1, "pitch": "G2", "start_beat": 0, "duration_beats": 1, "velocity": 0.7, "articulation": "pizzicato", "//": "roots on 1, fifths on 3: the bass walks, it doesn't pump"},
    {"bar": 1, "pitch": "D2", "start_beat": 2, "duration_beats": 1, "velocity": 0.6, "articulation": "pizzicato"},
    {"bar": 2, "pitch": "E2", "start_beat": 4, "duration_beats": 1, "velocity": 0.7, "articulation": "pizzicato"},
    {"bar": 2, "pitch": "B1", "start_beat": 6, "duration_beats": 1, "velocity": 0.6, "articulation": "pizzicato"},
    {"bar": 3, "pitch": "C2", "start_beat": 8, "duration_beats": 1, "velocity": 0.7, "articulation": "pizzicato"},
    {"bar": 3, "pitch": "G2", "start_beat": 10, "duration_beats": 1, "velocity": 0.6, "articulation": "pizzicato"},
    {"bar": 4, "pitch": "D2", "start_beat": 12, "duration_beats": 1, "velocity": 0.7, "articulation": "pizzicato"},
    {"bar": 4, "pitch": "A2", "start_beat": 14, "duration_beats": 1, "velocity": 0.6, "articulation": "pizzicato"},
    {"bar": 5, "pitch": "G2", "start_beat": 16, "duration_beats": 1, "velocity": 0.7, "articulation": "pizzicato"},
    {"bar": 5, "pitch": "D2", "start_beat": 18, "duration_beats": 1, "velocity": 0.6, "articulation": "pizzicato"},
    {"bar": 6, "pitch": "E2", "start_beat": 20, "duration_beats": 1, "velocity": 0.7, "articulation": "pizzicato"},
    {"bar": 6, "pitch": "B1", "start_beat": 22, "duration_beats": 1, "velocity": 0.6, "articulation": "pizzicato"},
    {"bar": 7, "pitch": "C2", "start_beat": 24, "duration_beats": 1, "velocity": 0.7, "articulation": "pizzicato"},
    {"bar": 7, "pitch": "G2", "start_beat": 26, "duration_beats": 1, "velocity": 0.6, "articulation": "pizzicato"},
    {"bar": 8, "pitch": "D2", "start_beat": 28, "duration_beats": 1, "velocity": 0.7, "articulation": "pizzicato"},
    {"bar": 8, "pitch": "A2", "start_beat": 30, "duration_beats": 1, "velocity": 0.6, "articulation": "pizzicato"}
   ]
  },
  {
   "name": "brushy kit",
   "instrument": "drum_kit",
   "volume": 0.45,
   "repeat": {"times": 8, "every_beats": 4},
   "notes": [
    {"bar": 1, "pitch": "C2", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.42, "//": "cozy pattern: soft kick on 1, quiet hats on the offbeats"},
    {"bar": 1, "pitch": "F#2", "start_beat": 0.5, "duration_beats": 0.25, "velocity": 0.28},
    {"bar": 1, "pitch": "F#2", "start_beat": 1.5, "duration_beats": 0.25, "velocity": 0.3},
    {"bar": 1, "pitch": "F#2", "start_beat": 2.5, "duration_beats": 0.25, "velocity": 0.28},
    {"bar": 1, "pitch": "F#2", "start_beat": 3.5, "duration_beats": 0.25, "velocity": 0.3}
   ]
  }
 ]
}
```
