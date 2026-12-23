# janggu — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Janggu (장구): hourglass drum with a low head (gungpyeon 궁편, played with the gungchae 궁채 or the palm) and a high head (chaepyeon 채편, thin yeolchae 열채 stick). Notes are strokes, not pitches: range B1–E2, no transpose, glide or bend.

## Strokes
| Stroke (gueum 구음) | Note | Use |
|---|---|---|
| deong 덩 (both heads) | `B1` | the strongest stroke: start of a cycle, big accents |
| kung 쿵 (low head, stick) | `C2` | the low pulse inside the cycle |
| gung 궁 (low head, palm) | `C#2` | soft low stroke for quiet accompaniment |
| deok 덕 (high head) | `D2` | light, dry high stroke |
| gideok 기덕 (grace + deok) | `D#2` | a lilting pickup; the deok lands 85 ms after the note start, so write it on the beat |
| byeonjuk deok 변죽 (rim) | `E2` | thin, sharp; for quiet or tense passages |
| deoreoreoreo 더러러러 (roll) | `D2` + `"articulation": "tremolo"` | a bounced roll filling the rest of a beat |

`accent` / `marcato` = harder stroke, `staccato` / `choke` = damped by hand.

## Jangdan (rhythmic cycles)
Korean music is organised in jangdan: a cycle of strokes repeated on the janggu. Write one cycle per bar and repeat it (`repeat` or copies with small variations); the first stroke of each cycle is usually the strongest.

Basic forms below follow the school "unified" jangdan (초·중·고등학교 국악교육내용 통일안, 1993, National Gugak Center) as reproduced in the National Gugak Center teaching pages; positions are counted in the smallest unit (eighth in x/8, quarter in x/4), from 1. These are the teaching versions: in real pieces every jangdan has many variants by genre, region and player (the Encyclopedia of Korean Culture stresses this for gutgeori), and players vary them freely. A dash = no new stroke.

| Jangdan | Meter, tempo (unified version) | Basic strokes by position |
|---|---|---|
| **gutgeori 굿거리** | 12/8, dotted quarter 60–72 | 1 덩, 3 기덕, 4 쿵, 5–6 더러러러, 7 쿵, 9 기덕 (accented), 10 쿵, 11–12 더러러러 |
| **semachi 세마치** | 9/8, dotted quarter 90–110 | 1 덩, 4 덩, 6 덕, 7 쿵, 8 덕 |
| **jajinmori 자진모리** | 12/8, dotted quarter 90–144 | 1 덩, 4 쿵, 7 쿵, 9 덕 (accented), 10 쿵 |
| **jungjungmori 중중모리** | 12/8, dotted quarter 80–96 | 1 덩, 3 덕, 4 쿵, 5 덕, 6 덕, 7 쿵, 8 쿵, 9 덕 (accented), 10 쿵, 12 쿵 |
| **jungmori 중모리** | 12/4, quarter 72–108 | 1 덩, 3 덕, 4 쿵, 5–6 light 덕 figures, 7 쿵, 8 쿵, 9 덕 (accented), 10 쿵, 11–12 light 덕 figures |
| **hwimori 휘모리** | 4/4 (quarter = beat), 116–144 | 1 덩, 2 덕, 2½ 덕, 3 쿵, 3½ 덕, 4 쿵 |
| **jinyangjo 진양조** | 24/4, the slowest (four 6-beat groups) | see below |

Notes on the table:
- Gutgeori: the unified score writes 더러러러 as four sixteenths filling positions 5–6 (and 11–12). A primary-school textbook page (M-teacher) puts 더러러러 on position 5 with 6 left empty, and warns against dragging it into the third eighth: both readings exist. The Encyclopedia of Korean Culture describes another common shape, with the closing group's third beat struck hard with deok, twice.
- Semachi: the source spells the high-head stroke 덕 but says 닥, 딱, 따 or 다 are also used as its syllable.
- Jajinmori: a textbook page (M-teacher) gives the same placement (덩 – – 쿵 – – 쿵 – 덕 쿵 – –). The Encyclopedia of Korean Culture also puts the big accent late in beat 3 (its second part).
- Jungjungmori: the National Gugak Center page also spells it as 덩-덕 / 쿵덕덕 / 쿵쿵덕 / 쿵-쿵.
- Jungmori: positions 5–6 and 11–12 are short high-head strokes (a dotted-eighth + sixteenth, then two eighths). The Encyclopedia of Korean Culture describes the pansori drum's version with a low-head roll on beats 10–12 instead: a different variant.
- Jinyangjo: 24 slow beats in four groups of six (the Encyclopedia of Korean Culture writes each group as 18/8 instead). Read from the unified score: group 1 opens with two long deong; groups 2–4 open with two long low-head strokes; groups 1, 2 and 4 end with 기덕 on beat 5 and two light high-head strokes in a long-short split of beat 6; group 3 ends instead with one accented high-head stroke on beat 5. Treat this as a simplified reading (the score's ties between the long strokes are not modelled here).
- Hwimori: the score prints its tempo with a dotted-quarter sign although the meter is 4/4; read it as quarter 116–144. The encyclopedia calls it very fast and notes that sanjo also uses the name for a fast jajinmori, so "hwimori" can mean either.

In 12/8 and 9/8, `bpm` counts eighths (dotted quarter 70 = `bpm` 210); in 12/4, 24/4 and 4/4 it counts quarters.

## Partners
- Melody instruments (gayageum, geomungo, taepyeongso): long notes on the strong beats of the cycle, movement in between.
- Lighten the janggu (`C#2`, `E2`, lower velocity) under a quiet melody; deong and rolls for climaxes.

## Avoid
- Western drum-kit thinking (a backbeat on 2 and 4) in traditional music: usually the weight is at the start of the cycle (exception: fusion, see below).
- Deong on every beat: usually it loses its meaning (exception: a few closing strokes at a climax).
- Changing the jangdan every bar (a piece may change jangdan between sections; each section stays in one).

## When the rules change
Measured with `renderMusicToFile` (reverb 0, humanize 0). "Ring" = time for one stroke to fall 20 / 40 dB below its peak; "rise" = how many dB each repeated stroke jumps above the previous one's tail (about 10 dB or more = separate, about 5 dB or less = a blur; rule of thumb).
- **Low head vs high head at speed.** `model` ring: deok `D2` 0.08 / 0.17 s, byeonjuk `E2` 0.05 / 0.13 s, but kung `C2` 0.31 / 0.62 s and deong `B1` 0.23 / 0.56 s. Deok sixteenths stay crisp even at 200 bpm (rise 17 dB, 75 ms apart); kung sixteenths at 170 bpm run together (4 dB). Put fast figures on the chaepyeon (`D2`/`E2`), or add `staccato` to fast kung (15 dB at 170 bpm).
- **Gideok needs room.** The deok of `D#2` lands 85 ms after the note start, so leave at least ~0.1 s before the next stroke (engine code).
- **Rolls are fixed in seconds.** `model`: deoreoreoreo about 17 bounces/s on `D2`/`E2`, about 9/s on `C2` (engine code), whatever the bpm. A short roll in a fast jangdan has only two or three bounces: at 360 bpm (eighths) one eighth is 0.17 s.
- **`retro`.** Decaying sines and a click; rings a little longer (kung 0.41 / 0.82 s). Rolls are faster: 26/s on the high head, 14/s on the low head (engine code).
- **`chip`.** Strokes become NES drum sounds: `B1`/`C2` kick, `C#2` a short blip, `D2`/`E2` snare, `D#2` clap with no grace stroke. `tremolo` plays **one stroke** (measured: silent after 0.18 s). Write rolls out as 32nds.
- **Jangdan sets the tempo.** The cycles differ in speed, not only in stroke order: jinyangjo is the slowest, jajinmori and hwimori the fastest, the others in between (see the tempo column above; the unified tempos are set for folk songs, and pieces vary). Choose `bpm` from the jangdan, not from the scene alone.
- **Pansori and the drum.** Pansori is accompanied by the soribuk (barrel drum), not the janggu; its strokes are the both-sides 덩, the left-hand 궁 and the stick's hard 딱 on the shell (Yeongdong County Gugak village page). To suggest it on the janggu (simplified, our mapping): `C2`/`C#2` for 궁, `E2` rim for 딱, and keep the cycle sparse.
- **Under non-Korean music** (general guidance): a janggu can colour a band or orchestral piece. Over a 12/8 or 6/8 groove a gutgeori-style cycle fits naturally; in a 4/4 pop groove, kung can double the kick and deok the snare backbeat. Then thin out or soften the kit's kick and snare, so the two drums don't double each other.

## Sources
- https://academy.gugak.go.kr/dp/pds/HTML5-2-4-2/HTML5-2-4-2-4/HTML5-2-4-2-4-1/index.htm (National Gugak Center teaching page reproducing the 1993 unified school jangdan: staff notation and meters of jinyangjo, jungmori, jungjungmori, jajinmori, hwimori, gutgeori, semachi; stroke positions in the table were read from its score images)
- https://academy.gugak.go.kr/dp/pds/HTML5-1-7-3/HTML5-1-7-3-3/index.htm (National Gugak Center teaching page: semachi 9/8, dotted quarter 90–110, 떵 떵 덕 쿵 덕, syllable variants of 덕)
- https://academy.gugak.go.kr/dp/pds/HTML5-4-43/HTML5-4-43-3/index.htm (National Gugak Center teaching page: jungjungmori 12/8 as 덩-덕 / 쿵덕덕 / 쿵쿵덕 / 쿵-쿵, accent on the ninth eighth)
- https://ele2.m-teacher.co.kr/files/contents/5c6b6ac4a549a///contents/m06_01/m06_01_04/m06_01_04_07.html and https://ele2.m-teacher.co.kr/files/contents/5bf4ea22bc185/contents/m03_03/m03_03_02/m03_03_02_05.html (primary-school textbook pages: gutgeori and jajinmori in 12 cells)
- https://encykorea.aks.ac.kr/Article/E0048356 (Encyclopedia of Korean Culture, 장단: stroke symbols and syllables, structure and accents of each jangdan)
- https://encykorea.aks.ac.kr/Article/E0006766, https://encykorea.aks.ac.kr/Article/E0029792, https://encykorea.aks.ac.kr/Article/E0048087 (굿거리, 세마치, 자진모리: meters, speeds, many variants)
- https://www.yd21.go.kr/gugak/html/sub04/04030103.html (Yeongdong County Gugak village: janggu stroke syllables; soribuk strokes for pansori)

## Example (2 cycles, 12/8, 210 bpm in eighths)
Two cycles of the basic (unified) gutgeori ending on a final deong; a gayageum holds long notes on the strong beats.

```json
{
 "bpm": 210,
 "time_signature": "12/8",
 "style": "model",
 "reverb": 0.25,
 "length_beats": 30,
 "tracks": [
  {
   "name": "janggu",
   "instrument": "janggu",
   "volume": 0.8,
   "notes": [
    {"bar": 1, "pitch": "B1", "start_beat": 0, "duration_beats": 1, "velocity": 0.95, "//": "deong: both heads open the cycle"},
    {"bar": 1, "pitch": "D#2", "start_beat": 2, "duration_beats": 1, "velocity": 0.7, "//": "gideok (기덕) on the 3rd eighth"},
    {"bar": 1, "pitch": "C2", "start_beat": 3, "duration_beats": 1, "velocity": 0.8},
    {"bar": 1, "pitch": "D2", "start_beat": 4, "duration_beats": 2, "velocity": 0.6, "articulation": "tremolo", "//": "deoreoreoreo: yeolchae roll fills the rest of the beat"},
    {"bar": 1, "pitch": "C2", "start_beat": 6, "duration_beats": 1, "velocity": 0.85},
    {"bar": 1, "pitch": "D#2", "start_beat": 8, "duration_beats": 1, "velocity": 0.8, "articulation": "accent", "//": "the accented gideok of the cycle (9th eighth)"},
    {"bar": 1, "pitch": "C2", "start_beat": 9, "duration_beats": 1, "velocity": 0.8},
    {"bar": 1, "pitch": "D2", "start_beat": 10, "duration_beats": 2, "velocity": 0.6, "articulation": "tremolo"},
    {"bar": 2, "pitch": "B1", "start_beat": 12, "duration_beats": 1, "velocity": 0.95},
    {"bar": 2, "pitch": "D#2", "start_beat": 14, "duration_beats": 1, "velocity": 0.7},
    {"bar": 2, "pitch": "C2", "start_beat": 15, "duration_beats": 1, "velocity": 0.8},
    {"bar": 2, "pitch": "D2", "start_beat": 16, "duration_beats": 2, "velocity": 0.6, "articulation": "tremolo"},
    {"bar": 2, "pitch": "C2", "start_beat": 18, "duration_beats": 1, "velocity": 0.85},
    {"bar": 2, "pitch": "D#2", "start_beat": 20, "duration_beats": 1, "velocity": 0.8, "articulation": "accent"},
    {"bar": 2, "pitch": "C2", "start_beat": 21, "duration_beats": 1, "velocity": 0.8},
    {"bar": 2, "pitch": "D2", "start_beat": 22, "duration_beats": 2, "velocity": 0.6, "articulation": "tremolo"},
    {"bar": 3, "pitch": "B1", "start_beat": 24, "duration_beats": 2, "velocity": 1, "articulation": "accent", "//": "the next cycle starts with deong: end the piece there"}
   ]
  },
  {
   "name": "gayageum",
   "instrument": "gayageum",
   "volume": 0.8,
   "notes": [
    {"bar": 1, "pitch": "D4", "start_beat": 0, "duration_beats": 6, "velocity": 0.75, "//": "long notes on the strong beats of the cycle"},
    {"bar": 1, "pitch": "E4", "start_beat": 6, "duration_beats": 3, "velocity": 0.65},
    {"bar": 1, "pitch": "G4", "start_beat": 9, "duration_beats": 3, "velocity": 0.7},
    {"bar": 2, "pitch": "A4", "start_beat": 12, "duration_beats": 6, "velocity": 0.8},
    {"bar": 2, "pitch": "G4", "start_beat": 18, "duration_beats": 3, "velocity": 0.65},
    {"bar": 2, "pitch": "E4", "start_beat": 21, "duration_beats": 3, "velocity": 0.65},
    {"bar": 3, "pitch": "D4", "start_beat": 24, "duration_beats": 3, "velocity": 0.8}
   ]
  }
 ]
}
```
