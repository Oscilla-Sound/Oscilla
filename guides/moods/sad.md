# sad — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes.

## Purpose & feel
Loss, farewell, a memory, a game over, a quiet aftermath. The music makes room for the player to feel something: slow, soft, close, like a voice speaking quietly. It usually accompanies a scene and ends (no loop); a sad *area* loop is the exception (see below).

## Settings
- **bpm** 60–80 (sad speech is slow); **meter** 4/4 or 3/4.
- **Mode**: natural minor (A minor) by default; harmonic minor's V (E major) for a stronger pull home. Major can be sad too when slow, soft and falling: context decides.
- **Length**: 8–16 bars for a scene cue (30–60 s at 66 bpm), 2–4 bars for a game-over sting.
- **Style**: `model` almost always (`violin`, `piano`, `harp`, `cello` carry real expression); `retro` for a 16-bit-style cutscene; `chip` for a short game-over jingle.

## Palette & roles
| Role | First choice | Alternatives |
|---|---|---|
| Melody (one, voice-like) | `violin`, `oboe` | `flute`, `cello` (lower, darker), `voice` (`"vowel": "o"` or `"m"`), `clarinet` |
| Moving accompaniment (busy layer, one) | `piano` slow broken chords | `harp` arpeggios, `acoustic_guitar` fingerpicked |
| Harmony bed (enters late) | `string_section` soft, whole bars | `pad_strings`, `choir` pp |
| Bass | the accompaniment's low notes | `cello` or `contrabass` long roots in the second half |
| Percussion | none | a single `timpani` roll pp at the very end, if any |

## Density targets (check with `check_score`, CLI `oscilla check`; targets, not hard rules)
- **Tracks**: 1–4. Solo instrument is a full answer (the bundled solo harp piece has 1; the piano ballad 4; the example 3).
- **avg active** 1.5–3.5 (violin elegy 1.9–2.8; piano ballad 3.5; example 1.7 in bars 1–4, 3.0 in bars 5–8 with `section_bars: 4`).
- **max busy** ≤ 1: only the accompaniment moves (piano ballad: 2 at most, both piano hands).
- **Melody** 1.5–3 notes per bar (example 2.3; piano ballad right hand 3.3), long notes at phrase ends.
- **Whole ensemble silent** 0–2% (example 1.4%: half a beat at the end of the first phrase). Ringing piano or harp fills written silence anyway, so writing it costs nothing.
- **Peak**: one, in the last third, at mf at most.

## Form
- Intro of 1–2 bars: accompaniment alone, so the melody enters over an established bed.
- A (4 bars): the tune, ending on V or an unresolved note, followed by a breath.
- A′ (4 bars): the tune again, higher in its middle, the bed joining pp and swelling to mp; the one leap up is the peak.
- Ending: slow down over the last 1–2 bars (`tempo_changes` with `ramp`), close on a soft low tonic; the melody falls to it.

## Harmony & melody tips
- **vi–IV–I–V** (Am F C G, bittersweet), **i–VI–III–VII**, and **i–iv–V–i** (Dm–E–Am with E major) for the final cadence.
- Melodies fall: start a phrase on a high chord tone and step down; a sigh is a long note followed by the step below. Let one leap up (a 6th or octave) carry the peak.
- Suspensions (hold a melody note while the chord changes under it, then step down) give the "longing" feel; avoid resolving every phrase to the tonic.
- Accompaniment: root, fifth, tenth, fifth on the beats, each note held to the barline so the chord builds like a pedalled piano.
- Leave the space above the melody empty; the bed sits under it (C4–A4 under a melody in C5–C6).

## Notes, accidentals and meter
Write sharps as `#` and flats as `b` (`"G#4"`, `"Ab4"`); `"F5"` is F natural. Oscilla only hears the pitch, so spell in the key you chose.
- **Scales**: A natural minor `A B C D E F G`; D minor `D E F G A Bb C`. These are the defaults for the tune and the bed.
- **Raised 7th** (harmonic minor): G# in A minor, C# in D minor. Use it only where the dominant chord is major (`E G# B`, `A C# E`), i.e. at cadences (i–iv–V–i) and in the bar before the end; in a melody it sits on V and then rises to the tonic (G#4 → A4). Elsewhere keep the natural G (or C).
- **Melodic minor**: going **up** to the tonic raise both the 6th and 7th (`E F# G# A` in A minor), going **down** use the natural ones (`A G F E`). The harmonic-minor F–G# leap (augmented 2nd) is hard to sing and sounds foreign; avoid it in a tender line and keep it for a tragic or exotic scene.
- **Picardy third**: end a minor cue on a major tonic (`A C# E`): consolation, the hopeful-ending variant. Then the melody's last notes avoid C natural.
- **Sad major**: in C major borrow from C minor: iv (`F Ab C`) before I, or ♭VI (`Ab C Eb`). The Ab falling to G is a sigh; the borrowed chord keeps its function, so I–IV–iv–I simply darkens the second IV.
- **Dissonance on the beat**: suspensions and appoggiaturas are the expressive notes here: a note held or leapt to on the strong beat over a new chord, resolving down by step on the next beat (C5 held over the G chord, then B4). Passing notes stay on weak beats.
- **Chromatic lament bass** (game over, tragic): the bass falls by semitones from the tonic to the 5th: `A2 G#2 G2 F#2 F2 E2`, one per beat or bar, ending on V (E).
- **Melody**: an octave to a 10th, e.g. violin E5–C6 or A4–C6 (the example peaks once on C6). Phrases start high and fall by step; one leap up (6th or octave) to the single peak in the last third, then a stepwise descent.
- **Meter**: 4/4 or 3/4 (`"3/4"`) at 60–80 bpm; quarters, halves and dotted values; sighs as a long note + the step below. 6/8 (`"6/8"`, `bpm` in eighths: a dotted-quarter pulse of 40–50 is bpm 120–150) for a lullaby.
- **Rhythm**: no syncopated groove and no swing; the one "off-beat" device is the suspension tied over the barline. Stretch the end with `tempo_changes` (`ramp`), not with irregular note values.

## Avoid
- Drums, staccato, accents, ff, bright sparkle.
- Two melodies, or the bed in the melody's octave.
- A busy accompaniment (sixteenths, two arpeggios): it reads as tension, not sadness.
- Vibrato `"expressive"` on every note; keep it `"subtle"` and save more for the peak.
- A full stop on a bright major tonic unless the scene turns hopeful.

## When the rules change
- **Tender / bittersweet** (a memory, a goodbye with hope): major key or vi–IV–I–V, a little faster (72–80), `flute` or `harp`; the ending may land on a major chord.
- **Tragic** (a death, a fall): harmonic minor, lower melody (`cello`), a fuller bed with `choir` or `contrabass` roots, a stronger swell to f at the peak; still no drums.
- **Game over**: 2–4 bars, `chip` or `retro`, a falling line over i–iv–V–i or a descending chromatic bass, final note held; no loop, no intro.
- **Sad area loop** (`loop: true`): no ritardando or final chord, the ensemble never fully stops (keep the accompaniment), and the last bar is V with the melody resting so bar 1 can follow.
- **Departure from basics.md**: a solo instrument is fine; the density curve is small (1 → 3 tracks) and the peak is quiet.

## Sources
- https://www.aip.org/inside-science/take-a-sad-song-and-make-it-better (sad music: slow like sad speech, soft, minor, solo passages and voice-like instruments such as oboe and violin; context changes the effect)
- https://gamedeveloper.com/audio/video-game-active-ambient-music-and-figurative-silence (sparse orchestration and hushed dynamics instead of silence)
- Density numbers: measured with `check_score` on `examples/piano_ballad.json`, `examples/sad_harp.json`, `examples/violin_elegy.json` and the example below. Suspensions, falling lines and the variants: general guidance.
- Open Music Theory, Hamm & Hughes, "Minor Scales, Scale Degrees, and Key Signatures": https://viva.pressbooks.pub/openmusictheory/chapter/minor-scales/ (harmonic minor's raised leading tone; melodic minor raised 6–7 up, natural down).
- Sharkey, *Equipping the Musical Ear* (LibreTexts), "Melodic Minor": https://human.libretexts.org/Courses/Sierra_College/Equipping_the_Musical_Ear/05%3A_Minor_Keys/5.02%3A_Three_Forms_of_the_Minor_Scale/5.2.03%3A_Melodic_Minor (the harmonic-minor augmented 2nd is hard to sing; why melodic minor raises 6 and 7 going up).
- Open Music Theory, Jarvis, "Modal Mixture": https://viva.pressbooks.pub/openmusictheory/chapter/modal-mixture/ and *Integrated Music Theory* 16a, "An introduction to mode mixture": https://intmus.github.io/inttheory/16-mode-mixture/a1-ex-intromodemix.html (iv, ♭VI, ♭VII borrowed from the parallel minor keep their function; Picardy third).
- Open Music Theory, Peterson, "Embellishing Tones": https://viva.pressbooks.pub/openmusictheory/chapter/embellishing-tones/ (passing and neighbour notes by step; appoggiaturas and suspensions on the stronger beat, escape tones and anticipations on the weaker).
- Open Music Theory, Gotham & Hamm, "Compound Meter and Time Signatures": https://viva.pressbooks.pub/openmusictheory/chapter/compound-meters-and-time-signatures/ (6/8, 12/8: the beat divides in three).
- Pitch and meter section: the chromatic lament bass, melody ranges and the sigh figure: general guidance.

## Example (9 bars, A minor, 66 bpm, `model`, not looping)
Am F C G | Am F Dm E | Am. Piano alone in bar 1, a violin tune from a pickup, a half-beat breath at the end of bar 4, soft strings joining in bar 5, one leap up to C6 in bar 6, and a ritardando into a low tonic. `check_score` (`section_bars: 4`): 3 tracks, avg active 1.7 → 3.0, max busy 1, violin 2.3 notes/bar, ensemble silent 1.4%; render: no warnings, clipped 0, limiter 0 dB.

```json
{
 "title": "Letters Left Behind (sad cue)",
 "bpm": 66,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.38,
 "length_beats": 36,
 "tempo_changes": [{"beat": 28, "bpm": 66}, {"beat": 36, "bpm": 52, "ramp": true}],
 "tracks": [
  {
   "name": "violin",
   "instrument": "violin",
   "volume": 0.78,
   "vibrato": "subtle",
   "notes": [
    {"bar": 1, "pitch": "E5", "start_beat": 3, "duration_beats": 1, "velocity": 0.5, "//": "pickup into the first phrase; the tune enters over an established bed"},
    {"bar": 2, "pitch": "A5", "start_beat": 4, "duration_beats": 2, "velocity": 0.55},
    {"bar": 2, "pitch": "G5", "start_beat": 6, "duration_beats": 1, "velocity": 0.5},
    {"bar": 2, "pitch": "F5", "start_beat": 7, "duration_beats": 1, "velocity": 0.48},
    {"bar": 3, "pitch": "E5", "start_beat": 8, "duration_beats": 3, "velocity": 0.52},
    {"bar": 3, "pitch": "D5", "start_beat": 11, "duration_beats": 0.5, "velocity": 0.45},
    {"bar": 3, "pitch": "C5", "start_beat": 11.5, "duration_beats": 0.5, "velocity": 0.44},
    {"bar": 4, "pitch": "D5", "start_beat": 12, "duration_beats": 2.5, "velocity": 0.48, "//": "phrase ends on the V chord's fifth and stops: a sigh, not a resolution"},
    {"bar": 5, "pitch": "E5", "start_beat": 16, "duration_beats": 1, "velocity": 0.5},
    {"bar": 5, "pitch": "A5", "start_beat": 17, "duration_beats": 2, "velocity": 0.56},
    {"bar": 5, "pitch": "G5", "start_beat": 19, "duration_beats": 1, "velocity": 0.52},
    {"bar": 6, "pitch": "F5", "start_beat": 20, "duration_beats": 1.5, "velocity": 0.56},
    {"bar": 6, "pitch": "E5", "start_beat": 21.5, "duration_beats": 0.5, "velocity": 0.5},
    {"bar": 6, "pitch": "C6", "start_beat": 22, "duration_beats": 2, "velocity": 0.66, "//": "the one leap up: the peak of the cue, still only mf"},
    {"bar": 7, "pitch": "A5", "start_beat": 24, "duration_beats": 2, "velocity": 0.58},
    {"bar": 7, "pitch": "G5", "start_beat": 26, "duration_beats": 1, "velocity": 0.52},
    {"bar": 7, "pitch": "F5", "start_beat": 27, "duration_beats": 1, "velocity": 0.48},
    {"bar": 8, "pitch": "E5", "start_beat": 28, "duration_beats": 2, "velocity": 0.5},
    {"bar": 8, "pitch": "D5", "start_beat": 30, "duration_beats": 1, "velocity": 0.45},
    {"bar": 8, "pitch": "B4", "start_beat": 31, "duration_beats": 1, "velocity": 0.42},
    {"bar": 9, "pitch": "A4", "start_beat": 32, "duration_beats": 4, "velocity": 0.4}
   ]
  },
  {
   "name": "piano",
   "instrument": "piano",
   "volume": 0.6,
   "notes": [
    {"bar": 1, "pitch": "A2", "start_beat": 0, "duration_beats": 4, "velocity": 0.5, "//": "intro: piano alone for a bar; each note held to the barline so the chord builds"},
    {"bar": 1, "pitch": "E3", "start_beat": 1, "duration_beats": 3, "velocity": 0.36},
    {"bar": 1, "pitch": "C4", "start_beat": 2, "duration_beats": 2, "velocity": 0.36},
    {"bar": 1, "pitch": "E3", "start_beat": 3, "duration_beats": 1, "velocity": 0.36},
    {"bar": 2, "pitch": "F2", "start_beat": 4, "duration_beats": 4, "velocity": 0.5},
    {"bar": 2, "pitch": "C3", "start_beat": 5, "duration_beats": 3, "velocity": 0.36},
    {"bar": 2, "pitch": "A3", "start_beat": 6, "duration_beats": 2, "velocity": 0.36},
    {"bar": 2, "pitch": "C3", "start_beat": 7, "duration_beats": 1, "velocity": 0.36},
    {"bar": 3, "pitch": "C3", "start_beat": 8, "duration_beats": 4, "velocity": 0.5},
    {"bar": 3, "pitch": "G3", "start_beat": 9, "duration_beats": 3, "velocity": 0.36},
    {"bar": 3, "pitch": "E4", "start_beat": 10, "duration_beats": 2, "velocity": 0.36},
    {"bar": 3, "pitch": "G3", "start_beat": 11, "duration_beats": 1, "velocity": 0.36},
    {"bar": 4, "pitch": "G2", "start_beat": 12, "duration_beats": 3.5, "velocity": 0.5},
    {"bar": 4, "pitch": "D3", "start_beat": 13, "duration_beats": 2.5, "velocity": 0.36},
    {"bar": 4, "pitch": "B3", "start_beat": 14, "duration_beats": 1.5, "velocity": 0.36},
    {"bar": 4, "pitch": "D3", "start_beat": 15, "duration_beats": 0.5, "velocity": 0.36, "//": "bar 4 stops on 3.5: half a beat of written silence before A'"},
    {"bar": 5, "pitch": "A2", "start_beat": 16, "duration_beats": 4, "velocity": 0.5},
    {"bar": 5, "pitch": "E3", "start_beat": 17, "duration_beats": 3, "velocity": 0.36},
    {"bar": 5, "pitch": "C4", "start_beat": 18, "duration_beats": 2, "velocity": 0.36},
    {"bar": 5, "pitch": "E3", "start_beat": 19, "duration_beats": 1, "velocity": 0.36},
    {"bar": 6, "pitch": "F2", "start_beat": 20, "duration_beats": 4, "velocity": 0.5},
    {"bar": 6, "pitch": "C3", "start_beat": 21, "duration_beats": 3, "velocity": 0.36},
    {"bar": 6, "pitch": "A3", "start_beat": 22, "duration_beats": 2, "velocity": 0.36},
    {"bar": 6, "pitch": "C3", "start_beat": 23, "duration_beats": 1, "velocity": 0.36},
    {"bar": 7, "pitch": "D3", "start_beat": 24, "duration_beats": 4, "velocity": 0.5},
    {"bar": 7, "pitch": "A3", "start_beat": 25, "duration_beats": 3, "velocity": 0.36},
    {"bar": 7, "pitch": "F4", "start_beat": 26, "duration_beats": 2, "velocity": 0.36},
    {"bar": 7, "pitch": "A3", "start_beat": 27, "duration_beats": 1, "velocity": 0.36},
    {"bar": 8, "pitch": "E2", "start_beat": 28, "duration_beats": 4, "velocity": 0.5},
    {"bar": 8, "pitch": "B2", "start_beat": 29, "duration_beats": 3, "velocity": 0.36},
    {"bar": 8, "pitch": "G#3", "start_beat": 30, "duration_beats": 2, "velocity": 0.36},
    {"bar": 8, "pitch": "B2", "start_beat": 31, "duration_beats": 1, "velocity": 0.36},
    {"bar": 9, "pitch": ["A2", "E3", "A3", "C4"], "start_beat": 32, "duration_beats": 4, "velocity": 0.42, "//": "no resolution flourish: a soft, low tonic"}
   ]
  },
  {
   "name": "strings",
   "instrument": "string_section",
   "volume": 0.45,
   "dynamics": [{"beat": 16, "level": "pp"}, {"beat": 22, "level": "mp"}, {"beat": 30, "level": "p"}, {"beat": 36, "level": "pp"}],
   "notes": [
    {"bar": 5, "pitch": ["C4", "E4"], "start_beat": 16, "duration_beats": 4, "velocity": 0.4, "//": "bed enters in A' only, above the piano's left hand"},
    {"bar": 6, "pitch": ["C4", "F4"], "start_beat": 20, "duration_beats": 4, "velocity": 0.4},
    {"bar": 7, "pitch": ["D4", "F4"], "start_beat": 24, "duration_beats": 4, "velocity": 0.42},
    {"bar": 8, "pitch": ["D4", "G#4"], "start_beat": 28, "duration_beats": 4, "velocity": 0.4},
    {"bar": 9, "pitch": ["C4", "E4"], "start_beat": 32, "duration_beats": 4, "velocity": 0.36}
   ]
  }
 ]
}
```
