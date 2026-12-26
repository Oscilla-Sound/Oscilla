# hiphop — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes. Read `basics.md` first: this guide sets the values for a sample-style hip-hop beat (boom bap, lo-fi, jazzy) and says where it departs from basics.

## Purpose & feel
A head-nodding loop: heavy kick and snare, a lazy swung hat, a short "sampled" chord loop and a sub bass under the kick. The beat is the song: few parts, each with a clear job, repeated with small changes. Without vocals, a sparse instrumental hook takes the rapper's place; leave it room.

## Settings
- **bpm** 80–100 (one tutorial's boom bap example is 93; the 85–95 core and the lo-fi ~70 are general guidance).
- **Swing**: score `"swing"` 0.55–0.62 with `"swing_beats": 0.25` (swung sixteenths) for the lazy hat; 0.5 for swung eighths only. The MPC-style percentages map directly: MPC 57 % = `0.57`, triplet 66 % ≈ `0.67`. One reference beat swings its kick/snare at 57 and its hats at 74; Oscilla has one swing per score, so pick one value (0.58–0.62) for all tracks.
- **Mode**: minor, Dorian or a minor 7th / 9th vamp (i9–♭VImaj7–iv9–V7♭9, or two chords back and forth). Jazz-chord colour is idiomatic.
- **Length**: 4- or 8-bar loop; an intro of 2–4 bars before the drums.
- **Style** `model` (physical kit, FM EP, trumpet with mutes); `bass_synth` for the sub. `reverb` 0.15–0.25.

## Palette & roles
| Role | Instrument | How |
|---|---|---|
| "Sample" loop | `fm_ep` (or `piano`, muted `trumpet` stabs, `organ` `retro`) | 7th/9th chords in G#3–G#4, 1–2 hits a bar; low-pass `filter` 0.45–0.65 for a dusty, rolled-off top |
| Sub bass | `bass_synth` | roots in F1–C2 on the kick hits; `duck` 3–5 dB from the kick; one `glide_beats` slide per 4 bars |
| Drums | `drum_kit` | kick 0, 1.5, 2.5 (1st, 4th, 6th eighths); snare 1, 3; ghost snare 0.25; 16th hats 0.3–0.55 |
| Hook | `trumpet` + `mute.harmon`, `flute`, `fm_ep` high, `lead_8bit` | 1–4 notes a bar, off the beat, in the gaps of the loop |

## Density targets
Measured with `check_score` (`--section-bars 4`) on the example: 4 tracks; average active 1.7 (bars 1–4, the drums enter in bar 3) and 3.2 (bars 5–8); max busy 2 / 1; whole ensemble silent 6.3 % (the keys-only intro).
- **Tracks** 3–5. A beat is drums + bass + one loop; the hook is the fourth.
- **Max busy** ≤ 2 including the drums: the hats are the busy layer. The loop and bass hit 1–3 times a bar.
- **Hook** ≤ 2 notes a bar on average (example 1.3) and silent in half the loop.
- **Silence** inside the groove ~0 %; the intro may breathe.

## Form
- **Intro** (2–4 bars): the loop alone, low-pass filtered (`cutoff` 0.45); the drums and bass drop in with the filter opening on the downbeat.
- **Verse / beat** (8 bars): loop + drums + bass, no hook (room for a rapper, or a dialog scene).
- **Hook** (4–8 bars): add the hook line, an extra kick or open hat at the end of every second bar.
- Variation every 4 bars is small: a dropped kick, the bass slide, a filtered bar ("filter drop": close the loop for one bar, then open it).

## Harmony & melody tips
- Chords as one "sampled" voicing per bar, held 1.75 beats and re-hit late (the a-of-2 at 2.75): the late hit sounds like a chopped sample.
- Voicings without the root work because the sub plays it: Cm9 `Bb3 D4 Eb4 G4`, Abmaj7 `C4 Eb4 G4`, Fm9 `Ab3 C4 Eb4 G4`, G7♭9 `B3 D4 F4 Ab4`.
- Bass notes on the kick hits only; let the last one ring to the next bar. A slide (`glide_beats` 0.25) on the last note of a phrase is the 808 gesture.
- Hook: short motif from the minor pentatonic or the chord tones, answered once, mostly starting on off-beats.

## Notes, accidentals and meter
Write sharps as `#` and flats as `b`. In C minor think `C D Eb F G Ab Bb`; G7♭9 adds `B` (leading tone) and keeps `Ab`.
- **Leading tone B** only on the V chord (G7♭9); over Cm9 or Fm9 the hook uses `Bb`.
- **Ninths and sevenths** are the colour: a hook note a whole tone above a chord tone (D over Cm, G over Fm) sounds "jazzy", not wrong. `check_score` flags the semitone inside a 9th chord (G/Ab in Fm9) as a suspect; it is the voicing.
- **Swing**: write the rhythm straight (`x.25`, `x.5`, `x.75`); `swing` moves the off-beats. With `swing_beats` 0.25 a note at 0.25 moves to 0.3 at `swing` 0.6. Triplet hats (`1/3` steps) are not needed.
- **Accents** come from velocity: kick 0.8–0.95, snare 0.95, ghost 0.25, hats 0.55 / 0.3 / 0.45 / 0.3 per beat.
- **Meter** 4/4 only in practice; a "dropped beat" is a rest, not a 3/4 bar.

## Avoid
- Straight (unswung) 16th hats at velocity 0.6+: mechanical and harsh. If the beat is meant straight (trap), see below.
- A sub bass that holds through the kick without `duck`: the two fight under 100 Hz (the drum_kit `model` kick booms ~0.8 s).
- Busy piano or arpeggios under the hook: one loop, one hook.
- Filtering the loop below `cutoff` ~0.4 for long: at 0.35 the `model` FM EP lost 12 dB overall (measured), it disappears rather than sounding dusty.

## When the rules change
- **Lo-fi / chill**: 70–85 bpm, `swing` 0.6–0.62, the whole loop filtered at 0.55–0.65 throughout, softer kick (`"kick.mute": 0.5`) and side stick `C#2` instead of the snare, reverb 0.3.
- **Trap**: 130–150 bpm written as half-time (snare on beat 3 only), straight 16th or 32nd hats with rolls, long sub notes with `glide_beats` slides; `swing` 0.5. Use `bass_808` for the bass (`synth.drive` sets the distortion) and `drum_machine` with `kit.deep` 1 for the drums.
- **Jazz-rap**: walking or upright `contrabass` pizzicato instead of the sub, muted trumpet hook, ride `D#3` instead of hats.
- **No vocals**: Oscilla sings vowels and syllables, not words; there is no rapper. The hook instrument fills that space; keep it sparse so it doesn't tire.
- **Departs from basics.md**: no breath in the groove; the hat is a permanent busy layer.

## Sources
- Attack Magazine, "Beat Dissected: 90s boom bap hip hop": https://www.attackmagazine.com/technique/beat-dissected/90s-boom-bap-hip-hop/ (kick/snare swung at MPC 57 %, 16th hats at 74 %; sine-like sub bass under a sample with its low end rolled off; kick sidechain on the sample).
- Native Instruments, "What is boom bap": https://www.native-instruments.com/blogs/blog/what-is-boom-bap (93 bpm example; snare on 2 and 4; kicks on the 1st, 4th and 6th eighths; swing quantisation; a keys loop on every bar; bass on root, seventh and fifth).
- Oscilla measurement (this guide): low-pass `filter` on a `model` FM EP chord: cutoff 0.35 −12.4 dB overall (−29 dB above ~2 kHz), 0.45 −5.1 (−18), 0.5 −2.7 (−13), 0.65 −0.2 (−6). `duck` on a held pad at 120 bpm, `amount_db` 6, release 200 ms: −5.5 dB 10–30 ms after the kick, −2.8 dB at 100–120 ms, back to 0 by 400 ms.
- Swing mapping (MPC % = Oscilla `swing` × 100): from SKILL.md's definition (where the off-beat falls in the pair). Hook advice, lo-fi and trap variants: general guidance.

## Example (8 bars, C minor, 88 bpm, `model`, swung 16ths)
Bars 1–2: the EP "sample" alone, filtered at 0.45. Bar 3: drums and sub enter, the filter opens to 0.65; the sub is ducked 4 dB by the kick and slides G1 → C2 at the end of bar 4. Bars 5–8: harmon-muted trumpet hook. `check_score`: 4 tracks, avg active 1.7 / 3.2, max busy 2 / 1, silent 6.3 % (intro). Render: no warnings, clipped 0, limiter 0 dB; −27.2 LUFS (bars 1–2) then −16.3 / −16.0 / −16.0 per 2 bars; hook heard 98 %, no notes off pitch.

```json
{
 "title": "Corner Store Tape (hip-hop guide example)",
 "bpm": 88,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.2,
 "swing": 0.6,
 "swing_beats": 0.25,
 "length_beats": 32,
 "tracks": [
  {"name": "drums", "instrument": "drum_kit", "volume": 0.95, "repeat": {"times": 6, "every_beats": 4}, "notes": [
   {"bar":3, "pitch":"C2", "start_beat":8, "duration_beats":0.5, "velocity":0.95, "//":"from bar 3, one bar x6: kick 0, 1.5, 2.5; snare 1, 3; ghost; 16th hats swung by the score"},
   {"bar":3, "pitch":"C2", "start_beat":9.5, "duration_beats":0.5, "velocity":0.8},
   {"bar":3, "pitch":"C2", "start_beat":10.5, "duration_beats":0.5, "velocity":0.85},
   {"bar":3, "pitch":"D2", "start_beat":9, "duration_beats":0.5, "velocity":0.95},
   {"bar":3, "pitch":"D2", "start_beat":11, "duration_beats":0.5, "velocity":0.95},
   {"bar":3, "pitch":"D2", "start_beat":10.75, "duration_beats":0.25, "velocity":0.25},
   {"bar":3, "pitch":"F#2", "start_beat":8, "duration_beats":0.25, "velocity":0.55},
   {"bar":3, "pitch":"F#2", "start_beat":8.25, "duration_beats":0.25, "velocity":0.3},
   {"bar":3, "pitch":"F#2", "start_beat":8.5, "duration_beats":0.25, "velocity":0.45},
   {"bar":3, "pitch":"F#2", "start_beat":8.75, "duration_beats":0.25, "velocity":0.3},
   {"bar":3, "pitch":"F#2", "start_beat":9, "duration_beats":0.25, "velocity":0.55},
   {"bar":3, "pitch":"F#2", "start_beat":9.25, "duration_beats":0.25, "velocity":0.3},
   {"bar":3, "pitch":"F#2", "start_beat":9.5, "duration_beats":0.25, "velocity":0.45},
   {"bar":3, "pitch":"F#2", "start_beat":9.75, "duration_beats":0.25, "velocity":0.3},
   {"bar":3, "pitch":"F#2", "start_beat":10, "duration_beats":0.25, "velocity":0.55},
   {"bar":3, "pitch":"F#2", "start_beat":10.25, "duration_beats":0.25, "velocity":0.3},
   {"bar":3, "pitch":"F#2", "start_beat":10.5, "duration_beats":0.25, "velocity":0.45},
   {"bar":3, "pitch":"F#2", "start_beat":10.75, "duration_beats":0.25, "velocity":0.3},
   {"bar":3, "pitch":"F#2", "start_beat":11, "duration_beats":0.25, "velocity":0.55},
   {"bar":3, "pitch":"F#2", "start_beat":11.25, "duration_beats":0.25, "velocity":0.3},
   {"bar":3, "pitch":"F#2", "start_beat":11.5, "duration_beats":0.25, "velocity":0.45},
   {"bar":3, "pitch":"F#2", "start_beat":11.75, "duration_beats":0.25, "velocity":0.3}
  ]},
  {"name": "keys", "instrument": "fm_ep", "volume": 0.42, "filter": [{"beat": 0, "cutoff": 0.45}, {"beat": 7.5, "cutoff": 0.45}, {"beat": 8, "cutoff": 0.65}], "duck": {"source": "drums", "pitch": "C2", "amount_db": 3, "attack_ms": 5, "release_ms": 150}, "notes": [
   {"bar":1, "pitch":["Bb3", "D4", "Eb4", "G4"], "start_beat":0, "duration_beats":1.75, "velocity":0.6, "//":"the \"sample\": chord on 1, re-hit on the a-of-2; muffled by the filter until bar 3"},
   {"bar":1, "pitch":["Bb3", "D4", "Eb4", "G4"], "start_beat":2.75, "duration_beats":1.25, "velocity":0.5},
   {"bar":2, "pitch":["C4", "Eb4", "G4"], "start_beat":4, "duration_beats":1.75, "velocity":0.6},
   {"bar":2, "pitch":["C4", "Eb4", "G4"], "start_beat":6.75, "duration_beats":1.25, "velocity":0.5},
   {"bar":3, "pitch":["Ab3", "C4", "Eb4", "G4"], "start_beat":8, "duration_beats":1.75, "velocity":0.6},
   {"bar":3, "pitch":["Ab3", "C4", "Eb4", "G4"], "start_beat":10.75, "duration_beats":1.25, "velocity":0.5},
   {"bar":4, "pitch":["B3", "D4", "F4", "Ab4"], "start_beat":12, "duration_beats":1.75, "velocity":0.6},
   {"bar":4, "pitch":["B3", "D4", "F4", "Ab4"], "start_beat":14.75, "duration_beats":1.25, "velocity":0.5},
   {"bar":5, "pitch":["Bb3", "D4", "Eb4", "G4"], "start_beat":16, "duration_beats":1.75, "velocity":0.6},
   {"bar":5, "pitch":["Bb3", "D4", "Eb4", "G4"], "start_beat":18.75, "duration_beats":1.25, "velocity":0.5},
   {"bar":6, "pitch":["C4", "Eb4", "G4"], "start_beat":20, "duration_beats":1.75, "velocity":0.6},
   {"bar":6, "pitch":["C4", "Eb4", "G4"], "start_beat":22.75, "duration_beats":1.25, "velocity":0.5},
   {"bar":7, "pitch":["Ab3", "C4", "Eb4", "G4"], "start_beat":24, "duration_beats":1.75, "velocity":0.6},
   {"bar":7, "pitch":["Ab3", "C4", "Eb4", "G4"], "start_beat":26.75, "duration_beats":1.25, "velocity":0.5},
   {"bar":8, "pitch":["B3", "D4", "F4", "Ab4"], "start_beat":28, "duration_beats":1.75, "velocity":0.6},
   {"bar":8, "pitch":["B3", "D4", "F4", "Ab4"], "start_beat":30.75, "duration_beats":1.25, "velocity":0.5}
  ]},
  {"name": "sub", "instrument": "bass_synth", "volume": 0.6, "duck": {"source": "drums", "pitch": "C2", "amount_db": 4, "attack_ms": 2, "release_ms": 120}, "notes": [
   {"bar":3, "pitch":"F1", "start_beat":8, "duration_beats":1.25, "velocity":0.85, "//":"sub bass on the kick hits; ducked 4 dB so the kick punches through"},
   {"bar":3, "pitch":"F1", "start_beat":9.5, "duration_beats":0.75, "velocity":0.7},
   {"bar":3, "pitch":"F1", "start_beat":10.5, "duration_beats":1.25, "velocity":0.8},
   {"bar":4, "pitch":"G1", "start_beat":12, "duration_beats":1.25, "velocity":0.85},
   {"bar":4, "pitch":"G1", "start_beat":13.5, "duration_beats":0.75, "velocity":0.7},
   {"bar":4, "pitch":"G1", "start_beat":14.5, "duration_beats":1, "velocity":0.8},
   {"bar":4, "pitch":"C2", "start_beat":15.5, "duration_beats":0.5, "velocity":0.7, "glide_beats":0.25, "//":"808-style slide G1 -> C2 into bar 5"},
   {"bar":5, "pitch":"C2", "start_beat":16, "duration_beats":1.25, "velocity":0.85},
   {"bar":5, "pitch":"C2", "start_beat":17.5, "duration_beats":0.75, "velocity":0.7},
   {"bar":5, "pitch":"C2", "start_beat":18.5, "duration_beats":1.25, "velocity":0.8},
   {"bar":6, "pitch":"Ab1", "start_beat":20, "duration_beats":1.25, "velocity":0.85},
   {"bar":6, "pitch":"Ab1", "start_beat":21.5, "duration_beats":0.75, "velocity":0.7},
   {"bar":6, "pitch":"Ab1", "start_beat":22.5, "duration_beats":1.25, "velocity":0.8},
   {"bar":7, "pitch":"F1", "start_beat":24, "duration_beats":1.25, "velocity":0.85},
   {"bar":7, "pitch":"F1", "start_beat":25.5, "duration_beats":0.75, "velocity":0.7},
   {"bar":7, "pitch":"F1", "start_beat":26.5, "duration_beats":1.25, "velocity":0.8},
   {"bar":8, "pitch":"G1", "start_beat":28, "duration_beats":1.25, "velocity":0.85},
   {"bar":8, "pitch":"G1", "start_beat":29.5, "duration_beats":0.75, "velocity":0.7},
   {"bar":8, "pitch":"G1", "start_beat":30.5, "duration_beats":1.25, "velocity":0.8}
  ]},
  {"name": "hook", "instrument": "trumpet", "volume": 0.75, "addons": {"mute.harmon": 1}, "notes": [
   {"bar":5, "pitch":"G4", "start_beat":16.5, "duration_beats":0.5, "velocity":0.7, "//":"sparse hook, harmon mute, mostly off the beat"},
   {"bar":5, "pitch":"Bb4", "start_beat":17, "duration_beats":0.5, "velocity":0.7},
   {"bar":5, "pitch":"C5", "start_beat":17.5, "duration_beats":1.5, "velocity":0.75},
   {"bar":6, "pitch":"Bb4", "start_beat":20.5, "duration_beats":0.5, "velocity":0.65},
   {"bar":6, "pitch":"G4", "start_beat":21, "duration_beats":2, "velocity":0.7},
   {"bar":7, "pitch":"Ab4", "start_beat":24.5, "duration_beats":0.5, "velocity":0.7},
   {"bar":7, "pitch":"C5", "start_beat":25, "duration_beats":0.5, "velocity":0.7},
   {"bar":7, "pitch":"Eb5", "start_beat":25.5, "duration_beats":1.5, "velocity":0.75},
   {"bar":8, "pitch":"D5", "start_beat":28.5, "duration_beats":0.5, "velocity":0.7},
   {"bar":8, "pitch":"B4", "start_beat":29, "duration_beats":1.5, "velocity":0.7}
  ]}
 ]
}
```
