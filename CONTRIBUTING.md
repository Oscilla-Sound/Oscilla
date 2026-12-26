# Contributing

Thanks for helping. The project grows in three ways: new **instruments**,
new **`model` instruments** (physical models built from design values) and new **styles**. Each has
a recipe below.

## Ground rules

- **No runtime dependencies, no audio files.** Everything is computed from
  math and small numeric tables. Runtime dependencies stay limited to the
  MCP SDK and zod.
- **Deterministic.** Take randomness from `ctx.rng` only (see
  `subRng` in `voices/common.ts`), never from `Math.random`. The same score
  must give the same bytes on every run.
- **No recordings as data.** `model` values are design values from acoustics
  or cited literature, never numbers measured from recordings. Name the
  sources in the file header. Other synths can be studied for ideas, but don't
  copy their code.
- **Show the numbers.** A pull request that changes a sound states what was
  measured on the synthesized output, in dB, seconds or cents.
- `npm test` must pass. It builds the project and renders and checks the
  showcase score (`examples/model_showcase.json`).

## Where things live

```
src/engine/types.ts           NoteContext, InstrumentDef, STYLES
src/engine/instruments/       one file per instrument + index.ts (the registry)
src/engine/voices/            sound engines shared by instruments
src/model/                    the "model" style: add-on engine and physical models
```

## Recipe: add an instrument

1. Create `src/engine/instruments/<name>.ts`. Use snake_case; the file name
   is the instrument name.

   ```ts
   import type { InstrumentDef, NoteContext, Rendered } from "../types.js";
   import { chip } from "../voices/chip.js";
   import { karplusStrong } from "../voices/retro.js";

   function lute(ctx: NoteContext): Rendered {
     return karplusStrong(ctx, { t60: 1.2, brightness: 1800, maxLen: 2, ringAfterOff: 0.4 });
   }

   export default {
     name: "lute",                 // must equal the file / registry key
     family: "orchestral",
     percussive: true,             // plucked: "tremolo" becomes repeated strokes
     description: "Renaissance lute. What it sounds like and what to use it for.",
     role: ["melody", "harmony"],
     range: ["E2", "E5"],
     gain: 0.6,                    // balances this instrument against the others
     styles: {
       retro: lute,                // required: also the fallback for missing styles
       chip: chip({ wave: "pulse25", a: 0, d: 0.3, s: 0, r: 0.05, ring: true }),
     },
   } satisfies InstrumentDef;
   ```

   A voice renders ONE note into a fresh buffer: mono `Float32Array`, or
   `[left, right]` for wide instruments. Every voice needs an envelope and
   some filtering, so no raw waveform reaches the mix.
   Its sound may depend only on the `ctx` it gets, never on notes rendered
   before it: notes are rendered in any order, on several threads, and kept
   in a cache (`src/engine/parallel.ts`).

2. Register it in `src/engine/instruments/index.ts`: one `import` line, and
   one key in `INSTRUMENTS`. The order there is the listing order.

3. Add its General MIDI program to `GM_PROGRAM` in `src/engine/midi.ts`, and
   its score part name to `PART_NAMES` in `src/engine/notation.ts`.
   `npm test` fails until both are present.

   If it rings on after release (struck or plucked), add it to `DECAYING` in
   `notation.ts`. If it reads best on two staves, add it to `GRAND`.

4. Document it in the instrument tables of `README.md` and `SKILL.md`.
   SKILL.md is what agents read.

5. Check your work:

   ```sh
   npm test
   ```

   Then render a few notes across its whole range and listen
   (`node dist/cli.js render <score.json> -o <out.wav>`).

## Recipe: tune or add a `model` instrument

The `model` style (`src/model`) uses **design values only**. They come from acoustic principles and tuning by ear. No numbers measured from recordings go in, CC0 included. You may listen to recordings side by side, but don't copy numbers from them.

1. Read [docs/MODEL_INTERFACE.md](docs/MODEL_INTERFACE.md). It covers the source, resonator, phase rule, add-ons, slots and techniques.
2. Add the instrument to `src/model/instruments/<group>.ts`.
   - Give it a few meaningful `params`, and a `meta` entry for each one that says what raising it does.
   - Start the file with a header: `Design values; sources: …` (mark weak evidence "(estimate)" or "(to be verified)").
3. Tune it by ear on the studio page `/model` (`npm run studio`). Paste the saved parameters back into the file.
4. Run `npm test`. It renders every model with every articulation and checks the add-on validation errors.

## Recipe: add a style

1. Append the name to `STYLES` in `src/engine/types.ts`. The score schema,
   the MCP tool and the CLI pick it up from there.

2. Give instruments a renderer under `styles.<new style>`. A shared engine
   belongs in `voices/`; `voices/chip.ts` shows how one engine can serve
   every instrument through small presets.

   Instruments without the new style fall back to `retro`, with a warning in
   the render result. Loudness is matched to `retro` automatically.

3. Describe the style in the "Sound styles" sections of `README.md` and `SKILL.md`.

4. `npm test` renders every instrument in the new style.

## Refactoring without changing the sound

```sh
npm run build && node scripts/fingerprint.mjs > /tmp/before.json
# ...change code...
npm run build && node scripts/fingerprint.mjs > /tmp/after.json && diff /tmp/before.json /tmp/after.json
```

An empty diff means every example song, instrument × style and SFX preset is
byte-identical.

## Licence

By contributing, you agree that your contribution is licensed under the
[Apache License 2.0](LICENSE).
