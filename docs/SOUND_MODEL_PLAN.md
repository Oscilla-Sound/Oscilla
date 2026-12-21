# Instrument Sound Model Redesign Plan (pre-development)

> Scope: planning only. Code is written after this document is finalized.
> Version: v3 (v2 + remaining decisions finalized + external review applied: render pipeline, source/resonator split, computation pruning, family count cleanup)

## Final decisions

| # | Decision | Effect on this document |
|---|---|---|
| 1 | **Rebuild from scratch** | Existing measured data (`*Data.ts`) is not carried over to the new engine |
| 2 | **All instruments** (list in section 1) | Proceed from a shared engine per family → per-instrument parameters |
| 3 | **Phase is a per-family rule** (`phaseRule`, 4-3) | No phase tables |
| 4 | **Recordings are not used as data (including CC0 and CC BY)** | Every value is a **design value** (physical principle + tuning by ear) |
| 5 | Choir **on hold** | Removed from the list (a sung "aah" voice, not speech) |
| 6 | **Local listening comparison is allowed** | Listen side by side with a recording and judge only "is it close". No numbers are taken |
| 7 | **Keep the existing measurement engine for now** | Decide whether to delete it after the new engine replaces each instrument (current expectation: delete) |

### Rules for using recordings (details of decision 4)

- **Allowed:** listening to recordings locally, or placing them next to our sound to compare "close/far".
- **Not allowed:** putting numbers measured from recordings (harmonic tables, times, curves) into data files. Copying measured numbers and calling them "design values" is also not allowed.
- **Basis for design values:** formulas and parameters derived from how the sound is produced (section 3), plus results of tuning by ear. Write "design value, basis: …" in the header of each data file.
- As a result, the recording credits in `NOTICE` (VSCO-2 CE, MuldjordKit, etc.) are not needed for the new engine.
- Trade-off: accuracy may be lower than the measurement approach. In return, **there are few parameters with clear meaning**, so they are easy to tune by ear. That makes the studio tool (listen and tune) the key tool of this design.

---

## 0. Core structure: "base tone + add-ons"

```
sound(t) = Σ_k  A_k(t) · sin(φ_k(t))   +   noise add-on(t)

A_k(t) = base_tone_k(pitch, velocity)  ×  add-on amplitude effects(t)
f_k(t) = base-tone partial frequency_k(pitch)  ×  add-on pitch effects(t)
```

| Layer | Definition | Change over time | Example |
|---|---|---|---|
| **Base tone (section 4)** | Rules for partial frequency ratios, levels and phases. No noise, vibrato or envelope | **None** (can repeat forever) | Trumpet f = harmonic series with −6 dB/oct slope + 1.2 kHz emphasis |
| **Add-on (section 5)** | A **time function** that changes the base tone | Yes | Brightening over the first 0.12 s, vibrato, tail, decay |

- Technique = add-on combination + parameters + weights.
- Note connection (legato, glide, cutting the previous note on monophonic instruments) is a renderer-stage add-on.
- Space (stereo, hall) is in the mix stage, outside the instrument.

### 0-1. Base tone = source × resonator (split into two parts)

| Part | Reference | During vibrato/glide | Example |
|---|---|---|---|
| **Source** | Harmonic **number** n | **Moves with** the pitch | Bowed sawtooth 1/n, clarinet odd harmonics, brass slope by velocity |
| **Resonator** | **Absolute frequency** in Hz | **Stays in place** → partials grow and shrink as they pass over it | Violin body, brass bell, oboe formant, mute |

- The resonator is looked up again at every moment with the **actual partial frequency f_k(t)**. This is what gives string instruments their shimmer during vibrato. (If source and resonator are multiplied in advance, the resonance curve moves with the pitch and the shimmer disappears.)
- Mutes, bodies, bells and formants are all on the "resonator" side.

### 0-2. Render pipeline (fixed order)

Effects of the same type combine regardless of order (5-2). There are dependencies **between types**, so the order below is fixed. One add-on can act in several stages (e.g. fluctuation in stages 3, 4 and 6).

| Stage | What it does | Add-ons involved |
|---|---|---|
| 1. transition | Decide when the previous note is cut and the start pitch of legato/glide | legato, glide |
| 2. source lookup | Compute the partial list (levels by number, frequency ratios, phase rule) from pitch and velocity | — |
| 3. pitch | Compute instantaneous frequency f_k(t) (sum of cents) | onset-pitch, vibrato, fluctuation, ensemble detune, pitch_bend |
| 4. spectrum | Sum dB per partial. **The resonator is looked up here with f_k(t)** | dynamic morph, onset-spectrum, partial decay, fluctuation, mute/body/bell (resonator) |
| 5. synthesis + noise | Sum sines, add noise | breath/bow/air, strike |
| 6. amp | Multiply overall level | attack, fluctuation, beating, tremolo, release / choke |

- Stage 6 level **also applies to noise** by default (breath starts and ends with the note). Noise with its own envelope, such as strike noise, is an exception via `followsAmp: false`.
- Phase: set by the phase rule at note start and **not changed within the note.** Crescendo (dynamic morph) and register interpolation change only levels. So no phase cancellation makes the sound drop out during blending.

### 0-3. Computation pruning (performance + anti-aliasing)

- Partials above the **cap (default 0.45 × sample rate ≈ 19.8 kHz)** are not computed. Vibrato or glide can cross it briefly, so fade quickly near the cap (prevents clicks and aliasing).
- Partials more than **−60 dB below** the strongest partial of the note are not computed. Fade at the threshold so there is no dropout when crossing it during a crescendo.
- For sine computation, consider phase accumulation + table lookup or a recursive oscillator instead of `Math.sin` (decide after measuring in P1).
- Computation scales with **simultaneous notes × remaining partials**, not "number of tracks". In P1, measure render time with a 20-track stress score and set a budget.

### Relation to the reference proposal (summary from another session)

Because of decision 4, the reference proposal's "formula + parameters" approach is actually close to this direction. Some parts are adopted and some are changed.

| Adopt | Change (reason) |
|---|---|
| The 4 main family groups, shared `NoteEvent`, `choke` technique, ensemble detune, per-harmonic decay, inharmonic ratios, pitch drop | `Math.random()` → seeded random numbers (same score = same file) |
| Rule that high harmonics grow with velocity | One velocity-linked lowpass filter → per-family spectral formulas (a filter cuts the highs wholesale) |
| Idea of brass saturation (`tanh`) | Do not apply it to the waveform directly; express it as a **"velocity → spectral slope"** rule (easier to tune and predict). As an add-on if needed |
| Per-instrument preset dictionary | Hand-written harmonic arrays → harmonics computed from a few **meaningful parameters** (changes naturally across the range) |
| Legato slide | Fixed 65 ms slide → cut the previous note + hold, then move fast (an approach already verified) |

---

## 1. Instruments to build

**11 families by sound production principle**: 10 acoustic (air jet, single reed, double reed, lip, bowed, plucked, struck string, membrane, bar, metal plate) + 1 electronic. Voice is on hold. The organ (flue pipes) goes in the air jet family.

| Family (per section 3) | Instruments | Range |
|---|---|---|
| Air jet | flute, organ | C4–C7 / C2–C6 |
| Single reed | clarinet | D3–A#6 |
| Double reed | oboe | B♭3–G6 |
| Lip (brass) | trumpet, french_horn, trombone | F#3–D6 / F2–F5 / E2–F5 |
| Bowed | violin, cello, contrabass, string_section | G3–A6 / C2–E5 / E1–G3 / C3–A6 |
| Plucked | harp, pizzicato | C2–C7 / G2–A5 |
| Struck string | piano | A0–C8 |
| Membrane | timpani, drum_kit (kick, snare, toms) | D2–C4 / GM drums |
| Bar | xylophone, bell (glockenspiel) | F4–C7 / C5–C8 |
| Metal plate | drum_kit (hi-hat, crash, ride) | GM drums |
| Electronic (the principle is the design) | bass_synth, lead_8bit, fm_ep, pad_strings, synth_brass | — |
| ~~Voice~~ | ~~choir~~ | **On hold** |

Second-round candidates: bassoon, tuba, piccolo, marimba, saxophone (reuse the same family engines).

---

## 2. Usage and techniques per instrument

Technique names keep the current score schema (`articulation`, `vibrato`, `glide_beats`, `pitch_bend`, `dynamics`); new techniques only add names.

| Instrument | Main role | Techniques (✔ in the current schema, ○ candidate to add) |
|---|---|---|
| flute | Melody, ornament | ✔ normal, staccato, legato, vibrato, glide / ○ flutter tongue, trill |
| clarinet | Melody, inner voice | ✔ normal, staccato, legato, glide / ○ subtone, trill |
| oboe | Melody | ✔ normal, staccato, legato, vibrato / ○ trill |
| trumpet | Fanfare, melody | ✔ normal, staccato, accent, marcato, legato, vibrato, fall/doit/scoop (pitch_bend) / ○ mute (straight, harmon), flutter, shake |
| french_horn | Harmony, melody | ✔ normal, staccato, legato / ○ stopped, mute, rip |
| trombone | Harmony, low melody | ✔ normal, staccato, legato, glide (slide) / ○ fall, mute |
| violin / cello / contrabass | Melody, bass | ✔ normal, legato, staccato (spiccato), tremolo, vibrato, glide / ○ pizzicato, col legno, sul ponticello, harmonics, mute, trill |
| string_section | Harmony | Same as above + ensemble |
| harp | Arpeggio | ✔ normal / ○ glissando, harmonics, choke |
| piano | Harmony, melody | ✔ normal, staccato / ○ sustain pedal, una corda |
| timpani | Rhythm, roll | ✔ normal, tremolo (roll) / ○ choke, pedal glissando |
| drum_kit | Rhythm | ✔ GM map, roll / ○ rimshot, ghost notes, hi-hat openness, choke |
| xylophone / bell | Ornament | ✔ normal / ○ roll, mallet hardness |
| organ | Harmony | ✔ sustained notes / ○ stop selection |

Deliverable: a one-page card per instrument (range, role, technique list, add-on combination for each technique).

---

## 3. How each instrument produces sound

Principle → **base tone formula (source / resonator)** → **required add-ons**. All values are design values. 11 families (voice on hold).

| Family | How sound is produced | Skeleton of the base tone formula | Required add-ons |
|---|---|---|---|
| Air jet (flute, organ) | An air jet oscillates at the edge of the embouchure (for organ, the pipe mouth) and drives the tube | All harmonics, steep slope (close to a sine). Slope gets gentler with velocity. Organ stop = sum of several pipes | Breath/wind noise, onset chiff, vibrato (flute, with amplitude) |
| Single reed | The reed opens and closes the tube entrance. The clarinet is a cylinder closed at one end | **Odd harmonics emphasized** in the low register; even harmonics recover toward the high register | Reed onset, breath (small) |
| Double reed | Two reeds beat against each other and drive a conical tube | All harmonics + fixed-frequency emphasis bands (formants) | Reed onset, vibrato |
| Lip (brass) | Lip vibration drives the tube. Harder blowing steepens the pressure wave and adds high harmonics. The bell radiates highs well | Harmonic series whose **slope changes strongly with velocity** + bell emphasis band | Onset timbre (bite), onset pitch, fluctuation, tail, mute |
| Bowed | The bow grabs and releases the string (stick-slip) → sawtooth string vibration + body resonance | 1/n harmonics × a body curve **fixed in frequency** (a few resonance peaks) | Vibrato shimmer, bow friction noise, onset scratch |
| Plucked | Free vibration of a string pulled and released | Harmonic distribution set by pluck position (e.g. 1/n², certain harmonics missing) | Per-harmonic decay, onset impact |
| Struck string | A hammer strikes a thick, stiff string | Partials = n·f0·√(1+B·n²) (inharmonicity B); hammer hardness sets high harmonics | Per-harmonic decay, two-stage decay, beating, hammer noise, pedal |
| Membrane | 2D vibration of a taut membrane → non-integer modes | Non-integer ratios (timpani are tuned close to integer ratios) | Per-mode decay, pitch drop, strike noise |
| Bar | Bending vibration of a free-free bar | Untuned bar 1 : 2.76 : 5.40 …; the xylophone tunes the 2nd mode to an integer multiple | Per-mode decay (fast), mallet impact |
| Metal plate | Dense inharmonic modes of a thin plate; hard hits spread energy upward | Dense inharmonic partials (close to noise) | Per-band decay, spreading spectrum, choke |
| Electronic | Oscillator + filter | Waveform formulas (square, sawtooth, FM) | Filter envelope, detune |

Deliverable: one page of principles per family + the parameter list of the base tone formula + the effect of each parameter on the sound.

---

## 4. Base tone per instrument

**Definition:** the sound of one unchanging moment. It is the same when repeated forever. No noise, vibrato, fluctuation or envelope.

### 4-1. Format: "formula + parameters", not tables

```
BaseTone(instrument) {
  source: {                                  // by harmonic number (moves with pitch)
    partials:  harmonic | ratios(...)        // integer multiples / non-integer ratio formula
    slope(dyn, midi):  dB/oct                // slope at which high harmonics weaken (by velocity and register)
    oddEven(midi):     even-harmonic cut dB  // cylindrical bores like the clarinet
    phaseRule:  "random" | "saw" | "pulse" | "square", align: 0..1   // 4-3
  }
  resonator: {                               // by absolute frequency (fixed; looked up with f_k(t))
    peaks: [{f, gain, width}]                // body, bell, reed formant
    cutoff(dyn):  Hz                         // sharply weaker above this
  }
}
→ given pitch, velocity and instantaneous frequency, it computes the list of partial levels
```

- For decaying instruments (plucked, struck, membrane, bar, metal plate), the base tone is **"one moment right after the hit"**. Decay is an add-on.
- About 5–15 parameters per instrument. The instrument card (section 2) also notes "raising this parameter sounds like this".

### 4-2. How values are set and checked

1. Set the shape of the formula from the principle (section 3).
2. Start with rough values derived from the principle.
3. Tune by ear in the studio tool, listening to **the base tone only**.
4. (Optional) Listen locally side by side with a recording and judge only "is it close". No numbers are taken.

### 4-3. Is phase needed? (explaining decision 3)

**Phase = when each harmonic peaks within one period.** With the same harmonic levels, different phases give different waveform shapes.

| | Content |
|---|---|
| When the ear barely hears it | **Steady sounds** in the mid and high range sound almost the same with different phases. The ear mainly hears harmonic levels |
| When the ear hears it | ① **Low notes**: several harmonics fall in the same auditory band, so aligned phases give a "brrr" buzzing, rough sound (brass ff, cello/bass, low clarinet). ② **Onset**: aligned phases give a "click" pulse. ③ When noise swells every period, those swells lock onto phase-aligned pulses (suspected in the analysis of the trumpet's grinding sound) |
| If stored as tables | A phase value per harmonic → twice the data, hard to tune by ear |
| **Final** | Instead of tables, **one phase rule per family** (`phaseRule`) + alignment amount `align` 0–1: brass = `pulse` (more aligned at higher velocity), bowed = `saw` (sawtooth), clarinet = `square`, flute = `random`. Phase is set at note start and not changed within the note (0-2) |

---

## 5. Technique add-ons per instrument

### 5-1. Shape of an add-on

```
AddOn {
  id: string
  slot: string                  // only one per slot (5-3)
  target: "amp" | "pitch" | "spectrum" | "noise" | "transition"
  params: { ... }               // design values (basis noted)
  weight: 0..1 (default 1)      // weight (5-2)
  curve(t, note) → effect       // time function, deterministic (fixed seed)
}
```

### 5-2. Using several together, and weights (question 1)

- **They can be combined.** The way effects combine is fixed per target:
  - `amp`: multiply (add in dB)
  - `pitch`: add cents
  - `spectrum`: add dB per partial
  - `noise`: add signals
- So within the same type (target), **the result is the same regardless of order.** The order between types is fixed by the 0-2 pipeline.
- **Weight (`weight`)**: multiplies the effect size. E.g. vibrato depth 30 cents × 0.5 = 15 cents, onset timbre +12 dB × 0.3 = +3.6 dB. 0 means off.
- Weight can be set in three places: instrument default → technique definition → a single note in the score. Later ones override earlier ones.

### 5-3. Add-ons that cannot be combined (question 2)

- **This can be configured.** Two mechanisms:
  1. **slot**: only one per slot. E.g. `vibrato` slot (none / normal / expressive), `envelope` slot (staccato / legato / normal), `mute` slot (straight / harmon / cup), `excitation` slot (arco / pizzicato / col legno).
  2. **excludes / requires**: declare combinations that cannot be used together even in different slots. E.g. `choke` ↔ `release-tail`, `pizzicato` ↔ `tremolo (bow)`, `staccato` → turns `vibrato` off automatically. `requires` example: `pedal` is piano only.
- On conflict: report an **error message** in the score validation stage (so an agent can fix the score). Never silently ignore.

### 5-4. Add-on catalog

| add-on | slot | target | Content | Family |
|---|---|---|---|---|
| attack | envelope | amp + spectrum | Level rise time, how late high harmonics come in | All |
| onset-spectrum (bite / chiff) | onset | spectrum | A different timbre at the onset → transitions to the base tone (hold and transition times) | Winds, strings |
| onset-pitch | onset-pitch | pitch | Start low/high and move to the target pitch | Winds, membrane (pitch drop) |
| vibrato | vibrato | pitch + amp (+ spectrum) | Rate, depth, onset delay, amplitude coupling, string body shimmer | Winds, strings |
| fluctuation | fluctuation | amp + spectrum + pitch | Slow irregular change on long notes | Sustained |
| breath / bow / air noise | noise | noise | Breath/bow sound between the sines: band, level, per-period swell | Winds, strings |
| dynamic morph | (automatic) | spectrum | Velocity change within a note → base tone velocity parameter changes over time | Sustained |
| release / tail | release | amp + pitch | Decay curve and wobble after the note is released | Sustained |
| partial decay | decay | spectrum | Per-partial decay rate, two-stage decay | Decaying instruments |
| beating | beating | amp | Small pitch differences between strings → beating | Piano |
| strike noise | strike | noise | Hammer, mallet, stick or fingernail impact | Decaying instruments |
| tremolo | tremolo | amp (+ re-strike) | Bow back-and-forth / mallet roll | Strings, timpani, bars |
| mute | mute | spectrum | Per-frequency filter curve | Brass, strings |
| choke | release | amp | Grab by hand to stop quickly | Metal plates, harp, timpani |
| legato / glide / cut previous note | transition | transition | Note connection for monophonic instruments | Monophonic instruments |
| ensemble | ensemble | pitch + amp | Detune, time offsets, vibrato phase offsets, stereo | String ensemble |

### 5-5. Technique = add-on combination (examples)

| Technique | Add-ons (weight) |
|---|---|
| normal | attack(1) + fluctuation(1) + vibrato(instrument default) + noise(1) + release(1) |
| staccato | attack(short) + onset-spectrum(1) + release(short), vibrato = none |
| accent | onset-spectrum(1) + onset-pitch(1) + level +2 dB |
| marcato | accent + 75% length |
| legato | transition(connected) + attack skipped |
| tremolo | tremolo(1) + vibrato(0.3) |
| pizzicato | excitation = pizzicato (plucked base tone) + partial decay + strike noise |

---

## 6. When the sound is not right (question 3)

**Sometimes changing the base tone is enough, sometimes not.** Where to fix depends on what feels wrong.

| What is wrong | Where to fix |
|---|---|
| Timbre of the sustained sound itself (dull, nasal, too bright) | **Base tone** parameters (slope, emphasis bands, odd/even harmonics) |
| Timbre difference between loud and soft | Velocity-dependent base tone parameters |
| Onset is flat / too strong | attack, onset-spectrum, onset-pitch |
| Sounds mechanical (too even) | fluctuation, vibrato, noise |
| Ending cuts off abruptly / drags too long | release / tail, decay |
| Transitions between notes are awkward | transition |
| Sense of space, grandeur | The mix stage, not the instrument |

- From the trumpet experience, the "grinding sound" was not in the base tone but in **onset-spectrum and fluctuation**. So the studio tool gets **per-layer solo/mute** (base tone only, base tone + attack, …) to find the problem layer by ear.

---

## 7. Process (proposal)

| Stage | Content | Check |
|---|---|---|
| P0 | Finalize base tone formulas, add-on format, combination rules, slot list (this document + interface draft) | User review |
| P1 | New engine skeleton + studio tool (per-layer solo/mute, parameter sliders) | Demo with one instrument's base tone |
| P2 | Per-family base tone formulas, per-instrument parameters (tuned by ear) | Listening OK per instrument |
| P3 | Implement add-ons, define technique combinations, add new technique names to the score schema | Listening OK on technique demo scores |
| P4 | Replace the old engine with the new one per instrument; clean up recording-based data and NOTICE credits | Tests pass + listening OK |

Shared rules: same score = same file (fixed seed). Mark data files with "design value, basis: …". Keep the old engine until replaced.

## 7-1. Progress (2026-12-17)

| Stage | Status |
|---|---|
| P0 | Done: `src/model/types.ts`, `docs/MODEL_INTERFACE.md` |
| P1 | Done: engine (`engine.ts`), generic add-ons, technique table and validation, `"model"` style wiring, studio `/model` page |
| P2 | Done (before listening check): base tone design values for 23 instruments. Choir on hold (uses `real`) |
| P3 | Done (before listening check): family add-ons, 7 new techniques, score `addons` field, conflict errors |
| P4 | Tests and docs done. **Replacing the existing `real` waits for user listening OK** (currently selected with `style: "model"`) |

Remaining: per-instrument listening tuning, hi-hat open/closed choke group, speeding up instruments with many slowly decaying partials (ride, harp).

## 8. Remaining decisions

None. Starting P0 (interface draft) waits for user instruction.

## Appendix: external review log (v3)

| Issue | Response |
|---|---|
| Computation for 80 partials × 20 tracks | 0-3 pruning (cap, −60 dB, fades); computation budget measured in P1 |
| Body resonance moving with vibrato | 0-1 source/resonator split; resonator looked up with f_k(t) |
| Phase cancellation when interpolating tables | No phase tables + phase fixed within a note (0-2) |
| Inconsistent family count | Unified to 11; organ merged into air jet (1, 3) |
| Add-on application order | 0-2 pipeline with 6 stages. Added the rule that applies level to noise, and the exception (`followsAmp`) |

### 7-2. Base sound redesign (v2, 2026-12-17)

First listening feedback: "the violin sounds like a wind instrument", etc. Literature research was redone for all 23 instruments, and the base sound (source, resonator, phase and default parameters) was changed. Add-on development was postponed.
- Basis and sources: `docs/research/{bowed,plucked,winds,perc,elec}.md`. Each value is marked as a literature value or design value; unchecked sources are left as "(to be verified)".
- Comparison files `out/ab/<instrument>_{v1,v2,real}.wav`: the same test phrase rendered with v1 (previous model), v2 (new model) and real (existing measurement engine).
- Update 2026-12-20: the `real` style was removed. `model` is the acoustic style, and `"style": "real"` renders as `model` with a warning.

### 7-3. Second listening round (v3, 2026-12-17)

Feedback: a little noise mixed in overall; low notes are fine but high notes are not; percussion other than drums is good; heavier overall.
- Noise: added `sustainDb` (default −9 dB) to the breath and bow add-ons to lower the breath/bow sound that keeps running after the onset. The noise ratio between harmonics dropped by about 9 dB (violin −22 → −31 dB, flute −30 → −39 dB).
- Shared engine voicing (winds, strings, piano, electronic; not percussion; design values):
  - Boost up to +4 dB below 150 Hz, tapering to 0 dB at 800 Hz.
  - Lower above 3 kHz at −3 dB/oct.
  - For notes whose fundamental is above about 400 Hz, keep the fundamental no more than 3 dB below the strongest harmonic.
- String body: high-side rising slope 4.5 → 2.5 dB/oct, resonance dip depth 18 → 12 dB, jaggedness σ reduced by about 1 dB.
- Piano: increased how much the hammer brightens toward the treble (f0^0.35 → f0^0.55).
- Comparison files: `out/ab/<instrument>_v3.wav`

### 7-4. Solo strings (v5, 2026-12-17)

Feedback: listening to the showcase, only violin, cello and contrabass "sound like winds" and "lack that 'ok'/'ong' (옥/옹) sound". String section and pizzicato were fine.
- Diagnosis: in a section, differences between players make the sound move, but a solo is a perfectly periodic waveform, so it sounds like a wind or synth. The bow sound also worked like wind breath (separately added band noise).
- `bowed.jitter` add-on (new, solo only): stick-slip period jitter (±3.5 cents, 140 values per second) and fast level fluctuation that moves independently per partial (larger for higher harmonics). This keeps the noise attached to the harmonics. Basis: aperiodicity research by McIntyre, Schumacher & Woodhouse (citation to be verified).
- Bow sound (solo): pulses with the slipping (pulse 0.9). Reduction after the onset is −5 dB.
- "ong": solo-only vowel voicing. For the violin, +4.5 dB around 380 Hz, −4 dB in the 1 kHz nasal band, −3 dB/oct above 4.5 kHz; shifted ×0.45 for cello and ×0.24 for contrabass. Basis: Dünnwald's quality bands (design value, citation to be verified).
- "ok": made the bow onset faster and rougher. Violin attack 0.06 → 0.03 s, cello 0.08 → 0.045 s, bass 0.11 → 0.065 s, with scratch raised slightly. Vibrato is pitch only, with no amplitude change, and starts earlier.
- Comparison files: `out/ab/{violin,cello,contrabass}_v5.wav`, `out/showcase_strings_v3.wav` and `out/showcase_strings_v5.wav` (string section of the showcase).

### 7-5. Switch to physical models (2026-12-17)

Listening result: additive sine synthesis did not produce the "ok/ong" of solo strings. Hearing a waveguide violin prototype, the user said "This is it!!! This is right!!!!". So a physical model path was added to the engine.
- Engine: `ModelSpec.physical(n, io)` renders the whole note directly.
  - Only pitch (cents) and gain from add-ons are passed as inputs. Per-harmonic dB and noise add-ons are not used.
  - Level: a reference note (velocity 0.7) is rendered once per 3 semitones for matching. With `ownLevel` on, the model sets it itself (inter-piece balance in the drum kit).
  - Shared DSP parts: `src/model/physical/dsp.ts`.
- Instruments switched to physical models:
  - Violin, cello, contrabass, string section: bow-string friction waveguide and modal body (`physical/bowed.ts`)
  - Harp, pizzicato (including per-instrument solo pizzicato): plucked string waveguide, two polarizations (`physical/plucked.ts`)
  - Piano: nonlinear felt hammer, dispersive allpass string, 1–3 coupled strings per note, commuted soundboard, damper (`physical/piano.ts`)
  - Drum kit: membrane modes and Hunt–Crossley contact, nonlinear snare wire contact, cymbals as a nonlinear allpass FDN (`physical/drums.ts`)
- Prototype (not registered): clarinet reed and cylindrical bore (`physical/reed.ts`, `instruments/winds_phys_preview.ts`), output `out/ab/clarinet_phys.wav`
- Instruments left as is: winds (decide after the clarinet listening), timpani, xylophone, bell (already modal synthesis with good listening reviews), electronic, organ
- Comparison files: `out/ab/<instrument>_phys.wav` (harp, pizzicato, piano, drums), `out/ab/*_v6.wav` (bowed strings), `out/showcase_strings_phys.wav`
- Test: `npm test` checks only the showcase song, and it passed (238 s of audio rendered in 68 s, limiter 0.13 dB). The drum ff mix limiter is 1.95 dB.
