# voice (beta) — how to sing it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

**⛔ Stop: did the user explicitly ask for singing, vocals or sung lyrics?** If not, don't use `voice`; give the melody to an instrument. A request for a "song" (노래) is not a request for a voice. It is an unfinished beta: words are not pronounced clearly and it is not optimized yet. If the user did ask, tell them so.

One singer or a small choir, one syllable per note, one note at a time. Listeners catch simple words only partly, so choose sounds that sing well first and meaning second.

## What it is good for
- **Best (once the user has asked for a voice): behind something else.** Harmonies, "ooh" and "aah", short hooks ("oh oh oh", "shine, shine, shine") while an instrument has the melody. Several voices at a lower volume hide what sounds artificial. See *Backing vocals* below.
- **Weakest: a bare solo that has to tell a story in words** (a ballad verse, long Korean lines). It sounds like a virtual singer, not a person. If the user wants a lead vocal, write it, keep the words simple, and give them the lyrics as text.

## Singers
Choose the singer, then stay in that range:
- **Solo:** `clear_female` A3–G5 · `clear_soprano` C4–A5 · `warm_female` F3–E5 · `powerful_female` A3–A5 · `breathy_female` G3–D5 · `husky_middle_female` F3–C5 · `clear_male` C3–A4 · `warm_male` G2–E4 · `husky_male` A2–F4 · `neutral` C3–C5
- **Choir** (four singers in stereo): `choir_soprano` C4–A5 · `choir_alto` G3–E5 · `choir_tenor` C3–A4 · `choir_bass` F2–D4 · `choir_kids` B3–F5
- **Pop:** `kpop_girl_clear` A3–G5 · `kpop_girl_dreamy` G3–E5 · `kpop_boy_tenor` C3–A4 · `kpop_boy_soft` B2–G4
- **Children, old voices:** `kid_kindergarten` C4–G5 · `kid_elementary` A3–F5 · `child_sprite` B3–F5 · `elder_female` F3–C5 · `elder_male` A2–D4

For words, `clear_female` was the clearest of the women tried; `kpop_girl_dreamy` and `breathy_female` are colours for harmonies and lose more words.

Set it on the track: `"voice": "warm_male"` (default `clear_female`). Adjust with `addons` (0..1, replaces the preset's value): `voice.gender` (0 man, 1 woman), `voice.age` (÷ 100), `voice.depth` (0 small and bright, 1 big and dark), `voice.throat` (0 narrow throat and big mouth: open, 1 wide throat: hollow), `voice.larynx` (0 low: opera, 1 high: pop, speech), `voice.breath`, `voice.firmness` (0 round, 1 strong), `voice.nasal`, `voice.vibrato` (1 = ±60 cents), `voice.drift` (pitch misses, 0 = exact), `voice.glide` (time to the next pitch: 0 = 10 ms, 0.3 = 64 ms, 1 = 300 ms), `voice.falsetto` (0 belts, 1 early head voice), `voice.diction` (0 crisp, 1 slurred), `voice.singers` (0 = one, 0.2 = two … 1 = six); for the breath see below.

Change the way of singing inside a phrase by setting `voice.breath`, `voice.firmness`, `voice.falsetto`, `voice.nasal`, `voice.vibrato`, `voice.glide` or `"vibrato"` on single notes: airy on the way in, firm at the peak, breath again on the last note. A note without them returns to the track's values. Gender, age, depth, throat, larynx and singers belong to the track.

## Syllables
- `"syllable"` on a note (or track): Hangul `"별"`, or Latin letters: consonant + vowel + optional final, `"la"`, `"ha"`, `"byeol"`. Consonants `b d g p t k pp tt kk j ch jj s ss z sh f v h l r m n w y`, vowels `a e i o u eo eu ae aw` (`aw` = English all, long; also `ya`, `wa`…), finals `n m ng l k t p`, `"m"` = hum.
- English works with simple words, written by sound: "when you call my name" = `wen yu kawl ma`+`i ne`+`im`. A vowel that moves (my, name, home) takes two joined notes on one pitch, the second short, `legato` and a plain vowel. There is no English r, th or cluster (star, fly) and no final s z d v f: move them to the next vowel ("love is all" = `leo vi zawl`) or choose other words. Keep women below about C5 where words matter.
- Write Korean as it is pronounced, one syllable per note: 같이 → `"가"`, `"치"`.
- **Choose words by sound.** Vowels with ㄴ ㅁ ㄹ ㅇ ㅅ carry ("별이 내린 거리에" → `벼 리 내 린 거 리 에`); words full of ㄲ ㅋ ㄸ ㅌ get lost ("불 꺼진", "켜진 불빛"). If a line is unclear, change the words before the singer: in one pop song a dictation program first got about half of the words, sung line by line without the band, and over four fifths after new words, a lower key and a clearer singer.
- Open syllables (no final) are clearest. Finals 받침 are weaker: put them on longer notes, and avoid a final right before ㄲ ㄸ ㅃ ㅆ ㅉ. ㄱ ㄷ ㅂ ㅈ are soft and voiced inside a phrase and voiceless at its start, as in speech: just write the letter.
- The vowel lands on the beat; the consonant is sung up to 0.14 s before it. Start the first note at beat 0.5 or later, or its vowel comes late.
- Give a syllable 0.25 s or more. On faster notes use one syllable and `legato` vowels (a melisma).
- Soft lines: `m n l r y w`. Rhythmic lines: `b d t k p ch`. `s sh` stand out: use a few.

## Phrase
- Notes that touch are one breath if they start with a consonant. A plain vowel joins the note before it only with `"articulation": "legato"`; without it, it starts afresh.
- Sing 2–4 bars on one breath, then breathe: end the last note ½ beat early or leave a rest (0.2 s or more, or the next syllable is sung on in the same breath). 8 bars without a breath usually sounds unreal.
- Shape it: rise toward one word and fall away, with note velocities or `dynamics`. A line at one level sounds like a machine.

## Breath
- The singer breathes in by itself before a phrase if there is 0.4 s or more of silence: more for a long, loud phrase, quicker and louder if time is short. `voice.inhale` sets how much of it is heard (0 = none).
- Set these on the first note of a breath (or on the track): `voice.onset` (0 = breath first, 0.25 = soft, 0.45 = natural, 1 = firm), `voice.scoop` (0.5 = from a semitone below), `voice.support` (1 = no loss of breath in long phrases).
- Set `voice.ending` on the last note: 0 = cut off, 0.65 = fades away, 1 = dissolves into breath.
- Intimate line: onset 0.1, ending 0.9. Rhythmic line: onset 0.8, ending 0. A scoop is seasoning: one word, not every phrase.
- After about 5 s on one breath the voice gets weaker and airier. Plan a breath there.

## Vowels
- Open vowels (`"a"`, `"o"`) carry high and loud notes. Save `"i"` and `"u"` for the middle and soft passages.
- High up, real sopranos shade every vowel toward a more open one, and vowels become hard to tell apart; Oscilla opens the jaw above about F5 too.
- `"m"` (hum) is a soft, closed colour: phrase ends, accompaniment lines, lullabies.

## Expression
| Effect | JSON |
|---|---|
| swell on a long note (messa di voce) | track `dynamics` `pp` → `ff` → `pp` across the note |
| straight tone, then vibrato | `"vibrato": "none"` / default; `"expressive"` only at the peak |
| breathy, intimate | `"addons": { "voice.breath": 0.4 }` (0..1) |
| portamento | `"glide_beats": 0.5` with `"articulation": "legato"` |
| scoop at the start of a phrase | `"addons": { "voice.scoop": 0.5 }` |
| scoop / fall anywhere | `"pitch_bend": [{"t":0,"cents":-100},{"t":0.2,"cents":0}]` |
| firmer onset | `"addons": { "voice.onset": 0.9 }`; louder too: `"articulation": "accent"` |

## Choir
- For a background "aah" pad under other instruments, the `choir` instrument is simpler: a whole chord on one track, C3–C6.
- One track per part: `choir_soprano`, `choir_alto`, `choir_tenor`, `choir_bass`, with the same syllables at the same beats. Give each its own `dynamics`; keep the parts within about an octave of their neighbours.
- Children: `choir_kids`, or three `kid_*` tracks with different `voice.age` and `voice.depth`. Let them differ in when notes end and how loud they are. Two copies of one voice a fixed moment apart sound like an echo, not like two children.

## Register
Men: the same picture about an octave lower.

| Range (women) | Sound | Use |
|---|---|---|
| F3–G4 | low, dark, soft | alto colour; keep accompaniment thin |
| A4–C5 | warm, clear | main melody, words |
| D5–A5 | bright, ringing | climaxes; short, not `pp` for long |

## Backing vocals
- Let an instrument lead. Put the voices on the last word of its phrase or in its gaps, with the same few syllables each time.
- Two or three tracks with different singers, each on its own chord note, panned apart (`pan` ±0.4). `volume` about a quarter to a third of a lead vocal's.
- Open vowels and `"m"`, `voice.breath` 0.2–0.35, `voice.onset` 0.2–0.4, little vibrato (`voice.vibrato` 0.1–0.2).
- `choir` is simpler for a wordless pad.

## In a mix
- Words need room. In 300–4000 Hz the lead voice should stand about 3–5 dB over the band in a verse and about 8 dB in a chorus. Turn down synth brass, guitar, pads and the harmonies there before you turn the voice up.
- `reverb_send` about 0.4 and `delay_send` about 0.1 keep words clear; more washes them out.
- Thin the verse (softer kick and bass), so the chorus can open up.

## Partners
- Over a soft `choir` or `string_section` (`pp`–`mp`), piano, harp or gayageum. Keep instruments out of the singer's main register, unless one doubles the line on purpose (below).

## Avoid
- Long stretches high and loud: they tire a real voice.
- Every note at the same velocity (exception: a still, chant-like line), or `"expressive"` vibrato on short notes (it can't develop; see below).
- `"i"` or `"u"` on a high climax.

## When the rules change
- **Vibrato needs time.** It starts 0.15–0.35 s into a note (deeper vibrato starts sooner) and fades in over about 0.35 s: shorter notes are sung straight.
- **Wordless pad.** Long notes on `"m"` or `"u"` with a `choir_*` singer, `pp`–`p`, `legato`; one track per chord note (general guidance).
- **Doubling an instrument.** Give the voice a lower `volume` than the lead, `"vibrato": "none"` (two different vibratos beat against each other) and the same articulation (general guidance).
- **Chant-like vs lyrical vs cinematic.** Chant-like: narrow range, repeated notes, straight tone, one vowel. Lyrical: the default advice above. Cinematic: long high notes on `"a"` over strings or choir, big swells with `dynamics`, `"expressive"` only at the peak (general guidance).
- **Other styles.** `retro` sings only the vowel, partly distinct, and keeps its own vibrato; `chip` ignores vowels. Singers and `voice.*` work only in `model`. `pitch_bend` works in every style.

## Sources
- Vocal resonance tuning and vowel changes (UNSW): https://newt.phys.unsw.edu.au/jw/soprane.html
- Writing for the chorus (NewMusicBox, breathing and tessitura): https://newmusicusa.org/nmbx/writing-for-the-chorus-text-dynamics-and-other-occupational-hazards/
- The choir, pad, doubling and chant-like / lyrical / cinematic advice is general guidance.

## Example (4 bars, 4/4, 72 bpm)
Two phrases on Korean syllables. Phrase 1 rises and falls in one breath and ends half a beat early. Phrase 2 starts fresh, peaks on E5 on an open "a" with the dynamics, and closes into a hum.

```json
{
 "bpm": 72,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.35,
 "length_beats": 16,
 "tracks": [
  {
   "name": "voice",
   "instrument": "voice",
   "volume": 0.8,
   "dynamics": [
    {"beat": 0, "level": "mp"},
    {"beat": 10, "level": "f"},
    {"beat": 12, "level": "mf"},
    {"beat": 16, "level": "p"}
   ],
   "notes": [
    {"bar": 1, "pitch": "E4", "start_beat": 0.5, "duration_beats": 0.5, "velocity": 0.6, "syllable": "나", "//": "phrase 1: one breath; starts at 0.5 so the consonant fits"},
    {"bar": 1, "pitch": "A4", "start_beat": 1, "duration_beats": 1, "velocity": 0.65, "articulation": "legato", "syllable": "의"},
    {"bar": 1, "pitch": "B4", "start_beat": 2, "duration_beats": 1, "velocity": 0.65, "syllable": "노"},
    {"bar": 1, "pitch": "C5", "start_beat": 3, "duration_beats": 1, "velocity": 0.7, "syllable": "래"},
    {"bar": 2, "pitch": "B4", "start_beat": 4, "duration_beats": 2, "velocity": 0.65, "syllable": "가"},
    {"bar": 2, "pitch": "A4", "start_beat": 6, "duration_beats": 1.5, "velocity": 0.6, "syllable": "네", "//": "ends half a beat early: breath"},
    {"bar": 3, "pitch": "C5", "start_beat": 8, "duration_beats": 1, "velocity": 0.7, "syllable": "하", "//": "phrase 2: fresh start"},
    {"bar": 3, "pitch": "D5", "start_beat": 9, "duration_beats": 1, "velocity": 0.75, "syllable": "나"},
    {"bar": 3, "pitch": "E5", "start_beat": 10, "duration_beats": 2, "velocity": 0.8, "vibrato": "expressive", "syllable": "라", "//": "peak on an open 'a'"},
    {"bar": 4, "pitch": "D5", "start_beat": 12, "duration_beats": 1, "velocity": 0.65, "articulation": "legato", "syllable": "에"},
    {"bar": 4, "pitch": "C5", "start_beat": 13, "duration_beats": 1, "velocity": 0.6, "articulation": "legato", "syllable": "오"},
    {
     "bar": 4,
     "pitch": "A4",
     "start_beat": 14,
     "duration_beats": 2,
     "velocity": 0.5,
     "articulation": "legato",
     "addons": {
      "voice.breath": 0.3
     },
     "syllable": "m"
    }
   ]
  }
 ]
}
```

## Example 2: backing vocals (4 bars, 4/4, 112 bpm)
A synth has the tune; two singers answer with a hook in thirds.

```json
{
 "bpm": 112, "time_signature": "4/4", "style": "model", "reverb": 0.25, "length_beats": 16,
 "tracks": [
  {"name": "tune", "instrument": "lead_8bit", "style": "retro", "volume": 0.5, "pan": 0, "notes": [
   {"pitch": "A4", "start_beat": 0, "duration_beats": 0.9, "velocity": 0.75},
   {"pitch": "C5", "start_beat": 1, "duration_beats": 0.9, "velocity": 0.75},
   {"pitch": "D5", "start_beat": 2, "duration_beats": 0.4, "velocity": 0.75},
   {"pitch": "E5", "start_beat": 2.5, "duration_beats": 2.2, "velocity": 0.75},
   {"pitch": "D5", "start_beat": 8, "duration_beats": 0.9, "velocity": 0.75},
   {"pitch": "C5", "start_beat": 9, "duration_beats": 0.9, "velocity": 0.75},
   {"pitch": "D5", "start_beat": 10, "duration_beats": 0.4, "velocity": 0.75},
   {"pitch": "G4", "start_beat": 10.5, "duration_beats": 2.2, "velocity": 0.75}
  ]},
  {"name": "high", "instrument": "voice", "voice": "kpop_girl_dreamy", "volume": 0.45, "pan": -0.4, "reverb_send": 0.5, "addons": {"voice.breath": 0.25, "voice.onset": 0.3, "voice.vibrato": 0.15}, "notes": [
   {"pitch": "C5", "start_beat": 5, "duration_beats": 0.5, "velocity": 0.6, "syllable": "ho"},
   {"pitch": "D5", "start_beat": 5.5, "duration_beats": 0.5, "velocity": 0.6, "syllable": "ho"},
   {"pitch": "E5", "start_beat": 6, "duration_beats": 1.5, "velocity": 0.6, "syllable": "ho"},
   {"pitch": "B4", "start_beat": 13, "duration_beats": 0.5, "velocity": 0.6, "syllable": "ho"},
   {"pitch": "C5", "start_beat": 13.5, "duration_beats": 0.5, "velocity": 0.6, "syllable": "ho"},
   {"pitch": "D5", "start_beat": 14, "duration_beats": 1.5, "velocity": 0.6, "syllable": "ho", "addons": {"voice.ending": 0.7}}
  ]},
  {"name": "low", "instrument": "voice", "voice": "kpop_boy_tenor", "volume": 0.45, "pan": 0.4, "reverb_send": 0.5, "addons": {"voice.breath": 0.25, "voice.onset": 0.3, "voice.vibrato": 0.15}, "notes": [
   {"pitch": "A4", "start_beat": 5, "duration_beats": 0.5, "velocity": 0.6, "syllable": "ho"},
   {"pitch": "B4", "start_beat": 5.5, "duration_beats": 0.5, "velocity": 0.6, "syllable": "ho"},
   {"pitch": "C5", "start_beat": 6, "duration_beats": 1.5, "velocity": 0.6, "syllable": "ho"},
   {"pitch": "G4", "start_beat": 13, "duration_beats": 0.5, "velocity": 0.6, "syllable": "ho"},
   {"pitch": "A4", "start_beat": 13.5, "duration_beats": 0.5, "velocity": 0.6, "syllable": "ho"},
   {"pitch": "B4", "start_beat": 14, "duration_beats": 1.5, "velocity": 0.6, "syllable": "ho", "addons": {"voice.ending": 0.7}}
  ]},
  {"name": "keys", "instrument": "fm_ep", "volume": 0.45, "notes": [
   {"pitch": ["A3", "C4", "E4"], "start_beat": 0, "duration_beats": 3.6, "velocity": 0.5},
   {"pitch": ["F3", "A3", "C4"], "start_beat": 4, "duration_beats": 3.6, "velocity": 0.5},
   {"pitch": ["G3", "B3", "D4"], "start_beat": 8, "duration_beats": 3.6, "velocity": 0.5},
   {"pitch": ["G3", "B3", "D4"], "start_beat": 12, "duration_beats": 3.6, "velocity": 0.5}
  ]},
  {"name": "bass", "instrument": "bass_synth", "volume": 0.6, "notes": [
   {"pitch": "A1", "start_beat": 0, "duration_beats": 3.5, "velocity": 0.7},
   {"pitch": "F1", "start_beat": 4, "duration_beats": 3.5, "velocity": 0.7},
   {"pitch": "G1", "start_beat": 8, "duration_beats": 3.5, "velocity": 0.7},
   {"pitch": "G1", "start_beat": 12, "duration_beats": 3.5, "velocity": 0.7}
  ]}
 ]
}
```

**Bouncy "la la la".** Write short notes with rests between them, `"articulation": "accent"` on each, and `"voice.glide": 0`. Leave at least 0.2 s of rest: when the gap is shorter, the next syllable is sung on in the same breath.
