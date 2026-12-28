# Arranging basics — every piece, every style

General arranging guidance for Oscilla. Each instrument can follow its own guide and the whole piece can still be a mess: most problems come from how the parts sit together. Read this once per piece, then the guides of your instruments and mood.

## Plan before notes
Write a short plan before the first note, one row per section:

| Section | Bars | Tracks playing | Melody | Harmony bed | Busy layer | Bass |
|---|---|---|---|---|---|---|
| intro | 1–4 | 3 | oboe | strings | — | contrabass |
| A | 5–12 | 6 | violin | horn | cello 8ths | contrabass |
| climax | 21–28 | 9 | violin + flute 8va | strings | harp | contrabass + trombone |

Decide here how many tracks play where. The plan is where "11 tracks for 32 bars" gets caught.

## Roles
- One **melody** at a time. A **countermelody** moves when the melody holds, and rests or holds when the melody moves.
- One **harmony bed** per register: strings *or* choir *or* pad *or* horns holding chords. Two beds in the same octave blur into one thicker, muddier sound.
- One **bass**. A second low instrument doubles it exactly (octave or unison) or stays out.
- **Busy layers** (repeated eighths/sixteenths, arpeggios, ostinatos): usually one, two at most. When there are two, they differ in rhythm and register, e.g. a low eighth-note ostinato and a high sixteenth figure that rests on the beat.

## Doubling
- Double the melody with one other instrument (unison or octave) for colour or weight. Three or more on the same line is for one climax, not a whole section.
- Doubling a line in the same octave on similar instruments (two violins, violin + string_section) mostly makes it louder, not richer.

## Register
- Leave space between layers: bass below C3, harmony in C3–C5, melody above or around C5 (it can dip lower when the harmony moves aside).
- Low chords: keep wide intervals below C3 (octaves, fifths). Close voicings belong higher.
- Ringing instruments (harp, piano with pedal, bell, timpani, guitars, gayageum, geomungo, koto, odaiko, rin) take up more time than written: a harp note rings 1–2 s whatever its length. Count them as sustained layers.

## Space: a wide, grand sound
Grandeur comes from width, hall and contrast more than from loudness: turning everything up only makes it flat.
- **Leave out `pan`, `row` and `reverb_send`** on `model` tracks. The engine seats the players across the stage, wider when there are many (from 5 tracks, fully at 10), and sends each to the hall by its distance. Panned by hand near the centre with low sends, the same orchestra measured clearly narrower. Set `pan` only for an effect.
- **The hall does most of it.** Score `reverb` 0.4–0.5 for a grand orchestra with long lines (0.3 and below sounds close and dry). It is one value for the whole piece: when a fast ostinato gets blurred, lower that track's own `reverb_send` (about 0.4) instead of the hall.
- **Silence.** A general pause of one beat to one bar is strong; more than about 2.5 s with nothing playing sounds like the end or a mistake (`check_score` lists it).
- **Contrast.** Keep the start and the bars before the climax soft and thin (`dynamics` `p`, few tracks), so that the climax has room to grow.
- **Headroom.** If `limiter_max_reduction_db` is above about 3, lower `master_volume`: a mix pressed into the limiter loses its size.

## Density over time
- Start smaller than the peak and save the full ensemble for one climax, usually in the last third. A second peak, if any, is smaller.
- Contrast sections by **removing** instruments, not only by adding.
- Breath: in most styles, let the whole ensemble (or everything but one drum or pad) rest at phrase ends, a half beat or more every 4–8 bars. Exception: seamless loops and dance grooves keep a steady bed; there, breathe by dropping layers instead.

## Winds and brass: what to write, what the engine does
In `model`, for flute, clarinet, oboe, trumpet, french_horn, trombone, taepyeongso and shakuhachi:
- **Write the slurs.** `"articulation": "legato"` on a note joins it to the one before, in the same breath, without a new tongue stroke. A note without it is tongued. A lyrical phrase: first note plain, the rest `legato`.
- **Write the breaths as rests.** End the last note of the phrase a quarter to half a beat early, or leave a rest. There is no "breathe" mark: a gap of 0.1 s or more is a breath.
- **The engine does the rest.** Before the gap the air weakens and the note fades, the first note after it starts with fresh air, along a long breath the air sinks a little, and every note starts early enough to sound on its beat. Don't write that fade with `dynamics`, and don't move notes earlier.
- No rests at all = a player who never breathes: the line sounds mechanical. `check_score` lists such lines under `no_breath`, with their bars.

## Tempo and note length
The instrument guides give each one's speak time in seconds. At fast tempos, give short notes to instruments that speak fast (violin, clarinet, oboe, xylophone, pizzicato, synths, closed hi-hat) and long notes to slow ones (cello, contrabass, horn, trombone, string_section, choir, pads). Seconds per beat = 60 / bpm.

## Check without rendering
`check_score` (CLI: `oscilla check score.json --section-bars 4`) reads the score instantly: average active tracks, busy tracks (4 or more notes in a bar), fast tracks (3 or more notes a second) and sustained layers per section, how often the ensemble is silent, and suspects with bar numbers (semitone clashes, notes out of range or past the end, winds without a breath, harp, bell and guitar notes ringing into the next chord, long silences, staccato that comes out quiet, `bar` tags that don't match `start_beat`). Use it after every section and compare it with your plan and the mood guide's density targets. It is information, not a grade: a clash can be a suspension you want, so look before changing anything.

## Render budget
- Render at milestones, not after every edit: after the first full section and after the whole piece.
- After fixing what the render reports, render once more. If problems remain, stop and list them in the report instead of rewriting again.

## Check the sound
`render_music` returns `audio_check` (CLI: `oscilla render score.json --check`), measured from the rendered sound:
- **Melody:** its `heard_pct` should be high in every section. `covered_in` names the bars and the tracks covering it: turn those down, move them to another register or thin them out.
- **Everything else:** the melody should be high, but low is normal for accompaniment, percussion, pads and doublings (a soft drum part at 20–30 % is fine). Never turn a track up just to raise its `heard_pct`.
- **Notes:** `off_pitch`, `octave_up` (the octave above drowns the note: a sudden beep) and `barely_sounding` list notes that did not come out as written; try another register, length or articulation.
- **Shape:** compare `loudness_lufs` per section with the plan (is the climax the loudest?), and look at `silent_gaps` and, for loops, `loop_seam`. A level step at the seam is normal, because a downbeat is louder than the beat before it: act only when `click` or `level_step_unusual` is true (the step is compared with the piece's other barlines).

It measures; it does not hear beauty. Whether it sounds good stays **unverified**.

## Report
For each goal you set before writing: **achieved**, **missed** or **unverified**, with evidence from the score (bars, ranges, which tracks play where), `check_score` (density, silence) or the render (warnings, `clipped_samples`, `limiter_max_reduction_db`, `audio_check`). You can't hear the result: anything about how it sounds is **unverified**.

## When the rules change
- Genres differ: dense counterpoint (several busy, independent lines), heavy rock and dance music stack busy layers on purpose, and loops avoid silences. Follow the mood guide when it says so.
- Short cues (under 8 bars) and loops don't need a density curve.
- A solo instrument piece has no roles to share: the guides for that instrument are the whole job.

## Sources
- General arranging and orchestration practice, written as guidance, not rules from one source.
- Density figures above come from analysing scores rendered with Oscilla; ring and speak times are measured in each instrument guide.
