# Drum Sound Plan (pre-development plan)

Written: 2026-12-18. This document covers planning only. No code changes yet.

## 0. One-line summary

**Start by tuning the existing physical drum kit by ear.** Then add playing techniques (rimshot, ghost notes, hi-hat openness, etc.), and finally add more kit types (jazz, rock, orchestral percussion). Each stage needs a listening OK before moving to the next.

## 1. Current state

| Item | Status |
|---|---|
| Engine | The `model` style drum_kit is already a physical model (`src/model/physical/drums.ts`, `instruments/drums_phys.ts`) |
| Drums (kick, snare, toms) | Circular membrane modes + air loading + two-head coupling + stick/beater contact (Hunt–Crossley) + tension modulation (pitch drops at the strike) |
| Snare wires | One-sided contact against the resonant head → buzz from separating and colliding |
| Cymbals, hi-hat | Feedback delay network (FDN) with nonlinear allpass. Harder hits spread more and get rougher |
| Side stick, clap | Bar modes / a few palm collisions + a small room |
| Sound count | 17 GM drum map sounds (2 kicks, 2 snares, rimshot, clap, 6 toms, 3 hi-hats, crash, ride) |
| Tuning knobs | 16 (`DRUM_PARAMS`: kickHz, kickDecay, kickBeater, snareHz, snareTension, wires, tomLow, hatDecay, cymbalChaos …), adjustable with sliders in studio `/model` |
| Listening record | The old additive drums were rejected ("the percussion other than drums is good"). **The physical drums have only a comparison file (`out/ab/drum_kit_phys.wav`); no listening review yet** |
| Known weaknesses | ff mix limiter 1.95 dB (more than other instruments); no hi-hat openness, choke, ghost notes or rimshot; the "shhh" texture of the cymbal tail may be lacking because there is no FM wobble (research note) |

## 2. Principles (unchanged from earlier decisions)

- **Use design values only.** Do not use numbers measured from recordings. Keep recordings alongside for ear comparison only.
- **Fix the structure.** Do not cover up "sounds fake" with a noise layer or output EQ/filters. Fix the physical structure: membranes, plates, contact, air.
- **Rough sound only on hard hits.** Cymbal spread, snare buzz and kick click must grow naturally with velocity.
- **Tests = showcase only.** Run the showcase test at the end of each stage.

## 3. What good drums sound like (listening checklist)

| Instrument | Should hear | Should not hear |
|---|---|---|
| Kick | A 50–60 Hz "boom", pitch dropping slightly at the first instant, a beater "thock" | A sine "bloop", long droning |
| Snare | Head "crack" + wire "tssh" as one body; wire share changes with velocity | Head and wires sounding separate, white-noise "shhh" |
| Toms | A pitched "toom" + pitch drop, pitch intervals between toms | Electronic-tom "pyoong" |
| Hi-hat | Closed "chick", open "tsssss", pedal "chek" | A metallic lump of sines (a "sine cloud") |
| Crash, ride | Crash "kshhh" spreading, ride "ting" + gentle wash | Fixed-pitch metallic tone, tail cutting off abruptly |
| Whole kit | One person playing in one room; a beat you can listen to for a long time without fatigue | Identical repeated hits like a sample loop (machine-gun effect) |

## 4. Stage plan

### Stage 1: Listen to and tune the current kit (first)
- **Task:** Render 3 short drums-only demo beats (slow ballad, 8-beat pop, fast rock fill). Also make a pp→ff velocity ladder per piece.
- **Tuning:** Adjust with the 16 knobs in studio `/model` based on listening feedback. Change the structure only for problems the knobs cannot fix.
- **Also check:** Repeated hits at the same velocity vary slightly each time (avoid the machine-gun effect). Hits currently vary per seed, but variation within a run of repeated hits is to be verified.
- **Output:** `out/ab/drum_beats_v8_*.wav`, updated defaults.

### Stage 2: Playing techniques
Add techniques that drummers actually use. In priority order:

| Technique | How to use it (score) | What differs physically |
|---|---|---|
| Ghost note | Automatic at low velocity | The stick lands slower and lighter → likely already handled by the contact model; just verify |
| Rimshot | `articulation: "accent"` or a new technique | Stick hits head and rim at once → rim pulse + head |
| Hi-hat openness | Continuous value 0 (closed) to 1 (open) | Only the gap and contact damping between the two plates change (same plates) |
| Hi-hat/cymbal choke | `articulation: "choke"` (already exists; verify it applies to drums) | Hand grabs the cymbal and damping rises fast |
| Flam, drag | Short pre-hit like a grace note | Two contacts on the same drum tens of ms apart |
| Roll | `tremolo` (already exists) | Alternating sticks, velocity difference per hand |
| Ride bell | New note number or technique | Hit the plate center (thick part) → different mode set |
| Brushes | New technique | Wide-area contact + friction sweeping the head (hardest; last) |

### Stage 3: Groove (score-side helpers)
Even with good sounds, mechanical timing sounds fake.
- Hi-hat accent pattern (strong-weak-medium-weak), swing ratio, micro-timing of kick and snare (push/pull).
- `humanize` currently applies the same randomness to every instrument. Decide whether to add drum-only groove presets (straight, swing, shuffle, laid-back).
- Add drum pattern examples (one bar per genre) to the existing SKILL.md.

### Stage 4: More kit types (optional)
Presets on the same physical model that change only size, heads and tuning:
- **Jazz kit:** small kick (18"), tuned high, long ride
- **Rock kit:** large toms, thick heads, short decay
- **Orchestral percussion:** gran cassa (large bass drum), orchestral snare, suspended cymbal, tam-tam (gong)
- **Other candidates:** tambourine, shaker, cajón, congas/bongos, triangle
- Decide whether to split by instrument name (`drum_kit_jazz`) or by track option (`kit: "jazz"`).

### Stage 5: Drum space (optional)
- Currently every piece comes from one point and goes to the hall reverb. Real recordings use overhead + room mics, so each piece has its own left/right position.
- Per-piece stereo position (drummer or audience perspective), small-room ambience for drums only.
- Look at the 1.95 dB limiter issue here too (level design for the high-peak kick and snare).

## 5. Open decisions (user decides)

1. **Which drums are the goal?** Game BGM pop/rock kit / light acoustic (film-score style) / orchestral percussion / all
2. **Stage 1 demo beat genres:** besides ballad, pop and rock, any others (waltz, jazz swing, march, etc.)
3. **Split kit types by instrument name or keep them as a track option?**
4. **Include electronic drums (808, 909, chiptune drums) in this scope?** They currently live separately in the `retro` and `chip` styles

## 6. Done criteria

- The user listens to each stage's demo and says OK.
- Showcase test passes; drum ff mix limiter < 1.5 dB.
- Document how to use new techniques in SETTINGS.md and SKILL.md.

## 7. Progress log

### 2026-12-18: Kick, snare, hi-hat (user listening OK)
Subagents tuned the physical kit (`physical/drums.ts`, `instruments/drums_phys.ts`) on separate copies and the results were merged. Comparison files are in `out/ab/drums_v8/`.

- **Snare:** Wires changed to a 20-strand distributed system (`WireDef.strand`); they lock to the head and ring within about 5 ms. Wire share rises with velocity (ghost −16 dB → backbeat −2 dB). Position and speed scatter per hit. User: "usable with some touch-up".
- **Kick (L1, 5th pass + tuning):** The user's target is "a deep 'kuuung' like club bass"; 40–80 Hz carries the weight, and 150–600 Hz is boxy sound, so it was reduced.
  - Why it sounded like "tom 1": the air "breathing" mode of the unported shell rose to 160 Hz and dominated the attack → large port in the resonant head (air 0.06).
  - Strike point 0.36a, pillow-damped batter, felt loss (`Beater.relDamp`), opt-in cap and update interval for tension modulation (`glideMax`, `glideBlk`).
  - Tail 47 Hz, T60 about 3 s, pitch drop about 4.5 semitones on hard hits. In-kit level +8 dB (LEVEL.kick 8).
- **Hi-hat:** Upper and lower plates (`PlateDef.pair`, a passive nonlinearity that mixes lines through edge contact); the pedal is a plate drop (`PlateHit.drop`). Sine cloud removed, brightens with velocity, repeated-hit correlation 0.6 → 0.2–0.4.
- **Shared:** The engine's style normalization matches the whole kit to the power of kick, snare and closed hat (36/38/42), so changing one piece also shifts the absolute level of the others slightly.

### 2026-12-18: Drum add-ons + physical kit registered
- Add-ons: `hat.open` (half-open), `snare.off`, `snare.buzz`, `drum.flam`, `drum.drag`, `kick.mute`. The physical model receives weights through `NoteInfo.addons` (`AddOnDef.physical`, per-piece validation with `pieces`). Usage is in songs/SETTINGS.md.
- Registered `DRUM_PHYS_MODELS = { drum_kit }`. model-style drums = physical kit. Kick, snare and hi-hat hashes identical before and after registration. Showcase test passed.

### Not done yet
- Toms, crash, ride and clap not touched yet (they are in the physical kit but not tuned).
- A buzz roll is the sum of separately rendered repeated hits (no interaction on a moving head). Kick `pitch_bend` has no effect on the physical path.
