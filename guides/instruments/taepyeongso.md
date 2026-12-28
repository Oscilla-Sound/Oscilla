# taepyeongso — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Taepyeongso (태평소, also hojeok 호적 or nallari 날라리): a conical double-reed shawm with a metal bell. Range C4–D6. Piercing, brassy and very loud: the outdoor melody of processional music (daechwita 대취타), farmers' bands (nongak 농악) and Buddhist rites.

## Loudness first
- It is the loudest track in almost any mix. Start around `"volume": 0.4` and keep other melody tracks higher.
- It usually plays over drums and gongs (in Oscilla: `janggu`), not under singers or soft strings (exceptions below).

## Phrase
- Write calls: a strong long note, a short ornamented turn, then a held note. Leave a breath (a rest or a note ½ beat short) every 1–2 bars.
- Connect notes inside a phrase with `"articulation": "legato"`; start each phrase and each repeated note without it.
- **How to write the breath (`model`).** Leave a gap of 0.1 s or more: there is no "breathe" mark. The engine lets the air fade before the gap and starts fresh after it, so don't draw that fade with `dynamics`. `check_score` lists a line under `no_breath` when it plays more than 12 s without a gap.
- In free styles the line sighs and shouts: long falls and sudden loud attacks (`accent`) are idiomatic.

## Ornaments (sigimsae 시김새)
| Technique | Use for | JSON |
|---|---|---|
| kkeongneun sori (꺾는 소리) | a flick on a short or medium note | `"pitch_bend": [{"t":0,"cents":0},{"t":0.12,"cents":100},{"t":0.3,"cents":0}]` |
| fall at the end | phrase ends, sighs | `"pitch_bend": [{"t":0,"cents":0},{"t":0.8,"cents":0},{"t":1,"cents":-200}]` |
| rise after the attack | pushing into a stronger note | `"pitch_bend": [{"t":0,"cents":0},{"t":0.3,"cents":0},{"t":0.5,"cents":200},{"t":1,"cents":200}]` |
| slide | joining two notes a step apart | `"glide_beats": 1` with `"articulation": "legato"` (whole tone at most) |
| wide vibrato | held notes; starts late by default | `"vibrato": "expressive"` at the peak, `"none"` for a straight call |

Bends and slides are smooth up to 200 cents; wider ones step. `flutter`, `trill`, `staccato`, `accent` and `marcato` work as on other winds.

## Register
| Range | Sound | Use |
|---|---|---|
| C4–C5 | fuller, less piercing | quiet openings, low answers |
| D5–A5 | bright, ringing | main melody |
| B5–D6 | overblown, shrill | peaks; short |

The real instrument covers about two octaves but usually lives in about an octave and a half; keep most of the line inside D5–A5.

## Partners
- janggu: put long notes on the strong beats of the cycle; let the drum fill while the taepyeongso breathes.
- Two taepyeongso in near unison is traditional (ssang hojeok); write a second track with the same line at a lower `volume` each.

## Avoid
- Normal `volume` (it will swamp everything).
- Slides or bends wider than a whole tone (the engine steps them; it can't sweep further).
- 8+ bars without a breath, usually; a real player must breathe.

## When the rules change
Measured in Oscilla (`renderMusicToFile`, reverb 0, humanize 0, one note; pitch by autocorrelation in 40 ms frames, level by RMS).
- **Fast tempo.** It speaks at once: the 5 ms RMS reaches −6 dB of its peak about 20 ms after the written start (the onset is already moved early for the build-up). Fast calls and turns are clear.
- **Tongued notes in a line (`model`).** When a tongued (non-`legato`) note follows another, the tongue stops the earlier note 20 ms before the new one (never more than 20% of the note), and the new one starts with its tongue push: each note is clearly separated (measured: the 3 ms RMS at the boundary of a 0.15–0.25 s scale dips about −36 dB: the tongue on the reed stops it at once; slurred runs dip 0–10 dB). For no gap use `legato`. A note left to ring under the next one (two parts on one track) is not stopped. Measured 2026-12-22.
- **Vibrato needs time.** Measured on A5: no vibrato on notes up to 0.6 s; it appears about 0.6 s into a note and reaches its full width (about ±22 cents) by about 0.85 s. At 180 bpm in eighths (0.33 s) only notes of 3 eighths or more get it. A flick (kkeongneun sori) on short notes is the ornament that still works fast.
- **Soft is not quiet.** Velocity 0.25 is only about 12 dB below velocity 1 (A5 and C4), and the tone stays bright (spectral centroid about 2.2 kHz at 0.25, 3.3 kHz at 1 on A5). For a soft or distant part: the low register (C4–C5), velocity 0.3–0.5, `volume` around 0.25, `"row": "back"`, longer notes, no `accent`.
- **In a band or fusion track** (drum kit, bass, guitars): it is the lead that cuts through; drop `volume` to 0.3–0.4 and keep other instruments out of D5–A5 while it plays. Under a singer it usually fights her; let them alternate phrases (general guidance).
- **Several in near unison (ssang hojeok)** are louder still: lower each track's `volume` rather than the velocity, so the tone stays the same.
- **Other styles.** `retro` and `chip` keep their own vibrato: `"vibrato": "none"` doesn't remove it there (measured ±20 cents in `retro` with and without it). `pitch_bend` and `glide_beats` still work (a +200-cent bend lands within 4 cents in both), so sigimsae can be written in any style; `model` is the only one with the reed-and-bell timbre.

## Sources
- Encyclopedia of Korean Culture, 태평소: https://encykorea.aks.ac.kr/Article/E0059074
- Wikipedia, Taepyeongso: https://en.wikipedia.org/wiki/Taepyeongso
- The band, singer and soft-part advice is general guidance.

## Example (4 bars, 12/8, 180 bpm in eighths, with janggu)
A call on A5 with a flick, a long G5 that falls, a rising line that slides into A5, and a peak on the overblown D6 that ends in a fall. The janggu plays deong / deok / kung / gideok each bar.

```json
{
 "bpm": 180,
 "time_signature": "12/8",
 "style": "model",
 "reverb": 0.25,
 "length_beats": 48,
 "tracks": [
  {
   "name": "taepyeongso",
   "instrument": "taepyeongso",
   "volume": 0.4,
   "dynamics": [
    {
     "beat": 0,
     "level": "mf"
    },
    {
     "beat": 33,
     "level": "mf"
    },
    {
     "beat": 37,
     "level": "f"
    },
    {
     "beat": 48,
     "level": "mp"
    }
   ],
   "notes": [
    {
     "bar": 1,
     "pitch": "A5",
     "start_beat": 0,
     "duration_beats": 6,
     "velocity": 0.75,
     "articulation": "accent",
     "//": "call: a strong long note on the downbeat"
    },
    {
     "bar": 1,
     "pitch": "C6",
     "start_beat": 6,
     "duration_beats": 3,
     "velocity": 0.75,
     "articulation": "legato"
    },
    {
     "bar": 1,
     "pitch": "A5",
     "start_beat": 9,
     "duration_beats": 3,
     "velocity": 0.7,
     "articulation": "legato",
     "pitch_bend": [
      {
       "t": 0,
       "cents": 0
      },
      {
       "t": 0.12,
       "cents": 100
      },
      {
       "t": 0.3,
       "cents": 0
      }
     ],
     "//": "kkeongneun sori: flick up and back"
    },
    {
     "bar": 2,
     "pitch": "G5",
     "start_beat": 12,
     "duration_beats": 8.5,
     "velocity": 0.7,
     "articulation": "legato",
     "pitch_bend": [
      {
       "t": 0,
       "cents": 0
      },
      {
       "t": 0.8,
       "cents": 0
      },
      {
       "t": 1,
       "cents": -200
      }
     ],
     "//": "long note, falls at the end, then a breath"
    },
    {
     "bar": 3,
     "pitch": "D5",
     "start_beat": 24,
     "duration_beats": 3,
     "velocity": 0.7
    },
    {
     "bar": 3,
     "pitch": "E5",
     "start_beat": 27,
     "duration_beats": 3,
     "velocity": 0.7,
     "articulation": "legato"
    },
    {
     "bar": 3,
     "pitch": "G5",
     "start_beat": 30,
     "duration_beats": 3,
     "velocity": 0.72,
     "articulation": "legato"
    },
    {
     "bar": 3,
     "pitch": "A5",
     "start_beat": 33,
     "duration_beats": 3,
     "velocity": 0.75,
     "articulation": "legato",
     "glide_beats": 1,
     "//": "slide up a whole tone (its limit)"
    },
    {
     "bar": 4,
     "pitch": "D6",
     "start_beat": 36,
     "duration_beats": 6,
     "velocity": 0.85,
     "vibrato": "expressive",
     "//": "peak: overblown top, wide vibrato"
    },
    {
     "bar": 4,
     "pitch": "A5",
     "start_beat": 42,
     "duration_beats": 5.5,
     "velocity": 0.7,
     "articulation": "legato",
     "pitch_bend": [
      {
       "t": 0,
       "cents": 0
      },
      {
       "t": 0.75,
       "cents": 0
      },
      {
       "t": 1,
       "cents": -200
      }
     ]
    }
   ]
  },
  {
   "name": "janggu",
   "instrument": "janggu",
   "volume": 0.75,
   "notes": [
    {
     "bar": 1,
     "pitch": "B1",
     "start_beat": 0,
     "duration_beats": 1,
     "velocity": 0.8
    },
    {
     "bar": 1,
     "pitch": "D2",
     "start_beat": 3,
     "duration_beats": 1,
     "velocity": 0.6
    },
    {
     "bar": 1,
     "pitch": "D2",
     "start_beat": 5,
     "duration_beats": 1,
     "velocity": 0.45
    },
    {
     "bar": 1,
     "pitch": "C2",
     "start_beat": 6,
     "duration_beats": 1,
     "velocity": 0.7
    },
    {
     "bar": 1,
     "pitch": "D#2",
     "start_beat": 9,
     "duration_beats": 1,
     "velocity": 0.6
    },
    {
     "bar": 2,
     "pitch": "B1",
     "start_beat": 12,
     "duration_beats": 1,
     "velocity": 0.8
    },
    {
     "bar": 2,
     "pitch": "D2",
     "start_beat": 15,
     "duration_beats": 1,
     "velocity": 0.6
    },
    {
     "bar": 2,
     "pitch": "D2",
     "start_beat": 17,
     "duration_beats": 1,
     "velocity": 0.45
    },
    {
     "bar": 2,
     "pitch": "C2",
     "start_beat": 18,
     "duration_beats": 1,
     "velocity": 0.7
    },
    {
     "bar": 2,
     "pitch": "D#2",
     "start_beat": 21,
     "duration_beats": 1,
     "velocity": 0.6
    },
    {
     "bar": 3,
     "pitch": "B1",
     "start_beat": 24,
     "duration_beats": 1,
     "velocity": 0.8
    },
    {
     "bar": 3,
     "pitch": "D2",
     "start_beat": 27,
     "duration_beats": 1,
     "velocity": 0.6
    },
    {
     "bar": 3,
     "pitch": "D2",
     "start_beat": 29,
     "duration_beats": 1,
     "velocity": 0.45
    },
    {
     "bar": 3,
     "pitch": "C2",
     "start_beat": 30,
     "duration_beats": 1,
     "velocity": 0.7
    },
    {
     "bar": 3,
     "pitch": "D#2",
     "start_beat": 33,
     "duration_beats": 1,
     "velocity": 0.6
    },
    {
     "bar": 4,
     "pitch": "B1",
     "start_beat": 36,
     "duration_beats": 1,
     "velocity": 0.85,
     "articulation": "accent"
    },
    {
     "bar": 4,
     "pitch": "C2",
     "start_beat": 42,
     "duration_beats": 1,
     "velocity": 0.6
    },
    {
     "bar": 4,
     "pitch": "B1",
     "start_beat": 46,
     "duration_beats": 2,
     "velocity": 0.8
    }
   ]
  }
 ]
}
```
