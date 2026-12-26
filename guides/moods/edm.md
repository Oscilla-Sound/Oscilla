# edm — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes. Read `basics.md` first: this guide sets the values for four-on-the-floor dance music (house, progressive, trance-like game tracks) and says where it departs from basics.

## Purpose & feel
Tension and release on a steady pulse: a filtered, drumless breakdown, a build that rises (snare roll accelerating, filter opening, getting louder), a beat of silence, then the **drop**: kick on every beat, pads and bass pumping against it, the hook at full brightness. The same 4- or 8-bar hook runs through all of it; the arrangement and the mix effects (`filter`, `duck`) do the storytelling.

## Settings
- **bpm** 120–130 (house, progressive), 128–140 (trance, electro); dubstep/trap-style drops at 140 written half-time.
- **Mode** natural minor (i–VI–III–VII: Am F C G), or a two-chord minor vamp. Major for euphoric trance.
- **Length** in 8-bar blocks: breakdown 4–16, build 4–8, drop 8–16 (tutorials give 8, 16 or 32 bars per section).
- **Style** `retro` for the synths (`pad_strings` gated and bright, `lead_8bit`, `bass_synth`, `synth_brass`), `"style": "model"` on the drum tracks for the physical kick, `humanize: 0`. `reverb` 0.2–0.3.

## Palette & roles
| Role | Instrument | How |
|---|---|---|
| Hook | `lead_8bit` or `synth_brass` (`retro`) | 4-bar riff in G4–G5, dotted-eighth pushes, one `glide_beats` slide |
| Pad | `pad_strings` | one chord a bar, A3–F4; `duck` 6–8 dB from the kick in the drop |
| Bass | `bass_synth` | off-beat eighths (0.5, 1.5, …) on the roots, F1–C2; `duck` 4–6 dB |
| Kick | `drum_kit` (own track) | every beat, drop only; it is the `duck` source |
| Clap & hats | `drum_kit` | clap `D#2` on 2 and 4, open hat `A#2` on every off-beat, closed `F#2` 16ths at 0.35 |
| Build | `drum_kit` snare | quarters → eighths → sixteenths, `dynamics` p → ff, stop a beat before the drop |

**Modern club and K-pop sound**: `supersaw` for the chords and lead of the drop, `synth_pluck` for verse arpeggios, `drum_machine` for the drums, `transition_fx` for risers and impacts, `wobble_bass` or `bass_808` when the bass is the star. The table above is the lighter, game-like palette. Read the guide of each one you pick.

Put the kick on its own track so `duck` can name it (`"source": "kick"`), or use `"pitch": "C2"` on a shared drum track.

## Density targets
Measured with `check_score` (`--section-bars 4`) on the example: 6 tracks; average active 1.8 (breakdown) / 2.4 (build) / 3.6 / 3.5 (drop); max busy 1 / 2 / 4 / 4; ensemble silent 0.0 %.
- **Tracks** 5–7, with the drums split by job (kick, clap & hats, build FX).
- **Breakdown** 2–3 active, no kick. **Drop** 3.5–5 active, max busy ≤ 4 (kick, hats, bass, hook all move: the dance exception in basics.md).
- **Loudness** should step up at the drop: the example measured −24.6 / −21.9 LUFS for breakdown and build, then −12.7 / −12.5 for the drop. A build quieter than the breakdown (the first draft measured that) means the crescendo is missing.

## Form
- **Breakdown**: pad + hook, both with `filter` cutoff ~0.5 (≈ 630 Hz), no drums.
- **Build** (4–8 bars): snare roll accelerating (Attack Magazine: four quarters, then eighths, then sixteenths), the filter rising to 1, `dynamics` crescendo on pad and lead.
- **Gap**: everything stops on the last beat (pad and lead `dynamics` to 0 for one beat, roll ends).
- **Drop** (8–16 bars): crash + four-on-the-floor; pad and bass ducked; the hook unchanged, now open and bright.
- Second breakdown/build/drop for a full track; a game loop can be drop + breakdown only.

## Harmony & melody tips
- One progression for the whole piece; the hook must fit every chord of it, so build it from the chord tones bar by bar.
- Off-beat bass (house) leaves the beat to the kick; a rolling bass (trance) plays three 16ths after each kick instead.
- Resonance 0.2–0.4 on a sweep gives the classic "wow" as it opens; set it back to 0 at the drop.
- Hook rhythm: 3+3+2 sixteenths (0, 0.75, 1.5) is the standard push.

## Notes, accidentals and meter
Write sharps as `#` and flats as `b`. A natural minor `A B C D E F G`; the progression Am F C G uses only these.
- **No leading tone** (G#) in this progression: G major is the VII. Use E major (`E G# B`) only as a one-bar V before a drop in a harmonic-minor build.
- **Pedal**: holding A in the hook or the bass across F and C gives the "euphoric" suspension; fine on purpose.
- **Glides** (`glide_beats` 0.25–0.5) on synths slide continuously; on `pad_strings` they slide too. Keep one per 4-bar phrase.
- **Meter** 4/4. Accents by velocity: kick 0.9–0.95 every beat (flat is fine here, `humanize: 0`), off-beat hat 0.55, 16th hats 0.35.
- **Swing** 0.5 (straight). A little (0.54–0.56 with `swing_beats` 0.25) suits deep house; it moves every track.

## Avoid
- Kick on every beat through the breakdown: the drop then has nothing to add.
- Unducked pad + bass under a four-on-the-floor kick: the low end stays a wall.
- `duck` amounts above ~12 dB on the bass: measured on a pad at 120 bpm, 12 dB gave −11 dB right after the kick but only −5.6 dB at 100 ms; the pump is already obvious at 6–8 dB.
- A filter sweep ending before the drop, or a drop that is not louder than the build.
- Filters on `model` acoustic instruments as a "build": it works as a studio effect, but the synths are where it sounds native.

## When the rules change
- **Measured filter behaviour** (`retro`, energy above ~2 kHz vs unfiltered): `lead_8bit` 0.5 −20 dB, 0.6 −12, 0.72 −4, 0.85 −0.6; `pad_strings` 0.5 −14, 0.6 −6.6, 0.72 −1.4. The `retro` FM EP is already dark (0.5 −1.8 dB): close it to 0.35 for an audible muffle.
- **Measured duck**: `amount_db` 6 / release 200 ms → −5.5 dB at 10–30 ms after the kick, −2.8 dB at 100–120 ms, 0 by 400 ms; 8 / 220 → −7.5 / −4.1; 12 / 200 → −11.1 / −5.6.
- **Dubstep / trap drops**: 140 bpm half-time (snare on 3), long `bass_synth` notes with `glide_beats` and `filter` wobbles written as filter points every quarter or eighth. Better: `wobble_bass` with a different `wobble.beats` on each note, or `bass_808` with slides, over `drum_machine` (`kit.deep` 1 for trap).
- **Chiptune dance** (`chip`): same form, `lead_8bit` arpeggios replace the pad, noise drums; `duck` and `filter` work in every style.
- **Game loop**: drop + breakdown, no build, `loop: true`; keep the build for one-shot cues.
- **Departs from basics.md**: four busy layers in the drop and a flat-velocity kick are correct here; breathe with the breakdown, not with rests.

## Sources
- Cymatics, "EDM song structure": https://cymatics.fm/blogs/production/edm-song-structure (16-bar intro, 8-bar breakdown and build; drums leave in the breakdown; reuse the drop's lead or bass in the build).
- SampleFocus, "EDM song structure" (search summary): https://samplefocus.com/blog/edm-song-structure-an-essential-guide/ (sections of 8, 16 or 32 bars; intro → build → drop → breakdown → build → drop → outro).
- Attack Magazine, "10 snare rolls for the drop": https://www.attackmagazine.com/technique/tutorials/10-snare-rolls-for-the-drop/ (quarters → eighths → sixteenths; volume and velocity ramps; stopping short before the drop; opening a filter by the drop).
- MusicRadar, "How to create classic pumping sidechain compression": https://www.musicradar.com/tuition/tech/how-to-create-classic-pumping-sidechain-compression-624915 (kick ducks a pad and a bass; fast attack; release sets where the swell lands; a missing kick lets the pad swell).
- Oscilla measurements (this guide): filter and duck figures above, rendered with `renderMusicToFile` (reverb 0, humanize 0, normalize off). The off-beat house bass, hook pushes and the avoid list: general guidance.

## Example (16 bars, A minor, 126 bpm, `retro` synths + `model` drums)
Breakdown (1–4): pad and hook filtered at 0.5. Build (5–8): snare quarters → eighths → sixteenths with a crescendo, filter opening to 1 with resonance 0.3, a beat of silence. Drop (9–16): crash, four-on-the-floor kick ducking the pad 8 dB, the bass 6 dB and the lead 3 dB, off-beat bass, clap and hats. `check_score`: 6 tracks, avg active 1.8 / 2.4 / 3.6 / 3.5, max busy 1 / 2 / 4 / 4, silent 0.0 %. Render: no warnings, clipped 0, limiter 0 dB; −24.6 / −21.9 / −12.7 / −12.5 LUFS; lead heard 99 %, no notes off pitch.

```json
{
 "title": "Neon Undertow (EDM guide example)",
 "bpm": 126,
 "time_signature": "4/4",
 "style": "retro",
 "reverb": 0.25,
 "humanize": 0,
 "length_beats": 64,
 "tracks": [
  {"name": "kick", "instrument": "drum_kit", "style": "model", "volume": 1, "repeat": {"times": 8, "every_beats": 4}, "notes": [
   {"bar":9, "pitch":"C2", "start_beat":32, "duration_beats":0.5, "velocity":0.95, "//":"four-on-the-floor, drop only (bars 9-16); the duck source"},
   {"bar":9, "pitch":"C2", "start_beat":33, "duration_beats":0.5, "velocity":0.9},
   {"bar":9, "pitch":"C2", "start_beat":34, "duration_beats":0.5, "velocity":0.9},
   {"bar":9, "pitch":"C2", "start_beat":35, "duration_beats":0.5, "velocity":0.9}
  ]},
  {"name": "clap & hats", "instrument": "drum_kit", "style": "model", "volume": 0.6, "repeat": {"times": 8, "every_beats": 4}, "notes": [
   {"bar":9, "pitch":"D#2", "start_beat":33, "duration_beats":0.5, "velocity":0.85, "//":"clap 2 and 4, open hat on the off-beats, closed 16ths between"},
   {"bar":9, "pitch":"D#2", "start_beat":35, "duration_beats":0.5, "velocity":0.85},
   {"bar":9, "pitch":"A#2", "start_beat":32.5, "duration_beats":0.5, "velocity":0.55},
   {"bar":9, "pitch":"F#2", "start_beat":32.25, "duration_beats":0.25, "velocity":0.35},
   {"bar":9, "pitch":"F#2", "start_beat":32.75, "duration_beats":0.25, "velocity":0.35},
   {"bar":9, "pitch":"A#2", "start_beat":33.5, "duration_beats":0.5, "velocity":0.55},
   {"bar":9, "pitch":"F#2", "start_beat":33.25, "duration_beats":0.25, "velocity":0.35},
   {"bar":9, "pitch":"F#2", "start_beat":33.75, "duration_beats":0.25, "velocity":0.35},
   {"bar":9, "pitch":"A#2", "start_beat":34.5, "duration_beats":0.5, "velocity":0.55},
   {"bar":9, "pitch":"F#2", "start_beat":34.25, "duration_beats":0.25, "velocity":0.35},
   {"bar":9, "pitch":"F#2", "start_beat":34.75, "duration_beats":0.25, "velocity":0.35},
   {"bar":9, "pitch":"A#2", "start_beat":35.5, "duration_beats":0.5, "velocity":0.55},
   {"bar":9, "pitch":"F#2", "start_beat":35.25, "duration_beats":0.25, "velocity":0.35},
   {"bar":9, "pitch":"F#2", "start_beat":35.75, "duration_beats":0.25, "velocity":0.35}
  ]},
  {"name": "build roll", "instrument": "drum_kit", "style": "model", "volume": 0.6, "dynamics": [{"beat": 16, "level": "p"}, {"beat": 31, "level": "ff"}, {"beat": 32, "level": "f"}], "notes": [
   {"bar":5, "pitch":"D2", "start_beat":16, "duration_beats":0.5, "//":"build: quarters (bars 5-6), 8ths (7), 16ths (8); crescendo by dynamics; stops before beat 4 of bar 8"},
   {"bar":5, "pitch":"D2", "start_beat":17, "duration_beats":0.5},
   {"bar":5, "pitch":"D2", "start_beat":18, "duration_beats":0.5},
   {"bar":5, "pitch":"D2", "start_beat":19, "duration_beats":0.5},
   {"bar":6, "pitch":"D2", "start_beat":20, "duration_beats":0.5},
   {"bar":6, "pitch":"D2", "start_beat":21, "duration_beats":0.5},
   {"bar":6, "pitch":"D2", "start_beat":22, "duration_beats":0.5},
   {"bar":6, "pitch":"D2", "start_beat":23, "duration_beats":0.5},
   {"bar":7, "pitch":"D2", "start_beat":24, "duration_beats":0.5},
   {"bar":7, "pitch":"D2", "start_beat":24.5, "duration_beats":0.5},
   {"bar":7, "pitch":"D2", "start_beat":25, "duration_beats":0.5},
   {"bar":7, "pitch":"D2", "start_beat":25.5, "duration_beats":0.5},
   {"bar":7, "pitch":"D2", "start_beat":26, "duration_beats":0.5},
   {"bar":7, "pitch":"D2", "start_beat":26.5, "duration_beats":0.5},
   {"bar":7, "pitch":"D2", "start_beat":27, "duration_beats":0.5},
   {"bar":7, "pitch":"D2", "start_beat":27.5, "duration_beats":0.5},
   {"bar":8, "pitch":"D2", "start_beat":28, "duration_beats":0.25},
   {"bar":8, "pitch":"D2", "start_beat":28.25, "duration_beats":0.25},
   {"bar":8, "pitch":"D2", "start_beat":28.5, "duration_beats":0.25},
   {"bar":8, "pitch":"D2", "start_beat":28.75, "duration_beats":0.25},
   {"bar":8, "pitch":"D2", "start_beat":29, "duration_beats":0.25},
   {"bar":8, "pitch":"D2", "start_beat":29.25, "duration_beats":0.25},
   {"bar":8, "pitch":"D2", "start_beat":29.5, "duration_beats":0.25},
   {"bar":8, "pitch":"D2", "start_beat":29.75, "duration_beats":0.25},
   {"bar":8, "pitch":"D2", "start_beat":30, "duration_beats":0.25},
   {"bar":8, "pitch":"D2", "start_beat":30.25, "duration_beats":0.25},
   {"bar":8, "pitch":"D2", "start_beat":30.5, "duration_beats":0.25},
   {"bar":8, "pitch":"D2", "start_beat":30.75, "duration_beats":0.25},
   {"bar":9, "pitch":"C#3", "start_beat":32, "duration_beats":2, "velocity":0.9, "//":"crash on the drop"}
  ]},
  {"name": "pad", "instrument": "pad_strings", "volume": 0.5, "repeat": {"times": 4, "every_beats": 16}, "filter": [{"beat": 0, "cutoff": 0.5, "resonance": 0.3}, {"beat": 16, "cutoff": 0.5, "resonance": 0.3}, {"beat": 31, "cutoff": 1, "resonance": 0.3}, {"beat": 32, "cutoff": 1, "resonance": 0}], "dynamics": [{"beat": 0, "level": "mp"}, {"beat": 16, "level": "mp"}, {"beat": 31, "level": "f"}, {"beat": 31, "level": 0}, {"beat": 32, "level": 0}, {"beat": 32, "level": "f"}], "duck": {"source": "kick", "amount_db": 8, "attack_ms": 5, "release_ms": 220}, "notes": [
   {"bar":1, "pitch":["A3", "C4", "E4"], "start_beat":0, "duration_beats":4, "velocity":0.6, "//":"one chord a bar, 4 bars x4; filter and duck shape it"},
   {"bar":2, "pitch":["A3", "C4", "F4"], "start_beat":4, "duration_beats":4, "velocity":0.6},
   {"bar":3, "pitch":["G3", "C4", "E4"], "start_beat":8, "duration_beats":4, "velocity":0.6},
   {"bar":4, "pitch":["G3", "B3", "D4"], "start_beat":12, "duration_beats":4, "velocity":0.6}
  ]},
  {"name": "bass", "instrument": "bass_synth", "volume": 0.7, "repeat": {"times": 2, "every_beats": 16}, "duck": {"source": "kick", "amount_db": 6, "attack_ms": 2, "release_ms": 150}, "notes": [
   {"bar":9, "pitch":"A1", "start_beat":32.5, "duration_beats":0.4, "velocity":0.85, "//":"off-beat bass between the kicks, 4 bars x2"},
   {"bar":9, "pitch":"A1", "start_beat":33.5, "duration_beats":0.4, "velocity":0.85},
   {"bar":9, "pitch":"A1", "start_beat":34.5, "duration_beats":0.4, "velocity":0.85},
   {"bar":9, "pitch":"A1", "start_beat":35.5, "duration_beats":0.4, "velocity":0.85},
   {"bar":10, "pitch":"F1", "start_beat":36.5, "duration_beats":0.4, "velocity":0.85},
   {"bar":10, "pitch":"F1", "start_beat":37.5, "duration_beats":0.4, "velocity":0.85},
   {"bar":10, "pitch":"F1", "start_beat":38.5, "duration_beats":0.4, "velocity":0.85},
   {"bar":10, "pitch":"F1", "start_beat":39.5, "duration_beats":0.4, "velocity":0.85},
   {"bar":11, "pitch":"C2", "start_beat":40.5, "duration_beats":0.4, "velocity":0.85},
   {"bar":11, "pitch":"C2", "start_beat":41.5, "duration_beats":0.4, "velocity":0.85},
   {"bar":11, "pitch":"C2", "start_beat":42.5, "duration_beats":0.4, "velocity":0.85},
   {"bar":11, "pitch":"C2", "start_beat":43.5, "duration_beats":0.4, "velocity":0.85},
   {"bar":12, "pitch":"G1", "start_beat":44.5, "duration_beats":0.4, "velocity":0.85},
   {"bar":12, "pitch":"G1", "start_beat":45.5, "duration_beats":0.4, "velocity":0.85},
   {"bar":12, "pitch":"G1", "start_beat":46.5, "duration_beats":0.4, "velocity":0.85},
   {"bar":12, "pitch":"G1", "start_beat":47.5, "duration_beats":0.4, "velocity":0.85}
  ]},
  {"name": "lead", "instrument": "lead_8bit", "volume": 0.5, "repeat": {"times": 4, "every_beats": 16}, "filter": [{"beat": 0, "cutoff": 0.5, "resonance": 0.3}, {"beat": 16, "cutoff": 0.5, "resonance": 0.3}, {"beat": 31, "cutoff": 1, "resonance": 0.3}, {"beat": 32, "cutoff": 1, "resonance": 0}], "dynamics": [{"beat": 0, "level": "mp"}, {"beat": 16, "level": "mp"}, {"beat": 31, "level": "f"}, {"beat": 31, "level": 0}, {"beat": 32, "level": 0}, {"beat": 32, "level": "f"}], "duck": {"source": "kick", "amount_db": 3, "attack_ms": 5, "release_ms": 150}, "notes": [
   {"bar":1, "pitch":"A4", "start_beat":0, "duration_beats":0.5, "velocity":0.85, "//":"4-bar hook x4, dotted-8th pushes (0, 0.75, 1.5); muffled until the build opens the filter"},
   {"bar":1, "pitch":"C5", "start_beat":0.75, "duration_beats":0.5, "velocity":0.75},
   {"bar":1, "pitch":"E5", "start_beat":1.5, "duration_beats":0.75, "velocity":0.8},
   {"bar":1, "pitch":"D5", "start_beat":2.5, "duration_beats":0.5, "velocity":0.7},
   {"bar":1, "pitch":"C5", "start_beat":3, "duration_beats":1, "velocity":0.75},
   {"bar":2, "pitch":"A4", "start_beat":4, "duration_beats":0.5, "velocity":0.85},
   {"bar":2, "pitch":"C5", "start_beat":4.75, "duration_beats":0.5, "velocity":0.75},
   {"bar":2, "pitch":"F5", "start_beat":5.5, "duration_beats":0.75, "velocity":0.8},
   {"bar":2, "pitch":"E5", "start_beat":6.5, "duration_beats":0.5, "velocity":0.7},
   {"bar":2, "pitch":"C5", "start_beat":7, "duration_beats":1, "velocity":0.75},
   {"bar":3, "pitch":"G4", "start_beat":8, "duration_beats":0.5, "velocity":0.85},
   {"bar":3, "pitch":"C5", "start_beat":8.75, "duration_beats":0.5, "velocity":0.75},
   {"bar":3, "pitch":"E5", "start_beat":9.5, "duration_beats":0.75, "velocity":0.8},
   {"bar":3, "pitch":"G5", "start_beat":10.5, "duration_beats":1, "velocity":0.85, "glide_beats":0.25, "//":"synth slide up from E5"},
   {"bar":4, "pitch":"D5", "start_beat":12, "duration_beats":0.5, "velocity":0.85},
   {"bar":4, "pitch":"B4", "start_beat":12.75, "duration_beats":0.5, "velocity":0.75},
   {"bar":4, "pitch":"D5", "start_beat":13.5, "duration_beats":0.75, "velocity":0.8},
   {"bar":4, "pitch":"B4", "start_beat":14.5, "duration_beats":1, "velocity":0.75}
  ]}
 ]
}
```
