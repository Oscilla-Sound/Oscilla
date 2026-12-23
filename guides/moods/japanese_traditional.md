# japanese_traditional — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes. Read `basics.md`, then the `koto` guide: it holds the techniques and measured limits this guide relies on. Read the `shakuhachi`, `shamisen`, `taiko`, `tsuzumi` or `japanese_perc` guide too when you use that instrument.

## Purpose & feel
A shrine or garden, a tea room, an old town, falling snow or blossom, a quiet duel, a memory. Two directions sit under this name: **traditional** (solo koto or a small group, much space, no chords) and **new age with a Japanese colour** (koto over pads and voice, with chords). Choose one first.

**How it differs from its neighbours:** `korean_traditional` lives on a drum cycle and wide shaking of the long notes; here the pulse is looser, the notes are plainer and the silence does more. `calm_ambient` has no tune; here there is one, made of few notes.

## Settings
- **bpm** 50–72 in quarters for slow scenes, 80–100 for a lively one; new age 70–90 (general guidance).
- **Meter** 4/4 or 2/4. No swing.
- **Scale** on the koto's open strings (next section). In another key the koto has to press almost everything: transpose the piece instead.
- **Length** 8–24 bars as a scene, 16–32 as a loop.
- **Reverb** 0.25–0.35 traditional, 0.4–0.5 new age. **Style** `model`: the `koto.*` colours exist only there.

## Scales
| Scale | Steps (semitones) | On the koto | Colour |
|---|---|---|---|
| hirajoshi (平調子) | 2 1 4 1 4 | G A Bb D Eb, all open | sad, calm; the standard koto tuning |
| in / miyako-bushi (都節) | 1 4 2 1 4 | D Eb G A Bb, all open | darker, city music for koto and shamisen |
| yo (陽) | 2 3 2 2 3 | F G Bb C D, or D E G A B; two notes pressed | bright, folk song, no semitones |

- Hirajoshi and in are **the same five notes** here; only the home note differs. End on G for the first, on D for the second.
- The semitone pairs (Eb–D, Bb–A) make the colour. Let the upper note fall to the lower one at the end of a phrase.
- One scale per section. Moving from yo to in (B → Bb, E → Eb) darkens a scene without a new key.
- Stay with the five notes in the melody. C and F are passing notes; F# as a leading tone to G sounds Western.

## Space (ma)
Ma (間) is the silence between phrases, heard as part of the music. In practice:
- After a phrase leave 1–2 s with nothing new. A koto note is 20 dB down after about 0.6 s, so a real silence needs a rest of two beats or more at 60 bpm.
- Before an important note, wait a little longer than expected (a rest, or `tempo_changes`).
- Fill a gap only when it means something. Don't use a pad in the traditional version: it paints over every silence.

## Palette & roles
- **Koto**: melody and bass in one; low D3 or G3 on strong beats.
- **Flute**: the second voice, long notes, `"vibrato": "none"` or late vibrato. It cannot bend: the flute model rounds bends to semitones.
- **Cello or contrabass**: a drone on D or G, `volume` about 0.4, no moving bass line.
- **Large drum**: soft single odaiko strokes (`taiko`, `D1` or `C1`) at the start of a section; not a drum kit.
- **Bell**: one stroke of the rin (`japanese_perc`, `C3`) at an opening or an ending.
- **Shakuhachi**: the native second voice in place of the flute; it bends, so it can sigh and slide (`shaku.nayashi`, `shaku.meri`).
- **Shamisen**: short, rhythmic lines for city, stage and lively scenes; rarely more than one melody instrument beside it.
- **Drums**: `taiko` for festival and battle; one soft odaiko stroke for depth. `tsuzumi` for stage tension, one or two strokes a bar. `japanese_perc`: hyoshigi for a scene change, rin for stillness, atarigane for a festival.
- The classical trio (sankyoku) is koto, shamisen and shakuhachi. Its usual idea, one melody played by everybody with small differences, works for koto and flute too: same notes, the flute holds what the koto plucks (general guidance).

## Density targets
From `check_score` on the examples below; targets, not rules.
- **Traditional:** 1–3 tracks, average active 0.8 (opening) to 2.4, max busy 1, the ensemble silent about 10 % (the solo in the koto guide: 20 %).
- **New age:** 4 tracks, average active 2.9–3.5, max busy 1; no silence until the end.
- **Koto melody** 2–4 notes a bar in slow music; more only near the end.

## Form
- **Jo-ha-kyu (序破急)**: begin slowly, speed up, end swiftly. For a short cue: jo = koto alone, single events; ha = the second instrument enters, steady movement; kyu = shorter notes and rising level, then a sudden stop and one last low octave.
- **Dan (段)**: old solo koto pieces (danmono) are rows of sections of equal length; in *Rokudan no shirabe* each section starts slowly and gets faster. For games: vary one 8-bar section two or three times, each a little busier.
- **Tempo** may breathe: `tempo_changes` with `ramp` from 60 to 72 over the ha, back to 54 for the end.
- **Loop**: leave the last bar nearly empty; the silence hides the seam.

## Melody & harmony tips
- No chord progression in the traditional version: melody, octave, drone.
- Steps inside the scale, then one leap of a 4th, 5th or octave; long notes on G, D or A.
- One left-hand colour per bar at most: `koto.tsukiiro` 0.5 on a long note, `koto.hikiiro` at a phrase end, early `pitch_bend` for ato-oshi (koto guide).
- Repeat a note (`koto.sukui` on the second) rather than holding it.

## New age with a Japanese colour
Koto over soft synthesizers and wordless voice: a wide, warm landscape, with the scale giving the place.
- **Key:** G minor / Bb major, chords such as `Gm(add9) – Ebmaj7 – Bb – F(add9)`, one per bar or slower. The koto keeps to its five notes over all of them; over F use D, G and A, and leave Bb and Eb out.
- **Bed:** one `pad_strings` *or* `choir`, `volume` about 0.45, chords in C4–Bb4. Bass long and soft (`contrabass`, `bass_synth`).
- **Tune:** the koto first, two bars at a time, with colours on the long notes. Then it steps back to a soft eighth-note figure and `voice` (open `"a"`, long notes) or `flute` takes over.
- **Pulse:** none, or a slow, soft low drum. No backbeat in quiet scenes.
- **Effects:** `reverb` 0.4–0.5. Too much makes the plucks disappear: lower it before you turn the koto up.
- Write your own tune. Take the general sound of the style, never the melody or arrangement of a known piece.

## Avoid
- Glissandos everywhere, or a gong at every phrase: a postcard, not a scene.
- Major or minor triads strummed on the koto on every beat.
- Filling every bar; drum-kit backbeats in the traditional version.
- Koto parts in keys with sharps.
- Mixing in Korean habits (12/8 drum cycles, `gayageum` with wide shaking) unless the scene asks for both.

## When the rules change
- **Festival or battle:** faster (110–140 bpm), yo scale, low drums on the beat, koto in short repeated figures at velocity 0.7–0.9. Follow `battle.md` for density.
- **Horror:** in scale, only D–Eb and A–Bb, very long silences, hiki-iro on single notes, `tremolo` pp.
- **Chiptune:** `chip` has no colours and its koto notes end after 0.6 s; use the scale, short notes and `pitch_bend`.
- **Song with chords:** allow C and F freely, and give the held harmony to the pad.

## Sources
- Wikipedia, In scale (D Eb G A Bb; same pitches as miyako-bushi; koto and shamisen): https://en.wikipedia.org/wiki/In_scale
- Wikipedia, Hirajōshi scale (from shamisen music, adapted to the koto by Yatsuhashi Kengyō): https://en.wikipedia.org/wiki/Hiraj%C5%8Dshi_scale . Authors list different starting notes; we use C D Eb G Ab moved to G.
- Wikipedia, Yo scale (2 3 2 2 3; folk songs, gagaku): https://en.wikipedia.org/wiki/Yo_scale
- Wikipedia, Jo-ha-kyū: https://en.wikipedia.org/wiki/Jo-ha-ky%C5%AB
- Wikipedia, Rokudan no shirabe (six dan, 52 beats each, the first 56; each speeds up): https://en.wikipedia.org/wiki/Rokudan_no_shirabe
- Stanford SPICE, Koto Music (danmono, dan of equal length, counted there as 104 beats): https://spice.fsi.stanford.edu/docs/124
- Japanese Wiki Corpus, Sokyoku (hirajoshi as the standard tuning, sankyoku): https://www.japanesewiki.com/culture/Sokyoku%20(koto%20music).html
- NewMusicBox, Elements of Japanese Music (ma as heard silence; pitch and tone colour): https://newmusicusa.org/nmbx/elements-of-japanese-music/
- bpm, reverb, volumes, the stand-ins, the short jo-ha-kyu plan and the new-age part are general guidance.

## Example 1: traditional (10 bars, 4/4, 63 bpm, koto + flute + cello)
Bars 1–4 jo (koto alone, a long silence after bar 4's last note), 5–8 ha (the flute answers over a drone), 9–10 kyu and a low octave that rings out. `check_score` (4-bar sections): average active 0.8 / 2.4 / 1.7, max busy 1, ensemble silent 10.7 %, no clashes. Render: no warnings, 0 clipped, limiter 0 dB.

```json
{
 "title": "Japanese traditional (guide example)",
 "bpm": 63,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.32,
 "length_beats": 42,
 "tracks": [
  {"name": "koto", "instrument": "koto", "volume": 0.9, "notes": [
   {"bar":1, "pitch":["D3", "D4"], "start_beat":0, "duration_beats":3, "velocity":0.7, "//":"jo: single events with air between them"},
   {"bar":1, "pitch":"A4", "start_beat":3, "duration_beats":1, "velocity":0.6},
   {"bar":2, "pitch":"Bb4", "start_beat":4, "duration_beats":2.5, "velocity":0.75, "addons":{"koto.hikiiro":1}},
   {"bar":3, "pitch":"A4", "start_beat":8, "duration_beats":0.5, "velocity":0.65},
   {"bar":3, "pitch":"A4", "start_beat":8.5, "duration_beats":0.5, "velocity":0.55, "addons":{"koto.sukui":1}},
   {"bar":3, "pitch":"G4", "start_beat":9, "duration_beats":1, "velocity":0.65},
   {"bar":3, "pitch":"Eb4", "start_beat":10, "duration_beats":1, "velocity":0.65},
   {"bar":4, "pitch":"D4", "start_beat":12, "duration_beats":3, "velocity":0.75, "vibrato":{"depth_cents":45, "rate_hz":5, "delay_sec":0.05}},
   {"bar":5, "pitch":["G3", "G4"], "start_beat":16, "duration_beats":1.5, "velocity":0.65, "//":"ha: the koto keeps moving under the flute"},
   {"bar":5, "pitch":"D4", "start_beat":18, "duration_beats":1, "velocity":0.5},
   {"bar":5, "pitch":"G4", "start_beat":19, "duration_beats":1, "velocity":0.5},
   {"bar":6, "pitch":["D3", "D4"], "start_beat":20, "duration_beats":1.5, "velocity":0.65},
   {"bar":6, "pitch":"A4", "start_beat":22, "duration_beats":1, "velocity":0.5},
   {"bar":6, "pitch":"Bb4", "start_beat":23, "duration_beats":1, "velocity":0.55},
   {"bar":7, "pitch":"A4", "start_beat":24, "duration_beats":2, "velocity":0.65, "addons":{"koto.tsukiiro":0.5}},
   {"bar":7, "pitch":"G4", "start_beat":26, "duration_beats":1, "velocity":0.5},
   {"bar":7, "pitch":"Eb4", "start_beat":27, "duration_beats":1, "velocity":0.5},
   {"bar":8, "pitch":"D4", "start_beat":28, "duration_beats":2, "velocity":0.65},
   {"bar":9, "pitch":"D4", "start_beat":32, "duration_beats":0.5, "velocity":0.6, "//":"kyu: eighths, getting louder"},
   {"bar":9, "pitch":"Eb4", "start_beat":32.5, "duration_beats":0.5, "velocity":0.6},
   {"bar":9, "pitch":"G4", "start_beat":33, "duration_beats":0.5, "velocity":0.65},
   {"bar":9, "pitch":"A4", "start_beat":33.5, "duration_beats":0.5, "velocity":0.65},
   {"bar":9, "pitch":"Bb4", "start_beat":34, "duration_beats":0.5, "velocity":0.7},
   {"bar":9, "pitch":"A4", "start_beat":34.5, "duration_beats":0.5, "velocity":0.65},
   {"bar":9, "pitch":"Bb4", "start_beat":35, "duration_beats":0.5, "velocity":0.7},
   {"bar":9, "pitch":"D5", "start_beat":35.5, "duration_beats":0.5, "velocity":0.85},
   {"bar":10, "pitch":"Eb5", "start_beat":36, "duration_beats":1, "velocity":0.8},
   {"bar":10, "pitch":"D5", "start_beat":37, "duration_beats":1.5, "velocity":0.8},
   {"bar":10, "pitch":["D3", "D4"], "start_beat":39, "duration_beats":3, "velocity":0.6, "//":"slows down and rings out"}
  ]},
  {"name": "flute", "instrument": "flute", "volume": 0.65, "notes": [
   {"bar":5, "pitch":"A4", "start_beat":16.5, "duration_beats":2.5, "velocity":0.6, "vibrato":"none"},
   {"bar":5, "pitch":"Bb4", "start_beat":19, "duration_beats":0.75, "velocity":0.6},
   {"bar":6, "pitch":"A4", "start_beat":20.5, "duration_beats":2.25, "velocity":0.6},
   {"bar":7, "pitch":"D5", "start_beat":24.5, "duration_beats":2, "velocity":0.7},
   {"bar":7, "pitch":"Eb5", "start_beat":26.5, "duration_beats":1, "velocity":0.65},
   {"bar":7, "pitch":"D5", "start_beat":27.5, "duration_beats":3, "velocity":0.65, "//":"one breath, then silence before the kyu"},
   {"bar":10, "pitch":"D5", "start_beat":37, "duration_beats":2.25, "velocity":0.7}
  ]},
  {"name": "cello", "instrument": "cello", "volume": 0.4, "notes": [
   {"bar":5, "pitch":"D3", "start_beat":16, "duration_beats":7.5, "velocity":0.45, "vibrato":"none", "//":"drone; one or two notes, no chords"},
   {"bar":7, "pitch":"G2", "start_beat":24, "duration_beats":3.5, "velocity":0.45, "vibrato":"none"},
   {"bar":8, "pitch":"D3", "start_beat":28, "duration_beats":3, "velocity":0.45, "vibrato":"none"},
   {"bar":10, "pitch":"D3", "start_beat":36, "duration_beats":5, "velocity":0.45, "vibrato":"none"}
  ]}
 ]
}
```

## Example 2: new age with a Japanese colour (8 bars, 4/4, 80 bpm)
Bars 1–4 the koto has the tune over pad and bass; in bars 5–8 it accompanies and the voice sings. `check_score`: average active 2.9 / 3.5, max busy 1; it lists four short semitone rubs (A against Bb, D against Eb): the 9ths and 7ths of the chords, meant. Render: no warnings, 0 clipped, limiter 0 dB.

```json
{
 "title": "New age with a Japanese colour (guide example)",
 "bpm": 80,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.45,
 "length_beats": 34,
 "tracks": [
  {"name": "pad", "instrument": "pad_strings", "volume": 0.45, "notes": [
   {"bar":1, "pitch":["D4", "G4", "A4"], "start_beat":0, "duration_beats":4, "velocity":0.5, "//":"Gm(add9) - Ebmaj7 - Bb - F(add9)"},
   {"bar":2, "pitch":["D4", "G4", "Bb4"], "start_beat":4, "duration_beats":4, "velocity":0.5},
   {"bar":3, "pitch":["D4", "F4", "Bb4"], "start_beat":8, "duration_beats":4, "velocity":0.5},
   {"bar":4, "pitch":["C4", "G4", "A4"], "start_beat":12, "duration_beats":4, "velocity":0.5},
   {"bar":5, "pitch":["D4", "G4", "A4"], "start_beat":16, "duration_beats":4, "velocity":0.5},
   {"bar":6, "pitch":["D4", "G4", "Bb4"], "start_beat":20, "duration_beats":4, "velocity":0.5},
   {"bar":7, "pitch":["D4", "F4", "Bb4"], "start_beat":24, "duration_beats":4, "velocity":0.5},
   {"bar":8, "pitch":["C4", "G4", "A4"], "start_beat":28, "duration_beats":4, "velocity":0.5}
  ]},
  {"name": "bass", "instrument": "contrabass", "volume": 0.45, "notes": [
   {"bar":1, "pitch":"G2", "start_beat":0, "duration_beats":3.75, "velocity":0.5},
   {"bar":2, "pitch":"Eb3", "start_beat":4, "duration_beats":3.75, "velocity":0.5},
   {"bar":3, "pitch":"Bb2", "start_beat":8, "duration_beats":3.75, "velocity":0.5},
   {"bar":4, "pitch":"F2", "start_beat":12, "duration_beats":3.75, "velocity":0.5},
   {"bar":5, "pitch":"G2", "start_beat":16, "duration_beats":3.75, "velocity":0.5},
   {"bar":6, "pitch":"Eb3", "start_beat":20, "duration_beats":3.75, "velocity":0.5},
   {"bar":7, "pitch":"Bb2", "start_beat":24, "duration_beats":3.75, "velocity":0.5},
   {"bar":8, "pitch":"F2", "start_beat":28, "duration_beats":3.75, "velocity":0.5}
  ]},
  {"name": "koto", "instrument": "koto", "volume": 0.85, "notes": [
   {"bar":1, "pitch":"D5", "start_beat":0, "duration_beats":1, "velocity":0.8, "//":"bars 1-4: the koto has the tune"},
   {"bar":1, "pitch":"Bb4", "start_beat":1, "duration_beats":0.5, "velocity":0.65},
   {"bar":1, "pitch":"A4", "start_beat":1.5, "duration_beats":0.5, "velocity":0.65},
   {"bar":1, "pitch":"G4", "start_beat":2, "duration_beats":2, "velocity":0.7},
   {"bar":2, "pitch":"G4", "start_beat":4, "duration_beats":0.5, "velocity":0.6},
   {"bar":2, "pitch":"A4", "start_beat":4.5, "duration_beats":0.5, "velocity":0.65},
   {"bar":2, "pitch":"Bb4", "start_beat":5, "duration_beats":3, "velocity":0.75, "addons":{"koto.tsukiiro":0.5}},
   {"bar":3, "pitch":"D5", "start_beat":8, "duration_beats":1, "velocity":0.8},
   {"bar":3, "pitch":"Bb4", "start_beat":9, "duration_beats":1, "velocity":0.7},
   {"bar":3, "pitch":"G4", "start_beat":10, "duration_beats":2, "velocity":0.7},
   {"bar":4, "pitch":"G4", "start_beat":12, "duration_beats":3, "velocity":0.7, "pitch_bend":[{"t":0, "cents":0},{"t":0.05, "cents":0},{"t":0.15, "cents":200},{"t":1, "cents":200}]},
   {"bar":5, "pitch":"G3", "start_beat":16, "duration_beats":0.5, "velocity":0.55, "//":"bars 5-8: it steps back to a soft figure"},
   {"bar":5, "pitch":"D4", "start_beat":16.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":5, "pitch":"G4", "start_beat":17, "duration_beats":0.5, "velocity":0.45},
   {"bar":5, "pitch":"A4", "start_beat":17.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":5, "pitch":"Bb4", "start_beat":18, "duration_beats":0.5, "velocity":0.45},
   {"bar":5, "pitch":"A4", "start_beat":18.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":6, "pitch":"Eb4", "start_beat":20, "duration_beats":0.5, "velocity":0.55},
   {"bar":6, "pitch":"G4", "start_beat":20.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":6, "pitch":"Bb4", "start_beat":21, "duration_beats":0.5, "velocity":0.45},
   {"bar":6, "pitch":"D5", "start_beat":21.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":6, "pitch":"Bb4", "start_beat":22, "duration_beats":0.5, "velocity":0.45},
   {"bar":6, "pitch":"G4", "start_beat":22.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":7, "pitch":"D4", "start_beat":24, "duration_beats":0.5, "velocity":0.55},
   {"bar":7, "pitch":"Bb3", "start_beat":24.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":7, "pitch":"D4", "start_beat":25, "duration_beats":0.5, "velocity":0.45},
   {"bar":7, "pitch":"G4", "start_beat":25.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":7, "pitch":"Bb4", "start_beat":26, "duration_beats":0.5, "velocity":0.45},
   {"bar":7, "pitch":"G4", "start_beat":26.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":8, "pitch":"A3", "start_beat":28, "duration_beats":0.5, "velocity":0.55},
   {"bar":8, "pitch":"D4", "start_beat":28.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":8, "pitch":"G4", "start_beat":29, "duration_beats":0.5, "velocity":0.45},
   {"bar":8, "pitch":"A4", "start_beat":29.5, "duration_beats":0.5, "velocity":0.45},
   {"bar":8, "pitch":"G4", "start_beat":30, "duration_beats":0.5, "velocity":0.45},
   {"bar":8, "pitch":"D4", "start_beat":30.5, "duration_beats":0.5, "velocity":0.45}
  ]},
  {"name": "voice", "instrument": "voice", "voice": "breathy_female", "volume": 0.55, "notes": [
   {"bar":5, "pitch":"D4", "start_beat":16.5, "duration_beats":1.5, "velocity":0.5, "syllable":"a", "//":"open vowel, no words"},
   {"bar":5, "pitch":"G4", "start_beat":18, "duration_beats":1.75, "velocity":0.55, "syllable":"a", "articulation":"legato"},
   {"bar":6, "pitch":"Bb4", "start_beat":20.5, "duration_beats":3, "velocity":0.6, "syllable":"a"},
   {"bar":7, "pitch":"G4", "start_beat":24.5, "duration_beats":1.5, "velocity":0.6, "syllable":"a"},
   {"bar":7, "pitch":"Bb4", "start_beat":26, "duration_beats":1.5, "velocity":0.6, "syllable":"a", "articulation":"legato"},
   {"bar":8, "pitch":"A4", "start_beat":28.5, "duration_beats":3, "velocity":0.5, "syllable":"a"}
  ]}
 ]
}
```
