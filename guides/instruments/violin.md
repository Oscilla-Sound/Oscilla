# violin — how to play it

General playing guidance, tuned to how Oscilla's `model` style responds. Copy the ideas, not the notes.

Solo violin, range G3–A6, sings best A4–E6. Open strings G3 D4 A4 E5. In `model` it is a physical bowed string: velocity and track `dynamics` set bow speed and pressure, so louder is also brighter and grittier. The techniques below need `"style": "model"`; `retro` and `chip` play them as plain notes (and `retro` has a slow attack, so very fast runs smear there).

## Phrase
- A slur is one bow: connect the notes of a phrase with `"articulation": "legato"` (no new bow attack, the new note speaks at once).
- Notes without `legato` get a fresh bow stroke (détaché). Use that for phrase starts, repeated notes and rhythmic passages.
- A real bow has limited length, so slur 2–8 notes, not whole pages. Re-bow on the strong beat where a new idea starts.
- A down-bow is heavier and suits downbeats; you can't choose the bow direction in JSON, so give strong beats a little more `velocity` or an `accent` instead.

## Changing notes
- Stepwise lines: `legato`. Leaps work too; the violin is the most agile string.
- Portamento (an audible slide) is usually for emphasis, not decoration: about one per phrase in classical writing (folk style slides more; see below), typically upward into an important note or a sighing slide down. JSON: `"glide_beats": 0.25`–`0.5` with `"articulation": "legato"` on the arrival note.
- A scoop into a note: `"pitch_bend": [{"t":0,"cents":-200},{"t":0.25,"cents":0}]`. Rarely.

## Long notes
- Default vibrato starts a little after the note. `"expressive"` for the climax, `"subtle"` for calm endings, `"none"` for a cold, still tone.
- Swell and fade with track `dynamics` inside the note (messa di voce: `pp` → `ff` → `pp` points); the bow presses harder with the swell, so soft is darker and loud is brighter (less so above about F5). Without `dynamics` on the track the bow keeps one force for the whole note.

## Play it like a person
A score with exact beats, one tempo and one vibrato sounds like a machine even when every note is right. After the notes are written, make a performance pass. Shape by musical reason (phrase, peak, bow change), not by random jitter: `humanize` alone (keep it about 0.3) is not enough.

| What a player does | How to write it |
|---|---|
| **Breathes with the tempo** | Score `tempo_changes` every beat or two with `"ramp": true`: start a phrase at about 95% of the tempo, reach about 105% in the middle, relax to 85–90% over the last 10–15%. Linger on the peak note (about −8% around it). All tracks follow, so the accompaniment stays with the soloist |
| **Never lands exactly on the beat** | Move solo notes 5–20 ms late, drifting slowly from note to note rather than jumping; the peak note about 30 ms more. In a group of four sixteenths lean on the first: delay the other three by 0.03, 0.025 and 0.01 beat. Beats = seconds × bpm ÷ 60 |
| **Changes bow** | End a note about 30 ms before a re-bowed one, and 100 ms before a new phrase. Before a `legato` note leave no gap: after moving a note, stretch the previous one to meet it |
| **Shapes every phrase** | Track `dynamics` as an arch about 20% higher in the middle than at the ends, on top of the written level. Inside notes longer than 0.9 s add a swell: 0.9 × at the start, 1.1 × at 45%, 0.88 × at the end (levels as numbers) |
| **Weights notes** | `velocity` a little up (+0.04) on downbeats and when the line rises, down (−0.06) on the last note of a slur |
| **Varies the vibrato** | One object per note instead of a preset: `depth_cents` 12–30 and `rate_hz` 5.2–6.2, both growing with loudness; `delay_sec` 0.05–0.35, later on longer notes; `"none"` under 0.35 s |
| **Finds the pitch** | On some long notes start 2–6 cents off and settle within 0.12 s with `pitch_bend`. More than that is out of tune |
| **Slides rarely** | A 0.12 s `glide_beats` into the peak notes only |

Keep it small: each change should be hard to point at by itself. Write the pass with a script if you can, since it touches every note. `string_section` follows the same tempo curve and phrase arch, with a breath (about 90 ms) at phrase ends, and stays closer to the beat than the solo.

## Register
| Range | Sound | Use |
|---|---|---|
| G3–C#4 (G string) | dark, full | warm low melodies, colour under a lead |
| D4–E6 | singing, even | main melodies |
| above E6 | bright, thin, piercing | climaxes; give it `f` and short phrases |

## Techniques
| Technique | Use for | JSON |
|---|---|---|
| staccato / spiccato-like | light, bouncy notes | `"articulation": "staccato"` |
| hammered attack (martelé-like) | strong, separate notes | `"articulation": "marcato"` or `"accent"` |
| flick ending (the bow speeds up and flies off the string) | a sharp finish: the last note of a phrase or of the piece | `"addons": {"bow.flick": 1}` on that note (0.5 = gentler). The end swells by several dB and the string rings on, so leave a rest after it. Once per phrase |
| lifted notes (portato: the bow leaves the string for a moment and lands softly) | gently separated repeated notes, sighing lines | `"addons": {"bow.lift": 1}` on each of those notes, not `legato`; best on notes of 0.3 s or longer. The gap is made for you: keep `duration_beats` full |
| bowed tremolo | tension, shimmer; works at every dynamic | `"articulation": "tremolo"` |
| trill | ornament on a held note (whole tone above) | `"articulation": "trill"` |
| sul ponticello | eerie, glassy; best on tremolo, trills, fast notes | `"articulation": "sul_ponticello"`, tremolo: add `"addons": {"tremolo": 1}` |
| col legno | percussive ticks in rhythmic passages | `"articulation": "col_legno"` |
| harmonics | flute-like, silvery high notes | `"articulation": "harmonics"`, `"vibrato": "none"` |
| con sordino | veiled, softer, darker | `"addons": {"mute.string": 1}` (not with sul ponticello: the mute removes the highs it needs) |
| pizzicato | plucked notes inside a bowed part | `"articulation": "pizzicato"` (short ring; its attack peaks well above bowed notes at the same velocity, so keep velocity moderate) |
| rough bow | raw, scratchy intensity | `"addons": {"bowed.jitter": 1}` |

## Partners
- Over `string_section` chords: keep the chords an octave below the solo line, and make the solo track the loudest. In lyrical music give the section room and keep the solo close: score `reverb` about 0.5, the section on `"row": "middle"`, the solo's `reverb_send` about 0.5.
- With `cello`: let the cello answer in the gaps or move in long notes against the violin line.

## Avoid
- Portamento on every leap; it turns into a smear.
- Long tremolo or sul ponticello passages without a return to normal bowing.
- Vibrato on short notes, or harmonics with `"expressive"` vibrato.

## When the rules change
- **Grid music (EDM, chiptune, battle ostinato, loops):** skip the tempo curve and late notes from "Play it like a person"; keep the velocity, dynamics and vibrato shaping.
- **Fast tempo, think in seconds.** Measured in `model` (single notes, humanize 0, no reverb; time for the 5 ms RMS to reach −6 dB of the held level): 25–45 ms on G3–E5, about 10 ms above E5; `staccato`, `accent` and `marcato` speak about as fast. Re-bowed notes of ~0.1 s or longer reach within 3 dB of full tone, so sixteenths (15 ÷ bpm seconds in x/4) stay clear up to ~165 bpm and are only ~1 dB lighter at 180 bpm. The violin is the string that can carry a 150–180 bpm sixteenth ostinato: default articulation plus `accent` on each beat.
- At those speeds `staccato` notes are cut to 45% and measured 4–5 dB quieter at their peak than plain notes; use it for a light, ticking texture, not for the driving part.
- Slurred (`legato`) notes skip the bow attack entirely (4 ms ramp in the model), so a fast scale run slurred in groups of 4–8 is the cleanest way to write runs at any tempo.
- **Rhythmic ostinato instead of melody:** repeated notes in the middle register (D4–A5), `"vibrato": "none"` or `"subtle"`, accents on the pulse; this is a normal cinematic role, not a misuse.
- **Folk / fiddle style:** usually little or no vibrato (`"subtle"`/`"none"`), short re-bowed notes with accents on off-beats, and slides or scoops into notes used freely; here the "one portamento per phrase" rule doesn't apply. Romantic/lyrical writing is the opposite: long slurs, vibrato on held notes.
- **`retro`:** the bowed attack is a fade-in: a plain note took 95–110 ms to reach −6 dB (A4–A5), while `accent`/`marcato` took 25–75 ms. For fast passages in `retro`, write accents or marcato, or slur. `vibrato: "none"` can't remove the built-in vibrato there, and pizzicato, harmonics, sul ponticello and col legno play as normal bowed notes.
- **`chip`:** every articulation speaks in ~10–20 ms; techniques play as plain notes.

## Sources
- https://timbreandorchestration.org/isfee/extreme-orchestration/bowed-strings/instruments/violin
- https://timbreandorchestration.org/isfee/extreme-orchestration/bowed-strings/alternative-timbres
- https://personal.stevens.edu/~abrick/orchestration1/files/HMU397_notes_02b.html
- https://philharmonia.co.uk/resources/instruments/violin
- https://www.thestrad.com/improve-your-playing/slide-rules-10-thoughts-on-portamento/7198.article
- https://en.wikipedia.org/wiki/American_fiddle (fiddle style: little vibrato, rhythmic accented bowing, slides)
- "Play it like a person": design values from one performance pass that a listener judged much more human than the plain score; not measured from recordings.
- Speak times: measured with `renderMusicToFile` (see "When the rules change"). Ostinato roles: general guidance.

## Example (4 bars, A minor, 72 bpm)
A slurred falling-and-rising phrase, one upward portamento into the peak A5, a re-bowed accent at the cadence, and a long A4 that fades. It is written as a performance: the tempo breathes and slows at the end, notes sit slightly late, the bow lifts before the cadence, each long note has its own vibrato, and the peak and last note swell.

```json
{
 "bpm": 68,
 "time_signature": "4/4",
 "style": "model",
 "reverb": 0.3,
 "humanize": 0.3,
 "length_beats": 16,
 "tempo_changes": [
  { "beat": 0, "bpm": 68 },
  { "beat": 4, "bpm": 74, "ramp": true },
  { "beat": 7, "bpm": 75, "ramp": true },
  { "beat": 8.5, "bpm": 67, "ramp": true },
  { "beat": 10, "bpm": 73, "ramp": true },
  { "beat": 12, "bpm": 68, "ramp": true },
  { "beat": 16, "bpm": 56, "ramp": true }
 ],
 "tracks": [
  {
   "name": "violin",
   "instrument": "violin",
   "volume": 0.8,
   "dynamics": [
    { "beat": 0, "level": 0.46 },
    { "beat": 1, "level": 0.54 },
    { "beat": 4, "level": 0.5 },
    { "beat": 6, "level": 0.6 },
    { "beat": 8.05, "level": 0.7 },
    { "beat": 9, "level": 0.84 },
    { "beat": 10, "level": 0.72 },
    { "beat": 12, "level": 0.62 },
    { "beat": 13, "level": 0.5 },
    { "beat": 14.2, "level": 0.54 },
    { "beat": 16, "level": 0.3 }
   ],
   "notes": [
    {
     "bar": 1,
     "pitch": "E5",
     "start_beat": 0.01,
     "duration_beats": 1.505,
     "velocity": 0.66,
     "vibrato": { "depth_cents": 17, "rate_hz": 5.5, "delay_sec": 0.2, "amp_depth": 0.04 },
     "pitch_bend": [
      { "t": 0, "cents": -4 },
      { "t": 0.1, "cents": 0 }
     ]
    },
    {
     "bar": 1,
     "pitch": "D5",
     "start_beat": 1.515,
     "duration_beats": 0.505,
     "velocity": 0.62,
     "vibrato": { "depth_cents": 12, "rate_hz": 5.4, "delay_sec": 0.1, "amp_depth": 0.04 },
     "articulation": "legato"
    },
    {
     "bar": 1,
     "pitch": "C5",
     "start_beat": 2.02,
     "duration_beats": 0.995,
     "velocity": 0.62,
     "vibrato": { "depth_cents": 15, "rate_hz": 5.6, "delay_sec": 0.14, "amp_depth": 0.04 },
     "articulation": "legato"
    },
    {
     "bar": 1,
     "pitch": "B4",
     "start_beat": 3.015,
     "duration_beats": 0.995,
     "velocity": 0.58,
     "vibrato": { "depth_cents": 14, "rate_hz": 5.3, "delay_sec": 0.15, "amp_depth": 0.04 },
     "articulation": "legato"
    },
    {
     "bar": 2,
     "pitch": "A4",
     "start_beat": 4.01,
     "duration_beats": 1.505,
     "velocity": 0.62,
     "vibrato": { "depth_cents": 16, "rate_hz": 5.4, "delay_sec": 0.22, "amp_depth": 0.04 },
     "articulation": "legato"
    },
    {
     "bar": 2,
     "pitch": "C5",
     "start_beat": 5.515,
     "duration_beats": 0.505,
     "velocity": 0.65,
     "vibrato": { "depth_cents": 13, "rate_hz": 5.5, "delay_sec": 0.1, "amp_depth": 0.04 },
     "articulation": "legato"
    },
    {
     "bar": 2,
     "pitch": "E5",
     "start_beat": 6.02,
     "duration_beats": 1.48,
     "velocity": 0.72,
     "vibrato": { "depth_cents": 20, "rate_hz": 5.7, "delay_sec": 0.18, "amp_depth": 0.04 },
     "articulation": "legato"
    },
    {
     "bar": 3,
     "pitch": "A5",
     "start_beat": 8.05,
     "duration_beats": 1.97,
     "velocity": 0.86,
     "vibrato": { "depth_cents": 30, "rate_hz": 6.1, "delay_sec": 0.16, "amp_depth": 0.04 },
     "articulation": "legato",
     "glide_beats": 0.15,
     "//": "the one portamento, and the latest arrival: the peak"
    },
    {
     "bar": 3,
     "pitch": "G5",
     "start_beat": 10.02,
     "duration_beats": 0.995,
     "velocity": 0.76,
     "vibrato": { "depth_cents": 22, "rate_hz": 5.9, "delay_sec": 0.12, "amp_depth": 0.04 },
     "articulation": "legato"
    },
    {
     "bar": 3,
     "pitch": "F5",
     "start_beat": 11.015,
     "duration_beats": 0.955,
     "velocity": 0.68,
     "vibrato": { "depth_cents": 18, "rate_hz": 5.6, "delay_sec": 0.13, "amp_depth": 0.04 },
     "articulation": "legato"
    },
    {
     "bar": 4,
     "pitch": "E5",
     "start_beat": 12.01,
     "duration_beats": 1.01,
     "velocity": 0.7,
     "vibrato": { "depth_cents": 17, "rate_hz": 5.5, "delay_sec": 0.14, "amp_depth": 0.04 },
     "articulation": "accent",
     "//": "new bow stroke marks the cadence"
    },
    {
     "bar": 4,
     "pitch": "A4",
     "start_beat": 13.02,
     "duration_beats": 2.98,
     "velocity": 0.58,
     "vibrato": { "depth_cents": 12, "rate_hz": 5.2, "delay_sec": 0.35, "amp_depth": 0.04 },
     "articulation": "legato",
     "//": "narrow, late vibrato; fades with the dynamics"
    }
   ]
  }
 ]
}
```
