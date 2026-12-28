# Model style: how to write an instrument

The design and its reasons are in [SOUND_MODEL_PLAN.md](SOUND_MODEL_PLAN.md). This page covers the code.

## Rule zero: design values only

Every number in `src/model` must come from **acoustic principles plus tuning by ear**. Do not use numbers measured from recordings: no spectra, times or curves, and not from CC0 or CC BY material either.

You may listen locally to judge whether the result is close.

Each file starts with a header such as `Design values; sources: <principle>` (sources, then "(estimate)" or "(to be verified)" where the evidence is thin).

## Files

| File | Holds |
|---|---|
| `src/model/types.ts` | `ModelSpec`, `AddOnDef`, `InstrumentModel`, `NoteInfo`, `SourceOut` |
| `src/model/engine.ts` | The fixed six-stage pipeline (do not change it in a family task) |
| `src/model/lib.ts` | Helpers: `harmonic()`, `partialsUnder()`, `peakDb()`, `peaksDb()`, `rolloffDb()`, `highpassDb()`, `SmoothNoise`, `Phase`, `BandNoise`, `HighNoise`, `noiseAmp()` |
| `src/model/addons/generic.ts` | Generic add-ons (see below) |
| `src/model/addons/{winds,strings,percussion,electronic}.ts` | Add-ons specific to one family group |
| `src/model/addons/drums.ts` | Drum-kit physical settings (`hat.open`, `snare.off`, …) and `drumPiece(midi)` |
| `src/model/instruments/{winds,strings,percussion,electronic}.ts` | `NAME → InstrumentModel` |
| `src/model/techniques.ts` | The global articulation → add-on table |

The key in the instruments map must equal the instrument name in `src/engine/instruments/index.ts`. It is attached automatically as `styles.model`. An instrument without a model has no `model` style unless its file sets one (the choir sets its additive voice); a score asking for it falls back to `retro` with a warning.

## ModelSpec

- **`source(midi, h)`** returns `{ratio[], db[]}`.
  - `ratio` is per partial and moves with the pitch.
  - `h` runs from 0 (p) to 1 (f).
  - It must be pure, with no time dependence.
  - Level is normalised by the engine, so the dB reference is free.
- **`resonator(f, h)`** gives dB at absolute Hz. The engine calls it at each partial's instantaneous frequency.
  - Bodies, bells, formants and the lattice cutoff all go here.
- **`phase: {rule, align(h)}`** sets the start phases:
  - `random`
  - `saw` (bowed)
  - `pulse` (brass)
  - `square` (clarinet)
- **`addons`** lists the default add-ons as `{id, weight?, params?}`.
- **`techniques[art]`** holds per-instrument overrides:
  - `{use, remove, scale, model}`
  - `model: () => otherSpec` swaps the whole model, for example bowed → plucked for `pizzicato`.
- **`mono`, `maxFreq`, and `ensemble: {players, detuneCents, spreadSec, width}`** (sections render in stereo).
- **`physical(n, io)`** renders the whole note (waveguide, modal…). It gets the add-ons' cents and gains through `io`,
  and physical settings in `n.addons`.
- **`piece`** names the kit piece a spec plays (drum kits), for add-ons with `pieces`.
- **`InstrumentModel.build(p)`** may return a function `midi → ModelSpec | null` for kits.
  - `null` means an unmapped note; the renderer warns.

## Add-ons: `AddOnDef`

Each add-on is created once per note from `create(n, params, rng, spec)`. It returns any of:

| Member | Stage | Combined as |
|---|---|---|
| `cents(t)` | 3, pitch | added |
| `db(t, k, fk, ratio)` | 4, spectrum | added per partial |
| `noise(t, f0)` | 5 | added; level is relative to the tone at about 0.25 rms (use `noiseAmp(db)`) |
| `gain(t)` | 6, amp | multiplied |

More rules:

- Noise follows the gain unless `noiseFollowsAmp: false` is set.
- `tail` is the number of seconds to render after key-up.
- **Weights** run from 0 to 1. They scale cents and dB linearly and gain as `gain^w`.
- **Slots** hold one add-on each.
  - A technique can replace the add-on in a slot.
  - A score add-on that clashes with a slot a technique chose is an error.
  - So is an unknown id, a wrong family, `excludes`, or `requires`.
- **Physical settings** (`physical: true`): the add-on is not a time function. Its weight, **0 included**, goes to the
  physical model in `NoteInfo.addons` (`id → weight`, track and note merged) and `create` is never called. A model
  without a physical voice plays the note as normal. Example: the drum add-ons in `src/model/addons/drums.ts`, read by
  `src/model/instruments/drums_phys.ts`.
- **Kit pieces:** `pieces: ["snare", …]` limits an add-on to specs whose `ModelSpec.piece` matches (drum kits set it
  per note). On a note for another piece, or on an instrument without pieces, it is an error. A track-level choice
  (`NoteContext.addonsFromTrack`) skips the other pieces, because a kit's pieces share one track.
- **Determinism:** use only the `rng` you are given. `Math.random` is forbidden.
- `cents` and `db` may be called with any `t` order. `gain` and `noise` are called once per block or sample, in order. Use `SmoothNoise` and `Phase`, which allow random access.

### Generic ids

| id | slot | effect |
|---|---|---|
| `attack` | envelope | time, curve, hiLag, lagTime, softer |
| `release` | release | time, hold, ring, hiFaster. `hold=1` ignores key-up (drums); `ring` sets the length |
| `decay` | decay | t60, t60b, mixDb, pitchExp, hiRate, hiRef, velHi |
| `vibrato` | vibrato | depth, rate, delay, fade, ampDb, jitter. The score's vibrato overrides it |
| `onset` | onset | amount, pivot, span, hold, fade, lowDb, velScale |
| `onset_pitch` | onset_pitch | cents, tau, spread, velScale |
| `fluctuation` | fluctuation | cents, ampDb, specDb, rate |
| `breath` / `bow` | noise | level, hz, follow (×f0), q, onsetDb, onsetTau, hiss, hissHz, pulse, velScale |
| `strike` | strike | level, hz, q, tau, click, velHz, pink. Has its own envelope |
| `beating` | beating | rate, depthDb, spread |
| `accent` | accent | db, tau, bright |
| `tremolo` | tremolo | rate, depth, stroke |
| `trill` | trill | semis, rate, slew |
| `flutter` | flutter | rate, depth, rough |
| `mute.straight`, `mute.harmon`, `mute.cup`, `mute.horn` (lip); `mute.string` (bowed, plucked) | mute | — |
| `sul_ponticello`, `harmonics` | timbre | — |
| `bow.flick`, `bow.lift` (violin, cello; physical settings) | bow.flick, bow.lift | — |

### Drum ids (physical settings, drum kit)

| id | slot | pieces | effect in the physical kit |
|---|---|---|---|
| `hat.open` | hat | hat (F#2, A#2) | plate rest gap −2 (closed) → +0.5 (open); without it F#2 closed, A#2 open |
| `snare.off` | strainer | snare, side_stick | wire press ×(1−w), tension ×(1−0.5w), wire T60 ×(1+w), wires lowered 4 mm·w⁶ |
| `snare.buzz` | stroke | snare | press stroke: hand force 3+9w N, grip damping, the stick bounces on the head |
| `drum.flam`, `drum.drag` | grace | snare, tom | one / two grace strokes by the other hand; main stroke 30 / 62 ms after the note start |
| `kick.mute` | muffle | kick | pillow: batter T60 ÷(1+14w), front head ÷(1+5w), batter hiExp +0.5w |

### Global techniques

Defined in `techniques.ts`:

| Technique | Global behaviour |
|---|---|
| staccato | short release, no vibrato |
| accent, marcato | `accent` |
| tremolo | `tremolo`, vibrato ×0.3 |
| choke | release time 0.07, hold 0 |
| trill | `trill` |
| flutter | `flutter` |
| sul_ponticello | `sul_ponticello` |
| harmonics | `harmonics` |
| pizzicato, col_legno | per instrument |

Percussive `tremolo` (instruments with `percussive: true`) is rendered by the renderer as a roll of repeated notes.

## Checking

```
npm run build
node dist/cli.js render score.json -o out/model/x.wav --style model
npm test
```

Before you finish, listen to `out/...` if you can. At minimum, check that the peak is below 0 dBFS, there are no clicks at note start or end, and the result is deterministic.
