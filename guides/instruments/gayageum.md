# gayageum — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Sanjo gayageum (가야금): 12 silk strings, plucked with the fingertip. Range A2–F5, best D3–D5.
Open strings: A2 D3 E3 G3 A3 B3 D4 E4 G4 A4 B4 D5.

## Scale
- Stay mostly on the open strings (D E G A B): they ring longest and sound most natural.
- Other notes are pressed beside the bridge: a little shorter and darker. Use them as passing colour, not for whole lines.

## Phrase
- Think of the note *after* the pluck: the left hand shapes the tone while it rings.
- Mix long notes (shaped with nonghyeon or a bend) with short plucks. Many short notes in a row usually sound like a harp, not a gayageum (exception: an ostinato or accompaniment, see below).
- One ornament per bar is usually plenty: chuseong, toeseong, a flick or a slide.

## Left-hand techniques
| Technique | Use for | JSON |
|---|---|---|
| nonghyeon (농현) | long notes; on by default | `"addons": { "korean.nonghyeon": 0.8 }` for deeper, `vibrato: "none"` for off |
| pressed nonghyeon | long note pressed up, then shaken on the pressed pitch | `"addons": { "gayageum.press": 1 }` (0.5 = a semitone, 1 = a whole tone); shakes 5.8 times a second; `korean.nonghyeon` sets the width (absent = 0.7, about 70 cents each way; 0 = held still), a score `vibrato` sets rate and width (2 × `depth_cents`) |
| chuseong (추성) | rising into a stronger note | `"pitch_bend": [{"t":0,"cents":0},{"t":0.35,"cents":0},{"t":0.6,"cents":200},{"t":1,"cents":200}]`, `"vibrato": "none"` |
| toeseong (퇴성) | sighing fall at a phrase end | lower note with `"pitch_bend": [{"t":0,"cents":200},{"t":0.3,"cents":200},{"t":0.55,"cents":0}]` |
| jeonseong (전성) | trembling, intense note | `"vibrato": { "depth_cents": 30, "rate_hz": 7, "delay_sec": 0.1 }` |
| kkeongneun sori (꺾는 소리) | a flick on a short note | `"pitch_bend": [{"t":0,"cents":0},{"t":0.12,"cents":100},{"t":0.3,"cents":0}]` |
| slide | joining two notes without a new pluck | `"glide_beats": 0.5`, `"articulation": "legato"` on the second note |

Bends go up to 300 cents smoothly; wider ones step.

## Right hand
`accent` / `marcato` = harder pluck, `staccato` / `choke` = damped by hand, `tremolo` = repeated plucks.

## Register and partners
- Low open strings (A2, D3) on downbeats make a bass line; one every bar or two.
- With janggu: keep the gayageum's long notes on the strong beats of the cycle.
- With taepyeongso: it is far louder, so raise the gayageum `volume` or let them alternate.

## Avoid
- Long chromatic lines (all pressed notes).
- Several ornaments stacked on one note.
- A fast run in every bar; save it for the peak (exception: an ostinato part, where repetition is the point).

## When the rules change
Measured in Oscilla (`renderMusicToFile`, reverb 0, humanize 0, one note; pitch by autocorrelation in 40 ms frames, level by RMS).
- **Fast tempo: think in seconds, not beats.** Default nonghyeon is skipped on notes shorter than 0.45 s (engine). Measured on D4: no sway at 0.4 s, a single small rise (15 cents) at 0.45 s, the first full rise peaks 0.48 s after the pluck, full depth (~36 cents) from about 0.8 s; one sway takes 0.36 s. So at 150 bpm counted in eighths (0.4 s each) a single eighth never sways; at 120 bpm a quarter (0.5 s) barely does. Put the long, shaped notes on values of 0.8 s or more.
- `korean.nonghyeon` written on a note ignores the length cutoff, but the sway still starts 0.3 s after the pluck, so it cannot shape a note shorter than that. For an earlier tremble use a score `vibrato` with a short `delay_sec` (jeonseong in the table).
- `staccato`, `choke` and `tremolo` turn nonghyeon off (engine).
- **Pressed nonghyeon starts at once**, unlike the default sway: the hand presses 0.04 s after the pluck, reaches the pressed pitch at 0.13 s and shakes from there. Measured on D4 (1.5 s note, `gayageum.press` 1): first peak +240 cents at about 0.2 s (−5 dB), then +266 at 0.34 s (−12 dB) and +138 on the way down, i.e. about 65 cents each side of the whole tone. The shake is never wider than 0.6 of the press (engine), so a semitone press (0.5) shakes at most 60 cents each way. Give it 0.6 s or more. With `staccato`, `choke` or `tremolo` the note is pressed but not shaken.
- **Ring time.** A pluck falls 20 dB in about 0.7 s on D4 and A2 but only 0.38 s on D5: fast high notes are dry, low ones blur into each other. Fast repeated low strings need `staccato` or space.
- **Jeongak (court/literati style) is calmer than sanjo.** It plays mostly on open strings, uses nonghyeon to colour notes rather than to make new pitches (chuseong, toeseong, jeonseong), and its nonghyeon is restrained; sanjo presses strings for new notes often and uses wide, varied nonghyeon. For jeongak: slower tempo, `korean.nonghyeon` 0.15–0.3 instead of the default 0.35 or deeper, few pressed notes. On the related geomungo, the same encyclopedia says jeongak shakes only the last beat of a note two or more beats long, sanjo the whole note; to imitate that, give a long note a score `vibrato` whose `delay_sec` reaches its last beat (checked: flat until the delay, then the rise). A D4 pluck is ~30 dB down after about 1.1 s, so on longer notes re-pluck softly on the last beat instead.
- **Accompaniment or ostinato (fusion, game music).** Here repeated short plucks and patterns are fine: a 2–4 note open-string figure (e.g. D4 A3 E4 A3) at a steady pulse, `vibrato: "none"` or simply short notes, velocity 0.45–0.6, and ornaments only at the end of the loop. Keep it out of the melody's register (general guidance).
- **Other styles.** In `retro` and `chip` there is no default nonghyeon (in `retro` measured 0–1 cents swing on a 2 s note); a score `vibrato` is played as an ordinary vibrato around the note (`retro`: ±20 cents measured), not upward; `korean.nonghyeon` does nothing there (the render warns that it had no effect). Write the shape you want with `pitch_bend`, which still works in `retro`.

## Sources
- Oscilla `SKILL.md` (gayageum tuning and technique table) and `examples/techniques/gayageum.json`.
- Encyclopedia of Korean Culture, 가야금 (jeongak and sanjo playing compared): https://encykorea.aks.ac.kr/Article/E0000261
- Encyclopedia of Korean Culture, 농현 (jeongak nonghyeon restrained, folk music wider): https://encykorea.aks.ac.kr/Article/E0013201
- Encyclopedia of Korean Culture, 거문고 (jeongak: last beat; sanjo: whole note): https://encykorea.aks.ac.kr/Article/E0001820
- Phrasing advice is general sanjo practice, not taken from one external source; the janggu pairing note is a simplification. The ostinato advice and the jeongak depth values are general guidance.

## Example (2 bars, 12/8, 150 bpm in eighths)
A long D4 with nonghyeon, two short plucks, then a rising line that ends in chuseong (G4 → A4).

```json
{
 "bpm": 150,
 "time_signature": "12/8",
 "style": "model",
 "reverb": 0.3,
 "length_beats": 24,
 "tracks": [
  {
   "name": "gayageum",
   "instrument": "gayageum",
   "volume": 0.85,
   "notes": [
    {
     "bar": 1,
     "pitch": "D4",
     "start_beat": 0,
     "duration_beats": 6,
     "velocity": 0.7,
     "addons": {
      "korean.nonghyeon": 0.5
     }
    },
    {
     "bar": 1,
     "pitch": "A3",
     "start_beat": 6,
     "duration_beats": 3,
     "velocity": 0.6
    },
    {
     "bar": 1,
     "pitch": "B3",
     "start_beat": 9,
     "duration_beats": 3,
     "velocity": 0.6
    },
    {
     "bar": 2,
     "pitch": "D4",
     "start_beat": 12,
     "duration_beats": 3,
     "velocity": 0.7
    },
    {
     "bar": 2,
     "pitch": "E4",
     "start_beat": 15,
     "duration_beats": 3,
     "velocity": 0.7
    },
    {
     "bar": 2,
     "pitch": "G4",
     "start_beat": 18,
     "duration_beats": 6,
     "velocity": 0.75,
     "vibrato": "none",
     "pitch_bend": [
      {
       "t": 0,
       "cents": 0
      },
      {
       "t": 0.35,
       "cents": 0
      },
      {
       "t": 0.6,
       "cents": 200
      },
      {
       "t": 1,
       "cents": 200
      }
     ],
     "//": "chuseong: G4 rises to A4"
    }
   ]
  }
 ]
}
```
