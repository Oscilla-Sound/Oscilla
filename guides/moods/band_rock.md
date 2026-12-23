# band_rock — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes. Read `basics.md` first: this guide sets the values for a guitar-bass-drums band and says where it departs from basics.

## Purpose & feel
A garage, pop-rock or arena band without a singer: drive, weight and a hook you can shout. The energy comes from the **rhythm section locking**: kick, bass and rhythm guitar hit together, the snare owns 2 and 4, and a lead guitar carries the "vocal" line. Contrast between sections is mostly texture (muted vs open guitars, bass on the kick vs driving eighths), not new notes.

## Settings
- **bpm** 110–150 in 4/4 (punk up to ~180, a heavy half-time feel ~70–90 at the same pulse). Eighth-note chugs at 132 bpm are 0.23 s each.
- **Key** E, A, D or G minor/major (guitar keys: the open low E2/A2 strings are the band's tonic pedal). Minor pentatonic for riffs and leads (E G A B D), natural minor for chords.
- **Progressions** i–VI–III–VII (Em C G D), I–V–vi–IV, I–IV–V, or i–VII–VI–VII. One chord a bar.
- **Length** 8–16 bars per loop or section pair: verse 4–8 + chorus 4–8.
- **Style** `model` (all the guitar add-ons are `model` only). `reverb` 0.12–0.2; `humanize` default.

## Palette & roles
| Role | Instrument | How |
|---|---|---|
| Melody | `electric_guitar` lead, `guitar.drive` 0.4–0.6, `guitar.pickup` 0 (neck) | quarters and eighths in E4–G5, one bend per phrase |
| Rhythm (the bed) | `electric_guitar`, `guitar.drive` 0.6–0.8, `guitar.pickup` 1 | verse: `guitar.palm_mute` 1 root+fifth eighths; chorus: open 3-note power chords |
| Bass | `bass_guitar`, `guitar.pick` 1 | roots in E1–D2; on the kick hits (verse), driving eighths (chorus) |
| Drums | `drum_kit` | kick 0, 2, 2.5; snare 1, 3; eighth hats; crash on the chorus downbeat |
| Optional colour | `organ` (`retro` stabs), `piano` eighths in the chorus | only if the rhythm guitar thins out |

Power chords are root + fifth (+ octave): E5 `["E2","B2","E3"]`, G5 `["G2","D3","G3"]`, C5 `["C3","G3","C4"]`, D5 `["D3","A3","D4"]`. They have no third, so they fit major and minor and stay clear under drive.

## Density targets
Measured with `check_score` (`--section-bars 4`) on the example: 5 tracks (two of them the drum kit), average active 3.3 (verse) / 3.7 (chorus), max busy 3 / 2, ensemble silent 0.0 %.
- **Tracks** 4–6. A power trio plus a lead is already a full band.
- **Max busy** 3–4: drums, rhythm guitar and bass are all busy by design (basics.md's exception for heavy rock). Only one of them should move in sixteenths.
- **Sustained** in `mid(C3-C5)`: one ringing chord layer (the open chorus guitar). Driven guitars ring long (E2 4.5 s at drive 0.8, from the electric_guitar guide), so count them as sustained even when written short.
- **Melody** 2–4 notes a bar; leave the lead out for a bar or two in the verse so the riff is heard.

## Form
- **Verse** (4–8 bars): palm-muted eighths, bass only on the kick, lead answers in the gaps.
- **Chorus** (4–8 bars): palm mute off, chords ring with a push (and-of-2 or and-of-4), bass eighths, crash on bar 1, the lead plays the tune an octave higher.
- **Bridge / breakdown**: half-time drums (snare on 3 only), bass and guitar on whole notes, or the band drops out to the rhythm guitar alone; drums come back with a fill.
- A one-beat fill (snare 16ths into toms high → low) at the end of a phrase leads into the next section; land with crash + kick.

## Harmony & melody tips
- The bass follows the kick (general guidance, consistent with the drum_kit guide's "put bass notes on the kick hits"). In the chorus it can drive eighths, louder where the kick is.
- Riffs from the minor pentatonic over power chords: the missing third means `G` (minor 3rd of E) over E5 is a colour, not a clash.
- Pushes: a chord on the and-of-4 tied into the next bar anticipates the change; use it in the chorus, not on every bar.
- Lead phrases: call in bars 1–2, answer in 3–4; one bend per phrase (`pitch_bend` up 200 cents into a chord tone).

## Notes, accidentals and meter
Write sharps as `#` and flats as `b`; `"E4"` is natural. Oscilla hears only the pitch.
- **E minor** `E F# G A B C D`; E minor pentatonic `E G A B D`; blues note `Bb` (♭5) only as a passing note between A and B.
- **Major-key rock** (A major `A B C# D E F# G#`): the Mixolydian ♭7 (`G` in A) over the I chord and the ♭VII chord (G major) are the rock colour; don't put G and G# in the same bar.
- **Power chords** carry no third, so a major or minor melody fits; a full triad on the rhythm guitar decides it (and muddies under heavy drive: keep triads for clean or light-drive parts).
- **Bends** go up a semitone or whole tone into a chord tone (D5 → E5 over Em). The electric bends up to a whole tone; wider is a fret slide.
- **Meter** 4/4. Accents come from velocity: kick and snare 0.9–0.95, hats 0.4–0.55 alternating, palm-muted eighths 0.8 with the downbeat at 0.9.
- **Shuffle rock** (blues, boogie): `"swing": 0.67`; write the eighths straight. Swing moves every track, so a straight section needs its own score.
- **Odd bars**: one `time_signature` per score; write a 2/4 "drop" as a rest of two beats inside a 4/4 bar instead.

## Avoid
- Unmuted driven eighths in every part: at drive 0.7 each note rings for seconds and the low end turns to noise (use `guitar.palm_mute`, `staccato` or the open-chord + rest pattern).
- Bass and rhythm guitar both in E2–E3 with ringing notes: keep the bass in E1–D2 and the guitar on fifths.
- Two leads at once, or the lead in the rhythm guitar's register (C3–C4).
- A crash on every downbeat, or a fill in every bar.
- Hats at velocity 0.8+ for whole sections: harsh.

## When the rules change
- **Punk** (160–190 bpm): straight eighth power chords unmuted on every beat, bass doubling the guitar roots in eighths, no lead; the ring of each chord is cut by the next (general guidance).
- **Metal**: lower (drop to E1–E2 roots), palm mute on most eighths/sixteenths, double kick only with `"kick.mute": 1` above ~170 bpm (drum_kit guide). Oscilla has no distortion pedal beyond `guitar.drive` 1 and no 7-string range (E2 is the lowest guitar note).
- **Ballad rock**: 70–90 bpm, clean arpeggios (`guitar.drive` 0, neck pickup, notes left to ring), side stick or ride in the verse, the band arrives in the chorus.
- **Game rock / battle**: see the battle guide; keep its density limits and use this guide's palette.
- **`retro` / `chip`**: no palm mute, drive, bends or pick add-ons (the guitar guides); write short notes instead, or use `bass_synth` + `lead_8bit` for the same roles.
- **Departs from basics.md**: three busy layers (drums, bass, rhythm guitar) are the norm; no ensemble breath inside a section.

## Sources
- Sound on Sound, "Writing bass guitar parts for rock": https://www.soundonsound.com/techniques/writing-bass-guitar-parts-rock (bass in choruses and heavy riffs; leaving the bass out of early sections or the second verse to give the next chorus headroom; thinning or staccato bass before the final chorus).
- Musiversal, "Learn rock chord progressions": https://musiversal.com/blog/learn-rock-chord-progressions (power chords = root + fifth, neither major nor minor; palm muting tightens and makes a part percussive).
- Oscilla instrument guides `electric_guitar`, `bass_guitar`, `drum_kit` (ring times with drive and palm mute; fill and backbeat patterns).
- Density, loudness and the example's numbers: `check_score` and `render --check` on the example below.
- Verse/chorus texture contrast, lead-guitar-as-melody, pentatonic riffs, push chords and the avoid list: general guidance.

## Example (8-bar loop, E minor, 132 bpm, `model`)
Verse (bars 1–4): palm-muted root+fifth eighths, bass only on the kick hits, short lead answers. Chorus (5–8): same chords open and ringing, bass eighths, crash, the tune an octave up ending in a whole-tone bend. `check_score`: 5 tracks, avg active 3.3 / 3.7, max busy 3 / 2, silent 0.0 %. Render: no warnings, clipped 0, limiter 0 dB; −17.1 / −15.0 LUFS (verse / chorus), lead guitar heard 97 %, no notes off pitch, loop seam without a click.

```json
{
 "title": "Garage Ignition (band rock guide example)",
 "bpm": 132,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.15,
 "loop": true,
 "length_beats": 32,
 "tracks": [
  {"name": "drums", "instrument": "drum_kit", "volume": 0.9, "repeat": {"times": 8, "every_beats": 4}, "notes": [
   {"bar":1, "pitch":"C2", "start_beat":0, "velocity":0.95, "//":"x8: kick 0, 2, 2.5; snare 1, 3"},
   {"bar":1, "pitch":"C2", "start_beat":2, "velocity":0.85},
   {"bar":1, "pitch":"C2", "start_beat":2.5, "velocity":0.8},
   {"bar":1, "pitch":"D2", "start_beat":1, "velocity":0.95},
   {"bar":1, "pitch":"D2", "start_beat":3, "velocity":0.95},
   {"bar":1, "pitch":"F#2", "start_beat":0, "velocity":0.55},
   {"bar":1, "pitch":"F#2", "start_beat":0.5, "velocity":0.4},
   {"bar":1, "pitch":"F#2", "start_beat":1, "velocity":0.55},
   {"bar":1, "pitch":"F#2", "start_beat":1.5, "velocity":0.4},
   {"bar":1, "pitch":"F#2", "start_beat":2, "velocity":0.55},
   {"bar":1, "pitch":"F#2", "start_beat":2.5, "velocity":0.4},
   {"bar":1, "pitch":"F#2", "start_beat":3, "velocity":0.55},
   {"bar":1, "pitch":"F#2", "start_beat":3.5, "duration_beats":0.5, "velocity":0.4}
  ]},
  {"name": "drum accents", "instrument": "drum_kit", "volume": 0.9, "notes": [
   {"bar":4, "pitch":"D2", "start_beat":15, "velocity":0.8, "//":"fill, then crash"},
   {"bar":4, "pitch":"D2", "start_beat":15.25, "duration_beats":0.5, "velocity":0.7},
   {"bar":4, "pitch":"A2", "start_beat":15.5, "duration_beats":0.5, "velocity":0.85},
   {"bar":4, "pitch":"F2", "start_beat":15.75, "duration_beats":0.5, "velocity":0.9},
   {"bar":5, "pitch":"C#3", "start_beat":16, "duration_beats":2, "velocity":0.85}
  ]},
  {"name": "bass", "instrument": "bass_guitar", "volume": 0.75, "addons": {"guitar.pick": 1}, "notes": [
   {"bar":1, "pitch":"E1", "start_beat":0, "duration_beats":1.75, "velocity":0.85, "//":"verse: bass on the kick hits"},
   {"bar":1, "pitch":"E1", "start_beat":2, "duration_beats":0.45, "velocity":0.85},
   {"bar":1, "pitch":"E1", "start_beat":2.5, "duration_beats":1.25, "velocity":0.85},
   {"bar":5, "pitch":"E1", "start_beat":16, "duration_beats":0.45, "//":"chorus: 8ths, softer between kicks"},
   {"bar":5, "pitch":"E1", "start_beat":17, "duration_beats":0.45, "velocity":0.6},
   {"bar":5, "pitch":"E1", "start_beat":17.5, "duration_beats":0.45, "velocity":0.6},
   {"bar":5, "pitch":"E1", "start_beat":18, "duration_beats":0.45},
   {"bar":5, "pitch":"E1", "start_beat":18.5, "duration_beats":0.45},
   {"bar":5, "pitch":"E1", "start_beat":19, "duration_beats":0.45, "velocity":0.6},
   {"bar":2, "pitch":"C2", "start_beat":4, "duration_beats":1.75, "velocity":0.85},
   {"bar":2, "pitch":"C2", "start_beat":6, "duration_beats":0.45, "velocity":0.85},
   {"bar":2, "pitch":"C2", "start_beat":6.5, "duration_beats":1.25, "velocity":0.85},
   {"bar":6, "pitch":"C2", "start_beat":20, "duration_beats":0.45},
   {"bar":6, "pitch":"C2", "start_beat":21, "duration_beats":0.45, "velocity":0.6},
   {"bar":6, "pitch":"C2", "start_beat":21.5, "duration_beats":0.45, "velocity":0.6},
   {"bar":6, "pitch":"C2", "start_beat":22, "duration_beats":0.45},
   {"bar":6, "pitch":"C2", "start_beat":22.5, "duration_beats":0.45},
   {"bar":6, "pitch":"C2", "start_beat":23, "duration_beats":0.45, "velocity":0.6},
   {"bar":3, "pitch":"G1", "start_beat":8, "duration_beats":1.75, "velocity":0.85},
   {"bar":3, "pitch":"G1", "start_beat":10, "duration_beats":0.45, "velocity":0.85},
   {"bar":3, "pitch":"G1", "start_beat":10.5, "duration_beats":1.25, "velocity":0.85},
   {"bar":7, "pitch":"G1", "start_beat":24, "duration_beats":0.45},
   {"bar":7, "pitch":"G1", "start_beat":25, "duration_beats":0.45, "velocity":0.6},
   {"bar":7, "pitch":"G1", "start_beat":25.5, "duration_beats":0.45, "velocity":0.6},
   {"bar":7, "pitch":"G1", "start_beat":26, "duration_beats":0.45},
   {"bar":7, "pitch":"G1", "start_beat":26.5, "duration_beats":0.45},
   {"bar":7, "pitch":"G1", "start_beat":27, "duration_beats":0.45, "velocity":0.6},
   {"bar":4, "pitch":"D2", "start_beat":12, "duration_beats":1.75, "velocity":0.85},
   {"bar":4, "pitch":"D2", "start_beat":14, "duration_beats":0.45, "velocity":0.85},
   {"bar":4, "pitch":"D2", "start_beat":14.5, "duration_beats":1.25, "velocity":0.85},
   {"bar":8, "pitch":"D2", "start_beat":28, "duration_beats":0.45},
   {"bar":8, "pitch":"D2", "start_beat":29, "duration_beats":0.45, "velocity":0.6},
   {"bar":8, "pitch":"D2", "start_beat":29.5, "duration_beats":0.45, "velocity":0.6},
   {"bar":8, "pitch":"D2", "start_beat":30, "duration_beats":0.45},
   {"bar":8, "pitch":"D2", "start_beat":30.5, "duration_beats":0.45},
   {"bar":8, "pitch":"D2", "start_beat":31, "duration_beats":0.45, "velocity":0.6}
  ]},
  {"name": "rhythm guitar", "instrument": "electric_guitar", "volume": 0.42, "addons": {"guitar.drive": 0.7, "guitar.pickup": 1, "guitar.palm_mute": 1}, "notes": [
   {"bar":1, "pitch":["E2", "B2"], "start_beat":0, "duration_beats":0.45, "velocity":0.9, "//":"verse: palm-muted 8ths (track addons)"},
   {"bar":1, "pitch":["E2", "B2"], "start_beat":0.5, "duration_beats":0.45},
   {"bar":1, "pitch":["E2", "B2"], "start_beat":1, "duration_beats":0.45},
   {"bar":1, "pitch":["E2", "B2"], "start_beat":1.5, "duration_beats":0.45},
   {"bar":1, "pitch":["E2", "B2"], "start_beat":2, "duration_beats":0.45},
   {"bar":1, "pitch":["E2", "B2"], "start_beat":2.5, "duration_beats":0.45},
   {"bar":1, "pitch":["E2", "B2"], "start_beat":3, "duration_beats":0.9, "velocity":0.85},
   {"bar":5, "pitch":["E2", "B2", "E3"], "start_beat":16, "duration_beats":1.5, "velocity":0.9, "addons":{"guitar.palm_mute":0}, "//":"chorus: palm mute off, chords ring"},
   {"bar":5, "pitch":["E2", "B2", "E3"], "start_beat":17.5, "duration_beats":1, "velocity":0.75, "addons":{"guitar.palm_mute":0}},
   {"bar":5, "pitch":["E2", "B2", "E3"], "start_beat":18.5, "duration_beats":1.5, "velocity":0.8, "addons":{"guitar.palm_mute":0}},
   {"bar":2, "pitch":["C3", "G3"], "start_beat":4, "duration_beats":0.45, "velocity":0.9},
   {"bar":2, "pitch":["C3", "G3"], "start_beat":4.5, "duration_beats":0.45},
   {"bar":2, "pitch":["C3", "G3"], "start_beat":5, "duration_beats":0.45},
   {"bar":2, "pitch":["C3", "G3"], "start_beat":5.5, "duration_beats":0.45},
   {"bar":2, "pitch":["C3", "G3"], "start_beat":6, "duration_beats":0.45},
   {"bar":2, "pitch":["C3", "G3"], "start_beat":6.5, "duration_beats":0.45},
   {"bar":2, "pitch":["C3", "G3"], "start_beat":7, "duration_beats":0.9, "velocity":0.85},
   {"bar":6, "pitch":["C3", "G3", "C4"], "start_beat":20, "duration_beats":1.5, "velocity":0.9, "addons":{"guitar.palm_mute":0}},
   {"bar":6, "pitch":["C3", "G3", "C4"], "start_beat":21.5, "duration_beats":1, "velocity":0.75, "addons":{"guitar.palm_mute":0}},
   {"bar":6, "pitch":["C3", "G3", "C4"], "start_beat":22.5, "duration_beats":1.5, "velocity":0.8, "addons":{"guitar.palm_mute":0}},
   {"bar":3, "pitch":["G2", "D3"], "start_beat":8, "duration_beats":0.45, "velocity":0.9},
   {"bar":3, "pitch":["G2", "D3"], "start_beat":8.5, "duration_beats":0.45},
   {"bar":3, "pitch":["G2", "D3"], "start_beat":9, "duration_beats":0.45},
   {"bar":3, "pitch":["G2", "D3"], "start_beat":9.5, "duration_beats":0.45},
   {"bar":3, "pitch":["G2", "D3"], "start_beat":10, "duration_beats":0.45},
   {"bar":3, "pitch":["G2", "D3"], "start_beat":10.5, "duration_beats":0.45},
   {"bar":3, "pitch":["G2", "D3"], "start_beat":11, "duration_beats":0.9, "velocity":0.85},
   {"bar":7, "pitch":["G2", "D3", "G3"], "start_beat":24, "duration_beats":1.5, "velocity":0.9, "addons":{"guitar.palm_mute":0}},
   {"bar":7, "pitch":["G2", "D3", "G3"], "start_beat":25.5, "duration_beats":1, "velocity":0.75, "addons":{"guitar.palm_mute":0}},
   {"bar":7, "pitch":["G2", "D3", "G3"], "start_beat":26.5, "duration_beats":1.5, "velocity":0.8, "addons":{"guitar.palm_mute":0}},
   {"bar":4, "pitch":["D3", "A3"], "start_beat":12, "duration_beats":0.45, "velocity":0.9},
   {"bar":4, "pitch":["D3", "A3"], "start_beat":12.5, "duration_beats":0.45},
   {"bar":4, "pitch":["D3", "A3"], "start_beat":13, "duration_beats":0.45},
   {"bar":4, "pitch":["D3", "A3"], "start_beat":13.5, "duration_beats":0.45},
   {"bar":4, "pitch":["D3", "A3"], "start_beat":14, "duration_beats":0.45},
   {"bar":4, "pitch":["D3", "A3"], "start_beat":14.5, "duration_beats":0.45},
   {"bar":4, "pitch":["D3", "A3"], "start_beat":15, "duration_beats":0.9, "velocity":0.85},
   {"bar":8, "pitch":["D3", "A3", "D4"], "start_beat":28, "duration_beats":1.5, "velocity":0.9, "addons":{"guitar.palm_mute":0}},
   {"bar":8, "pitch":["D3", "A3", "D4"], "start_beat":29.5, "duration_beats":1, "velocity":0.75, "addons":{"guitar.palm_mute":0}},
   {"bar":8, "pitch":["D3", "A3", "D4"], "start_beat":30.5, "duration_beats":1.5, "velocity":0.8, "addons":{"guitar.palm_mute":0}}
  ]},
  {"name": "lead guitar", "instrument": "electric_guitar", "volume": 0.75, "addons": {"guitar.drive": 0.5, "guitar.pickup": 0}, "notes": [
   {"bar":2, "pitch":"G4", "start_beat":4, "duration_beats":1.5, "//":"the melody"},
   {"bar":2, "pitch":"E4", "start_beat":5.5, "duration_beats":0.5},
   {"bar":2, "pitch":"D4", "start_beat":6, "duration_beats":0.5, "articulation":"legato"},
   {"bar":2, "pitch":"E4", "start_beat":6.5, "duration_beats":1.5},
   {"bar":4, "pitch":"A4", "start_beat":12, "duration_beats":2},
   {"bar":4, "pitch":"F#4", "start_beat":14, "duration_beats":1},
   {"bar":5, "pitch":"B4", "start_beat":16, "duration_beats":1},
   {"bar":5, "pitch":"E5", "start_beat":17, "duration_beats":1},
   {"bar":5, "pitch":"G5", "start_beat":18, "duration_beats":2},
   {"bar":6, "pitch":"E5", "start_beat":20, "duration_beats":1.5},
   {"bar":6, "pitch":"C5", "start_beat":21.5, "duration_beats":0.5},
   {"bar":6, "pitch":"E5", "start_beat":22, "duration_beats":2},
   {"bar":7, "pitch":"D5", "start_beat":24, "duration_beats":1},
   {"bar":7, "pitch":"B4", "start_beat":25, "duration_beats":1},
   {"bar":7, "pitch":"G4", "start_beat":26, "duration_beats":2},
   {"bar":8, "pitch":"D5", "start_beat":28, "duration_beats":3, "velocity":0.9, "pitch_bend":[{"t":0, "cents":0}, {"t":0.15, "cents":200}, {"t":1, "cents":200}], "//":"whole-tone bend D5 -> E5"}
  ]}
 ]
}
```
