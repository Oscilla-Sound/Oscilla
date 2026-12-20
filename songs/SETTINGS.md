# Writing Songs: Settings Reference

```bash
npm run build                     # only when you changed src
npm run song -- new mysong         # songs/_template.json → songs/mysong.json
npm run song -- mysong             # → out/songs/mysong.wav + mysong.mid
npm run song -- mysong --style real  # force a different style to compare
```

Full schema: `src/schema.ts`. Detailed guide: `SKILL.md`. Catalog: `node dist/cli.js list`.

## 1. Whole song (score)

| Key | Default | Range / values | Description |
|---|---|---|---|
| `bpm` | (required) | 20–400 | One beat = the note value of the time signature denominator |
| `time_signature` | `"4/4"` | `"3/4"`, `"6/8"`, `"7/4"` … | |
| `style` | `"retro"` | `chip` · `retro` · `real` · `model` | Can be overridden per track |
| `reverb` | 0.2 | 0–1 | Overall reverb amount |
| `reverb_type` | `"auto"` | `auto` · `classic` · `room` · `hall` | auto = hall for real/model |
| `humanize` | real 0.35, others 0 | 0–1 | Timing ±12 ms, velocity ±8 % jitter |
| `master_volume` | 0.85 | 0–1 | 0.4–0.6 recommended with many tracks |
| `normalize` | true | | Raises the peak to −1 dBFS (never lowers it) |
| `delay` | none | `{mix 0.25, time_beats 0.75, feedback 0.35}` | Tempo-synced ping-pong delay |
| `tempo_changes` | none | `[{beat, bpm, ramp}]` | ramp:true = rit./accel. |
| `loop` | false | | Game loop: wraps the tail back to the start |
| `length_beats` | auto | | Fixes the song length |
| `stereo` | true | | |
| `seed` | | integer | Same seed = same result |

## 2. Tracks (tracks[], up to 32)

| Key | Default | Description |
|---|---|---|
| `instrument` | (required) | See the instrument list below |
| `name` | | For display |
| `style` | song style | A different style for this track only |
| `volume` | 0.8 | 0–1 |
| `pan` | 0 | −1 left … 1 right |
| `transpose` | 0 | Semitones (ignored for drums) |
| `dynamics` | | `[{beat, level}]`, level = `ppp pp p mp mf f ff fff` (linear interpolation, f = volume as is) |
| `vibrato` | instrument default | `none` · `subtle` · `normal` · `expressive` · `{depth_cents, rate_hz, delay_sec, amp_depth}` |
| `reverb_send` | 1 (bass and drums 0.25) | 0–1 |
| `delay_send` | melody 0.5, others 0 | 0–1 |
| `repeat` | | `{times, every_beats}`: repeat a drum pattern |
| `addons` | | model only: turn on add-ons and set their amount, e.g. `{"mute.cup": 1}` |

## 3. Notes (notes[])

| Key | Default | Description |
|---|---|---|
| `pitch` | (required) | `"C4"` (middle C), `"F#5"`, `"Bb3"`, MIDI number, `"R"` rest, array = chord |
| `start_beat` | (required) | Absolute beat position from the start of the song |
| `duration_beats` | 1 | 0.5 = eighth note (in x/4) |
| `velocity` | 0.8 | 0.05–1, loudness and brightness |
| `articulation` | | See the table below |
| `vibrato` | | Same format as the track |
| `glide_beats` | | Portamento from the previous note |
| `pitch_bend` | | `[{t: 0..1, cents}]` |
| `addons` | | model only, per note |

## 4. Articulations

Any style: `staccato` · `legato` · `accent` · `marcato` · `tremolo`

`model` style only: `pizzicato` (strings) · `choke` (cymbals, harp, timpani) · `trill` · `flutter` (winds) · `sul_ponticello` · `col_legno` · `harmonics` (strings, harp)

## 5. Instruments and recommended ranges

| Instrument | Range | Role |
|---|---|---|
| violin | G3–A6 | Melody |
| cello | C2–E5 | Melody, bass |
| contrabass | E1–G3 | Bass |
| string_section | C3–A6 | Pad, harmony |
| pizzicato | G2–A5 | Melody, bass |
| harp | C2–C7 | Harmony, melody |
| piano | A0–C8 | Harmony, melody |
| flute | C4–C7 | Melody |
| oboe | Bb3–G6 | Melody |
| clarinet | D3–C7 | Melody, harmony |
| french_horn | F2–F5 | Melody, harmony |
| trumpet | F#3–D6 | Melody |
| trombone | E2–F5 | Harmony, bass |
| timpani | D2–C4 | Percussion, bass |
| choir | C3–C6 | Pad (no model → real timbre) |
| organ | C2–C6 | Harmony, pad |
| fm_ep | C3–C6 | Harmony |
| bell | C5–C8 | Melody |
| xylophone | F4–C7 | Melody |
| lead_8bit | C4–C7 | Melody (no real) |
| synth_brass | F3–C6 | Melody, harmony |
| bass_synth | E1–G3 | Bass |
| pad_strings | C3–C6 | Pad |
| drum_kit | B1–D#3 | See the drum map below |
| janggu | B1–E2 | janggu (장구) (see the janggu map below) |

## 6-1. Janggu map (janggu)

One note = one syllable of gueum (구음, spoken drum syllables). Physical model (two skin heads + air coupling through the narrow waist (jorongmok, 조롱목); no recordings).

| Note | Gueum | Sound |
|---|---|---|
| B1 | deong (덩) | gungpyeon (궁편) + chaepyeon (채편) together |
| **C2** | kung (쿵) | gungpyeon (the low head) with the gungchae (궁채, mallet) |
| C#2 | gung (궁) | gungpyeon with the palm (soft) |
| **D2** | deok (덕) | center of the chaepyeon (the high head) with the yeolchae (열채, thin stick) |
| D#2 | kideok (기덕) | a weak "ki" + "deok" (deok comes 85 ms after the note start) |
| E2 | deok (rim) | near the rim: thin and sharp |

- `"articulation": "tremolo"` = deoreoreoreo (더러러러) roll (yeolchae roll on D2/E2, gungchae roll on C2)
- `staccato` / `choke` = damp with the hand; `accent` / `marcato` = hit hard

## 6. Drum map (drum_kit)

B1 kick (alt) · **C2 kick** · C#2 rimshot · **D2 snare** · D#2 clap · E2 snare (alt) · F2 low floor tom · **F#2 closed hi-hat** · G2 retro tom · G#2 pedal hi-hat · A2 mid tom · **A#2 open hi-hat** · B2 mid-high tom · C3 high tom · **C#3 crash** · D3 highest tom · **D#3 ride**

## 7. model add-ons (track or note `addons`)

`attack` · `release` · `decay` · `vibrato` · `onset` · `onset_pitch` · `fluctuation` · `breath` · `bow` · `strike` · `beating` · `accent` · `tremolo` · `trill` · `flutter` ·
`mute.straight` · `mute.harmon` · `mute.cup` · `mute.horn` (brass) · `mute.string` (string mute) · `sul_ponticello` · `harmonics` ·
`airjet.chiff` · `brass.bite` · `string.decay` · `bowed.scratch` · `bowed.jitter` · `piano.hammer` · `piano.unison` · `piano.damper` ·
`perc.modes` · `membrane.roll` · `snare.wires` · `clap.bursts` · `plate.sizzle` · `plate.spread` · `synth.filter` · `synth.adsr` · `synth.unison` · `synth.fm`

Add-ons that share a slot, or that do not fit the instrument family, are reported as errors. Each parameter is described under `model_addons` in `node dist/cli.js list`.

### Drum add-ons (drum_kit, model style)

These settings are read by the physical drum kit. They are not time functions; they change the physics of the hit (gap between plates, strainer, stick bounce, grace hits, pillow).
Values are 0..1, and here **0 is also a value** (`hat.open: 0` = closed). The additive kit only validates them and plays as usual.

| id | Target | Meaning of 0..1 | Example |
|---|---|---|---|
| `hat.open` | F#2 closed hat, A#2 open hat | 0 = closed, 1 = fully open, in between = half-open (the two plates touch and "tsss"). If absent, F#2 stays closed and A#2 stays open | `{"pitch":"F#2","addons":{"hat.open":0.4}}` |
| `snare.off` | D2/E2 snare, C#2 rimshot | Release the strainer. 1 = wires off (tom-like snare), in between = loose wires (longer, looser buzz) | `{"snare.off":1}` (breakdown bar) |
| `snare.buzz` | D2/E2 snare | Press (buzz) stroke: press the stick so it bounces many times. Higher = harder press, faster and more bounces. With `"articulation":"tremolo"` = buzz roll | `{"articulation":"tremolo","addons":{"snare.buzz":0.6}}` |
| `drum.flam` | snare, toms | Flam: one grace hit from the other hand. Value = grace strength. The grace hit is at the note start; the main hit comes about 30 ms later | `{"drum.flam":0.5}` |
| `drum.drag` | snare, toms | Drag: two grace hits (double). Value = grace strength. The main hit comes about 60 ms later | `{"drum.drag":0.6}` |
| `kick.mute` | B1/C2 kick | Press a pillow against the head. Higher = shorter, duller "thud". 0/absent = current kick | `{"kick.mute":0.7}` |

- `drum.flam` and `drum.drag` share a slot, so using both is an error.
- Using an add-on meant for another piece on a note is an error (e.g. `hat.open` on a snare note). On a track, it applies only to the matching pieces (e.g. track `{"kick.mute":0.5}` → only the kick gets duller).
- With flam and drag, the main hit sounds 30–60 ms late. To land exactly on the beat, move the note earlier by that amount.
- Example score: `songs/drum_addons_demo.json`

## Reading render results

- `clipped_samples` should be 0
- `peak_dbfs` ≈ −1 (with normalize on)
- `⚠` warnings: notes out of range, overlaps, etc. Worth fixing

## Physical piano pedals

With `style: "model"`, piano tracks share the song-level `pedals` across both hands.
Each event's beat is an absolute beat from the song start, and its value holds until the next event.
0 is released, 1 is fully pressed. If no final release is given, pedals release at the end of the song.
Pedal events fire only once, independent of track repeats.

```json
{
  "bpm": 90,
  "style": "model",
  "pedals": {
    "soft": [{"beat": 0, "value": 0.35}, {"beat": 2, "value": 0}],
    "sostenuto": [{"beat": 0.2, "value": 1}, {"beat": 3, "value": 0}],
    "sustain": [{"beat": 1, "value": 0.6}, {"beat": 2.8, "value": 0}]
  },
  "tracks": [
    {"instrument": "piano", "notes": [{"start_beat": 0, "pitch": "C2", "duration_beats": 0.6}]},
    {"instrument": "piano", "notes": [{"start_beat": 1, "pitch": ["C4", "E4", "G4"], "duration_beats": 0.5}]}
  ]
}
```

- sustain (CC64) — after a key is released, damper pressure is approximated as (1−depth)². On release, notes held by hand, notes caught by sostenuto, and undamped high notes keep ringing.
- sostenuto (CC66) — at the moment it crosses 0.5, it catches the notes already held. Notes that start on the same beat are excluded.
- soft (CC67) — on key strike, it adjusts hammer velocity, contact time, and the force delivered to the outer string of each unison. Notes already ringing do not change.

Regenerate the example with `npm run song -- piano_pedals`. MIDI players may handle continuous values differently.
