# Oscilla studio

Tune the `model` instruments (`src/model`) by ear.

```sh
npm run build
npm run studio        # open http://127.0.0.1:5178
```

- **Pick a note.** Choose the instrument, pitch, velocity, length, technique, and optional score add-ons (e.g. `{"mute.cup":1}`).
- **Layers.** Each add-on the note uses appears as a checkbox. Untick one to hear the note without it. Tick **Base tone only** to hear only the base tone (source × resonator).
- **Parameters.** One slider per design parameter. The text under each slider says what raising it does. With auto-play on, every change re-renders the note and plays it.
- **Save.** This writes `out/studio/model/<name>.params.json` and shows a TS snippet. Paste the snippet into the instrument's `params` in `src/model/instruments/*.ts`.

The page uses the compiled engine in `dist/`. After you change code, run `npm run build` and restart the server. The preview is peak-normalized, and the real peak is shown next to the play button. No recordings are used.
