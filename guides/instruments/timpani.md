# timpani — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Tuned kettle drums. Range D2–C4. Each stroke has a clear pitch and a long ring: part bass, part drum.

## Tuning
- Usually tune the drums to the **tonic and dominant** of the key (D minor: D2 and A2) and stay on them. Two or three pitches per section is how a player with a few kettles works.
- The dominant → tonic step (a fourth up or a fifth down) is the classic timpani cadence: a pickup on the dominant, the downbeat on the tonic.
- Low register (D2–A2): round, deep, weighty. Higher (D3 and up): tighter, more urgent and tense. Very high notes sound thin; save them for tension.
- A pedal glissando is a special effect, not a way to change notes (how to write one: *When the rules change*).

## Strokes
| Idea | JSON |
|---|---|
| single stroke | plain note; velocity sets weight |
| roll (sustained note) | `"articulation": "tremolo"` + track `dynamics` (e.g. `pp` → `ff`) |
| hard, punctuating hit | `"accent"` or `"marcato"` |
| damped, dry stop | `"articulation": "choke"` (the hand stops the head at the note end) |
| pickup / ruff | two or three soft sixteenths into a strong beat |

## Rolls
- A roll is how a timpani holds a note. Use it to build into a new section: roll from `pp`, crescendo with `dynamics`, and end on one accented stroke on the next downbeat.
- A loud-to-soft roll: put the `f` at the roll start and fall to `p` in `dynamics`; the first stroke speaks loudly, the rest fades.

## Partners
- Play with the bass line and the chord roots: hit on the downbeats where the harmony changes, not on every beat.
- With strings or brass chords at `f`, timpani adds weight; usually let it rest when the music is quiet (exception: a `pp` roll under soft strings for suspense).

## Avoid
- Melodies or fast scales: usually; it is a drum with a pitch, not a mallet keyboard (exception: a short melodic figure, see below).
- Pitches that clash with the chord (a tonic hit under a dominant chord).
- Hits on every beat: usually the ring muddies the bass (exception: a driving ostinato, see below).

## When the rules change
Measured with `renderMusicToFile` (reverb 0, humanize 0). "Ring" = time for one stroke to fall 20 / 40 dB below its peak; "rise" = how many dB each repeated stroke jumps above the previous one's tail (about 10 dB or more = separate hits, about 5 dB or less = a blur; rule of thumb).
- **Ring time by style.** `model`: D2 1.1 / 2.6 s, C4 1.0 / 2.0 s, whatever `duration_beats` says. `retro`: about 3 s, and longer notes ring longer. `chip`: a 0.5 s triangle boom at every pitch.
- **Notes closer than about 1 s overlap.** A new pitch within ~1 s of the last one sounds with it (the old note is still within 20 dB). In `model`, `staccato` or `choke` damps at the note end (D2, 0.25 beat at 60 bpm: gone in 0.34 / 0.45 s instead of 2.6 s), so a moving line stays clean. In `retro` and `chip` neither damps much.
- **Fast repeated strokes.** One pitch in eighths stays clear from 76 to 160 bpm (rise 8–10 dB); sixteenths at 160 bpm (94 ms apart) run into a roll (3 dB). For fast, separate sixteenths in `model`, add `staccato` (rise 14 dB at 120 bpm).
- **Roll speed is fixed in seconds**: `model` 16 strokes/s, `retro` 15/s, whatever the bpm (engine code). In `chip`, `tremolo` plays **one stroke** (measured: a 2 s tremolo is silent after 0.58 s): write repeated 32nds instead.
- **Melodic timpani.** Some composers write melodic passages for timpani. Oscilla retunes instantly, but a believable part uses about four pitches and gives a real player time to retune (at least 5 s per drum). Damp with `staccato` so the pitches don't pile up.
- **Pedal glissando.** Use `pitch_bend`: timpani bends continuously (measured: D2 with +700 cents rose smoothly from 73 Hz to about 106 Hz over the note, in `model` and `retro`). `glide_beats` instead holds the old pitch and jumps in ≤ 0.12 s at the end. Prefer upward or rolled glissandos: an unrolled downward one fades out quickly on a real drum as the head loosens.
- **Rolling between two drums.** A tremolo between two pitches is possible on real timpani; in Oscilla, write it as alternating 32nds (`tremolo` rolls on one pitch only).
- **Driving ostinato** (general guidance; cinematic and action cues): steady eighths on the low tonic are a valid groove. Keep them on one or two low pitches, `staccato` in `model`, and let the bass instruments thin out.
- **Range.** Catalog range D2–C4 (the lowest drum of the model's five-drum set starts at D2). Like every instrument, the range check allows 5 semitones beyond the catalog range and warns only past that, so A1–C#2 and C#4–F4 render without a warning: check the range yourself.

## Sources
- https://hub.yamaha.com/music-educators/instruments/perc/timpani-pedagogy (rolls are single strokes; roll speed vs drum size)
- https://orchestrationonline.com/timpani-range-qualities/ (high = tense, low = relaxed; very low or very high tunings lose quality; V–I motion)
- https://timbreandorchestration.org/isfee/extreme-orchestration/percussion/drums (at least 5 s to retune a drum; rolled and unrolled glissandos, avoid unrolled downward ones; melodic passages exist; tremolo between two drums)

## Example (4 bars, D minor, 76 bpm)
A tonic roll crescendo into an accented downbeat, dominant pickups falling to the tonic, a short ruff, and a choked final hit; strings hold the chords.

```json
{
 "bpm": 76,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.3,
 "length_beats": 16,
 "tracks": [
  {
   "name": "timpani",
   "instrument": "timpani",
   "volume": 0.8,
   "dynamics": [
    {"beat": 0, "level": "pp"},
    {"beat": 3.9, "level": "ff"},
    {"beat": 5, "level": "f"}
   ],
   "notes": [
    {"bar": 1, "pitch": "D2", "start_beat": 0, "duration_beats": 4, "velocity": 0.7, "articulation": "tremolo", "//": "roll on the tonic, crescendo from the dynamics"},
    {"bar": 2, "pitch": "D2", "start_beat": 4, "duration_beats": 1, "velocity": 0.95, "articulation": "accent", "//": "roll resolves into one hard stroke"},
    {"bar": 2, "pitch": "A2", "start_beat": 6.5, "duration_beats": 0.5, "velocity": 0.6},
    {"bar": 2, "pitch": "A2", "start_beat": 7, "duration_beats": 1, "velocity": 0.75, "//": "dominant (A2) pickup falls a fourth to the tonic"},
    {"bar": 3, "pitch": "D2", "start_beat": 8, "duration_beats": 1, "velocity": 0.9},
    {"bar": 3, "pitch": "A2", "start_beat": 10, "duration_beats": 1, "velocity": 0.7},
    {"bar": 3, "pitch": "A2", "start_beat": 11.5, "duration_beats": 0.25, "velocity": 0.55},
    {"bar": 3, "pitch": "A2", "start_beat": 11.75, "duration_beats": 0.25, "velocity": 0.65},
    {"bar": 4, "pitch": "D2", "start_beat": 12, "duration_beats": 1.5, "velocity": 1, "articulation": "choke", "//": "damped by hand: a short, dry ending"}
   ]
  },
  {
   "name": "strings",
   "instrument": "string_section",
   "volume": 0.5,
   "dynamics": [
    {"beat": 0, "level": "p"},
    {"beat": 4, "level": "f"}
   ],
   "notes": [
    {"bar": 1, "pitch": ["D3", "A3", "D4", "F4"], "start_beat": 0, "duration_beats": 4, "velocity": 0.6},
    {"bar": 2, "pitch": ["D3", "A3", "D4", "F4"], "start_beat": 4, "duration_beats": 2, "velocity": 0.7},
    {"bar": 2, "pitch": ["C#3", "A3", "E4", "G4"], "start_beat": 6, "duration_beats": 2, "velocity": 0.7},
    {"bar": 3, "pitch": ["D3", "A3", "D4", "F4"], "start_beat": 8, "duration_beats": 2, "velocity": 0.7},
    {"bar": 3, "pitch": ["C#3", "A3", "E4", "G4"], "start_beat": 10, "duration_beats": 2, "velocity": 0.7},
    {"bar": 4, "pitch": ["D3", "A3", "D4", "F4"], "start_beat": 12, "duration_beats": 1.5, "velocity": 0.85, "articulation": "accent"}
   ]
  }
 ]
}
```
