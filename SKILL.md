---
name: oscilla-composer
description: Compose game music (BGM loops, jingles, boss themes, orchestral and piano pieces) in 8-bit, 16-bit or realistic acoustic styles, plus retro sound effects, as .wav files using the oscilla-mcp tools (render_music, generate_sfx, list_instruments) or the `oscilla` CLI. Use when the user asks for game audio, chiptune, orchestral/epic/cinematic music, background music, a jingle, or SFX like coin/jump/laser/explosion.
---

# oscilla composer

You can't hear audio. This skill gives you the rules to write music that sounds right anyway, plus the numbers to check after rendering.

> **⛔ Do not use the instrument `voice` unless the user explicitly asked for singing, vocals, sung lyrics or a voice.**
> It is an unfinished beta: words are not pronounced clearly and it is not optimized yet.
> - "Make me a song", "노래 만들어줘", "a pop song", "a ballad" do **not** ask for a voice. Write an instrumental and give the melody to an instrument (violin, flute, piano, trumpet, `lead_8bit`…).
> - For a choir colour use `choir`, the wordless pad.
> - Don't add a voice as a surprise or an extra. You may say in the report that a beta voice exists.
> - If the user did ask: use it, and tell them it is a beta and the words will be unclear.

## 1. Tools

| Tool | When | Key arguments |
|---|---|---|
| `list_instruments` | Once per session, before composing | — |
| `get_guide` | After picking the mood and instruments, before writing notes | `instruments` (e.g. `["flute"]`), optional `mood`. Returns the arranging basics plus those guides; call with no arguments to list them |
| `check_score` | After each section and before rendering; instant, renders nothing | `score` **or** `score_path`, optional `section_bars` (default 8; 4 for short loops). Returns density per track and section, plus suspects by bar |
| `edit_score` | Any change to a score that is saved as a file: a few notes, bars, a track, the tempo | `score_path` and `edits`, or `undo` / `redo` / `show`. See "Editing a score" below |
| `render_music` | Every piece of music | `score` (object) **or** `score_path`, `output_path`, optional `style` (forces every track). Returns `score_check` (the first few suspects of `check_score`), and measures the sound for `audio_check` (`check_audio: false` turns it off, `section_bars` sets its sections) |
| `generate_sfx` | Sound effects | `preset`, `output_path`, optional `seed`, `volume` |

To let the user listen right away, `oscilla play score.json` (CLI) opens a player in their browser that starts while the piece is still rendering.

No MCP? Use the CLI instead: write the score to a file, then run
`npx --package=oscilla-mcp oscilla render score.json -o music.wav [--style chip|retro|model]` or `npx --package=oscilla-mcp oscilla sfx coin -o coin.wav --seed 3`.

### Sound style: choose one first
Every instrument has three sound styles. The same score can be rendered in any of them, and the loudness is matched, so the mix stays balanced.

| `style` | Sounds like | Use for |
|---|---|---|
| `chip` | NES / 8-bit: stepped volume, pulse and triangle waves, noise drums | Pixel-art games, retro jingles, Game Boy and NES nostalgia |
| `retro` (default) | 16-bit console synth (SNES or Genesis era) | Classic JRPG or arcade sound, the "synth orchestra" look |
| `model` | Acoustic instruments as physical models: bowed and plucked strings, reeds, lips and air jets driving a bore, drum membranes; the synths are designed partials. Knows the extra techniques (pizzicato, trill, flutter, mutes, sul ponticello, harmonics, col legno, choke) and add-ons. Hall reverb, stage seating and live-player timing by default. | Realistic, orchestral, cinematic or acoustic music, piano pieces, band and Korean instruments |

- Set `"style"` on the score for every track, or on a single track to mix styles (e.g. a `model` piano under a `chip` lead).
- Pick the style from the user's wording:
  - "8-bit", "NES", "Game Boy", "chiptune" → `chip`
  - "16-bit", "SNES", "retro" → `retro`
  - "realistic", "orchestral", "cinematic", "acoustic", "piano ballad", or any technique (mutes, pizzicato, trills, flutter-tongue…) → `model`
- To offer the user a choice, render the same score more than once with the `style` argument (e.g. `theme_chip.wav` and `theme_model.wav`).
- `"real"` was an older style. It was removed and now renders as `model` with a warning: write `model`.

### Workflow
1. **Goals.** Before writing any notes, list 3–6 goals that can be checked, e.g. "D minor, 8 bars, seamless loop, flute carries the melody, no clipping". You report on each one in step 6.
2. **Frame.** Pick key, mode, tempo, meter, length, style and instruments from the mood table (§4) and the style list above. Then call `get_guide` with the chosen instruments and mood (CLI: `oscilla guide flute gayageum --mood village --basics`) and follow it. Write the section plan from the arranging basics (which tracks play in which bars, and who has the melody, the harmony bed, the busy layer and the bass) before any notes.
3. **Harmony and low end.** Write the chord progression first (one chord per bar), then the bass from the chord roots. If the piece has drums, write them here too.
4. **Other parts, 4–8 bars at a time.** Write the harmony/pad, then the melody, one section at a time.
   - Tag each note with its bar, e.g. `"bar": 5`. The renderer ignores extra keys; the tag is for your own bookkeeping.
   - Check every note against its tag: `start_beat` = (bar − 1) × beats per bar + offset inside the bar.
   - Before moving on, check that each track's notes in the section add up to the section's length (notes plus rests), so no part runs ahead or falls behind.
   - Run `check_score` on the score so far (CLI: `oscilla check score.json --section-bars 4`). Compare the density with your plan and the mood guide's targets, and look at the suspects: semitone clashes, winds without a breath, notes out of range or past `length_beats`, `bar` tags that don't match `start_beat`. They are information, not errors; keep the ones you meant.
5. **Mix and render.** Set track `volume`, `pan`, reverb and other effects, then call `render_music` (with `loop: true` for background music). Read `warnings`, `clipped_samples`, `limiter_max_reduction_db` and `audio_check` (is the melody's `heard_pct` high in every section, and what covers it; low is normal for accompaniment and percussion, so don't turn them up for it; notes off pitch or barely sounding; loudness per section; for loops, `click` or `level_step_unusual`); fix and render once more if needed. If problems remain after that, stop and list them in the report rather than rewriting again. Rendering in `model` style takes a while, so render here and not after every edit. There is no mastering step: the master chain is fixed.
6. **Report.** Give the file path, the duration and a one-line description per track. Then mark each goal from step 1 as **achieved**, **missed** or **unverified**, with evidence: render statistics, warnings, or the score itself (bar count, ranges, loop length). You cannot hear the result, so anything that needs listening (e.g. "sounds warm") is **unverified**; say so rather than claiming it.

### Editing a score
Once the score is a file, don't send or rewrite all of it to change a part: call `edit_score` with only the changes, then `render_music` with the same `score_path` (unchanged notes are reused). To start, pass `score` together with a new `score_path`, or write the file yourself.

```json
{ "score_path": "theme.json", "edits": [
  { "op": "change", "where": { "track": "flute", "bars": 9 }, "transpose": 1 },
  { "op": "copy", "bars": "5-8", "to_bar": 13 },
  { "op": "track", "track": "drums", "set": { "volume": 0.5 } } ] }
```

| `op` | Does | Fields |
|---|---|---|
| `change` | changes the notes picked by `where` | `transpose`, `velocity_scale`, `velocity_add`, `duration_scale`, `move_beats`, `set` (any note field; `null` removes it) |
| `add` | adds notes | `track`, `notes` (with `start_beat`, or `bar` and `beat`, both from 1) |
| `delete` | removes the notes picked by `where` | |
| `copy` | copies bars, replacing what is there | `bars`, `to_bar`, optional `track`, `times`, `transpose`, `replace: false` |
| `track`, `add_track`, `delete_track` | mix settings, new or removed tracks | `track`, `set` |
| `song` | tempo, reverb, length… | `set` |

- `where` = `track` (name or index), `bars` (`5`, `"5-8"`, `"1-4, 9"`), `beat`, `pitch`, `notes` (numbers from `show`). Leave one out and it does not filter. Bars and beats go by where a note **starts**; add `"held": true` to include notes held over from an earlier bar (the reply names the ones left out). Pitches are as written, before the track's `transpose`.
- `"show": {"track": "flute", "bars": "5-8"}` lists notes; only `score_path` gives an overview of the tracks.
- All edits of a call are applied, or none. `new_suspects` lists clashes and range problems the edit brought in; `undo: 1` takes it back.
- `copy` moves notes only, not `dynamics`, `filter`, pedals or tempo changes. A track with `repeat` is written out as notes when only some of its bars change.
- CLI: `oscilla edit theme.json '{"op":"change","where":{"track":"flute","bars":9},"transpose":1}'`, `--undo`, `--redo`, `--show "flute:5-8"`, `--dry-run`.

## 2. Score format

```json
{
  "title": "Merchant Cat",
  "bpm": 112,
  "time_signature": "4/4",
  "reverb": 0.25,
  "loop": true,
  "length_beats": 32,
  "tracks": [
    {
      "name": "melody", "instrument": "flute", "volume": 0.8, "pan": -0.1,
      "notes": [
        { "pitch": "E5", "start_beat": 0, "duration_beats": 1, "velocity": 0.8 },
        { "pitch": "R",  "start_beat": 1, "duration_beats": 1 },
        { "pitch": ["C4", "E4", "G4"], "start_beat": 2, "duration_beats": 2 }
      ]
    },
    {
      "name": "drums", "instrument": "drum_kit", "volume": 0.7,
      "repeat": { "times": 8, "every_beats": 4 },
      "notes": [
        { "pitch": "C2", "start_beat": 0 }, { "pitch": "D2", "start_beat": 1 },
        { "pitch": "C2", "start_beat": 2 }, { "pitch": "D2", "start_beat": 3 }
      ]
    }
  ]
}
```

| Field | Default | Notes |
|---|---|---|
| `bpm` | required | Beats per minute. One beat = the time signature's denominator note. |
| `time_signature` | `"4/4"` | Bar length = numerator beats. `"7/4"` → 7 beats per bar. In `"6/8"` a beat is an eighth note, so set `bpm` in eighths. |
| `reverb` | 0.2 | 0..1. 0.15 for action, 0.3–0.45 for calm or dreamy pieces. |
| `delay` | off | `{ "mix": 0.2, "time_beats": 0.75, "feedback": 0.3 }`: ping-pong echo for melodic tracks. |
| `loop` | false | Rounds the length up to a whole bar and wraps reverb tails onto the start, so the file loops seamlessly in a game engine. |
| `length_beats` | auto | Set it to `bars × beats_per_bar` when looping. |
| `normalize` | true | Raises the peak to −1 dBFS. It never lowers the level. |
| `style` | `"retro"` | `"chip"`, `"retro"` or `"model"` (see above). A track's own `style` overrides it. |
| `humanize` | 0.35 for model tracks, 0 otherwise | 0..1. Adds up to ±12 ms timing and ±8% velocity variation, like a live player. Use 0 for mechanical chiptune grooves. |
| `reverb_type` | `"auto"` | `"classic"` (retro algorithmic reverb), `"room"` or `"hall"` (convolution with a synthesized real-space response). `auto` picks `hall` when any track is `model`. |
| `master_volume`, `stereo`, `seed` | 0.85, true, 1 | |
| track `volume` / `pan` | 0.8 / seat | Pan −1 is hard left, +1 is hard right. Omit `pan` in `model` to use the instrument's usual stage seat (see `seating`). |
| track `row` | seat | Distance on stage: `"front"`, `"middle"`, `"back"` or 0..1. Farther = slightly quieter, more reverb, a few ms later and a touch duller (air). Omitted: the instrument's usual row under `seating: "auto"` (strings front, winds middle, brass/percussion/choir back), else front. |
| `seating` | `"auto"` | `"auto"`: `model` tracks without `pan`/`row` sit at their usual seat: orchestra (violins left, cellos and basses right, winds behind, brass and timpani at the back), band (drums and bass centred, guitars and keys left/right). Several tracks of one instrument spread around its seat, and from 5 `model` tracks on the seats move apart (up to ×1.5 at 10; solo violin, basses and drums stay). `"none"`: centred and in front unless you set them (the old behaviour). `retro`/`chip` tracks are not seated. |
| track `transpose` | 0 | Semitones. Drums ignore it. |
| track `repeat` | — | `{times, every_beats}` repeats every note in the track. Use it for drum and ostinato patterns to save tokens. |
| track `reverb_send`, `delay_send` | auto | 0..1 per track. |
| track `dynamics` | — | `[{ "beat": 0, "level": "pp" }, { "beat": 8, "level": "ff" }]` is a crescendo. Levels are `ppp pp p mp mf f ff fff` or a number 0..1. `"f"` keeps the track `volume` unchanged. Two points on the same beat make a sudden change. Softer levels also sound darker. |
| track `duck` | off | Sidechain ducking (the EDM "pump"), any style, a mix effect: `{ "source": "drums", "pitch": "C2", "amount_db": 6, "attack_ms": 5, "release_ms": 200 }` drops this track by `amount_db` within `attack_ms` of each hit of the source track, then brings it back over `release_ms` (linear in dB; defaults 6 dB, 5 ms, 200 ms). `source` = the source track's `name` (or its index); `pitch` (optional) = only the source's notes of that pitch, e.g. `"C2"` = only the kick of a `drum_kit`. Use it on pads, chords and bass under a four-on-the-floor kick; 4–8 dB is a groove, 10–12 dB an obvious pump. A source with `volume: 0` ducks without being heard. |
| track `filter` | off | Low-pass filter automation, any style, a mix effect (it also filters what the track sends to reverb): `[{ "beat": 0, "cutoff": 0.35 }, { "beat": 28, "cutoff": 1 }]` opens a muffled synth over 7 bars (the build-up before a drop). Each point gives `cutoff` (0..1 on a log scale: 0 = 20 Hz, 0.35 ≈ 220 Hz, 0.5 ≈ 630 Hz, 0.7 ≈ 2.5 kHz, 1 = 20 kHz = open) **or** `cutoff_hz`, and optional `resonance` 0..1 (a peak at the cutoff, Q 0.7 → 11; default 0). Points are interpolated like `dynamics` (in log frequency); the first value holds before the first point, the last after. For synths and drums; on acoustic `model` instruments it is a studio effect, not part of the instrument. |
| score `swing` / `swing_beats` | straight / 0.5 | Swing feel, 0.5–0.75: where the off-beat of each pair of `swing_beats` steps falls. `0.6` light swing, `0.67` triplet swing (jazz, shuffle), `0.75` hard dotted shuffle. `swing_beats` 0.5 = swung eighths in x/4 (0.25 = swung sixteenths). Write the rhythm straight: off-beat notes move later and shorten so they never cross the next on-beat, on-beat notes lengthen to meet them (a note at 0.25 moves to 0.33). Applies to every track and style and to MIDI export; dynamics, pedals and tempo points don't move. |
| score `tempo_changes` | — | `[{ "beat": 40, "bpm": 84 }, { "beat": 48, "bpm": 52, "ramp": true }]` slows gradually from beat 40 to 48 (ritardando). Without `ramp`, the tempo jumps at that beat. |
| note `articulation` | normal | Normal (no articulation) on winds and brass is **tongued**: in style `model` the tongue stops the note before it 20 ms (brass 30 ms) before the new one, so each note is clearly separated. `staccato` (45% length) · `legato` (slurred: on single-voice instruments — solo strings, brass, woodwinds — the new note speaks at once and the previous one stops) · `accent` (louder, sharper) · `marcato` (hard and shortened) · `tremolo` (bowed flutter on sustained instruments; a **roll** on timpani, drums and mallets; **tremolo picking** on the guitars). Style `model` adds `pizzicato`, `col_legno`, `sul_ponticello`, `harmonics` (bowed strings: at the written pitch; **harp and `pizzicato`: an octave above the written pitch**, the string touched at its middle; on the guitars a natural harmonic at the 12th fret, **also an octave above the written pitch** (write the open/fretted note; the chime sounds 8va)), `trill`, `flutter` (winds), `choke` (damps the note at its written end: cymbals, bell, xylophone, harp, timpani, piano, guitars, gayageum, geomungo, koto and other ringing instruments; on sustained instruments a very short release); other styles play these as normal. On the guitars `legato` is a **hammer-on / pull-off** (no new pick stroke; the note before it stops, as on one string) and `staccato` damps with the fretting hand. |
| track / note `addons` | — | Style `model` only (the electronic instruments of §3 also in `retro`): `{ "mute.straight": 1 }`, `{ "vibrato": 0.5 }`… id → weight 0..1 (0 = off, 0.5 = half the effect). The note's map is merged over the track's. Ids are listed by `list_instruments` under `model_addons`. Two add-ons for the same slot (e.g. two mutes), an add-on for another family (a brass mute on a violin) or one that clashes with the articulation's choice is an **error** that names them. An add-on the instrument's model doesn't use yet, or any add-on on a `retro` / `chip` track, is not an error: the notes play as normal and `warnings` says it "had no effect". |
| note `pitch` | required | `"C4"` (middle C), `"F#5"`, `"Bb3"`, a MIDI number, `"R"` for a rest, or an array for a chord. |
| note `start_beat` | required | **Absolute** position from the start of the song. Bar `b` (0-based) beat `k` = `b × beats_per_bar + k`. |
| note `duration_beats` | 1 | 0.5 = an eighth note in x/4 time. Use about 90% of the slot for detached notes. |
| note `velocity` | 0.8 | 0.1–1.0. Controls loudness and brightness. |
| track / note `vibrato` | instrument's own | `"none"`, `"subtle"`, `"normal"`, `"expressive"`, or `{ "depth_cents": 20, "rate_hz": 5.5, "delay_sec": 0.2, "amp_depth": 0.05 }` (missing fields come from `"normal"`). A note's value overrides the track's. |
| note `vowel` / track `vowel` | `"a"` | **voice only.** The sung vowel: `"a"` (as in *father*), `"e"` (Korean 에, near *bed*), `"i"` (*see*), `"o"` (Korean 오, near *go*), `"u"` (*who*), `"eo"` (어), `"eu"` (으), `"ae"` (애), `"aw"` (English *all*, *long*), `"m"` (hum, mouth closed). Set a default on the track and change it on notes. |
| note `syllable` / track `syllable` | — | **voice only, style `model`.** One syllable per note: Hangul (`"별"`) or consonant + vowel + optional final in Latin letters (`"la"`, `"sha"`, `"ya"`, `"byeol"`). Consonants `b d g p t k pp tt kk j ch jj s ss z sh f v h l r m n w y`, vowels as above, finals `n m ng l k t p`; `"m"` hums. Wins over `vowel`. The consonant is sung just before the beat (up to 0.14 s) and the vowel lands on it. Leave 0.25 s or more per syllable. `retro` / `chip` sing only the vowel. |
| track `voice` | `"clear_female"` | **voice only, style `model`.** The singer: see the voice table. |
| note `glide_beats` | — | Slide from the previous note of the same track: the old pitch is held, then shifts quickly (≤ 0.12 s) at the end of that many beats. **Only for instruments that can really slide:** bowed strings, trombone, choir, `voice`, synths (any width); `electric_guitar` up to a whole tone, `acoustic_guitar` and `bass_guitar` a semitone, wider = a fret slide (fast semitone steps, the previous note stops, no new pick stroke); `gayageum` and `koto` up to 300 cents, `geomungo` 400 cents (wider steps over the frets). **Fixed-pitch instruments (piano, harp, organ, xylophone, bell, FM EP, pizzicato) play a glide as a glissando:** fast re-struck steps over the white keys between the previous note and this one (14–24 steps per second, a little softer), then the written note is struck at the end of the glide time (its start moves there; at most 3/4 of the note). A long glide holds first, then sweeps; with more keys than fit at 24 a second some are skipped. Harp too uses the white keys (C major pedals; there is no key setting). **Winds (flute, oboe, clarinet, trumpet, horn) cannot slide:** on them a glide is just a slur — the old note is held and the new one starts at the glide's end, with no sweep; use `"articulation": "legato"` instead. |
| note `pitch_bend` | — | Pitch curve inside the note: `[{ "t": 0, "cents": -100 }, { "t": 0.2, "cents": 0 }]` is a scoop up into the note; `t` 0..1 spans the note's duration, 100 cents = one semitone. Only instruments that can slide (see `glide_beats`) bend continuously. On winds and fixed-pitch instruments a bend is rounded to whole semitones (a −48-cent scoop does nothing, −150 plays the semitone below first): don't use it there. On the guitars it is a string bend: `[{ "t": 0, "cents": 0 }, { "t": 0.2, "cents": 200 }, { "t": 0.7, "cents": 200 }, { "t": 0.9, "cents": 0 }]` bends the electric up a whole tone and back. |

### Expression

- **Dynamics change the tone, not only the volume.** In `model` style the winds, brass, bowed strings and voice follow a track's `dynamics` *inside* a held note: more breath, lip or bow pressure, so a crescendo brightens the sound as it swells. For a messa di voce (soft → loud → soft on one long note), add three dynamics points: `pp` at the note's start, `ff` in the middle, `pp` at its end.
- **Vibrato and pitch** work on every instrument. The physical models play them inside the model (so `"none"` gives a straight tone). Other voices are pitch-shifted afterwards, so their built-in vibrato stays and `"none"` can't remove it there.
- Use `vibrato: "none"` for still, pure long tones, and `"expressive"` for a climax. Use `glide_beats` for singing slides between notes only on instruments that can slide (strings, trombone, voice, guitars, gayageum/geomungo/koto, synths); winds connect notes with `legato`, never with glides or scoops. On piano, harp, organ, mallets, FM EP and pizzicato a `glide_beats` is a white-key glissando into the note.
- See `examples/flute_expression_demo.json`, and `examples/techniques/` for every technique of every instrument.

**Timing math:** seconds = beats × 60 / bpm. A 30-second loop at 120 bpm in 4/4 is 60 beats, which rounds to 15 bars (60 beats). At 96 bpm it is 48 beats (12 bars).

## 3. Instruments

| Instrument | Role | Sweet spot | Character |
|---|---|---|---|
| `violin` | melody | G3–A6 (best A4–E6) | Slow 0.18 s attack. Use notes of 0.5 beat or longer; very fast runs smear. |
| `flute` | melody | C4–C7 (best C5–C6) | Breathy, gentle, pastoral. In `model` style the tone follows velocity and dynamics: soft and airy → warm → bright and overblown. |
| `lead_8bit` | melody | C4–C7 | 25% pulse, NES-style. Fast runs and arpeggios work well. |
| `xylophone` | melody / ostinato | F4–C7 | Short, woody. Good for bouncy offbeats and 16th-note figures. |
| `bell` | sparkle | C5–C8 | Long ring. Use sparse notes. |
| `synth_brass` | stabs / fanfare | F3–C6 | Punchy. Triad stabs on strong beats. |
| `fm_ep` | harmony | C3–C6 | Electric piano comping |
| `harp` | harmony | C2–C7 | Concert harp. Rings after note-off. Arpeggios, glissandi. |
| `pizzicato` | ostinato / bass | G2–A5 | Short plucks. Sneaky or comedic. |
| `organ` | harmony / pad | C2–C6 | Castle, church, spooky |
| `pad_strings` | pad | C3–C6 | 0.4 s attack. Hold whole-bar chords. |
| `bass_synth` | bass | E1–G3 (best A1–A2) | Every bass line |
| `drum_kit` | percussion | see map | Pitch selects the drum. `model` is a physical acoustic kit, `chip` uses NES-style noise drums. |
| `piano` | harmony / melody | A0–C8 (best C2–C7) | `model` is a physical piano (strings, hammer, damper, soundboard; pedals with the score `pedals`). Use `"style": "model"` for ballads and menus. |

**Electronic, EDM and K-pop** (the same sound in `retro` and `model`; their add-ons work in both; never humanized unless the score asks):

| Instrument | Role | Sweet spot | Character |
|---|---|---|---|
| `supersaw` | chords / lead / pad | C3–C6 (best C4–C5) | Seven detuned saws per side: the big wide chords of a drop or chorus. `duck` it from the kick. |
| `synth_pluck` | arpeggio / hook | C3–C7 (best C4–C6) | Bright tick with a soft body. Eighth or sixteenth broken chords. |
| `bass_808` | bass | C1–C3 (best E1–A1) | Long deep sine with a knock and overdrive, dies away while held. Touching notes with `glide_beats` slide without a new knock. |
| `wobble_bass` | bass as lead | C1–C3 (best E1–A1) | Filter opens and closes in time. Put `wobble.beats` on the notes to change the speed. Has its own sub. |
| `drum_machine` | percussion | `drum_kit` map | Plus `B1` hard kick, `E2` tight snare, `G#3` cowbell. `kit.deep` 1 = trap kit. |
| `transition_fx` | risers, impacts | `C2`–`A2` | `C2` noise riser, `D2` synth riser, `E2` reverse cymbal, `F2` downlifter, `G2` impact, `A2` sub drop. The note's length is the gesture's length: end a riser on the drop's downbeat. |

Add-ons are knob positions 0..1 (0 is a value): `saw.detune`, `synth.cutoff`, `synth.attack`, `synth.release` (supersaw); `synth.decay`, `synth.cutoff` (pluck); `synth.drive`, `synth.decay` (808); `wobble.beats` (length of one wobble in beats: 1 quarter, 0.5 eighth, 0.333 triplet, 0.25 sixteenth, 0 = steady reese), `wobble.depth`, `synth.cutoff` (wobble); `kit.deep`, `synth.drive` (drums).

**Orchestra** (`retro` sounds like a 16-bit console orchestra; `model` is physical models):

| Instrument | Role | Sweet spot | Character |
|---|---|---|---|
| `string_section` | pad / lines | C3–A6 | Stereo section: six bowed players in `model`, five detuned voices in `retro`. The default for orchestral chords. Try `tremolo` for tension. |
| `cello` | tenor melody / ostinato | C2–E5 (best C3–A4) | Warm. Good for eighth-note ostinatos with `staccato` or `accent`. |
| `contrabass` | bass | E1–G3 | The orchestral bass line. Usually doubles the cellos an octave lower or plays roots. |
| `french_horn` | heroic theme / harmony | F2–F5 (best C3–C5) | Noble and round. Gets brighter when louder. |
| `trumpet` | fanfare / climax | F#3–D6 (best C4–C6) | Bright and cutting. Save it for the climax. |
| `trombone` | low brass chords | E2–F5 (best G2–D4) | Use `marcato` chords for weight. |
| `oboe` | pastoral solo | Bb3–G6 (best D4–D6) | Nasal and singing, with vibrato |
| `clarinet` | mellow melody / inner voice | D3–A#6 (best D3–F#6) | Hollow, no vibrato |
| `timpani` | percussion | D2–C4 (tune to tonic and dominant) | Hits on downbeats. `tremolo` plus a `dynamics` crescendo gives the classic roll. |
| `choir` | pad | C3–C6 (best D3–A5) | Choir pad, always "aah": background chords for epic or sacred moments, a whole chord on one track. Use this for any choir colour. Sung words need the beta `voice`, only if the user asked for them. |

**Guitars** (style `model`, physical models, no recordings are used):

| Instrument | Role | Sweet spot | Character |
|---|---|---|---|
| `acoustic_guitar` | strums / fingerpicking / melody | E2–B5 | Steel-string flat-top, picked. Strings ring past the written value. Strum a chord by hand: one note per string, each `start_beat` 15–30 ms later (≈0.03 beat at 100 bpm), up-strums high → low and softer. |
| `electric_guitar` | riffs / lead / comping | E2–D6 | Solid body through a tube amp and a 12" speaker. Clean by default; `guitar.drive` for overdrive. Bends up to a whole tone. |
| `bass_guitar` | bass | E1–C4 (best E1–G2) | 4-string electric bass, fingers, pickups into a DI. `guitar.pick` 1 for a picked bass. |

Each note picks the string a player would use in first position (the highest open string not above it), so the tone changes up the neck. Chords can be written as one note with a `pitch` array (all strings at once) or as a hand strum (staggered notes). Default vibrato is off (fretted strings); a score `vibrato` still works.

**Drum map:** `C2` kick · `D2` snare · `D#2` clap · `C#2` rimshot · `F#2` closed hat · `G#2` pedal hat · `A#2` open hat · `F2 G2 A2 B2 C3 D3` toms (low → high) · `C#3` crash · `D#3` ride. Other pitches are skipped, and the result includes a warning.

**Drum add-ons** (style `model`, per note or track `addons`, weights 0..1; here 0 is a value, not "off"): `hat.open` (F#2/A#2: 0 closed … 1 open, between = half-open), `snare.off` (strainer released: 1 = wires off, between = looser wires), `snare.buzz` (press stroke; with `"articulation": "tremolo"` = buzz roll), `drum.flam` / `drum.drag` (snare, toms: one / two grace strokes, weight = grace loudness; the grace sits on the note start and the main stroke comes ~30 / ~60 ms later), `kick.mute` (pillow on the kick: shorter, deader). On a note for another piece (e.g. `hat.open` on a snare) they are an error; on a track they apply only to their own piece. Only the physical kit changes its sound; other kits play as normal.

**Mutes** (style `model`, weights 0..1): `mute.straight` (thinner, brighter, about 7 dB quieter), `mute.cup` (darker, muffled), `mute.harmon` (thin, nasal, buzzy) on trumpet, trombone and horn; `mute.horn` (hand-stopped bell, meant for the horn: any weight above 0 closes the bell; the note is retuned and gets quieter); `mute.string` (con sordino: softer and veiled) on bowed and plucked strings. One mute per note.

**Guitar add-ons** (style `model`, per note or track `addons`, weights 0..1; 0 is a value): `guitar.palm_mute` (palm on the strings near the bridge: 1 = short dark "chug", highs damped most), `guitar.pick` (0 fingertip … 1 hard pick; absent = acoustic 0.7, electric 0.8, bass 0), `guitar.drive` (electric amp / bass DI gain: 0 clean … 1 high gain; the loudness stays about the same, the sustain grows), `guitar.pickup` (electric, bass: 0 neck … 1 bridge, absent = 0.5 both). `guitar.buzz` (all three: fret buzz from the setup, 0 high action = never buzzes … 1 low action = buzzes easily, absent = 0.5 default setup; the string physically hits the frets, so it only appears on hard notes, mostly low strings and bass: at default a bass buzzes from about vel 0.75–0.9 on A1/D2, the guitars barely; at 1 a bass buzzes from about 0.5, an electric from about 0.6–0.75; it also shortens the note a little). `bass.slap` / `bass.pop` (bass_guitar only, one or the other: slap = the thumb strikes the string into the frets near the end of the neck, a thumpy "thung" with fret clank; pop = a finger pulls the string off the fretboard and lets go, it snaps back into the frets — the bright "ttak" snap; weight = how hard / how far, with velocity; both use a low-action setup, `guitar.buzz` 0.8, unless `guitar.buzz` is given). On a note of another instrument they are an error (`guitar.drive` / `guitar.pickup` on `acoustic_guitar` too); on a guitar track a choice that doesn't apply to it (e.g. `guitar.drive` on the acoustic) is skipped. Each note goes through its own amp, so a driven chord does not intermodulate like a real amp.

**Slap bass in JSON:** thumb on the root, pop the octave, soft staccato slaps as ghost notes, `legato` for hammer-ons:
`{ "pitch": "E1", "start_beat": 0, "duration_beats": 0.45, "velocity": 0.95, "addons": { "bass.slap": 1 } }`,
`{ "pitch": "E1", "start_beat": 0.5, "duration_beats": 0.2, "velocity": 0.35, "articulation": "staccato", "addons": { "bass.slap": 0.3 } }` (ghost),
`{ "pitch": "E2", "start_beat": 0.75, "duration_beats": 0.25, "velocity": 0.85, "addons": { "bass.pop": 1 } }`,
`{ "pitch": "D2", "start_beat": 2, "duration_beats": 0.25, "velocity": 0.8, "addons": { "bass.slap": 1 } }`, `{ "pitch": "E2", "start_beat": 2.25, "duration_beats": 0.4, "velocity": 0.75, "articulation": "legato" }` (hammer-on).

**Korean zithers** (style `model`, physical models, no recordings are used):

| Instrument | Role | Sweet spot | Character |
|---|---|---|---|
| `gayageum` | melody / sanjo | A2–F5 (best D3–D5) | Gayageum (가야금), sanjo type: 12 silk strings on movable bridges, plucked with the fingertip; soft and round, harder = brighter. Tuned A2 D3 E3 G3 A3 B3 D4 E4 G4 A4 B4 D5: other notes are pressed beside the bridge (tension up), a little shorter and darker. |
| `geomungo` | low melody / strokes | Eb2–Ab4 (best Eb2–Eb4) | Geomungo (거문고): 6 thick silk strings struck with a bamboo stick; dark, with a woody knock on every down-stroke (the stick hits the board). Open strings Eb3 (munhyeon 문현), Bb2 (gwaehacheong 괘하청, muhyeon 무현); the rest are fretted on yuhyeon (유현) / daehyeon (대현). `marcato` = daejeom (대점, big stroke, loud knock). |

Long notes get nonghyeon (농현) by default: an **upward-only**, slow vibrato (pressing can only raise the pitch) that starts about 0.3 s after the stroke. `vibrato: "none"` turns it off; a score `vibrato` is played as nonghyeon (upward, 2 × `depth_cents`, its rate and delay). Add-on `korean.nonghyeon` (gayageum, geomungo; 0..1, 0 = none, 1 ≈ a semitone up; absent = gayageum 0.35, geomungo 0.4) sets the depth. Techniques in JSON:

| Technique | How to write it |
|---|---|
| nonghyeon, deep (농현) | `"addons": { "korean.nonghyeon": 0.8 }` on a long note |
| pressed nonghyeon, `gayageum` only: pressed up after the pluck, then shaken on both sides of the pressed pitch | write the open string's note with `"addons": { "gayageum.press": 1 }` (0.5 = a semitone, 1 = a whole tone, 1.5 = a minor third), on notes of 0.6 s or more. `korean.nonghyeon` sets the width (absent = 0.7, about 70 cents each way; 0 = held still), a score `vibrato` its rate (absent = 5.8 Hz) and width |
| chuseong (추성): rise after the stroke | `"pitch_bend": [{ "t": 0, "cents": 0 }, { "t": 0.35, "cents": 0 }, { "t": 0.6, "cents": 200 }, { "t": 1, "cents": 200 }]`, `"vibrato": "none"` |
| toeseong (퇴성): fall, pressed then let go | write the lower note with `"pitch_bend": [{ "t": 0, "cents": 200 }, { "t": 0.3, "cents": 200 }, { "t": 0.55, "cents": 0 }]` |
| jeonseong (전성): quick tremble | `"vibrato": { "depth_cents": 30, "rate_hz": 7, "delay_sec": 0.1 }` |
| kkeongneun sori (꺾는 소리): flick up and back | `"pitch_bend": [{ "t": 0, "cents": 0 }, { "t": 0.12, "cents": 100 }, { "t": 0.3, "cents": 0 }]` |
| slide between notes without a new stroke | `"glide_beats": 0.5` and `"articulation": "legato"` on the second note |

Bends are continuous up to 300 cents (gayageum) / 400 cents (geomungo); wider ones step. `staccato` / `choke` = hand damping, `accent` / `marcato` = harder stroke, `tremolo` = repeated strokes.

**Geomungo suldae (술대, bamboo stick) techniques** (add-ons, geomungo only; 0 is a value). The stroke follows how hard you play: soft strokes are darker and barely touch the pad, hard ones are bright with a big knock.

| Technique | How to write it |
|---|---|
| down-stroke (normal, knock on the pad) | nothing, or `"addons": { "geomungo.stroke": 0 }` |
| tteul (뜰): up-pluck, no knock, lighter and rounder | `"addons": { "geomungo.stroke": 1 }` (0.5 = a glancing stroke, weaker knock) |
| jachul (자출): left-hand finger pluck, small and soft, no stick | `"addons": { "geomungo.jachul": 0.5 }` (weight = pluck strength; can't be combined with `geomungo.stroke` / `geomungo.sweep`) |
| one stroke across several strings | `"pitch": ["Eb2", "Bb2", "Eb3"], "addons": { "geomungo.sweep": 0.8 }`: the stick reaches the strings one after another in string order (1 → 6), the knock comes once at the end. Weight = stroke speed (1 ≈ 5 ms between neighbouring strings, 0 ≈ 80 ms). Add `"geomungo.stroke": 1` for an upward sweep (6 → 1, no knock). The pitches choose the strings: Eb3 = munhyeon, Bb2 = gwaehacheong / muhyeon, other notes are fretted on yuhyeon / daehyeon |
| daejeom (대점): big stroke, loud knock | `"articulation": "marcato"` |

**Koto** (`koto`, 箏, Japanese 13-string zither; style `model`: physical model, no recordings are used):

| Instrument | Role | Sweet spot | Character |
|---|---|---|---|
| `koto` | melody / broken figures | D3–C6 (best G3–A5) | Plucked with hard fingerpicks (tsume): crisper, brighter and longer-ringing than the gayageum. Tuned to hirajoshi with a low first string: D3 G3 A3 Bb3 D4 Eb4 G4 A4 Bb4 D5 Eb5 G5 A5. Other notes are pressed beside the bridge (shorter and darker); the tuning does not follow the key, so put the piece in G minor / Bb major or on D Eb G A Bb. No vibrato by default. |

| Technique | How to write it |
|---|---|
| sukui-zume: up-scoop with the back of the pick, lighter; the second of two quick notes on one string | `"addons": { "koto.sukui": 1 }` |
| hiki-iro: the pitch sinks and comes back | `"addons": { "koto.hikiiro": 1 }` (1 = a semitone), notes of 0.5 s or more |
| tsuki-iro: the pitch jumps up and back | `"addons": { "koto.tsukiiro": 0.5 }` (0.5 = a semitone, 1 = a whole tone); not together with `koto.hikiiro` |
| ato-oshi: pressed up after the pluck | `pitch_bend` 0 → 200 cents, finished within about 0.35 s (`t` is a share of the note) |
| yuri-iro: vibrato, upward only | `"vibrato": { "depth_cents": 45, "rate_hz": 5, "delay_sec": 0.05 }` (`"normal"` is hardly audible here) |
| awase-zume: octave together | `"pitch": ["D4", "D5"]` |

Bends are continuous up to 300 cents. `staccato` / `choke` = hand damping, `tremolo` = repeated plucks.

**Shamisen, shakuhachi and Japanese percussion** (style `model`: physical models, no recordings are used; read each instrument's guide before writing for it):

| Instrument | Role | Sweet spot | Character |
|---|---|---|---|
| `shamisen` | rhythmic melody | C3–C6 (best C3–C5) | Three strings struck with a large plectrum that also hits the skin: dry snap, short ring, buzzing low string (sawari). Set `"addons": { "shamisen.root": x }` on the track (x = semitones above C ÷ 10) so the buzz fits the key. `shamisen.tataki` hard stroke, `shamisen.sukui` up-stroke, `shamisen.hajiki` / `shamisen.uchi` left-hand pluck / hammer, `shamisen.suri` slide into the note, `shamisen.yuri` vibrato, `shamisen.keshi` stop |
| `shakuhachi` | slow melody | D4–F6 (best D4–A5) | Bamboo flute in D. Open notes D F G A C are full, the others veiled. Vibrato (`shaku.yuri`) is on by default. `shaku.nayashi` rises into a note, `shaku.meri` sinks and darkens it, `shaku.muraiki` explosive breath, `shaku.korokoro` bubbling trill |
| `taiko` | drums | strokes | odaiko C1–F1, nagado C2–F2, shime C3–F3; in each octave C don, C# left hand, D soft, D# rim shot, E ka (wood), F damped. `taiko.oroshi` on a long note = accelerating roll, `tremolo` = even roll |
| `tsuzumi` | sparse accents | strokes | C3 pon (the pitch falls; `tsuzumi.squeeze` 0..1 = how far; `tsuzumi.rise` = a playful upward slide instead), C#3 pu, D3 ta, D#3 chi; otsuzumi F3 chon (dry crack), F#3 light |
| `japanese_perc` | colour | strokes | atarigane C2 open, C#2 / D2 inner edge, D#2 muted; hyoshigi E2 large, F2 medium, F#2 small; mokugyo G2 A2 B2; rin C3 D3 (rings for seconds) |

**Janggu** (`janggu`, 장구, Korean hourglass drum; physical model: two leather heads joined by a narrow neck; no recordings). Notes are strokes (named by their spoken syllables, gueum 구음), not pitches — no transpose, glide or bend:

| Note | Stroke | Sound |
|---|---|---|
| B1 | deong (덩) | both heads together |
| C2 | kung (쿵) | gungpyeon (궁편, low head), gungchae (궁채) stick |
| C#2 | gung (궁) | gungpyeon with the palm (soft) |
| D2 | deok (덕) | chaepyeon (채편, high head), thin yeolchae (열채) stick |
| D#2 | gideok (기덕) | light grace then deok (the deok lands 85 ms after the note start) |
| E2 | deok at the rim (byeonjuk 변죽) | near the rim: thin, sharp |

`tremolo` = deoreoreoreo (더러러러, bounce roll; D2/E2 with the yeolchae, C2 with the gungchae), `staccato` / `choke` = hand damping, `accent` / `marcato` = harder.

**Taepyeongso** (`taepyeongso`, 태평소, style `model`, physical model, no recordings are used):

| Instrument | Role | Sweet spot | Character |
|---|---|---|---|
| `taepyeongso` | outdoor melody / fanfare | C4–D6 | Korean conical double-reed shawm with a metal bell: piercing, brassy and very loud. Held notes get a wide vibrato that starts late. The upper octave is overblown. |

Bends and slides are continuous up to 200 cents (wider ones step), so the Korean ornaments work with `pitch_bend`: kkeongneun sori (꺾는 소리) `[{ "t": 0, "cents": 0 }, { "t": 0.12, "cents": 100 }, { "t": 0.3, "cents": 0 }]`, a rise or a fall at the end of a note, and `glide_beats` between notes up to a whole tone. `flutter`, `trill`, `staccato`, `accent` and `marcato` work as on the other winds. It is loud: give it a lower `volume` than the other melody tracks.

**Voice (beta): only when the user explicitly asked for singing or vocals** (see the top of this file; style `model`, physical model, no recordings are used):

| Instrument | Role | Sweet spot | Character |
|---|---|---|---|
| `voice` | melody, choir line | by singer, below | One singer or a small choir on syllables, one note at a time. A physical model of the vocal folds, windpipe, throat, mouth and nose. Soft = rounder, loud = fuller and brighter. Listeners understand simple words only partly: open syllables ("na", "la", "ha", "바", "노") work best, finals (받침) are weaker. |

| track `voice` | Singer | Comfortable range |
|---|---|---|
| `clear_female` (default) | clear woman | A3–G5 |
| `clear_soprano` | clear soprano | C4–A5 |
| `warm_female` | warm alto | F3–E5 |
| `powerful_female` | strong woman | A3–A5 |
| `breathy_female` | breathy, intimate woman | G3–D5 |
| `husky_middle_female` | husky middle-aged woman | F3–C5 |
| `clear_male` | clear tenor | C3–A4 |
| `warm_male` | warm baritone | G2–E4 |
| `husky_male` | husky man | A2–F4 |
| `neutral` | between man and woman | C3–C5 |
| `choir_soprano` | soprano choir | C4–A5 |
| `choir_alto` | alto choir | G3–E5 |
| `choir_tenor` | tenor choir | C3–A4 |
| `choir_bass` | bass choir | F2–D4 |
| `choir_kids` | children's choir | B3–F5 |
| `kpop_girl_clear` | bright K-pop girl | A3–G5 |
| `kpop_girl_dreamy` | airy, dreamy K-pop girl | G3–E5 |
| `kpop_boy_tenor` | bright K-pop boy | C3–A4 |
| `kpop_boy_soft` | soft, sweet K-pop boy | B2–G4 |
| `kid_kindergarten` | child of 6 | C4–G5 |
| `kid_elementary` | child of 11 | A3–F5 |
| `child_sprite` | small child or sprite | B3–F5 |
| `elder_female` | old woman | F3–C5 |
| `elder_male` | old man | A2–D4 |

Adjust a singer with `addons` (0..1; each one replaces the preset's value):

| Add-on | 0 | 1 |
|---|---|---|
| `voice.gender` | man | woman |
| `voice.age` | age ÷ 100: 0.08 = 8 years, 0.25 = 25, 0.8 = 80 | |
| `voice.depth` | small, bright (0.5 = normal) | big, dark |
| `voice.throat` | narrow throat, big mouth: open, forward (0.5 = average) | wide throat, small mouth: hollow, covered |
| `voice.larynx` | low larynx: dark, round, opera (0.5 = resting) | high larynx: bright, close to speech, pop |
| `voice.breath` | clear | very breathy (0.4 = airy) |
| `voice.firmness` | soft, round (0.45 = normal) | strong, bright, carries over a band |
| `voice.nasal` | none | strongly nasal |
| `voice.vibrato` | straight tone | ±60 cents |
| `voice.drift` | exact pitch (0.1 = natural) | out of tune |
| `voice.glide` | jumps to the next note in 10 ms (0.3 = 64 ms) | 300 ms slide |
| `voice.falsetto` | stays in chest voice (belting) | light head voice early |
| `voice.diction` | crisp | sounds melt into each other |
| `voice.onset` | a phrase begins with breath, then tone (0.25 = soft, 0.45 = natural) | firm, folds shut first |
| `voice.scoop` | starts straight on the pitch (0.1 = natural) | from 2 semitones below (0.5 = one) |
| `voice.inhale` | no breath heard before a phrase (0.3 = quiet) | close to the microphone |
| `voice.support` | long phrases soon get weaker and airy (0.6 = natural) | even to the end |
| `voice.ending` | a phrase is cut off (0.3 = natural, 0.65 = fades away) | dissolves into breath |
| `voice.singers` | one singer (0.2 = two, 0.6 = four) | six singers |

On a single note, settings change the way of singing from that note, also inside one breath (`voice.breath`, `voice.firmness`, `voice.falsetto`, `voice.nasal`, `voice.vibrato`, `voice.drift`, `voice.glide`, `voice.diction`); a note without them goes back to the track's. The singer's body (`voice.gender`, `voice.age`, `voice.depth`, `voice.throat`, `voice.larynx`, `voice.singers`) is that of the first note of the breath: set it on the track.

The singer breathes in by itself where there is 0.4 s or more of silence before a phrase. `voice.onset`, `voice.scoop`, `voice.inhale` and `voice.support` are read from the first note of a breath, `voice.ending` from its last: set them on that note, or on the track for all.

How to write it:
- One note = one `"syllable"`: Hangul (`"별"`) or Latin letters (`"la"`, `"ha"`, `"byeol"`); `"m"` hums with the mouth closed. Write Korean the way it is **pronounced**, one syllable per note.
- Notes that touch are sung in one breath when they have a consonant. A plain vowel needs `"articulation": "legato"` to join the note before it (a melisma). Leave a rest of 0.2 s or more to breathe between phrases.
- Slides are continuous: `glide_beats` (portamento) and `pitch_bend` (scoops, falls).
- Harmony: one `voice` track per part (`choir_soprano`, `choir_alto`, `choir_tenor`, `choir_bass`), each with its own `dynamics`.
- Stay in the singer's range: a baritone at C6 or a soprano at E2 is out of any real voice.

Example (an arching phrase, legato, vowels changing):
```json
{ "instrument": "voice", "voice": "warm_female", "vowel": "a", "notes": [
  { "pitch": "E4", "start_beat": 0, "duration_beats": 1, "velocity": 0.65 },
  { "pitch": "A4", "start_beat": 1, "duration_beats": 1, "velocity": 0.7, "articulation": "legato", "vowel": "o" },
  { "pitch": "C5", "start_beat": 2, "duration_beats": 3, "velocity": 0.75, "articulation": "legato", "vowel": "e" },
  { "pitch": "B4", "start_beat": 5, "duration_beats": 3, "velocity": 0.6, "articulation": "legato", "vowel": "u", "addons": { "voice.breath": 0.4 } }
] }
```

## 4. Music theory cheat sheet

### Safe scales. Stay inside one and nothing clashes.
| Scale | Notes | Mood |
|---|---|---|
| C major | C D E F G A B | happy, village, title screen |
| A natural minor | A B C D E F G | sad, mysterious, battle |
| A harmonic minor | A B C D E F G# | dramatic, boss, desert (use E major, `E G# B`, as the V chord) |
| D Dorian | D E F G A B C | adventurous, folk, dungeon groove |
| C major pentatonic | C D E G A | carefree. Almost impossible to sound wrong. |
| A minor pentatonic | A C D E G | cool, ninja, rock riffs |

Transpose a whole track with `transpose` instead of rewriting the notes.

### Chord progressions (one chord per bar). Roman numerals → C major / A minor.
- **I–V–vi–IV** → C G Am F: uplifting, heroic overworld
- **I–vi–IV–V** → C Am F G: nostalgic, cozy town
- **vi–IV–I–V** → Am F C G: emotional, bittersweet
- **i–VI–III–VII** → Am F C G: epic, journey
- **i–VI–VII–i** → Am F G Am: battle loop
- **i–iv–V–i** → Am Dm E Am: dark, boss (harmonic minor)
- **i–VII–VI–V** → Am G F E: Andalusian, desert, villain
- Dorian vamp **i–IV** → Dm G: dungeon, groove

Triads: C=C E G · Dm=D F A · Em=E G B · F=F A C · G=G B D · Am=A C E · E=E G# B.

### Mood → settings
| Scene | bpm | Meter | Mode | Instruments |
|---|---|---|---|---|
| Village / shop | 90–112 | 4/4 or 3/4 | major / pentatonic | flute, xylophone, harp, soft bass |
| Overworld | 120–140 | 4/4 | major | lead_8bit or violin, synth_brass, bass, drums |
| Dungeon | 80–100 | 4/4 | Dorian / minor | organ or pizzicato, bass, sparse drums, reverb 0.4 |
| Battle | 140–170 | 4/4 | minor | violin + lead_8bit, brass stabs, driving bass, drums |
| Boss | 150–180 | 7/4, 5/4 | harmonic minor | everything. Accent the odd groupings (2+2+3). |
| Sad / game over | 60–80 | 4/4 or 3/4 | minor | violin or flute, pad, harp. No drums. |
| Victory jingle | 130–150 | 4/4 | major | brass + lead_8bit, 2–4 bars, no loop |

Each scene has a full guide with settings, density targets, form and an example: pass its name as `mood` to `get_guide`.
- **Scenes:** `title_menu`, `village`, `overworld`, `dungeon`, `battle`, `boss`, `victory`
- **Feelings:** `calm_ambient`, `sad`, `romance`, `comedy`, `mystery`, `horror`, `cinematic`, `sci_fi`
- **Genres:** `band_rock`, `hiphop`, `lofi`, `edm`, `jazz`, `korean_traditional`, `japanese_traditional`

The table above is a quick start; where a guide gives different values, follow the guide.

### Drum patterns (one bar, use `repeat`)
- **4/4 rock:** kick `0, 2`; snare `1, 3`; closed hat every `0.5`.
- **4/4 driving:** kick `0, 1.5, 2, 3.5`; snare `1, 3`; hats every `0.5`, open hat on `3.5`.
- **4/4 march:** snare on all 16ths at low velocity (0.4) with accents of 0.9 on beats; kick `0, 2`.
- **3/4 waltz:** kick `0`; closed hat `1, 2`.
- **7/4 (2+2+3):** kick `0, 2, 4`; snare `1, 3, 5, 6`; hats every `0.5`.
- **Cozy:** soft hat on offbeats `0.5, 1.5, 2.5, 3.5` (velocity 0.3), kick `0` (0.45).
- Put a crash (`C#3`) on beat 0 of each new section. Add a tom fill (`D3 C3 A2 F2` on 16ths) in the last bar of a phrase, but not at the seam of a loop (see rule 7 below).
- Use hat velocities between 0.4 and 0.6 and keep kick and snare at 0.8–1.0. Hats at 1.0 sound harsh.

### Layering without frequency clashes
Give each layer its own register and rhythm:

| Layer | Register | Rhythm | Volume |
|---|---|---|---|
| Bass (`bass_synth`) | octave 1–2 (A1–A2) | roots on strong beats, 8ths for drive | 0.6–0.8 |
| Pad (`pad_strings`/`organ`) | octave 3–4, **one octave away from the brass/harp chords** | whole bars | 0.35–0.5 |
| Harmony (`harp`/`fm_ep`/`synth_brass`) | octave 3–4 | arpeggios or stabs | 0.5–0.7 |
| Melody (`violin`/`flute`/`lead_8bit`) | octave 5 (4–6) | the most rhythmic variety | 0.75–0.9, loudest |
| Sparkle (`xylophone`/`bell`) | octave 5–6, **in the gaps of the melody** | offbeats | 0.4–0.6 |
| Drums | — | — | 0.6–0.85 |

Rules:
1. Only one lead melody at a time. A second melodic voice must either double the melody an octave lower or move in long notes against it.
2. Bass plays chord roots, never thirds, and stays below C3.
3. Width: in `model`, leave `pan` out: the players are seated across the stage. In `retro`/`chip`, pan by hand: melody near the center (±0.15), harmony and sparkle at ±0.3–0.4, bass and kick at 0. For a grand orchestral sound see *Space* in the basics guide.
4. Keep chords inside one octave. Below C3, use roots and fifths only, because thirds turn muddy.
5. Write melodies mostly in steps, with a leap now and then. Repeat a motif and vary its ending. Land on a chord tone at the start of each bar.
6. End a loop on the V chord or with a pickup into bar 1 so it flows back to the start.
7. For an 8-bar loop, use a 4-bar phrase A plus a 4-bar variation A′, with a light pickup (a few notes or a leading tone) in bar 8. Keep big fills and crescendos away from the loop seam: they mark it every time it comes round. Put them at section changes inside the loop instead.

### Orchestration for epic or cinematic cues
Score from the bottom up:

| Section | Job | Register |
|---|---|---|
| `contrabass` + `cello` | Roots (half or whole notes) plus an eighth-note ostinato | E1–D3 / C2–A3 |
| `trombone` | `marcato` chords (root and fifth) on strong beats | G2–D4 |
| `string_section` + `choir` | Sustained chord, **above** the brass (D4–A5) | |
| `french_horn` | Theme in section A, harmony (thirds) in the tutti | C4–C5 |
| `trumpet` | Theme repeated an octave up at the climax, with `accent` on downbeats | D5–A5 |
| `oboe` / `clarinet` | Answer phrases in the gaps, or a quiet octave doubling | |
| `timpani` | Tonic and dominant (e.g. D2/A2) on downbeats, roll into new sections | |
| `drum_kit` | `C#3` crash at section starts, `F2` (low tom) as a bass drum | |

Shape every piece with dynamics instead of only adding instruments:
- **Intro:** strings, choir and timpani roll from `pp` to `f`. Drop to `mp` (a sudden change) when the theme enters.
- **Theme (A):** horns at `mf`, strings sustain, cellos play the ostinato.
- **Tutti (B):** everything at `f`–`ff`. Strings switch to `tremolo` and trumpets take the melody.
- **Ending:** a ritardando over the last 2 bars, and a final tonic chord (a major tonic after a minor piece sounds triumphant) with a timpani roll to `fff`.

Keep track `volume` around 0.5–0.9 and shape the loudness with `dynamics`. If `limiter_max_reduction_db` goes over about 6, lower `master_volume` to around 0.7.

Reference example: `examples/epic_overture.json` (D minor, 12 bars, all 11 orchestral parts).

## 5. Sound effects
`generate_sfx` presets: `coin`, `jump`, `laser`, `explosion`, `hit`, `powerup`, `select`, `heal`.
- Mono 44.1 kHz, peak-normalized to `volume` (default 0.85).
- To get variants (for example 4 footsteps or several hits), call the same preset with `seed: 1, 2, 3…`. Each seed shifts pitch by up to ±6% and timing by up to ±8%. The same seed always produces the same file.
- Name the files `sfx_<preset>_<n>.wav`.

## 6. Checklist before you answer
- [ ] Every `start_beat` is absolute, matches its `bar` tag, and the last note ends at or before `length_beats`.
- [ ] Pitches are inside each instrument's sweet spot. `warnings` report only notes more than 5 semitones outside the recommended range, so check the closer ones with `check_score`, which lists every note outside the range (a render repeats only the first few, as `score_check`).
- [ ] Looped tracks use `loop: true`, and `length_beats` is a whole number of bars.
- [ ] `clipped_samples` is 0, `warnings` is empty, and `limiter_max_reduction_db` is below about 6.
- [ ] Your reply gives the output path, the duration, a one-line description per track, and each goal marked achieved / missed / unverified with its evidence.
