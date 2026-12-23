# korean_traditional — writing for this mood

General guidance for Oscilla; copy the ideas, not the notes. Read `basics.md`, then the `gayageum`, `geomungo`, `janggu` and `taepyeongso` guides: they hold the techniques and measured limits this guide relies on.

## Purpose & feel
Korean traditional (gugak) colour: a palace or temple scene, a historical village, a shaman, a festival, a duel in a hanok courtyard. Three different worlds sit under this name: **sanjo** (a solo melody instrument with janggu, slow to fast), **jeongak** (calm court and literati music) and **fusion** (Korean instruments over a band or orchestra). Choose one first. Sanjo and jeongak excerpts are usually not loops; fusion BGM usually is.

## Settings
- **Meter = the jangdan.** Pick the cycle and write one cycle per bar (janggu guide). Sourced notation: jinyang 6 beats of 3 per gak (18/8), the slowest; jungmori 12 beats of 2 (12/4); jungjungmori and jajinmori 4 beats of 3 (12/8); hwimori a very fast 4-beat cycle of 2-part beats; gutgeori 12/8; semachi 9/8 (Encyclopedia of Korean Culture, 장단).
- **bpm** counts eighths in 12/8 and 9/8. Starting points (general guidance, not sourced): gutgeori 180–220, jajinmori 200–260, jinyang and jeongak far slower, around 60–100 in eighths. Choose from the jangdan first, the scene second (janggu guide).
- **Scale** (simplified): the gayageum open strings D E G A B (plus A2, D3 below) form a pentatonic set; stay on it and treat pressed notes as colour. On the geomungo, the open strings are Bb2 and Eb3, so a geomungo part wants a key built on them.
- **Length** a sanjo-style excerpt 6–16 cycles; a fusion loop 16–32 bars.
- **Style** `model`: the nonghyeon, knock and reed models exist only there; `retro`/`chip` ignore the `korean.*` and `geomungo.*` add-ons.

## Palette & roles
- **Melody**: gayageum (bright, singing), geomungo (dark, percussive), taepyeongso (piercing outdoor shawm, loudest track in any mix). Oscilla has no daegeum, piri or haegeum: `flute` or `oboe` can stand in for a wind line in fusion (general guidance; they cannot bend like the originals).
- **Janggu**: always present in sanjo (Encyclopedia of Korean Culture, 산조); it marks the cycle, the strongest stroke at its start.
- **Bass / low line**: low open strings (gayageum A2/D3, geomungo Bb2/Eb3) on the first beat of a cycle, once every bar or two; in fusion, contrabass or bass_synth.
- **Busy layer**: in traditional styles the janggu, plus at most one melody's fast passage. In fusion a short gayageum or geomungo ostinato is fine (instrument guides).
- **Long vs short**: nonghyeon needs time: no sway under 0.45 s (gayageum) or 0.5 s (geomungo), full depth from ~0.8 s; taepyeongso vibrato starts ~0.6 s in. Give shaped notes a dotted quarter or more at these tempos; short notes are the movement between them.

## Density targets
From measurement (`check_score`): a gayageum/geomungo/taepyeongso/janggu trio at 132 bpm 12/8 averaged 2.5–3.3 active tracks, 3–4 busy (per bar; a 12/8 bar there lasts 5.5 s, so none of them is fast), 3.4 % silent; a fusion festival track with drum kit and synths averaged 3.1–6.5 active, up to 7 busy; the sanjo-style example below 1.4–1.5 active, 2 busy, 1.0 % silent.
- **Sanjo:** 2 tracks (one melody + janggu); the melody sounds most of the time.
- **Jeongak / ensemble:** 2–4 tracks; melodies in heterophony (the same line, ornamented differently) rather than chords.
- **Fusion:** up to ~6 active; keep busy ≤ 4 unless it is a dance groove (basics.md exception).
- **Silence:** 1–5 % in sanjo and jeongak: a breath at the end of a phrase, not mid-cycle.

## Form
- **Sanjo:** cycles go from slow to fast (Encyclopedia of Korean Culture, 산조): e.g. jinyang → jungmori → jungjungmori → jajinmori → hwimori. In a short cue, take one or two of these; each section stays in its jangdan, and its first cycles state the basic rhythm before the melody gets busier (same source). Inside one jangdan: long notes first, more movement in the middle, one fast run near the end, a cadence on the tonic with a low string.
- **Jeongak:** slow and even; no climax curve, the interest is in nonghyeon and ornaments.
- **Fusion:** the usual A–B loop; the Korean instrument takes the hook, the band supports.

## Harmony, rhythm & melody tips
- No chord progression: a modal melody over a drone or open-string bass (general guidance). The sanjo source places the art in moving smoothly from one mode to another.
- Hemiola and syncopation (3 turning into 2) belong to the fast sections, jajinmori and hwimori (same source).
- One ornament per bar: chuseong (rise), toeseong (fall), a flick, jeonseong (tremble) — the techniques and JSON are in the gayageum guide.

## Notes, accidentals and meter
Write pitches as elsewhere (`"D4"`, `"F#4"`, `"Bb3"`). The gayageum is tuned A2 D3 E3 G3 A3 B3 D4 E4 G4 A4 B4 D5 (SKILL.md); every other pitch is a pressed note.
- **Reading the encyclopedia's letters**: its sanjo article writes the tones "for convenience" with relative Western letters (당 G, 동 A, 징 c, 땅 d, 지 e, 찡 g, 칭 a). Matched to Oscilla's tuning by the interval pattern of the open strings, they sit a 5th higher: 당 = D, 동 = E, 징 = G, 땅 = A, 지 = B, 찡 = D, 칭 = E (our reading; check by ear).
- **Ujo (우조)**, firm and bright: `E F# A B D`. Centre tone A (땅); the F# (동, pressed) slides down from G (`pitch_bend` from +100 cents to 0, or toeseong); E (동) gets wide nonghyeon and the cadence rises a 4th E → A.
- **Pyeongjo (평조)**, plain and calm: `G A C D E`. The C is the B string pressed up a semitone (B3 → C4) and is the tone that marks the mode; the phrase ends on D (찡) with light nonghyeon (`korean.nonghyeon` ≈ 0.2), and in sanjo it usually leads on into gyemyeonjo.
- **Gyemyeonjo (계면조)**, sad and yearning, the most common mode in sanjo: in its pure form (jin-gyemyeon) only `D G A`. Centre tone G (징); D (당) takes wide nonghyeon and the cadence rises a 4th D → G. The A (땅) is unstable: always bent down onto it from a semitone or whole tone above (write `"A4"` with `pitch_bend` from +100 or +200 cents to 0: toeseong), or reached after a wide, violent nonghyeon above it. A minor 2nd is named as gyemyeonjo's mark in pansori too (encyclopedia, 계면조); here it is Bb → A.
- The example below stays on the open strings and cadences on D: a simplified pentatonic, not one of these three modes.
- **Accidentals**: in gugak there are no "sharps and flats" as chord colour: the non-open pitches are pressed notes or bends (C, F#, Bb above), each tied to a mode. Don't add leading tones (C# to D, F# to G) or Western chromatic passing notes.
- **Which tones bend**: the long tones of a mode's cadence (E in ujo, D in gyemyeonjo) carry the widest nonghyeon; pressed tones (F#, C) and the gyemyeonjo A are approached by a bend or slide; short passing notes stay plain (nonghyeon needs ≥ 0.45–0.8 s, gayageum guide).
- **Melody**: mostly steps between the mode's tones and leaps of a 4th (the cadence leap); range about D4–D5 for the core, low A2/D3 as punctuation. One mode per section; change mode between sections, not inside a phrase (sanjo moves between modes as its art, source).
- **Jangdan in Oscilla** (one cycle per bar, notation from the encyclopedia's 장단 article): jungjungmori, jajinmori, gutgeori `"12/8"` (`bpm` in eighths, beats at `0 3 6 9`); semachi `"9/8"` (`0 3 6`); jungmori `"12/4"` (`bpm` in quarters, 12 beats of 2 eighths); jinyang 18/8 (6 beats of 3; `"18/8"`, `bpm` in eighths, very slow); hwimori a fast 4-beat cycle of 2 (`"4/4"`). `length_beats` = cycles × numerator.
- **Rhythm inside a cycle**: the weight is on the cycle's first stroke (janggu guide), not on 2 and 4. Long-short (2 + 1 eighths) is the basic division in the 3-part jangdan; in jajinmori and hwimori a 3-vs-2 regrouping (hemiola) is idiomatic (산조 source). No swing setting is needed: the 3-part beat already is the lilt.

## Avoid
- A Western backbeat in traditional styles: the weight is on the first stroke of the cycle (janggu guide).
- Deong on every beat; changing the jangdan every bar.
- Wide or constant nonghyeon in jeongak; flat, unbent long notes in sanjo.
- Taepyeongso at default volume over a gayageum (start around `"volume": 0.4`); two melodies in D5–A5 at once.
- Western triads on every bar under a gugak melody.

## When the rules change
- **Sanjo** (folk): wide, varied nonghyeon, pressed notes and bends, speed rising cycle by cycle; deepest expression on long notes.
- **Jeongak** (court/literati: e.g. *Yeongsan hoesang*, gagok): slow (the jangdan source lists very slow cycles like sangyeongsan and the 16-beat gagok cycle), mostly open strings, `korean.nonghyeon` 0.15–0.3; on the geomungo the shake only on the last beat of a long note (gayageum and geomungo guides). Janggu soft (`C#2`, low velocity).
- **Fusion / game BGM**: 4/4 or 12/8 groove, janggu kung doubling the kick and deok the backbeat with the kit softened (janggu guide), gayageum ostinato, taepyeongso hook at `volume` 0.3–0.4. Departs from basics.md like any dance groove: steady bed, no stops.
- **Processional / festival**: taepyeongso over janggu (daechwita and farmers' bands, taepyeongso guide); short calls with breaths every 1–2 bars.

## Sources
- Encyclopedia of Korean Culture, 산조: https://encykorea.aks.ac.kr/Article/E0026332 (3–6 jangdan from slow to fast, janggu always accompanies, mode changes, hemiola in the fast cycles).
- Encyclopedia of Korean Culture, 장단: https://encykorea.aks.ac.kr/Article/E0048356 (beats, subdivision and notation per cycle; very slow jeongak cycles).
- Encyclopedia of Korean Culture, 진양장단: https://encykorea.aks.ac.kr/Article/E0054786 (6 beats, 4+2, slowest in pansori and sanjo).
- Encyclopedia of Korean Culture, 정악: https://encykorea.aks.ac.kr/Article/E0050523 (court and upper-class music; gagok, Yeongsan hoesang, Yeominrak).
- Jeongak vs sanjo nonghyeon and the geomungo last-beat shake: the gayageum and geomungo guides (citing the encyclopedia's 가야금, 거문고 and 농현 articles).
- Stroke orders are the janggu guide's simplified readings. bpm values and fusion advice are general guidance.
- Encyclopedia of Korean Culture, 가야금산조: https://encykorea.aks.ac.kr/Article/E0000266 (tones of ujo, pyeongjo and gyemyeonjo in relative letters, centre tones, cadences rising a 4th, the pressed f in pyeongjo, the bent 땅 in jin-gyemyeon).
- Encyclopedia of Korean Culture, 계면조: https://encykorea.aks.ac.kr/Article/E0003110 (sad, yearning mode; the minor 2nd as its mark in pansori).
- The letter-to-string mapping (encyclopedia letters a 5th up = Oscilla pitches), bend amounts in cents, the jangdan → `time_signature` mapping, the long-short beat division, one mode per section and the no-leading-tone rule: our reading / general guidance (simplified).

## Example (8 cycles, jajinmori-style 12/8, 216 bpm in eighths, sanjo-style gayageum + janggu)
Long notes with nonghyeon in cycles 1–2, more movement in 3–6, one run in cycle 7, cadence on D; janggu plays a simplified jajinmori cycle (deong / kung / kung-deok-kung) with fills in the peak cycle. `check_score` (`section_bars: 4`): 2 tracks; average active 1.4 / 1.5; max busy 2; ensemble silent 1.0 %. Render: no warnings, 0 clipped, limiter 0 dB.

```json
{
 "title": "Sanjo-style jajinmori (guide example)",
 "bpm": 216,
 "time_signature": "12/8",
 "style": "model",
 "reverb": 0.22,
 "length_beats": 96,
 "tracks": [
  {"name": "gayageum", "instrument": "gayageum", "volume": 0.85, "notes": [
   {"bar":1, "pitch":["D3", "A4"], "start_beat":0, "duration_beats":6, "velocity":0.8, "//":"cycles 1-2: long notes on the strong beats, default nonghyeon sways them"},
   {"bar":1, "pitch":"G4", "start_beat":6, "duration_beats":3, "velocity":0.7},
   {"bar":1, "pitch":"A4", "start_beat":9, "duration_beats":3, "velocity":0.7},
   {"bar":2, "pitch":"A4", "start_beat":12, "duration_beats":6, "velocity":0.8, "pitch_bend":[{"t":0, "cents":0}, {"t":0.35, "cents":0}, {"t":0.6, "cents":200}, {"t":1, "cents":200}], "vibrato":"none", "//":"chuseong: A4 rises to B4"},
   {"bar":2, "pitch":"A4", "start_beat":18, "duration_beats":3, "velocity":0.7},
   {"bar":2, "pitch":"G4", "start_beat":21, "duration_beats":2, "velocity":0.7},
   {"bar":2, "pitch":"E4", "start_beat":23, "duration_beats":1, "velocity":0.6},
   {"bar":3, "pitch":["A2", "D4"], "start_beat":24, "duration_beats":3, "velocity":0.75, "//":"cycles 3-6: more movement between the long notes"},
   {"bar":3, "pitch":"E4", "start_beat":27, "duration_beats":1, "velocity":0.6},
   {"bar":3, "pitch":"G4", "start_beat":28, "duration_beats":1, "velocity":0.6},
   {"bar":3, "pitch":"A4", "start_beat":29, "duration_beats":1, "velocity":0.65},
   {"bar":3, "pitch":"B4", "start_beat":30, "duration_beats":3, "velocity":0.75},
   {"bar":3, "pitch":"A4", "start_beat":33, "duration_beats":2, "velocity":0.7},
   {"bar":3, "pitch":"G4", "start_beat":35, "duration_beats":1, "velocity":0.6},
   {"bar":4, "pitch":"E4", "start_beat":36, "duration_beats":6, "velocity":0.75, "pitch_bend":[{"t":0, "cents":200}, {"t":0.3, "cents":200}, {"t":0.55, "cents":0}], "vibrato":"none", "//":"toeseong: a sighing fall at the phrase end"},
   {"bar":4, "pitch":"D4", "start_beat":42, "duration_beats":3, "velocity":0.65},
   {"bar":4, "pitch":"E4", "start_beat":45, "duration_beats":2, "velocity":0.65},
   {"bar":5, "pitch":["D3", "A4"], "start_beat":48, "duration_beats":3, "velocity":0.8},
   {"bar":5, "pitch":"B4", "start_beat":51, "duration_beats":1, "velocity":0.65},
   {"bar":5, "pitch":"A4", "start_beat":52, "duration_beats":1, "velocity":0.6},
   {"bar":5, "pitch":"G4", "start_beat":53, "duration_beats":1, "velocity":0.6},
   {"bar":5, "pitch":"A4", "start_beat":54, "duration_beats":2, "velocity":0.7},
   {"bar":5, "pitch":"B4", "start_beat":56, "duration_beats":1, "velocity":0.65},
   {"bar":5, "pitch":"D5", "start_beat":57, "duration_beats":3, "velocity":0.8},
   {"bar":6, "pitch":"B4", "start_beat":60, "duration_beats":1, "velocity":0.65, "pitch_bend":[{"t":0, "cents":0}, {"t":0.12, "cents":100}, {"t":0.3, "cents":0}], "//":"kkeongneun sori: a flick on a short note"},
   {"bar":6, "pitch":"A4", "start_beat":61, "duration_beats":1, "velocity":0.6},
   {"bar":6, "pitch":"B4", "start_beat":62, "duration_beats":1, "velocity":0.65},
   {"bar":6, "pitch":"D5", "start_beat":63, "duration_beats":3, "velocity":0.75},
   {"bar":6, "pitch":"E5", "start_beat":66, "duration_beats":3, "velocity":0.85, "vibrato":{"depth_cents":30, "rate_hz":7, "delay_sec":0.1}, "//":"jeonseong: the intense note before the peak"},
   {"bar":6, "pitch":"D5", "start_beat":69, "duration_beats":1, "velocity":0.7},
   {"bar":6, "pitch":"B4", "start_beat":70, "duration_beats":1, "velocity":0.65},
   {"bar":6, "pitch":"A4", "start_beat":71, "duration_beats":1, "velocity":0.65},
   {"bar":7, "pitch":["A2", "A4"], "start_beat":72, "duration_beats":1, "velocity":0.85, "//":"cycle 7: the one fast run"},
   {"bar":7, "pitch":"B4", "start_beat":73, "duration_beats":1, "velocity":0.75},
   {"bar":7, "pitch":"D5", "start_beat":74, "duration_beats":1, "velocity":0.75},
   {"bar":7, "pitch":"E5", "start_beat":75, "duration_beats":2, "velocity":0.85},
   {"bar":7, "pitch":"D5", "start_beat":77, "duration_beats":1, "velocity":0.65},
   {"bar":7, "pitch":"B4", "start_beat":78, "duration_beats":1, "velocity":0.75},
   {"bar":7, "pitch":"A4", "start_beat":79, "duration_beats":1, "velocity":0.65},
   {"bar":7, "pitch":"G4", "start_beat":80, "duration_beats":1, "velocity":0.65},
   {"bar":7, "pitch":"E4", "start_beat":81, "duration_beats":1, "velocity":0.75},
   {"bar":7, "pitch":"G4", "start_beat":82, "duration_beats":1, "velocity":0.65},
   {"bar":7, "pitch":"A4", "start_beat":83, "duration_beats":1, "velocity":0.65},
   {"bar":8, "pitch":"E4", "start_beat":84, "duration_beats":3, "velocity":0.75, "pitch_bend":[{"t":0, "cents":200}, {"t":0.3, "cents":200}, {"t":0.55, "cents":0}], "vibrato":"none"},
   {"bar":8, "pitch":"D4", "start_beat":87, "duration_beats":3, "velocity":0.7},
   {"bar":8, "pitch":["D3", "D4"], "start_beat":90, "duration_beats":6, "velocity":0.85, "//":"close on D with the low string"}
  ]},
  {"name": "janggu", "instrument": "janggu", "volume": 0.7, "notes": [
   {"bar":1, "pitch":"B1", "start_beat":0, "duration_beats":1, "velocity":0.9, "//":"jajinmori, simplified: deong / kung / kung-deok-kung; one cycle per bar"},
   {"bar":1, "pitch":"C2", "start_beat":3, "duration_beats":1, "velocity":0.75},
   {"bar":1, "pitch":"C2", "start_beat":6, "duration_beats":1, "velocity":0.75},
   {"bar":1, "pitch":"D2", "start_beat":8, "duration_beats":1, "velocity":0.6},
   {"bar":1, "pitch":"C2", "start_beat":9, "duration_beats":1, "velocity":0.7},
   {"bar":2, "pitch":"B1", "start_beat":12, "duration_beats":1, "velocity":0.85},
   {"bar":2, "pitch":"C2", "start_beat":15, "duration_beats":1, "velocity":0.75},
   {"bar":2, "pitch":"C2", "start_beat":18, "duration_beats":1, "velocity":0.75},
   {"bar":2, "pitch":"D2", "start_beat":20, "duration_beats":1, "velocity":0.6},
   {"bar":2, "pitch":"C2", "start_beat":21, "duration_beats":1, "velocity":0.7},
   {"bar":3, "pitch":"B1", "start_beat":24, "duration_beats":1, "velocity":0.85},
   {"bar":3, "pitch":"C2", "start_beat":27, "duration_beats":1, "velocity":0.75},
   {"bar":3, "pitch":"C2", "start_beat":30, "duration_beats":1, "velocity":0.75},
   {"bar":3, "pitch":"D2", "start_beat":32, "duration_beats":1, "velocity":0.6},
   {"bar":3, "pitch":"C2", "start_beat":33, "duration_beats":1, "velocity":0.7},
   {"bar":4, "pitch":"B1", "start_beat":36, "duration_beats":1, "velocity":0.85},
   {"bar":4, "pitch":"C2", "start_beat":39, "duration_beats":1, "velocity":0.75},
   {"bar":4, "pitch":"C2", "start_beat":42, "duration_beats":1, "velocity":0.75},
   {"bar":4, "pitch":"D2", "start_beat":44, "duration_beats":1, "velocity":0.6},
   {"bar":4, "pitch":"C2", "start_beat":45, "duration_beats":1, "velocity":0.7},
   {"bar":5, "pitch":"B1", "start_beat":48, "duration_beats":1, "velocity":0.9},
   {"bar":5, "pitch":"C2", "start_beat":51, "duration_beats":1, "velocity":0.75},
   {"bar":5, "pitch":"C2", "start_beat":54, "duration_beats":1, "velocity":0.75},
   {"bar":5, "pitch":"D2", "start_beat":56, "duration_beats":1, "velocity":0.6},
   {"bar":5, "pitch":"C2", "start_beat":57, "duration_beats":1, "velocity":0.7},
   {"bar":6, "pitch":"B1", "start_beat":60, "duration_beats":1, "velocity":0.85},
   {"bar":6, "pitch":"C2", "start_beat":63, "duration_beats":1, "velocity":0.75},
   {"bar":6, "pitch":"C2", "start_beat":66, "duration_beats":1, "velocity":0.75},
   {"bar":6, "pitch":"D2", "start_beat":68, "duration_beats":1, "velocity":0.6},
   {"bar":6, "pitch":"C2", "start_beat":69, "duration_beats":1, "velocity":0.7},
   {"bar":7, "pitch":"B1", "start_beat":72, "duration_beats":1, "velocity":0.95, "//":"peak cycle: deok fills on the high head"},
   {"bar":7, "pitch":"D2", "start_beat":74, "duration_beats":1, "velocity":0.6},
   {"bar":7, "pitch":"C2", "start_beat":75, "duration_beats":1, "velocity":0.8},
   {"bar":7, "pitch":"D2", "start_beat":77, "duration_beats":1, "velocity":0.6},
   {"bar":7, "pitch":"C2", "start_beat":78, "duration_beats":1, "velocity":0.8},
   {"bar":7, "pitch":"D2", "start_beat":80, "duration_beats":1, "velocity":0.65},
   {"bar":7, "pitch":"C2", "start_beat":81, "duration_beats":1, "velocity":0.8},
   {"bar":7, "pitch":"D2", "start_beat":82, "duration_beats":2, "velocity":0.6, "articulation":"tremolo"},
   {"bar":8, "pitch":"B1", "start_beat":84, "duration_beats":1, "velocity":0.9},
   {"bar":8, "pitch":"C2", "start_beat":87, "duration_beats":1, "velocity":0.7},
   {"bar":8, "pitch":"B1", "start_beat":90, "duration_beats":2, "velocity":1.0, "articulation":"accent", "//":"final deong"}
  ]}
 ]
}
```
