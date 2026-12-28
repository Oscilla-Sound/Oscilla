# Oscilla

[![npm](https://img.shields.io/npm/v/oscilla-mcp)](https://www.npmjs.com/package/oscilla-mcp) [![license](https://img.shields.io/npm/l/oscilla-mcp)](LICENSE) [![node](https://img.shields.io/node/v/oscilla-mcp)](package.json) [![Oscilla-Sound/Oscilla MCP server](https://glama.ai/mcp/servers/Oscilla-Sound/Oscilla/badges/score.svg)](https://glama.ai/mcp/servers/Oscilla-Sound/Oscilla)

English | [한국어](README.ko.md)

**[▶ Try it in your browser](https://oscilla-sound.github.io/Oscilla/)**: compare the three styles, play all 44 instruments with their add-ons, and listen to full songs with their scores. Everything is synthesized live on the page; there are no audio files.


https://github.com/user-attachments/assets/5ca77a65-d27a-4c86-84d2-e5d4a642095c


> **Oscilla is not an AI music generation model.** No neural network makes the audio, and nothing was trained on anyone's recordings. Your AI agent (or you) writes the score; Oscilla is the instrument that plays it.
>
> - **Top-quality sound, computed with math.** Every instrument is calculated sample by sample from equations: vibrating strings, air columns, drum skins, oscillators. No samples, and none of the smeared, compressed sound that generated audio often has.
> - **High-resolution files.** Lossless 44.1 kHz / 16-bit stereo `.wav` (CD quality), never an MP3.
> - **Every note is yours to edit.** A piece is a readable score, not a finished recording: change one note, one instrument or the tempo, and the rest stays the same. The same score always gives the same file.
> - **Instrumental first.** The singing voice is an early beta with unclear words, so agents are told to use it only when you ask for it.

**A music generation MCP server: a headless synthesizer for AI coding agents.** Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity and other agents can write game BGM, orchestral cues, piano pieces and retro sound effects as JSON and render them to lossless `.wav`, in an 8-bit, 16-bit or physically modelled acoustic style. Rendering runs offline and is deterministic. The synthesis is plain TypeScript math: no FFmpeg, no soundfonts, no native modules.

```
agent ──JSON score──▶ render_music ──▶ 44.1 kHz / 16-bit stereo .wav
agent ──"coin"─────▶ generate_sfx ──▶ 44.1 kHz / 16-bit mono .wav
```

- **Three sound styles.** One score renders as `chip` (NES 8-bit), `retro` (16-bit synth) or `model` (acoustic instruments as physical models, with playing techniques and add-ons; see below). Each style is calibrated against the others for loudness, so switching style keeps the mix balanced. Set the style per score, per track, or with `--style` when rendering.
- **44 instruments built from synthesis code** (no samples):
  - **Retro and keys:** 25% pulse chiptune lead, swept synth brass, retro bass, stereo pad, DX7-style FM electric piano, drawbar organ, FM bell, FM xylophone, and a drum kit mapped to General MIDI pitches.
  - **Orchestra:** violin, cello, contrabass and a string section (bowed waveguide strings), French horn, trumpet and trombone (lips driving a bore), flute (air jet), oboe and clarinet (reeds), concert harp, pizzicato strings, timpani, and a choir pad.
  - **Piano:** an acoustic piano model (inharmonic strings, hammer, damper, soundboard).
  - **Band:** acoustic, electric (pickups, tube amp, speaker) and bass guitar, with palm mute, pick, drive, fret buzz and slap/pop.
  - **Korean:** gayageum (가야금), geomungo (거문고, with 술대 stick strokes), taepyeongso (태평소, a double-reed shawm) and janggu (장구).
  - **Japanese:** koto (箏, 13 strings, hard fingerpicks, with left-hand pitch colours), shamisen (三味線, with the buzzing sawari string and Tsugaru strokes), shakuhachi (尺八, pitch bent with the head), taiko (太鼓, three drums), tsuzumi (鼓, hand drums whose pitch slides) and small percussion (atarigane, hyoshigi, mokugyo, rin).
  - **Electronic:** supersaw, synth pluck, 808 bass, wobble bass, a drum machine (club to trap kit) and transition effects (risers, reverse cymbal, impact, sub drop), with filter, drive and wobble settings.
  - **Voice (beta):** `voice`, singers and small choirs from a physical model of the vocal folds and vocal tract. 24 presets (women, men, choirs of four, pop voices, children, old voices), adjustable gender, age, depth, breath, firmness, vibrato, pitch drift, diction and number of singers, also note by note. It breathes in before a phrase, and starts and endings can be shaped. Sings one syllable per note, in Hangul ("별") or Latin letters ("la"); simple words are only partly understandable so far, so agents use it only when you ask for singing.
- **Expressive orchestral scoring:** per-track dynamics (`pp`→`ff` crescendos), articulations (`staccato`, `legato`, `accent`, `marcato`, `tremolo`/rolls), and tempo maps with ritardando and accelerando.
- **8 procedural SFX presets:** coin, jump, laser, explosion, hit, powerup, select, heal. A seed produces repeatable variations.
- **Seating:** `model` tracks without a `pan` sit where the instrument usually sits on stage, left to right and front to back, wider apart in a large ensemble. Players further back are a little quieter, later, duller and wetter. Set `pan`/`row` per track, or `"seating": "none"` to turn it off.
- **Mixing:** constant-power panning, Schroeder/Freeverb reverb or a **convolution hall/room reverb with procedurally generated impulse responses** (FFT partitioned, no IR files), humanized timing, tempo-synced ping-pong delay, glue compressor, and a `tanh` soft limiter. The verification suite renders a 12-track fortissimo stress test and asserts zero clipped samples.
- **Loops:** `loop: true` wraps reverb and release tails back onto the start of the file, so it loops without a click in a game engine.
- **Score format designed for LLMs:** absolute beat positions, chords as pitch arrays, `repeat` for drum patterns, and readable validation errors. Each render returns loudness stats and warnings, so an agent can check its work without hearing it.
- **Runtime dependencies:** `@modelcontextprotocol/sdk` and `zod`, nothing else.

## Use cases

- **Game audio:** loopable BGM (`"loop": true` wraps the tails, so the file loops without a click) and procedural SFX presets. Rendering is offline and deterministic: the same score always gives the same file.
- **Songs and arrangements:** write a full piece as JSON with an agent, render it, then export MIDI (`oscilla midi`) to keep working in a DAW.
- **Short-form video:** background music and stingers for Shorts, Reels and TikTok, at the exact length you need (`length_beats`).
- **Prototyping:** try an idea in three sound styles (`chip`, `retro`, `model`) from one score.
- **Learning and research:** every instrument is readable code, with its physics and sources documented, so you can see how a sound is made.

## Quickstart

```bash
git clone https://github.com/Oscilla-Sound/Oscilla.git oscilla && cd oscilla
npm install && npm run build

node dist/cli.js demo out          # renders examples/*.json + every SFX into ./out
npm test                           # build + quick checks: a short clip of every instrument in every style
```

### Use it from an agent (MCP)

Claude Code:
```bash
claude mcp add oscilla -- node /absolute/path/to/oscilla/dist/mcp.js
```

Any MCP client: `.mcp.json`, Cursor `mcp.json`, Gemini CLI `.gemini/settings.json`, Antigravity `mcp_config.json` (under `~/.gemini/config/`), etc.:
```json
{
  "mcpServers": {
    "oscilla": { "command": "node", "args": ["/absolute/path/to/oscilla/dist/mcp.js"] }
  }
}
```

Then give the agent **[SKILL.md](SKILL.md)**. It covers the score format, a music-theory cheat sheet, layering rules and a self-check checklist. For Claude Code, copy it to `.claude/skills/oscilla-composer/SKILL.md`.

Example prompt:
> *Make a cheerful 30-second flute + xylophone + harp theme for meeting a cat merchant in a pixel RPG and save it as merchant.wav.*

### Tools

| Tool | Input | Output |
|---|---|---|
| `list_instruments` | — | instruments, descriptions, recommended ranges, articulations, dynamic marks, drum map, SFX presets |
| `get_guide` | `instruments?`, `mood?` | how to play an instrument: phrasing, note changes, register, what to avoid, with an example score. `mood` adds a guide for a scene, feeling or genre (21, e.g. `village`, `boss`, `horror`, `jazz`, `edm`) |
| `generate_sfx` | `preset`, `output_path`, `seed?`, `volume?` | mono `.wav` + duration |
| `edit_score` | `score_path`, `edits` / `undo` / `redo` / `show` | changes notes, bars, tracks or the tempo of a saved score with short edits, reports new clashes, can undo |
| `check_score` | `score` **or** `score_path`, `section_bars?` | without rendering: density per track and section, plus suspects by bar (semitone clashes, notes out of range or past the end, winds without a breath, notes ringing into the next chord, long silences, staccato that comes out quiet, wrong `bar` tags) |
| `render_music` | `score` **or** `score_path`, `output_path` | stereo `.wav` + stats (`duration_sec`, `peak_dbfs`, `rms_dbfs`, `clipped_samples`, `limiter_max_reduction_db`) + `warnings` + `score_check` (the first few suspects of `check_score`) + `audio_check`, measured from the sound (is each track heard, notes off pitch or barely sounding, loudness per section, loop seam) |

### CLI

```bash
oscilla render examples/boss_battle_7_4.json -o boss.wav
oscilla render examples/epic_overture.json -o overture_model.wav --style model
oscilla midi examples/frost_palace_waltz.json -o waltz.mid   # Standard MIDI File
oscilla sfx explosion -o boom.wav --seed 42
oscilla list            # JSON catalog
oscilla guide flute     # playing guide
oscilla play song.json                           # listen in the browser while it is still rendering
oscilla check song.json # density + suspect notes, no rendering
oscilla edit song.json '{"op":"change","where":{"track":"flute","bars":9},"transpose":1}'
oscilla edit song.json --undo
oscilla demo out/
```

**Fast renders.** Notes render on several CPU cores (macOS, Windows, Linux), and notes that did not change since an
earlier render are reused, so a small edit takes a second or two. The sound is the same, bit for bit, as on one core. The
notes are kept in the system's cache folder (`~/Library/Caches/oscilla`, `%LOCALAPPDATA%\oscilla\Cache` or
`~/.cache/oscilla`), at most 1 GB; it can be deleted at any time (its
`history` folder holds the earlier versions `edit_score` can undo to). A long orchestral piece can need more than that, and
then small edits take longer: `oscilla check` says so. `OSCILLA_CACHE_MB` raises the limit, at the cost of disk space.

**Streaming.** `oscilla play song.json` starts playing after a moment, while the rest is still being rendered (`-o song.wav`
also saves the file). `oscilla stream song.json | ffplay -nodisp -autoexit -` sends the same sound to another program. In
code:

```ts
import { parseScore, streamScore } from "oscilla-mcp";

const stream = streamScore(parseScore(score));
for await (const channels of stream) play(channels); // Float32Array per channel, stream.sampleRate
const { channels, stats } = await stream.result;     // the finished piece, as renderScore returns it
```

The sound is that of the file, sample for sample, except for the overall level: a file is raised so that its loudest moment
reaches −1 dBFS, which is only known at the end. The first time a piece may therefore play quieter than its file; after
that the level is remembered. It never changes in the middle. A `loop` score is played once and rings out.

| Variable | Default | |
|---|---|---|
| `OSCILLA_WORKERS` | cores − 2, at most 8 | number of threads, `0` = none |
| `OSCILLA_CACHE` | system cache folder | another folder, or `off` |
| `OSCILLA_CACHE_MB` | `1024` | size limit |

## Score format

```json
{
  "bpm": 120,
  "time_signature": "4/4",
  "reverb": 0.25,
  "loop": true,
  "length_beats": 16,
  "tracks": [
    { "instrument": "lead_8bit", "volume": 0.8, "pan": -0.1, "notes": [
      { "pitch": "E5", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.9 },
      { "pitch": "G5", "start_beat": 0.5, "duration_beats": 0.5 },
      { "pitch": "C6", "start_beat": 1, "duration_beats": 2 }
    ]},
    { "instrument": "fm_ep", "volume": 0.6, "notes": [
      { "pitch": ["C4", "E4", "G4"], "start_beat": 0, "duration_beats": 4 }
    ]},
    { "instrument": "drum_kit", "repeat": { "times": 4, "every_beats": 4 }, "notes": [
      { "pitch": "C2", "start_beat": 0 }, { "pitch": "D2", "start_beat": 1 },
      { "pitch": "C2", "start_beat": 2 }, { "pitch": "D2", "start_beat": 3 }
    ]}
  ]
}
```

- `pitch`: `"C4"` (middle C, MIDI 60), `"F#5"`, `"Bb3"`, a MIDI number, `"R"` for a rest, or an array for a chord.
- `start_beat` is an absolute position from the start of the song. One beat is the time signature's denominator note.
- Optional score fields: `tempo_changes [{beat, bpm, ramp}]`, `delay {mix, time_beats, feedback}`, `loop`, `length_beats`, `normalize`, `master_volume`, `stereo`, `seed`.
- Optional score fields (continued): `seating` (`"auto"` or `"none"`).
- Optional track fields: `dynamics [{beat, level: "pp".."ff"}]`, `vibrato`, `transpose`, `repeat {times, every_beats}`, `reverb_send`, `delay_send`, `pan`, `row` (`"front"`, `"middle"`, `"back"` or 0..1), `addons`, `vowel`.
- Optional note fields: `articulation` (`staccato`, `legato`, `accent`, `marcato`, `tremolo`), `vibrato`, `glide_beats`, `pitch_bend [{t, cents}]`, `addons`, `vowel`.
- Slides (`glide_beats`, `pitch_bend`) sweep only on instruments that can really slide (strings, trombone, voice, synths; guitars and Korean zithers within their bend range). On winds and keyboards a glide becomes a slur.

The full reference is in [SKILL.md](SKILL.md) and the Zod schema in [src/schema.ts](src/schema.ts).

## Examples

| File | What it shows |
|---|---|
| [`examples/boss_battle_7_4.json`](examples/boss_battle_7_4.json) | 168 bpm, 7/4 (2+2+3) in A harmonic minor. Violin lead, 8-bit arpeggios that turn into an octave doubling, brass stabs, string pad, driving bass, odd-meter drums. Seamless loop. |
| [`examples/epic_overture.json`](examples/epic_overture.json) | 84 bpm D minor overture for the full synth orchestra. Timpani roll and choir/strings crescendo in the intro, a horn theme over a cello ostinato, then a tutti with trumpets, marcato trombones and string tremolo. Ends with a ritardando into a D-major chord. |
| [`examples/piano_ballad.json`](examples/piano_ballad.json) | A 72 bpm piano ballad (vi–IV–I–V) with rolling left-hand arpeggios, a cello countermelody and a soft string section, ending in a ritardando. |
| [`examples/frost_palace_waltz.json`](examples/frost_palace_waltz.json) | 20 tracks, about 2:46: an original winter-palace waltz in D minor, in the spirit of a cold northern court. A snowfall intro (harp, bells, string tremolo, choir) leads to a romance theme on oboe and then solo violin, an accelerando with a Neapolitan chord and a cymbal roll, and a grand waltz for full orchestra. A maestoso climax brings brass, choir, organ and timpani, and a quiet coda ends it. |
| [`examples/model_techniques.json`](examples/model_techniques.json) | `"style": "model"`: a 32-beat tour of the designed models and their techniques. It has a trumpet open, then with straight and harmon mutes plus flutter-tongue; a violin with slurs, trill, pizzicato, sul ponticello and harmonics; a muted cello (track `addons`) with tremolo; flute flutter and trill; a harp chord that is choked; a choked crash; and a timpani crescendo roll. |
| [`examples/cozy_village.json`](examples/cozy_village.json) | 96 bpm C major town theme (I–vi–IV–V). Flute melody, bouncy off-beat xylophone, rolling harp arpeggios, soft bass, light percussion, ping-pong delay. Seamless loop. |

## Sound styles

| | `chip` | `retro` (default) | `model` |
|---|---|---|---|
| Idea | NES 2A03 | 16-bit console synth | acoustic instruments, physically modelled |
| Oscillators | 12.5/25/50% pulse, 4-bit 32-step triangle, 15-bit LFSR noise (long and short mode) | PolyBLEP saw/pulse/triangle, FM, Karplus-Strong | waveguide strings and bores driven by a bow, pick, reed, lips, air jet or vocal folds; membrane and bar modes; designed partials for the synths |
| Envelopes | 60 Hz frame steps, 16 volume levels, pitches snapped to the 11-bit period register | smooth ADSR | come from the physics (bow pressure, breath, strike), plus add-ons: vibrato, mutes, trills, tremolo, palm mute… |
| Space | classic reverb | classic reverb | convolution hall, stage seating, humanized timing |

**How `model` works.** `model` is a new engine. All of its values are design values: they come from acoustic principles and tuning by ear, and nothing is measured from recordings. Each note goes through a fixed pipeline:

1. The **source** gives partials by number (ratio and level), so it moves with the pitch.
2. The **resonator** is in absolute Hz and stays in place. It is looked up at each partial's instantaneous frequency, so vibrato makes a string body shimmer.
3. **Add-ons** are time functions on pitch (cents), spectrum (dB per partial), noise and level. Examples are attack, onset bite, vibrato, fluctuation, breath and bow noise, decay, strike, mutes, trill and tremolo.

A technique (articulation) is a set of add-ons. A score can switch add-ons on or weight them per track or note (`"addons": {"mute.cup": 1}`). Slots, families and excludes are checked, and conflicts are errors. Partials are complex rotators with phases set by a family rule (saw, pulse, square or random). They are culled above 0.45·sr and below −60 dB of the strongest partial. Design notes are in `docs/SOUND_MODEL_PLAN.md`, and the code guide is in `docs/MODEL_INTERFACE.md`. The code is in `src/model/`. Choir has no model yet and plays its older additive voice.

**Physical models.** Most `model` instruments are physical models instead of the partial pipeline above. Bowed strings, guitars and zithers are waveguide strings with a bow, pick or stick. The winds are reed and air-jet models driving a bore. The drums and timpani are membrane modes coupled to air and shell. The voice is a vocal-fold model driving a vocal-tract tube. They are still design values from published acoustics, not recordings. Mutes are the one exception to "no filters on the output": `mute.straight`, `mute.cup`, `mute.harmon` and `mute.string` apply a fixed transfer curve to what the physical voice radiates (the weight scales it). `mute.horn` is structural: it closes the horn bell in the model and retunes the note. An add-on the instrument's model doesn't use yet leaves the notes unchanged and adds a "had no effect" warning. Each one is described, with its sources and measured checks, in [docs/PHYSICAL_MODELS.md](docs/PHYSICAL_MODELS.md).

## Expression

These score fields are all optional, and scores without them render exactly
as before. To hear every technique of every instrument, one at a time, render
the technique tours in [`examples/techniques/`](examples/techniques/) (one score
per instrument, with a `.cues.txt` listing when each technique starts).

**Dynamics shape the tone.** Each voice gets the note's dynamic as a function
of time (`NoteContext.dynAt`). The physical winds, brass, bowed strings and
voice turn it into breath, lip or bow pressure, so a crescendo inside a held
note also brightens it. Loudness still comes from the mixer's dynamics curve.

**Vibrato and pitch.**

- `vibrato` (track or note), `glide_beats` and `pitch_bend` work on every
  instrument. Only instruments that can really slide sweep continuously (see
  the score format).
- The physical models play vibrato and slides inside the model (the string
  length, the lips or the vocal folds change), so `"none"` gives a straight tone.
- For every other voice, the renderer resamples the finished note with a
  cubic interpolator. Its built-in vibrato remains, so `"none"` can't remove
  it there.

| Vibrato preset | Depth | Rate | Delay | Amplitude |
|---|---|---|---|---|
| none | 0 | | | 0 |
| subtle | ±8 cents | 5.0 Hz | 0.35 s | 2 % |
| normal | ±16 cents | 5.4 Hz | 0.25 s | 4 % |
| expressive | ±32 cents | 5.8 Hz | 0.15 s | 8 % |

## How the `retro` instruments are made

| Instrument | Technique |
|---|---|
| violin | 2 detuned PolyBLEP saws, delayed 5.5 Hz vibrato, 0.18 s attack, body peaks plus a 2.4 kHz resonant lowpass, bow noise |
| flute | sine with 2nd and 3rd harmonics, band-passed breath "chiff" in the first 60 ms, 5.2 Hz pitch and amplitude vibrato (retro). |
| xylophone | FM with a 3.5:1 inharmonic modulator and fast index decay, a tuned 3rd-harmonic mode, mallet click |
| fm_ep | 2-operator 1:1 FM with velocity-scaled index decay, plus a 14:1 tine transient |
| harp / pizzicato | Karplus-Strong: noise burst, averaging loop filter, all-pass fractional-delay tuning, per-pitch T60 |
| lead_8bit | band-limited 25% pulse, 40-cent pitch scoop, delayed vibrato |
| synth_brass | 2 detuned saws, resonant lowpass whose cutoff sweeps up on the attack and follows the envelope |
| bass_synth | triangle plus an octave-down square, 400 Hz lowpass with a short cutoff burst on the attack, light `tanh` drive |
| pad_strings | 3 voices (saw L, saw R, triangle center) with slow chorus detune, 0.4 s attack and 0.5 s release |
| cello / contrabass | the violin's bowed-string engine with lower body resonances and a darker lowpass |
| string_section | 5 saw "players" with their own detune, vibrato rate and onset timing, spread across the stereo field |
| french_horn / trumpet / trombone | dual saw through a resonant lowpass whose cutoff tracks the amplitude envelope (louder = brighter), lip scoop, bell resonance |
| oboe / clarinet | saw through nasal reed formants (oboe) · odd-harmonic square with a register-dependent lowpass (clarinet) |
| timpani | 6 inharmonic membrane modes (1 : 1.50 : 1.74 : 2.00 : 2.24 : 2.49), pitch settling after each hit, mallet noise, a native roll |
| choir | 6 detuned saw voices through parallel vowel formant filters ("ah": 800 / 1150 / 2900 / 3900 Hz), stereo |
| drum_kit | kick: sine dropping 150→45 Hz plus a click · snare: 200 Hz triangle and high-passed noise · hats and cymbals: six 808-ratio square waves plus noise, high-passed · toms: pitched sine drops |

The master chain is: sum of all tracks → reverb and delay returns → (loop fold) → 24 Hz high-pass → 3:1 glue compressor → soft-knee `tanh` limiter with a 0.98 ceiling → optional −1 dBFS normalization → 16-bit PCM.

## Project layout

```
src/
  engine/
    types.ts         NoteContext, InstrumentDef, the style list (STYLES)
    styles.ts        style lookup (styleRenderer, stylesOf)
    instruments/     one file per instrument + index.ts registry
    voices/          shared sound engines, reused across instruments:
      common.ts        helpers: velocity curve, attack, vibrato ramp, harmonic voice
      retro.ts         "retro" bowed / brass / pluck engines; retroDrums.ts: kit + GM drum map
      chip.ts          "chip" style: NES-style pulse, triangle, LFSR noise
      choir.ts         the choir's additive formant voices (it has no physical model yet)
    wav.ts           RIFF/WAVE 16-bit PCM encoder
    oscillators.ts   PolyBLEP oscillators, noise, RBJ biquads, ADSR, PRNG
    convolver.ts     FFT partitioned convolution + procedural hall/room IRs
    sfx.ts           8 procedural SFX
    renderer.ts      sequencer, tempo map, dynamics, articulations, panning, reverb/delay, compressor + limiter
    stream.ts        the same render from its beginning on, for listening while it renders
    parallel.ts      the same render on several cores; voiceWorker.ts, voiceCache.ts (notes kept on disk)
  model/           "model" style (design values, no recordings)
    types.ts         ModelSpec, AddOnDef, InstrumentModel
    engine.ts        6-stage pipeline: source → pitch → spectrum (+resonator) → sines + noise → amp
    lib.ts           source/resonator helpers, smooth noise, band noise
    addons/          generic.ts + family add-ons; index.ts registry
    instruments/     winds, strings, percussion, guitars, Korean, voice, electronic: design parameters + builders
    physical/        physical models: bowed and plucked strings, reeds, air jet, brass, drums, zithers, guitar, voice
    techniques.ts    articulation → add-on table
    midi.ts          Score → Standard MIDI File (type 1, 480 PPQ, GM programs, tempo map, CC7/10/11)
    notation.ts      Score → ABC notation (key inference, spelling, voices, ties, dynamics)
    pitch.ts         note-name parsing
    index.ts         public API (renderMusicToFile, renderSfxToFile, …)
  schema.ts          Zod schemas (Score, SFX request)
  edit.ts            score edits with undo (edit_score, oscilla edit); scoreText.ts writes only what changed
  voiceRule.ts       tells agents not to use the beta voice unasked
  player.ts          the page of `oscilla play`
  mcp.ts             MCP stdio server
  cli.ts             CLI
scripts/verify.mjs   end-to-end checks: RIFF headers, non-silence, zero clipping, determinism, tempo/dynamics/articulation, MIDI structure, ABC parse, every instrument × style, MCP round-trip
```

Adding an instrument, a `model` instrument or a style: see [CONTRIBUTING.md](CONTRIBUTING.md).

## Contact

Questions, ideas and bug reports: [GitHub Issues](https://github.com/Oscilla-Sound/Oscilla/issues), or email [dev.oscillasound@gmail.com](mailto:dev.oscillasound@gmail.com).

## License

[Apache License 2.0](LICENSE). Copyright 2026 Oscilla contributors. See [NOTICE](NOTICE).
