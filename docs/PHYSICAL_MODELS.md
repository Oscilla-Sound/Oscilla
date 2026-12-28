# Building instruments without samples: physical modeling in Oscilla's `model` style

Oscilla-mcp is a headless synthesizer. AI agents write JSON scores and render them to `.wav`. Its only runtime dependencies are the MCP SDK and zod. It uses no samples, no SoundFonts and no native modules. This document records how the `model` style builds its violin, cello, contrabass, string section, harp, pizzicato, piano, clarinet, oboe, flute, trumpet, horn, trombone, drum kit, timpani, acoustic guitar, electric guitar, bass guitar, gayageum (가야금), geomungo (거문고), koto (箏), taepyeongso (태평소) and female voice.

**Summary:** Imitating a sound by adding harmonics (additive synthesis) never produced something that sounded "like an instrument". Only after switching to computing the physical structure that makes the sound (string, bore, reed, lips, body), i.e. physical modeling with digital waveguides, did we get "That's it!".

---

## 1. Rules we set for ourselves

| Rule | Reason |
|---|---|
| **Do not use recordings as data.** This includes CC0 and CC BY recordings. Listening to them for comparison is fine, but numbers measured from recordings (harmonic tables, decay times, curves) do not go into the code. | No license concerns, and every parameter keeps a physical meaning. |
| **Every value is a "design value".** Start from physical principles and the formulas and value ranges in the literature, then tune by ear. Each file names its sources in a header `Design values; sources: …`. Uncertain values are marked "(estimate)" or "(to be verified)". | Anyone can later see where the evidence ends and where ear tuning begins. |
| **No EQ, low-pass or harmonic tricks on the output of a physical model.** The only output processing is a DC blocker. If the sound is wrong, fix the structure. **One exception, chosen on purpose: the mutes** (`mute.straight`, `mute.cup`, `mute.harmon`, `mute.string`), which are a fixed transfer curve on the radiated sound (section 4-8). | Covering it with a filter helps for the moment, but it goes wrong again when dynamics or register change. That is what happened (section 5). |
| **Do not cover "sounds synthetic" with a noise layer.** | Listeners just heard "more noise". |
| **Tuning tables are measured by rendering the model itself.** | We correct the pitch the model actually produces, not a recording. |
| **Testing uses one showcase piece.** Render a roughly 4-minute piece that uses every instrument except drums, and check clipping, limiter, speed and per-section levels. | Run it once per milestone. Do not run the full test every time. |

---

## 2. Why we dropped additive synthesis

The first `model` style was additive synthesis with the structure "source (bundle of harmonics) × resonance (frequency response of body or bore) + add-ons (vibrato, breath, bow noise…)". We researched the literature for each instrument again and rewrote the base sound three times.

- **v2.** Redesigned the base spectra from per-instrument research. → "The violin sounds like a wind instrument."
- **v3.** Applied a floor for the fundamental in high registers, overall weight (low shelf), and reduced breath and bow noise. → Percussion and low instruments improved, but the strings did not change.
- **v5.** Added bow jitter, noise and vowel-like resonances to the strings. → "It just sounds like more noise… we need a different approach."

The listener put it as "there's no 'ok?' or 'ong?' kind of sound". That violin sound does not come from a static spectrum. It comes from the **stick-slip friction of the bow on the string, which happens a little differently every period**, and from that pulse **striking the many resonances of the body**. So we decided to compute that process itself.

---

## 3. Common skeleton

### 3-1. The PhysicalVoice interface

We added one `physical` function to the same instrument registration structure (`ModelSpec`) that the additive engine uses.

```ts
type PhysicalVoice = (n: NoteInfo, io: PhysIO) => Float32Array;
// PhysIO: sr, f0At(t) (pitch including vibrato and glide), gainAt(t) (add-on gain), rng, slurred
```

- A physical voice renders **one whole note, from the start to the end of its ring**.
- Add-ons such as vibrato and pitch drift still work. They are not multiplied onto the output; they go in **as the player's inputs (bow velocity, breath pressure, pitch)**.
- For level, we render one reference note (vel 0.7, 0.6 s) per group of 3 semitones and match it to a common reference RMS. Models that must set their own balance between instruments skip this step with `ownLevel`.

### 3-2. Shared parts (`src/model/physical/dsp.ts`)

- Fractional delay line: 4-point Lagrange interpolation. Pitch can move continuously without breaks.
- One-pole filter, biquad
- Modal resonator bank: a sum of constant-amplitude two-pole resonators plus a direct path. Used for bodies and soundboards.
- Control-signal interpolator: sets a value every 32 samples and interpolates in between.
- `turbulence(h, lo)`: scales breath turbulence with dynamics (section 6-6).

Every part is a small class with a single `tick()`. So the model code reads like a block diagram.

---

**Onset lead (winds and brass).** A breath-driven air column takes time to build: before this, a note took up to 170 ms (flute) or 130 ms (low brass) to reach half its sustained level, so every note sounded late against the beat. A player starts blowing slightly ahead of the beat, and the engine does the same: for each pitch, starting dynamic (steps of 0.1) and articulation, a reference note is rendered once, and the voice starts early by the time it takes to reach −6 dB of its sustain, less 15 ms that are kept as the attack (at most 450 ms). The quiet lead-in is dropped with a 3 ms fade-in at the cut (`onsetLead` in the spec, `onsetLead()` in `src/model/engine.ts`).

Until 2026-12-28 slurred notes were left out, the limit was 150 ms and the track dynamics were ignored. A listener heard it: slurred notes came 70–190 ms late on the flute and up to 150 ms on the trumpet, soft flute entries 125–230 ms. Now slurs get the lead too, all of it, with a 10 ms crossfade; in the dropped part a slurred voice is blown at least at mf, because in a real slur the air is already moving. A soft flute note starts with a small 60 ms puff (`puff` in `jet.ts`).

**The player's breath (winds and brass, 2026-12-28).** Before, a note kept one pressure to its end and stopped. Now the renderer knows where a rest of 0.1 s or more follows, and the player's effort (h: breath pressure and embouchure, not the output level) fades over the last 40 % of that note, at most 0.5 s: about 5–9 dB softer at the written end, with a longer release. Along one breath the effort sinks by up to 0.12 and is fresh again after the rest. Design values, approved by ear. Rests are looked up in the line as it is played: a written `R` is the same as an empty place, a repeat without a gap goes on in the same breath, and of two overlapping parts the note that ends last fades (`scripts/test-breath.mjs`).

## 4. Structure of each instrument

### 4-1. Bowed strings: violin, cello, contrabass (`physical/bowed.ts`)

```
bow (friction curve) ─┬─ bridge-side delay line ─ bridge reflection (−loss, low-pass) ─┐
                      └─ nut-side delay line    ─ nut reflection (−1) ─────────────────┘
wave arriving at the bridge → body mode bank (its dense modes form the bridge hill) → output
```

- **String:** a digital waveguide split in two at the bow point. The bow position β is set by the length ratio of the two delay lines. The shorter the bridge side, the brighter and more glassy the sound (sul ponticello is β × 0.35).
- **Friction:** a "bow table" whose reflection coefficient depends on the relative velocity of bow and string (the curve shape of STK Bowed). Bow pressure changes the slope of this curve.
- **What the "ok" sound is:** a **bite** (30 ms long), where extra pressure is applied briefly at the attack, and a **ramp** of bow velocity up from 0. While the friction settles into Helmholtz motion, a short irregularity appears, and that creates the consonant-like sound.
- **Body:** the main violin modes (A0, CBR, B1−, B1+, the 1 kHz cluster) plus dense, irregular modes generated from a fixed seed. A body-size ratio (scale) gives viola 0.85, cello 0.45, bass 0.24.
- **Patch (2026-12-28):** the random signs of the dense modes happened to cancel near 1.2–1.4 kHz, so D#6, E6 and F6 sounded an octave up. Two small extra modes fill the gap (`patch`); the other notes move by about 0.3 dB. The section has its own list per body: D6 is cured, D6–E6 come out 3–4 dB louder, A3 is not cured. Cello (G#2), contrabass (A1–E2) and `pizzicato` (G#2, E3, F3) got two or three modes each, because the main body mode stood on the octave of those notes. Contrabass F1, and A1 at the softest and loudest, are still uneven.
- **Techniques also come from structure:**
  - Tremolo: velocity changes from fast alternating bow strokes
  - Harmonics: β toward the fingerboard with light pressure
  - Accent, marcato: a larger bite
  - Slur: a 4 ms ramp with no bite
  - Bow following the dynamics (2026-12-28, violin and cello, `follow`): before, force was fixed when the note started, so a swell inside a note only got louder (highs against lows stayed within 0.2 dB on A4). Now track `dynamics` move the force and the bow position, and a light bow rounds the corner that travels on the string (Cremer 1974; amounts are design values). Soft ends are about 3–7 dB darker on the violin, 1–2 dB on the cello. High notes follow less: with the full amount they went up to 50 cents flat and the highest fell silent at pp.
  - Flick ending (`bow.flick`): in the last 0.17 s the bow speeds up and leaves the string while still moving
  - Lift (`bow.lift`): the bow leaves about 0.1 s early, the string rings by itself, and the next stroke lands with little bite

- **Cleaner solo violin (listening: "air blown through a straw", then a low "ttu-ttu-ttu" under a high note):**
  - *Breath:* two causes, found by switching parts off one at a time. The horsehair noise (`hairNoise`) was added outside the string, so it only read as hiss: now 0 on the violin. The arm's bow-speed wobble picked a new target 180 times a second: now it moves at about 6 Hz (`armHz`). Noise between the harmonics (2–8 kHz, vel 0.7) fell by about 12–22 dB in the prototype. Since 2026-12-28 the cello and the section use `armHz` 6 too (judged by ear; 6–11 dB less noise between the harmonics on most cello notes from D#3 up). The contrabass keeps the old values: no clear gain in its test clip.
  - *Projection (2026-12-28):* the strings sounded "trapped in a box", the section most. The dense body modes had more level in 4.5–7 kHz (−1 dB) than in the 2–3 kHz bridge hill (−4 dB), the opposite of the literature (docs/research/bowed.md C5). Now the dense modes themselves take the shape of the hill (`hill` = height, 5 dB; `hillAt` = position: violin and section 1 = 2.6 kHz, violas 0.85, cello 0.8, an estimate), and the three fixed output peak filters are gone for these instruments. In a test phrase 2–3.2 kHz rose about 2 dB and 4.5–7 kHz fell about 9–10 dB on the violin and section. The contrabass followed the same day: hill at `hillAt` 0.35 = 900 Hz (an estimate), preferred by ear over 1.4 kHz.
  - *Low pulses:* at 44.1 kHz a high string is only tens of samples long (F6: 31), so vibrato made interpolation and folding errors that leaked out below the note, twice per vibrato cycle. Notes from C5 are now computed at 2× and from C6 at 4× the rate, then reduced with a FIR. Below C5 the measured difference was within 1 dB on the violin, so those notes stay at 1×. Loop filter and noise levels are rescaled, and level across the C5 and C6 boundaries moved by at most 0.3 dB on the violin.

### 4-2. String section: "6 players + 6 copies"

- The string section is the same violin model **played by several people**. Below G3 it uses the viola body.
- What differs per player:
  - One of 6 bodies (one of them is the same as the solo violin)
  - Bow position ±20%, pressure ±12%, velocity ±15%, bite ±50%, attack length ±40%
  - Pitch ±6 cents
  - Start time offset up to 40 ms
  - An independently wavering vibrato
  - Stereo position
- **Bowing like a section player:** section players bow so they do not stand out like a soloist. So the attack is slower (0.08 s), bite is 0.08, and pressure and velocity grow less at ff.
- **Copy players (engine feature `ensemble.copies`):** a real section has 10–16 players, but running physics for all of them is expensive. So each rendered player gets one **copy, re-read through a slowly wavering delay**. Two low-frequency sines that drift against each other modulate the delay, so the pitch wanders by about ±4 cents, and the copy is mixed 2 dB below the original. It costs almost nothing: a 115-second string piece renders in 36 seconds.
- **What we learned:** layering copies of the same sound with fixed delays sounds like a flanger. It only sounds like a section when each player **actually has a different instrument and different hands**.

### 4-3. Plucked strings: harp, pizzicato (`physical/plucked.ts`)

- Extended Karplus–Strong (Jaffe & Smith). A loop delay line with a loss filter and fractional-delay tuning.
- **Pluck position:** a rectangular pulse of width β sets the string in motion. The partial amplitudes then become ∝ sin(kπβ)/k, so the harmonics missing at each pluck position appear naturally.
- **Two polarizations:** vibration perpendicular to the soundboard couples strongly and decays fast; parallel vibration couples weakly and rings long. This gives two-stage decay and beating.
- **Hard plucks:** because of tension modulation, the note starts slightly sharp and then falls.
- **Harp body:** uses the A0 and T1 modes from the literature (Le Carrou et al. 2007). Pizzicato reuses the violin-family bodies.

### 4-4. Piano (`physical/piano.ts`)

- **Hammer:** a nonlinear hammer with felt force F = K·x^p, computed with 8–16× oversampling. This nonlinearity is why brightness changes with dynamics. The harder the strike, the shorter and sharper the contact.
- **Shared hammer (2026-12-28):** the contact is computed on one string, which had to stop the whole hammer. In the treble it stayed for about 1.5 periods, where the force has a null at the note itself, so A#5–C6 sounded an octave up. Now one string feels only its share of the mass, fading in from D5 to D6 (`mShare`).
- **String:** stiffness dispersion through an all-pass filter chain. For each note, a numeric search sets the coefficients so the partials match f_k = k·f₀·√(1+Bk²).
- **Unison:** 1–3 strings per key, detuned by a few cents, coupled at the bridge. This produces a fast-decaying part (prompt sound) and a long-lasting part (after-sound).
- **Soundboard:** commuted synthesis. The soundboard response is pre-multiplied into the hammer force that excites the string. Three extra modes fill gaps of this board near 113 Hz and at E6, four fill what was left of them at F#2, A#2 and B2 (octave 13 → 6–7 dB over the note), and four more even out C#7 and D7, which were 12–15 dB apart (2026-12-28).
- **Phantom partials:** added for low and middle notes, from longitudinal vibration.
- **Dampers:** releasing a key lowers the damper. The top ~1.5 octaves (midi 90 and above) have no dampers.

### 4-5. Clarinet (`physical/reed.ts`): the instrument we rebuilt seven times

```
breath → reed (valve, rolls shut onto the lay) → mouthpiece → cylindrical bore (+register hole) → open tone-hole lattice → bell → air
sound = sum of the time derivatives of volume flow leaving the open holes and the bell (+ DC blocker)
```

- **Reed:** a valve closed by the pressure difference. The flow u = ζ(1−x)√|γ−p| is solved in closed form (the dimensionless notation of Dalmont et al. 2003). Reed displacement is a second-order oscillator.
- **Tone-hole lattice:** each open side hole is a branch junction on the bore. The hole impedance is inertance plus resistance, using the equations of Keefe 1982. **The cutoff frequency where the highs fall off comes from this lattice, not from a filter.**
- **Bell and radiation:** the bell is a 3-step stepped horn. The open end follows the Levine–Schwinger reflection.
- **Registers:** the register hole selects the clarion (3rd resonance), altissimo (5th) and top register (7th). The number of open holes is set note by note where the default sounds uneven: C5, D5, D#5, E5 and C#6–G6 (`OPEN_HOLES`). C#6 is played as the top of the clarion with a slightly tighter lip (`LIPS`): as the first altissimo note its octave stood up to 7 dB over the note. Below the clarion no register hole holds the note, and breath noise during the attack threw about one note in 500 onto its twelfth (a crack), so there the turbulence comes in as the note settles (`SETTLE`).
- **Top register held at mf:** at full dynamic the breath and the reed opening pushed the reed shut on the top notes. A6 and up lost their pitch, and the note burst out loudly on the release as the breath fell back through the working range. In the 7th-resonance register the reed state now stops at h = 0.7 (`TOP_H`, design value), as a player holds the embouchure there. B6 and C7 did not hold their pitch at any dynamic, so the range ends at A#6.

Most of the lessons in section 6 came from this instrument.

### 4-6. Oboe (`physical/doublereed.ts`)

- Reuses the clarinet parts. Three things differ.
  - **Conical bore:** a truncated cone approximated by short cylindrical steps. The volume of the reed and staple stands in for the missing apex (Nederveen).
  - **Narrow staple of the double reed:** adds the loss where air passing the reed slit does not fully recover its pressure (Vergez et al. 2003). The effective opening is A/√(1+ψA²).
  - **Octave key:** a cone has all harmonics, so the register jumps by an octave instead of the clarinet's twelfth.
- **Player:** looser lips for lower notes, tighter above the octave, more breath for higher notes.
- **Embouchure exceptions (`OBOE_CHART`, design values):** some notes jumped to an upper resonance now and then (D5 up to 1 soft performance in 6), from the breath noise of the attack. Unlike on the clarinet, letting that noise in later made it worse, so ten notes have their own lip opening and breath: the nearest values to the usual ones that held in 160 performances or more.

### 4-7. Flute (`physical/jet.ts`)

- **Jet drive:** the air jet from the lip slit crosses the embouchure hole and hits the edge. Air oscillation in the embouchure disturbs the jet, and that disturbance travels at about half the jet speed while growing. At the edge the jet splits between inside and outside the bore with a tanh shape (Verge, Hirschberg & Caussé 1997; Fabre & Hirschberg 2000).
- **Vortex loss:** vortices shed from the edge limit large amplitudes.
- **No pianissimo at the top:** C7 was silent at the softest dynamic and dropped out under the tremolo's breath pulses. Across the 3rd register the dynamic now has a floor that rises from 0 (D6) to h = 0.15 at C7 (`TOP_H_FLOOR`, design value: the smallest floor that made C7 speak at every dynamic).
- **Overblowing:** for each note the player changes jet velocity and lip-to-edge distance so that (jet travel time to the edge) × (pitch) stays roughly constant (0.43). This selects the intended resonance.
- **Bore:** cork cavity, a 3-step tapered head joint, an embouchure hole attached as a branch, a large tone-hole lattice and an open foot.
- **Listening position:** the embouchure and the foot are a bore length apart, so listening exactly from the side (90°) cancels the even resonances. So the listening position is at 75°, and the path difference to each sound outlet is modeled as a delay.
- **Vibrato through breath:** flute vibrato is mainly a wavering of blowing pressure. So the vibrato add-on's `ampDb` (1.5 dB) modulates breath pressure, and the pitch wobble is kept small at 6 cent.
- **Less shrill (2nd adjustment):** when blowing hard, the jet's amplification headroom was reduced (`ampF` 1.3 → 0.85) and the lip slit enlarged (`slitF` 1.3 → 1.6 mm). Loud notes now come from more air volume. The jet saturates less at the edge, so square-wave-like switching drops, and with it the odd high harmonics and the content above 5 kHz. No filter was used.
- **Cleaner tone (3rd adjustment):** turbulence inside the jet (`noise`) was lowered 0.015 → 0.012 → 0.003. The hissy breath almost disappeared and the tone became clear. Breath noise remains at the attack and when blowing hard, per the rule in section 6-6.

### 4-8. Brass: trumpet, horn, trombone (`physical/brass.ts`)

```
breath → lips (outward-opening valve) → cup (volume) → throat → backbore → leadpipe
   → main tube (valves/slide set the length, nonlinear wave steepening) → Bessel horn bell → air
```

- **Lips:** an outward-opening mass-spring-damper valve (Fletcher 1979). The lip resonance is set to pitch × 0.7. At 0.8 or above, it jumped to an upper harmonic.
- **When the lips touch:** treated as a soft, lossy contact. This loss is the biggest factor in the difference between the round sound at p and the brightness at f.
- **Mouthpiece cup:** the Helmholtz resonance of cup volume and throat gives the body of the sound. This is also structure, not a filter.
- **Bell:** a Bessel horn built from cylindrical steps one sample long. Low frequencies reflect inside the horn and high frequencies escape; this property comes straight from the geometry and creates the resonance series.
- **The ff "blare":** the traveling wave speed depends on pressure as c(1+β·p/ρc²) (Hirschberg et al. 1996, "Shock waves in trombones"). On loud notes the wavefront steepens. The physical values are used as is; turning this on raises the high harmonics of trumpet ff by 30 dB.
- **Horn hand:** a section near the bell mouth that reduces the area.
- **Horn level calibration:** the horn's low notes take about 0.3 s to build (F2: −34 dB in the first 0.1 s, −13 dB steady). The per-register level calibration averaged that onset as if the note were quiet and turned the low notes up about 2 dB too far, so for the horn it skips the first 0.3 s (`levelSkip`).
- **Hand-stopped horn (`mute.horn`):** structural. Any weight above 0 closes the hand section almost completely (area factor 0.96, spread 0.6 of the open hand). The tube length is corrected by the ratio of the open and stopped input-impedance peaks near the played partial (clamped to 0.8–1.25), so the note keeps its pitch.
- **Straight, cup and harmon mutes, and the string mute:** a hybrid. Building the mutes into the bore geometry gave unstable results (octave jumps, a reflection above 1 in the cup and harmon, a nearly sinusoidal output), so they are a fixed transfer curve in dB on the radiated sound, scaled by the weight and applied as a zero-phase FFT filter. Straight: a high-pass near 700 Hz, a peak near 1.8 kHz and a roll-off above 6 kHz. Harmon: a steeper high-pass near 1 kHz, peaks near 1.7 and 3.4 kHz. Cup: a gentle high-pass and a roll-off above 1.5 kHz. String: a roll-off above 1 kHz and a dip near 2.5 kHz. The trombone, horn, cello and contrabass curves are scaled down in frequency (0.65, 0.6, 0.7, 0.55). The shapes follow the qualitative description in Campbell, Gilbert & Myers (2021); the frequencies and levels are estimates, not measured data. Measured on the trumpet: pitch within about 2 cents, levels about 7–8 dB lower. A mute does not change how the lips play (the small back-pressure of a real mute is left out).
- **Radiation:** the two limits of piston radiation, d/dt when the bell mouth is smaller than the wavelength and constant radiation resistance when it is larger, joined with a first-order function. The crossover is trumpet ≈1.3 kHz, trombone ≈0.7 kHz, horn ≈0.5 kHz, derived from bell size.
- **Blowing pressure:** set per note as **a multiple of the oscillation threshold pressure**, measured by rendering the model (p 1.15–1.3×, f 4–6×). The upper limit is soft: pMax·tanh(P/pMax).

### 4-9. Drum kit (`physical/drums.ts`, `instruments/drums_phys.ts`)

Drums are not instruments that "keep one note ringing" like a tube or a string. So instead of waveguides we compute **membrane and plate modes**, and solve the moment the stick lands as a **contact force**.

```
stick/beater (Hunt–Crossley contact) → batter head modes ─(stiffness of air in the shell)─ resonant/snare head modes → air
                                     └ hundreds of high modes as an FDN with the same mode density
                                                         └ snare wires: one-sided contact with the bottom head
```

- **Membrane:** circular membrane modes f_mn = j_mn·c/(2πa) are computed directly from Bessel function zeros. Air loading lowers the low modes further. The hundreds of high modes are not modeled one by one; instead the contact force feeds a lossless delay network (FDN) with the same mode density, a statistical representation.
- **Stick and beater contact:** F = kδ^α(1 + λδ̇) (Hunt & Crossley 1975). A wooden stick uses α = 1.5, a felt beater α = 2.5. Harder strikes give shorter contact and a louder "crack"; this falls out on its own.
- **Tension modulation:** a hard strike stretches the head and raises the tension, which then falls as the ring decays. So the pitch is slightly higher at the strike and then drops (Avanzini & Marogna 2012).
- **Two-head coupling:** the stiffness of the air in the shell, K = ρc²/V, links the two heads.
- **Snare wires:** tensioned wires (a mass–spring chain) touch the bottom head on one side only. When the head moves down it pushes the wires; when it moves up they separate. This separate-and-collide process makes the "tssh" buzz (a reduced form of the principle in Bilbao 2012). No white noise is used.
- **Cymbals, hi-hat:** a passive nonlinear all-pass inside an FDN with the mode density of a plate (Pierce & Van Duyne 1997). The larger the amplitude, the more energy spreads between modes, so harder strikes get a rougher "crash".
- **Hi-hat = two plates:** closed, open and pedal are all **the same two plates**. The only thing the foot changes is the gap between them.
  - Closed: the foot presses them together with preload. A soft hit stays in contact; a hard hit lifts the plates and they collide.
  - Open: the top plate floats slightly. When vibration exceeds the gap, the plates collide and make the "tsssh" wash; as vibration dies down the collisions stop and the sound fades naturally.
  - A closed hat is short because of **friction** between the pressed plates. Friction is proportional to rim displacement, and low modes have large displacement, so the low "body" sound dies first and the "chick" remains. This structure replaced and removed an earlier high-pass patch that was applied only to closed and pedal hats.
- **Side stick, clap:** the modes of a free-free bar excite the snare shell through the rim. The clap is a few palm collisions → resonance of the air between the hands → a small room (Repp 1987).

#### Kick: from "sounds like tom 1" to "kuuung"

The kick went through six rounds of listening → measuring the cause → changing the structure. All measurements were made by rendering the model itself.

| Round | Feedback | Cause | Structural fix |
|---|---|---|---|
| 4th | "Pitch is way too high, almost tom 1" | The ~160 Hz in the first 50 ms was the "breathing" mode, where both heads compress the air in the shell together. In a shell with no hole the air spring is about 6× the head stiffness, which pushes this mode up to about 3.6× the fundamental. | Cut a large **port** in the resonant head (air spring 1.0 → 0.06). The breathing mode drops to 45–60 Hz and becomes an "oomph". Looser batter. |
| 5th | "Lower, more boom, less click, a club-bass 'kuuung'" | 113·176·230 Hz in the attack were the batter's (0,2) and (0,3) modes; ~500 Hz was the beater resonating on the felt; a 1.38 kHz stripe was a computational artifact from updating tension modulation in steps every 32 samples. | Moved the strike point to the nodal circle of the (0,2) mode (r ≈ 0.44a). Applied felt loss to the actual compression velocity. Update every 4 samples for the kick only. Press the pedal harder to deepen the tension-modulation drop. |
| 6th | "A bit of the high pitch from before is back" | — | Moved the strike point slightly inward (0.36a) to bring back a little (0,2) and (0,3), and shortened beater contact from 7.5 → 6.5 ms. |

Lesson: **the ear judges pitch from the first 50 ms.** Even if the tail is 39 Hz, an attack at 160 Hz sounds like a tom. So for the kick we measure attack and tail separately and split by band (40–80 Hz is weight, 150–600 Hz is shell sound, 700–900 Hz is basketball ring).

### 4-10. Drum playing-technique add-ons

Techniques are add-ons that **change the physical settings of the strike**, not effects on the output (`src/model/addons/drums.ts`). They go in a note's or track's `addons` with a weight from 0 to 1. Here 0 is a value, not "off". Notes without the add-on are bit-identical to before.

| add-on | Target | What changes physically |
|---|---|---|
| `hat.open` | hi-hat (F#2, A#2) | The gap between the two plates. A continuous range from 0 = closed preload (−2) to 1 = open (+0.5). Middle values are the half-open "tsik" where the plates touch and separate. |
| `snare.off` | snare, side stick | Releases the strainer. Wire pressing force × (1 − w), wire tension × (1 − 0.5w), wire ringing × (1 + w). At w = 1 the wire set drops 4 mm and no longer touches the head, giving a tom-like sound. Middle values make loose wires rattle longer. |
| `snare.buzz` | snare | Press stroke. The hand presses the stick with 3 + 9w N; the stick bounces and that force pushes it back down. The number of bounces (4–5 at w = 0, a little over 10 at w = 1) and their spacing are not a preset pattern; they come from the contact and the head loss. With `"articulation": "tremolo"` it becomes a buzz roll. |
| `drum.flam` | snare, toms | One grace stroke from the other hand arrives 30 ms earlier (the middle of the usual 25–40 ms flam spacing). Grace strength = main stroke × (0.15 + 0.45w). The other hand lands about 2 cm away. |
| `drum.drag` | snare, toms | Two grace strokes (a double from the same hand, 28 ms apart, the second at 0.85×), then the main stroke at 62 ms. |
| `kick.mute` | kick | A pillow resting against the batter. Batter decay time × 1/(1 + 14w) (at w = 1, 4.2 s → about 0.2 s, a "thud"), resonant head × 1/(1 + 5w). It presses near the edge, so high modes are damped more. |

A note cannot start before its `start_beat`, so for flams and drags the grace stroke falls on the note start and the main stroke comes that much later. All numbers are design values (estimate); none are measured from recordings.

### 4-11. Timpani (`instruments/timpani_phys.ts`): reusing the drum parts

The timpani uses the drum kit's membrane engine (`renderDrum`) as is. The only addition is one option, "air in a closed-bottom kettle" (`DrumDef.kettle`). Drum sounds that do not use it are bit-identical.

```
felt mallet (Hunt–Crossley, α 2.5) → Mylar head modes (air loading) → air
                                     └ kettle air stiffness ρc²/V: raises only the volume-changing (0,n) modes
```

- **Pitch is the (1,1) mode:** for an ideal membrane, (1,1)…(4,1) are 1 : 1.34 : 1.66 : 1.98, not harmonic. The air mass that moves with the head pulls the low modes down more, giving nearly 1 : 1.5 : 2 : 2.5. This is why timpani have a pitch (Benade 1976; Fletcher & Rossing ch. 18).
- **Air-loading factor:** the air mass estimate 2ρ/k is multiplied by 3.5 to match the ratios in the literature. The computed ratios for a 29" drum are 1 : 1.49 : 1.99 : 2.50 : 3.01. Because 2ρ/k is a plane-wave approximation, the factor itself is a design value (to be verified). Rendering the model and measuring gives 98 : 147 : 196 Hz at G2.
- **Exact tuning:** the engine sets tension from a target frequency for (0,1). So we back-calculate the (0,1) target so that (1,1) lands on the written note. Kettle air does not affect (1,1), which does not change volume, so the pitch stays correct.
- **(0,1) "boom":** it is a monopole, so it radiates well and dies just as fast (T60 0.35 s, estimate). It gives weight to the first strike but does not stay in the tail.
- **Five drums:** from a 32", 29", 26", 23", 20" set (Dresden style, each with a range of about a perfect fifth, estimate), each note picks the drum whose range center is closest. Larger drums ring longer.
- **Strike point:** about 1/4 of the radius in from the rim (r ≈ 0.75a). This point excites (0,1) and n ≥ 2 modes less and (m,1) well.
- **Mallet:** effective mass 30 g, felt contact 3 ms (estimate). Harder strikes give shorter contact and a brighter sound, and tension modulation makes the pitch slightly high at the strike before it falls. The range from p to ff is about 20 dB.
- **Roll:** a single-stroke roll with alternating hands (16 per second, estimate). Strokes are not rendered separately and layered; instead **the same head, already ringing, is struck again** (the strokes of `renderDrum`). The renderer already applies the track's crescendo as volume, so stroke strength follows only the square root of that change, adding just the part that brightens the timbre.
- **Choke, staccato:** damping by pressing the head with the palm. The same as the drums' hand damping.
- No output filter (`lpHz` 0).

What this instrument confirmed: **if you build parts in physical units, new instruments come cheap.** One option added to the membrane engine and one file gave us timpani.

### 4-12. Guitars: acoustic, electric, bass (`physical/guitar.ts`, `instruments/guitar_phys.ts`)

The three guitars share one voice (`guitarVoice`). The string has the same skeleton as the harp (delay line + loss filter + two polarizations); the difference is "where you listen". The acoustic is heard through its body; the electric and bass through a magnetic pickup, a circuit and an amp.

```
pick/finger (slide-off contact) → steel string (two polarizations, stiffness dispersion) ─┬→ body modes (acoustic, commuted)
                                                              └→ pickup-position comb → coil RLC → tube stages → speaker (electric)
                                                                                              └→ DI (bass)
```

- **Strings and frets:** in standard tuning (E2 A2 D3 G3 B3 E4, bass E1 A1 D2 G2), for each note the player picks the string they would use in 1st position: the highest open string not above that note. The vibrating length is L = scale × 2^(−fret/12) (acoustic 645 mm, electric 648 mm, bass 864 mm).
- **Pluck point fixed in space:** the pick always strikes at about the same distance from the bridge (acoustic 120 mm, electric 100 mm, bass 110 mm, estimate). So at higher frets the string is shorter, β = d/L grows, and the sound gets rounder. This is exactly the softening you hear on notes higher up the neck.
- **Stiffness:** B = π³·E·d⁴/(64·T·L²) is computed from the core diameter, and the all-pass dispersion design from the piano (`designDispersion`) is reused as is. Thin strings (B ≈ 10⁻⁵) get 1–3 stages; wound low strings and bass (B ≈ 10⁻⁴–10⁻³) get 16–32 stages. The fundamental is matched to the written note. For bass, the core ratio is uncertain, so B is multiplied by 0.5 (unscaled, the 10th harmonic of E1 was +90 cents and sounded like a piano; estimate).
- **String sets:** uses the diameters and tensions of acoustic 012–053, electric 010–046, bass 045–105 (rough values for common sets, estimate). Wound strings lose highs faster (high-frequency T60 about half that of plain strings, design value).
- **Contact (pick, finger):** the shape at the moment the string slides off after being pushed (a triangle at the pluck point) is the excitation. Brightness is set by **the time it takes to release**. A pick edge is short (about 0.15 ms); a fingertip is long (about 1.4 ms). Played softly, the string rolls off slowly; played hard, it snaps away. So harmonics 11–24 differ by 10–40 dB between p and ff. The pick "tick" is not mixed-in noise; it is a short velocity impulse when the pick hits the string (proportional to velocity²). Upstrokes push in the opposite direction.
- **Acoustic body:** air Helmholtz A0 ≈ 102 Hz, top T(1,1) ≈ 196 Hz, back, a few plate modes T(2,1), T(1,2), T(3,1), and dense modes from 260 Hz–5 kHz (values are estimates). High-frequency modes shrink as (f/600)^−0.7. The hill and top filters used for the harp are not used. The body is commuted, so the body impulse response is pre-multiplied into the excitation. That makes the acoustic the fastest of the three.
- **Electric pickup:** a magnetic pickup reads the string **velocity** at its position. In a loop delay line, the velocity at a point x from the bridge is w(n) − w(n − (x/L)·N), the difference of the two traveling waves. It only needs two more reads of the same delay line, so it costs almost nothing. The neck pickup at 160 mm sounds round and big; the bridge pickup at 40 mm sounds thin and bright (at the same velocity the neck is about 5 dB louder than the bridge). It is not EQ on the output; what changes is "where you listen".
- **Pickup circuit:** coil (3 H, 7.5 kΩ) + coil and cable capacitance (650 pF) + volume/tone pots and amp input (110 kΩ) form a second-order RLC low-pass with a resonance near 3.6 kHz. Changing the values reproduces real effects such as "a long cable makes it darker".
- **Amp:** the tube stages are two asymmetric tanh saturation stages, and the coupling capacitor between them is a DC blocker. Saturation is computed with antiderivative anti-aliasing. At drive 0 the first-stage input is small, so even at the attack peak at velocity 0.8 the 2nd harmonic is about 1% (computed from the static curve): a clean sound. Drive 1 is +64 dB across both stages. The master level is computed from the static curve to hold the level of the "ringing part", so raising drive keeps the volume nearly the same (velocity 0.8, E3: −18.4 → −17.5 dB) and only adds sustain and harmonics.
- **Speaker:** only the low resonance of a sealed 12" driver (100 Hz, Qtc 1.0) and cone rolloff (4.5 kHz). No other tone filters. The bass is DI, so it has no speaker.
- **Techniques:** staccato is damping by lifting the left hand slightly; choke is faster damping; `guitar.palm_mute` is the palm near the bridge (fundamental T60 ÷ (1 + 18w), highs ÷ (1 + 60w); at w = 1, A2 ends in about 0.5 s). Legato is hammer-on/pull-off: the finger strikes at the fret with no pick, and the previous note stops (it is the same string). Harmonics touch the 12th-fret node so the string rings in two halves; the score writes the sounding pitch. Tremolo picking re-strikes the ringing string down and up. While the pick is in contact (two periods) the string is held and released, so energy does not pile up. Bends and slides change the string length continuously through `io.f0At`. The electric bends up to a whole tone (200 cents); wider glides slide in fret steps.
- **Accent:** the renderer already raises velocity ×1.2, so the model adds no volume, only a "faster-releasing pick" (brightness, tick). This avoids the "accent applied three times" trap of 6-5 from the start.
- **Vibrato:** fretted strings have no default. The score's `vibrato` is honored as written.
- **Slap and pop (bass):** built on top of the fret barrier. Both strike the end of the neck (about 250 mm from the bridge, over the last frets). A **pop** is the finger pulling the string away from the fingerboard (8 mm at velocity 1, estimate) and releasing it fast. The string passes its rest line, snaps back and hits the frets, and that collision is the "crack". A **slap** is the thumb (effective mass 25 g, 4 m/s at velocity 1, estimate) striking down toward the frets. Thumb and string meet through a Hunt–Crossley flesh contact (F = K·δ^1.5·(1 + λ·δ')), and the force enters through the string's point impedance 2Z (Z = T/c). The string under the thumb is pressed onto the fret just below, and the thumb bounces off and leaves in about 2 ms. After that, the string rings while bouncing off the frets. In these two techniques the frets push the string back every sample with a stiff elastic force (penetration depth × 0.8·Z·sr). So the string never passes through a fret (unlike the default buzz's "bounce once and pass"). In the first version, the height estimate at the contact point left out the force it had itself applied, and it diverged (NaN). Adding the velocity F/(2Z) that the force creates in that sample directly to the height fixed it. Slap and pop notes use the 0.8 setting (low action) when `guitar.buzz` is absent, and watch every fret. No noise or EQ.
- **Fret buzz:** a one-sided barrier collision of the ringing string against the fret crowns below it. No noise or sound effects are mixed in; the sound comes only from the collision. The gap is computed from geometry. The string runs straight from the fretted fret (the nut for open strings) to the saddle. To that are added the action at the 12th fret (acoustic 2.4→1.8 mm, electric 1.7→1.4 mm, bass 2.4→2.0 mm, low string → high string), the 1st-fret clearance above the nut (0.35 / 0.3 / 0.5 mm) and neck relief (0.25 / 0.2 / 0.35 mm). All are estimates within common setup ranges. So the frets just above the fretted fret have the smallest gaps. Open strings have a large gap near the nut and touch only when swinging very wide. At each fret point, the string height is obtained by integrating the velocity computed from the two traveling waves. At velocity 1 the swing at the pluck point is acoustic 2.5, electric 2.2, bass 5 mm (estimate). When the string touches a fret, an elastic collision lasting 0.07 ms swaps and inverts the two traveling waves at that point. The brightening, the shorter sustain and the short "zing" all come from this reflection. The loss and dispersion filters are lumped at the bridge, so fret positions are placed in proportion to delay-line length (approximation). For the acoustic, the body is commuted, so collisions are checked on a copy of the vertical string without the body. Notes that cannot touch (ideal envelope × 1.25) skip the calculation and are bit-identical to having no frets. References: Rank & Kubin (slap bass waveguide, ICASSP 1997, to be verified), Evangelista & Eckerholm (IEEE TASLP 2010, to be verified).

| add-on | Target | What changes physically |
|---|---|---|
| `guitar.palm_mute` | all three guitars | Palm damping. Highs are damped most, and the whole note gets shorter. |
| `guitar.pick` | all three guitars | 0 finger … 1 hard pick. Release time and tick size. Defaults: acoustic 0.7, electric 0.8, bass 0. |
| `guitar.drive` | electric, bass | Tube stage gain. 0 clean … 1 high gain. |
| `guitar.pickup` | electric, bass | 0 neck … 1 bridge (absent: 0.5 = both pickups). |
| `bass.slap` | bass | Thumb strikes the end of the neck toward the frets. Weight = how hard (together with velocity). Cannot be combined with `bass.pop`. |
| `bass.pop` | bass | Finger pulls the string away from the fingerboard and releases. Weight = how far. |
| `guitar.buzz` | all three guitars | Setup (action height). Gap × 2^(1 − 2w): 0 = high action (gap ×2, no buzz) … 1 = low action (gap ×½, touches easily). Absent: 0.5 = default setup. |

**Measurements (taken by rendering the model):** the pitch of 35 open-string and fretted notes is +0.4 to +0.9 cents over 0.1–1.1 s (slightly sharp because the last few cents of tension modulation are still falling; +0.4 to +0.6 over 1–2 s). No tuning table was needed. The difference from velocity 0.2 → 0.95 is 18 dB for acoustic, 18 dB for electric and 19 dB for bass. Render speed is 23× real time for the acoustic demo and 6× for the electric demo.

The velocity at which fret buzz starts (1 s notes, 0.05 steps) is as follows. With the default setup, bass open E1 does not touch up to velocity 1. Open A1 touches from 0.90, open D2 and G1 (3rd fret) from 0.75. Electric open E2 does not touch, and G2 (3rd fret) touches at 1.0. The acoustic does not touch up to velocity 1. At `guitar.buzz` 0 nothing touches. At `guitar.buzz` 1, bass touches from 0.45–0.70 (E1 0.70, A1 0.55, D2 0.45), electric from 0.60–0.75 (E2 0.75), acoustic from 0.80–0.95 (E2 0.95). The effect was measured as the share of energy above 2 kHz in the total (0.05–0.5 s, compared with the same note without frets). With the default setup at velocity 1, bass D2 is +0.5 dB and A1 +0.1 dB. At `guitar.buzz` 1 and velocity 1, bass D2 is +3.3 dB, A1 +2.7 dB, acoustic E2 +1.1 dB. In exchange, energy lost in collisions lowers the level by 1–6 dB (D2 −5.9 dB). For electric E2 and G2 the ratio goes down by 0.2–2 dB. On the electric, the highs before the pickup and amp drop more than the fundamental side lost to collisions (the amp partly compresses). Buzz at the default setup is subtle; at `guitar.buzz` 1 it is clearly audible.

Slap and pop compared with finger (1 s notes, share of energy above 2 kHz and level over the first 0.3 s, number of fret contacts). At velocity 0.8, E1 is finger −22.9 dB / 0 contacts, slap −17.3 dB / 9, pop −18.8 dB / 50. A1 is finger −21.3 / 0, slap −16.7 / 15, pop −17.8 / 44. D2 is finger −19.3 / 9, slap −13.8 / 38, pop −15.5 / 46. A2 is finger −17.0 / 33, slap −13.0 / 61, pop −12.8 / 81. The share above 2 kHz is 3–6 dB higher than finger, and the level is +1 to +4 dB on the low strings. Even at velocity 0.5, slap touches 4–42 times and pop 20–50 times (because of the low-action setup). At velocity 1, slap is 8–132 and pop 57–132.

**Known limitations:** the renderer renders each note separately, so in a driven chord each string goes through the amp separately and there is no intermodulation (a clean power chord, like hexaphonic distortion). A following note on the same string stops the previous one only for legato and glide notes. The slap thumb is a point mass; there is no thumb flesh wrapping the string and no wrist motion. Slap and pop exist only on the bass. Fret buzz models only the reflection at the moment of fret contact. The string does not wrap and slide over the fret, and fret positions use the approximation with loss filters lumped at the bridge. At the default setup, buzz is only subtly audible on hard-played bass. The fundamental of electric E2 is below the speaker resonance, so it is about 5 dB quieter than the 2nd harmonic (the same direction as a real guitar amp).

### 4-13. Gayageum, geomungo (`physical/zither.ts`, `instruments/korean_phys.ts`)

Both instruments reuse the guitar's string skeleton (delay line + loss filter + two polarizations) and its excitation and body functions as is; only "what is different" is new. We could not find and verify literature that measured the acoustics of these instruments, so all numbers below are design values derived from physics (estimate). Playing technique also follows only general convention.

```
fingertip (gayageum) / suldae (geomungo: down-stroke, tteul, jachul) → silk string (two polarizations, no dispersion) → long paulownia body modes (commuted)
                                    └ suldae hits the daemo with its remaining velocity → same body modes (the geomungo "tack")
```

Terms: suldae (술대, the bamboo stick), daemo (대모, the guard pad on the body that the suldae strikes), tteul (뜰, upward pluck), jachul (자출, left-hand finger pluck), anjok (안족, the movable bridges of the gayageum), gwae (괘, the fixed frets of the geomungo), odong (오동나무, paulownia wood).

- **Silk strings:** tension T = μ(2Lf)² is computed from diameter (gayageum 1.3 → 0.55 mm, geomungo 1.2–2.2 mm), vibrating length (gayageum 0.75 → 0.45 m, geomungo about 1 m) and silk density about 1300 kg/m³. Gayageum is about 45–90 N and geomungo about 60–150 N, looser than steel guitar strings (70–200 N). So hard plucks start higher because of tension modulation (at velocity 1, gayageum 22 and geomungo 35 cents; less on pressed strings, which have higher tension). Silk has almost no bending stiffness, so no dispersion filter is used. Internal loss is high, so highs die fast (high-frequency T60: gayageum 0.7 s near @2.5 kHz, geomungo 0.4 s @1.5 kHz).
- **Tuning:** gayageum is A2 D3 E3 G3 A3 B3 D4 E4 G4 A4 B4 D5 (a G–A–B–D–E pentatonic). Geomungo is munhyeon (문현) E♭3, yuhyeon (유현) A♭2, daehyeon (대현) E♭2, and gwaesangcheong (괘상청), gwaehacheong (괘하청) and muhyeon (무현) B♭2. Both are design tunings that approximate a common pentatonic tuning with Western note names (estimate, to be verified). Real tunings vary by piece and school.
- **Gayageum pressing:** pick the nearest string not above the written note, and get the remaining semitones by pressing to the left of the anjok. Pressing raises **only the tension** (T' = T·(f'/f)²). Vibrating length and pluck point stay the same; pitch changes through the delay-line length, i.e. the wave speed. No resampling. On pressed notes the finger touches the string left of the anjok and energy leaks that way, so they are slightly shorter and darker (fundamental T60 ÷ (1 + 0.1·semitones), highs ÷ (1 + 0.2·semitones)). So notes outside the pentatonic sound "pressed".
- **Geomungo gwae:** yuhyeon and daehyeon are stopped on the 16 gwae, which shortens the vibrating length. Gwae spacing is approximated by equal-tempered semitones. Real gwae sit at scale positions, and notes in between are made by pressing (estimate). Munhyeon, gwaehacheong and muhyeon are used only as open strings. If the written note equals that string, that string is played.
- **Excitation:** on the gayageum, the fingertip pushes the string and releases it. It is the same formula as the guitar's slide-off contact, with a release time of 1 ms when soft and 0.16 ms when hard. From velocity 0.2 → 0.95, harmonics 9–12 grow by 20–30 dB. The geomungo is struck with the suldae. The suldae techniques are listed separately in the next item.
- **Suldae (geomungo):** everything is derived from **the suldae velocity** u = velocity^1.3 (relative to velocity 1). It is the same exponent as the loudness law (velocity^1.3), so loudness and timbre come from one cause.
  - *Time to leave the string:* the down-struck suldae pushes the string and passes it while being slowed by it, so the time for the string to roll off the suldae tip is 0.15 ms / u² (1/u² is an estimate). Even the slowest stroke gets off within 2.5 ms. So soft strokes are dark and hard strokes are bright.
  - *Strike force:* the impulse of the suldae on the string is proportional to u, and the contact time is 0.2 ms × u^−0.2, like a Hertz contact.
  - *Daemo "tack":* after passing the string, the suldae hits the daemo with the remaining velocity u_pad = u − 0.2. The 0.2 is the share taken by braking from the string and the player (estimate). Contact force is u_pad^1.2, contact time is 1.2 ms × u_pad^−0.2 (Hertz), and a half-sine pulse excites **the body modes directly**. No noise is mixed in. Soft strokes (u < 0.2, velocity ≈ 0.29 or below) barely touch the daemo.
  - *Accent, daejeom (대점):* accent is suldae velocity ×1.25, daejeom (marcato) is ×1.6. These are big strokes from above, so they raise velocity, not volume. Volume is left to the renderer's ×1.2/1.25 only.
  - *Tteul (`geomungo.stroke` 1):* the suldae tip hooks under the string and plucks it away from the board. There is no strike impulse and no daemo. The hooked tip releases at its lifting speed, so the release time is 0.3 ms / u, and the direction is opposite, so the polarity flips. The pulling force of a hooked tip is limited, so it is 30 % smaller. It releases while sliding sideways, so 20 % more goes to the slower of the two polarizations, which rings longer and rounder (estimate). Between 0 and 1 is a glancing stroke. Daemo velocity is (1 − s)u − 0.2, the impulse is ×(1 − s), and from 0.5 up the polarity is that of an upward pluck (design value).
  - *Jachul (`geomungo.jachul`):* no suldae; a left-hand finger plucks near the stopped gwae (80 mm, estimate). It is fingertip flesh, so the release time is slow: 1.5 ms × (1 + 2(1 − w)). Loudness is (0.35 + 0.35w)×, and impulse, daemo and tension modulation are reduced by the same amount. The weight is pluck strength and brightness.
  - *Multi-string sweep (`geomungo.sweep`, chord notes):* one suldae stroke passes over the strings in string-number order. A down-stroke goes 1 → 6, tteul goes 6 → 1 (this direction is to be verified). Each string sounds when the suldae reaches it. Time between strings = string spacing 20 mm (estimate) ÷ sweep speed, with speed 0.25 + 3.75w m/s. So at w 1 neighboring strings are about 5 ms apart, at 0 about 80 ms. The daemo sounds only once, after the last string. The written pitch decides which string (E♭3 = munhyeon, B♭2 = gwaehacheong, the rest stopped on yuhyeon or daehyeon). A chord without sweep also rings its strings together, but the daemo is struck only once. We could not verify which exact stroke each gueum (구음, mnemonic syllable) name such as seulgidung (슬기둥) or ssalgaeng (쌀갱) means, so they are not in the code.
  - *Renderer hookup:* chords are normally rendered note by note. So `NoteContext.chord` (the chord's pitches) is passed to the voice, and the geomungo definition sets `chordStroke: true`. With this flag, the whole chord shares one humanize timing. Without it, notes scatter by ± a few ms each and the sweep order gets mixed up. The voice prepends silence for its string's turn. Other instruments do not read this information, so their output is bit-identical.
- **Body:** low modes of the long paulownia body (gayageum 95–430 Hz, geomungo 80–360 Hz) plus dense modes. Paulownia is light and lossy, so high modes shrink as (f/500)^−0.9 and (f/400)^−1 (all estimates, to be verified). Commuted, with no hill or top filter.
- **Nonghyeon (농현):** the pressing hand can only raise tension, so the vibrato has the shape (1 − cos)/2 going main note → up → main note. It never goes below the main note. Defaults are gayageum 35 cents·2.8 Hz and geomungo 40 cents·2.2 Hz, starting 0.3–0.35 s after the onset and growing over 0.25 s. On key release, the hand lets go within 0.15 s. Short notes (shorter than delay + 0.15 s) have no default nonghyeon. The score's `vibrato` is interpreted as upward nonghyeon (2 × depth), and `"none"` turns it off. Measured by rendering, `korean.nonghyeon` 1 swings 0 → +100 cents, and the default 0 → +35/+40 cents. The exception is `gayageum.press`: the hand already holds extra tension, so it can ease off as well as press, and the pitch swings to both sides of the pressed note.
- **Techniques:** chuseong (추성, pitch rising), toeseong (퇴성, pitch falling) and kkeongneun sori (꺾는 소리, the bent "broken" tone) use `pitch_bend` (string tension changes continuously, up to 300 cents on gayageum and 400 cents on geomungo). A note that starts pressed, like toeseong, is also a new pluck, because the hand presses first and then plucks. Only a legato slur re-presses with the left hand without a new pluck. Jeonseong (전성) is a fast `vibrato`; staccato and choke are damping with the hand; tremolo is repeated plucking (on geomungo, suldae down-strokes alternate with upward plucks, and only down-strokes make the "tack"). Accent and daejeom are stronger, faster contacts; volume is left to the renderer's ×1.2 only, which avoids the trap in 6-5.

| add-on | Target | What changes physically |
|---|---|---|
| `korean.nonghyeon` | gayageum, geomungo | Depth of the pressing hand's tension vibrato. 0 none … 1 ≈ a semitone up. Absent: the instrument default (0.35 / 0.4). |
| `gayageum.press` | gayageum | Pressed nonghyeon: the hand raises the tension 0.04 s after the pluck (over 0.09 s), holds it and shakes it to both sides, 5.8 Hz. weight = press (0.5 a semitone, 1 a whole tone). Width from `korean.nonghyeon` (absent 0.7 ≈ 70 cents each way), never more than 0.6 of the press. |
| `geomungo.stroke` | geomungo | 0 down-stroke (default, daemo "tack") … 1 tteul (upward pluck: no impulse or daemo, reversed polarity, quieter and longer). In between: glancing stroke. |
| `geomungo.jachul` | geomungo | Jachul: pluck with a left-hand finger (quiet and soft, no daemo). weight = pluck strength and brightness. Cannot be combined with stroke or sweep. |
| `geomungo.sweep` | geomungo (chords) | One suldae stroke across several strings: each string is reached later, in string-number order. weight = sweep speed (1 ≈ 5 ms, 0 ≈ 80 ms spacing). Daemo once at the end. |

**Measurements (taken by rendering the model, nonghyeon 0):** the pitch of 22 open, pressed and gwae notes over 0.1–0.6 s is +1.3 to +3.6 cents on gayageum and +3.4 to +5.4 cents on geomungo. It is slightly sharp because the tension modulation of the loose silk is still falling. Over 0.6–1.6 s both instruments are +0.8 to +1.3 cents. No tuning table is used. The difference from velocity 0.2 → 0.95 is 19.4 dB on gayageum and 22.4 dB on geomungo (19.0 dB before the suldae velocity model).

**Before and after the suldae velocity model (3 notes including B♭2, velocity 0.3 / 0.6 / 0.9, first 30 ms):** the daemo sound (relative to the string sound) was −12.3 / −11.3 / −10.7 dB before, almost independent of dynamics. Now it is −35 / −12.6 / −11.1 dB. The share of energy above 2 kHz was the same before, −14.7 / −14.7 / −14.9 dB; now it is −19.3 / −15.6 / −14.8 dB. Only soft strokes got darker; hard strokes are unchanged. The level of the representative note B♭2 dropped 3.6 dB at velocity 0.3 and stays within 0.5 dB at 0.6 and 0.9. At velocity 0.8 the daemo sound relative to the string sound is −11 dB normally, −9 dB with accent and −6 dB with daejeom. Tteul is 4 dB quieter than a down-stroke at velocity 0.6, and jachul (0.5) is about 12 dB quieter. Render speed is about 870–910× real time per note (faster than the guitar because there is no dispersion filter).

**Known limitations:** the gayageum fingernail flick (twinggim, 튕김) is not yet modeled. The suldae technique numbers (1/u² release time, the 0.2 velocity loss before the daemo, string spacing, sweep speed, jachul position) and the sweep direction are estimates not verified in the literature. Gwae spacing, the tuning of both instruments and the body modes are estimates not verified in the literature and may change after listening evaluation. (The earlier issue "the geomungo attack is bright regardless of dynamics" was fixed by the suldae velocity model.)

### 4-13b. Koto (`physical/zither.ts`, `instruments/japanese_phys.ts`, `addons/japanese.ts`)

The gayageum's string model with koto settings. Only the differences are listed; everything marked (estimate) is not verified in literature.

- **Strings:** 13 strings of one gauge (1.0 mm, estimate) and about one tension (about 145 N); the pitch comes from the bridge (ji) position, so the speaking length goes as 1/f from 0.95 m at G3 (estimate). Tighter than the gayageum, so a hard pluck starts only 9 cents sharp (gayageum 22).
- **Tuning:** hirajoshi, D3 G3 A3 B♭3 D4 E♭4 G4 A4 B♭4 D5 E♭5 G5 A5. The low first string follows modern practice (estimate). Other notes are pressed (oshide): tension only, fundamental T60 ÷ (1 + 0.06·semitones), highs ÷ (1 + 0.12·semitones).
- **Tsume:** a hard plate lets the string go at once (0.12 ms base release time against 0.5 ms for the fingertip) and clicks a little; plucked 35 mm from the fixed bridge (estimates).
- **Ring:** fundamental T60 4.2 s at 220 Hz, highs 1.5 s (estimates). Measured by rendering: 20 dB down after 0.85 s on D3, 0.59 s on A4, 0.38 s on C6.
- **Body:** air resonance 85 Hz and first plate mode 100 Hz (published for a koto by K. Coaldrake, ICA 2019); their Q and all higher modes are estimates.
- **Left hand:** no vibrato by default; a score `vibrato` moves upward only (2 × depth). Bends are continuous up to 300 cents.

| add-on | Target | What changes physically |
|---|---|---|
| `koto.sukui` | koto | Sukui-zume: the back of the pick scoops the string the other way: reversed polarity, 0.75× the strength, pluck point 0.8×, 2× the click. |
| `koto.hikiiro` | koto | Hiki-iro: the string is pulled toward the bridge, tension drops and returns. weight 1 = −100 cents. Starts at 0.18 s (earlier on short notes), lasts up to 0.55 s. |
| `koto.tsukiiro` | koto | Tsuki-iro: pushed down and let go within 0.16 s. weight 1 = +200 cents. Shares a slot with hiki-iro. |

### 4-13c. Shamisen, shakuhachi and Japanese percussion

Every size, loss and depth below is a design estimate unless a source is named; the source files list the details.

- **Shamisen** (`physical/shamisen.ts`): modal strings. String 1 grazes a ridge 5 mm from the nut through a one-sided spring, computed with oversampling: the contact feeds the high partials (sawari). String 1 also sounds in sympathy with the played string. The plectrum lands on the skin, whose modes, with the air of the body, radiate the sound. Published targets: sawari raises 3–5 kHz and lengthens the decay (Kokubun et al., JSME Kanto 2012); the model raises 3–8 kHz by about 8 dB (loud) to 16 dB (soft) on the open string, but lengthens the decay only in part.
- **Shakuhachi** (`physical/shakuhachi.ts`): the flute's jet drive on a bore 54.5 cm long with five holes; the blown end is a window that the face covers. Lowering the head covers it more, so pitch, level and colour change together (meri, kari, yuri).
- **Taiko and tsuzumi** (`physical/drums.ts`, `physical/drum_pieces.ts`): the drum model with thick hide heads (cowhide 3.5 GPa, Suzuki et al. 2009) coupled by the enclosed air. Rolls strike the head while it still moves. The tsuzumi's cords change the head tension while it rings: on pon the hand grips at the stroke and lets go, so the pitch falls.
- **Small percussion** (`physical/struck.ts`): struck solid bodies as sets of modes with a nonlinear contact. Atarigane = round plate, hyoshigi = two bars bending in two planes and twisting, pitch computed from their size (three sizes), one end touching about 8 ms before the whole face, mokugyo = hollow body driven by its air, rin = thick bowl whose mode pairs beat.

### 4-14. Taepyeongso (`instruments/taepyeongso_phys.ts`, reusing the oboe's `physical/doublereed.ts`)

The taepyeongso uses the oboe's double-reed voice (reed valve + conical bore + tone-hole lattice + bell) as is, and changes only what is different. We could not find and verify literature that measured this instrument's acoustics, so all numbers are design values (estimate), and playing practice follows only general convention.

- **Seo (서, the double reed):** a small double reed taken deep into the mouth, so the lips barely press on it. So the reed resonance has little damping (Q 6 soft, 4 loud; oboe 2.5/1.2) and the reed opens wide (ζ 1.2–1.9; oboe 0.9–1.5). Breath pressure is also higher. These two give the bright, loud, brass-like sound. No output EQ.
- **Bore and dongpallang (동팔랑, the metal bell):** a wooden cone that flares wider than the oboe's (bell start radius 11 mm) with a metal bell attached. The bell has 5 steps, and its radius flares as (k/5)^2.2 up to a 50 mm mouth. A large mouth radiates high frequencies well (|R| ≈ 1 − (ka)²/2). An optional `shape` argument (lowest note, number of bell steps, flare exponent) was added to the oboe code. Without it the old formula runs, so the oboe output is bit-identical.
- **The bell raises the pitch:** at first the bore length was set to the half wavelength of C4, and the lowest notes were +200–300 cents sharp. A flared bell rings shorter than its physical length. We fixed it structurally by lengthening the whole bore to the half wavelength of A3 (boreLow 57).
- **Second register:** there is no octave key, so the player overblows (from F5). The model's octave side hole is treated as half-opening the thumb hole (to be verified). With the boundary at C#5, a few notes jumped to the mode a fifth up, so it was moved to F5.
- **Tuning:** it is not an equal-tempered instrument, but to match written notes it uses a tuning table measured by rendering this model (`TPS_TUNE`, three rows: soft, medium, loud). Not a recording. **Measurement tool trap (the same as 6-4):** the taepyeongso has a weak fundamental (at A4, 5–15 dB below the 4th harmonic), so a meter that searched for the fundamental peak grabbed the wrong peak. The first tuning table was built from those wrong values. We switched to autocorrelation (period) measurement and rebuilt it.
- **Dynamics:** turbulence follows `turbulence()` like the other winds: smooth when soft, rough when loud. Harmonics 9–12 of A4 are −38 to −52 dB at velocity 0.25 and −21 to −25 dB at 0.95 (relative to the strongest harmonic). Blowing harder makes it rougher.
- **Playing:** the default vibrato is 22 cents·4.6 Hz, starting after 0.45 s and growing over 0.5 s (including 1.2 dB of breath tremor). The bent tone, falling note ends and scooping up from below use `pitch_bend`; slides between notes use `glide_beats`. Up to 200 cents is continuous; wider steps go by semitones.

**Measurements (taken by rendering the model):** across 27 notes C4–D6 × 3 velocity levels (81 cases), the 0.1–1.1 s pitch (autocorrelation) is within ±5 cents for 69. The rest are a few of C#4, D#4, A4 and E5 at 5–14 cents, and E5 at medium velocity is −25 cents. E5 is the top of the first register, and the tuning table did not catch it (same value regardless of seed). The difference from velocity 0.2 → 0.95 is 10.6–14.9 dB, like the oboe at the low end of the target (12–20 dB). Render speed is about 40× real time.

**Known limitations:** the fundamental is weak, so on soft low notes the 2nd harmonic may be heard first. No special techniques other than tonguing (flutter tonguing, bending by biting the seo). Bore dimensions, hole sizes, bell shape and range (C4–D6) are estimates pending literature verification.

### 4-15. Voice (`physical/voice.ts`, `physical/tract.ts`, `physical/syllable.ts`, `instruments/voice_phys.ts`)

**Current model (2026-12-23, beta).** A new model replaces the one whose versions v1–v30 are described below as history.

- **Mouth as moving parts.** Jaw, tongue (front, height), lips and soft palate are critically damped masses that move to the target of each sound; the tube shape is computed from them, not looked up per vowel. The epilarynx tube above the folds belongs to the singer and is the same on every vowel. Closed piriform cavities give the dip at 4–5 kHz.
- **Consonants.** Lips, tongue tip and tongue back close the tube independently, so a final and the next first sound can overlap. Bursts and hiss come from the jet at the opening (Stevens 1971). Plain, tense and aspirated Korean stops differ in closure length, spread of the folds and voice onset time; plain stops are voiceless at the start of a phrase, and short and voiced between voiced sounds. ㄹ is a quick tap that hardly moves the tongue body, and a second l after a final ㄹ. ㅅ before i and y is made at the palate. After a nasal final the nose shuts before a stop opens. Consonants that can be held follow the length of the notes (power 0.35), taps and plain stops hardly do (0.12). The next vowel starts only once the consonant has closed the mouth; only the lips round earlier, when a consonant of the tongue leaves them free.
- **Vowels and pitch.** When the pitch rises above the lowest resonance of a vowel, jaw, tongue and lips open so that the resonance stays with the pitch, as singers do (Joliveau et al. 2004). A narrow mouth gets more lung pressure (`effort`, up to × 1.4). Before this, ㅜ at E5 was 22 dB weaker than ㅏ; now the narrow vowels stay within about 10 dB at any pitch.
- **Phrases.** Notes that touch are one breath in one running simulation; the breath rises before the first consonant and dies away on the last pitch.
- **Pitch.** Steps are minimum-jerk moves (Hogan 1984) with a small dip before and swing past the note (Saitou, Unoki & Akagi 2005); their length is `voice.glide`, 0.01 + 0.29·g^1.4 s, a scale chosen by ear.
- **Choirs.** Every singer is rendered on their own, with slightly different body, breath, vibrato, timing and tuning.
- **Level.** One level per singer, set on a middle "a". The model gets about 0.9 dB louder per semitone; half of that is evened out note by note. There is no equaliser after the model.
- **The breath (design values).** Before a phrase the folds stand wide open, the lungs pull and noise is made at the larynx (`breathIn` in the renderer finds the silence for it; volume follows the length and level of the phrase, and less time means faster flow). *Start:* `onset` shifts the closing of the folds against the pressure: after it (breath first, 90 ms), with it (soft), before it (firm: 14 ms rise, more closed folds and 16 % more pressure that settle within 0.14 s); louder notes start firmer. `scoop` lets the pitch rise from below. *Steps:* a far note takes up to 1.3 × as long as a near one and dips more, down is 10 % quicker than up with half the swing, a step up takes a push of the lungs; behind a voiceless consonant the move is over when the vowel starts, l, m and n carry most of it. Long slides stay a request of the score. *Use:* past about a third of a breath (3.5–11 s from `support`, less for breathy voices and children) pressure falls and the folds leak. *End:* `ending` goes from a 35 ms stop over a fade inside the last note to folds that open while the air still flows.
- **From sound to sound.** While a consonant closes, tongue and jaw are already on the way to the vowel behind it, as far as its organ leaves them free (lips 0.8 of the way, tongue tip 0.6, tongue back 0.4; the jaw less). They stay behind the closure: earlier, a vowel nobody sang appears ("go-ma" → "go-eo-ma"). The soft palate is slow: it opens 60 ms before m, n, ng, closes over 80 ms after them and is not quite shut in the first 0.4 s of a syllable written in Hangul (it made English lines less clear), so held notes keep their tone. ㅗ is narrower again, close to ㅜ, as in Korean, and English has its own open `aw`; plain ㅅ lets breath out for 40 ms before the tone. Judged by how sure a speech recogniser is that the clips are Korean (log odds; a rough measure that also reacts to breath and nose): 12 unseen lines, 4 singers 0.04 → 1.15, a speech synthesiser saying them 1.13; the 42 tuning lines −1.08 → −0.16, synthesiser 1.20. When one part of the tongue makes both a final and the next consonant (ㄹ + ㄴ), it slides from place to place and does not let go in between; a jump or a 5 ms gap there clicked.
- **Known limits.** Words are not always understood: on 12 test lines that were not used for tuning, sung by 6 singers, automatic dictation got 18 % of the letters wrong (32 % before the pronunciation pass of 2026-12-26). A second pass opened ㅓ and ㅗ (ㅗ is narrow again, see above), moved ㄹ back on the palate and gave a final ㄹ more time; it was judged by how surely a recogniser prefers each sound to its neighbours, compared with a speech synthesiser saying the same text (12 unseen lines, 4 singers: shortfall 1.35 → 0.54 in log probability). ㄷ and ㄸ are close to each other; finals (받침) are weak, above all before a tense consonant.

**History: v1–v30.** Where the notes below differ, the block above holds.

**Settings per note, throat and larynx (2026-12-26).** Until now a breath kept the settings of its first note. `renderPhrase` takes `own` settings per note and turns from one to the next in 90 ms around the beat (every number of `VoiceParams`, minimum jerk); the body stays. Two body settings were added. `throat` moves the border between throat and mouth along the tube and widens one against the other; `larynx` lengthens or shortens the tube (± 6.5 %) and changes the width of throat, epilarynx and piriform cavities. Both would move the vowels too, so each singer finds their own jaw, tongue and lip positions (`fitVowel`: the two lowest resonances of the average mouth of that length, searched on lossless tubes); the higher resonances stay personal. 15 solo singers got their own throat and larynx; the default singer, the choirs, the old voices and the 6-year-old are unchanged. Scores without these settings on other singers are bit-identical.

**v12 (2026-12-22): one `voice` instrument, singers as settings, syllables, brighter base tone.** `female_voice` in old scores plays as `voice`. The v3–v11 notes below are history; where they differ, this block holds.
- **Why it sounded muffled.** On a medium C4 "a", 2–4 kHz sat 43 dB below the strongest harmonic (v11). Two causes: the fold closure had been rounded too far, and the vowel shapes had no epilarynx tube and, except "a", no resonance near 4 kHz. Now in v12 the folds rested 0.42 / 0.22 / 0.06 mm apart with more skew, and the shapes were refitted to F1–F4 with a narrow tube over the folds. The band is about 27 dB below the total (medium C4 "a", breath and wobble included). Listening approval is still open.
- **Singer settings** (`voiceCfg`): gender and age set tract length (men 17.8, women 15, 5-year-old 12 cm), fold length, trachea; old age adds jitter, shimmer, tremor and leak. Breath = folds further apart. Sharpness = narrower epilarynx + firmer closure. Tuning shifts the fold frequency. All design values. Presets: `VOICE_PRESETS`; score field `voice`, overrides as add-ons `voice.*`. Each distinct singer gets its own loudness calibration (`InstrumentModel.variant`).
- **Consonants** (`syllable.ts`): a valve in the tube (Bernoulli loss, κ = 1/a² − 1/A², so it vanishes when open), the velum, and folds moving apart. Bursts come from the pressure that builds up; jet noise ∝ ΔP^1.5·√a enters just downstream. The vowel lands on the beat, the consonant is sung before it (`InstrumentDef.leadIn`).
- **Wall flow** now radiates at half strength (the murmur of a shut b, d, g).
- **Vowel level:** closed vowels get about half of their level difference back (`vowelDb`).
- **v13 (same day, listening: "all like minions", "sizzling"; articulation and preset differences were liked).** Switching parts off one at a time showed the sizzle was not breath or aliasing but the 12.7 / 7.1 Hz flutter terms plus cycle-to-cycle jitter smearing the upper harmonics (gaps only 4–5 dB below the harmonics at 2–8 kHz). Flutter is now 0.7 / 1.9 / 3.7 Hz, jitter 0.4 → 0.08 %, shimmer 4 → 1.2 %: energy between harmonics at 2–4 kHz of clear_female "a" −29 → −46 dB. The minion quality: v12 had pressed the folds (weak fundamental, the v7 "megaphone" mistake again), short tracts, and upper formants with too little loss. Rest 0.66 / 0.48 / 0.30 mm with skew 0.12 / 0.32 / 0.46, tracts 15 / 17.8 cm, loss ∝ f² (`lossHf`). New settings `voice.depth`, `voice.nasal`; `voice.wander` is no longer a score setting (presets keep it).
- **v14 (listening: the slow, smooth rise into each note is what sounded like a minion).** Steps took 0.1 s and phrases scooped from 30 cents below. Now `voice.glide` sets both: 20–120 ms and 0–60 cents, default 0.2 = 40 ms and 12 cents. Behind a consonant the pitch has arrived when the vowel starts.
- **v15 (listening: articulation should not slide either).** `voice.glide` also sets the vowel change (12–102 ms, default 30 ms; was 80) and how fast the mouth opens after a consonant (default about half the written time).
- **v16:** pitch and pronunciation have separate settings. `voice.glide` = pitch only, 10–300 ms (0.01 + 0.29·g^1.4 s), per note, at most 60 % of the note; `voice.diction` = vowel change and consonant release.
- **v17 (from the literature).** (1) `voice.overshoot`: each connected step swings past the note and settles, with a small dip before it. Saitou, Unoki & Akagi (2005) fitted a second-order response (13 % past the target, peak at about 107 ms); in their test overshoot alone moved synthetic singing from −1.04 to +0.42 on a naturalness scale (vibrato alone −0.71, real F0 +0.94). Ours is an added swing peaking about 60 ms after the beat, 9 % at the default 0.35, weaker downwards. Their fast random fluctuation (> 10 Hz) is left out: it made our sizzle. (2) `voice.inhale`: before a phrase the lungs pull air in through open folds (negative lung pressure, no vibration); the hiss is the flow's own turbulence through a half-open mouth. Breaths in singing peak near 1.6–1.7 kHz (Nakano et al. 2008); ours are broad at 1–1.6 kHz, 20–30 dB below the voice. (3) `voice.falsetto`: around 330 Hz (men) / 520 Hz (women) the folds move from chest to head voice: 0.3 mm wider rest, 60 % less skew. Contact is shorter in falsetto (0.23 against 0.49 of the cycle in male opera singers, Henrich Bernardoni et al. 2014); our closed share goes from about 50 to 39 %.
- **v18 (listening: v17 much better, but high notes a little muffled).** Measured by switching parts back: the tract loss `lossHf` costs 1–2 dB, the v17 register change cost up to 15 dB at 2–5 kHz on high notes and let breath noise in. At the default the head voice now closes firmly (0.06 mm wider rest, 15 % less skew); only `voice.falsetto` above 0.5 makes it airy.
- **v19 (listening: still muffled, "does not cut through").** Two structural causes. (1) On a, o, u F3 and F4 were 1.2 kHz apart; the throat shapes are refitted with F1 and F2 fixed so that they cluster at 3.4–3.8 kHz (woman), about 3 kHz (man): +1–6 dB. (2) The folds had been left too far apart since v13: medium rest 0.48 → 0.38 mm, skew 0.32 → 0.52: another 5–7 dB at 2–4 kHz on "a". v12, the "minion", was at 0.22 mm. No filter anywhere. `voice.sharpness` moves the same two things.
- **v20 (listening: better, but a, e, i a little like a megaphone; o and u fine).** Folds, o and u unchanged. On "a" H1 was 13 dB under a bulge made by F1 and F2 standing at 820 and 1170 Hz; on "e" F2 and F3 were as loud as F1. Refitted: "a" F2 1330 Hz (H1 +3–4 dB, 3 kHz kept), "e" F2 and F3 700 Hz apart (4–8 dB lower), "i" slightly softer.
- **v21 (listening: only "e" still off).** v20 lowered 2–3 kHz on "e" but raised 4–6 kHz by 7 dB, the brightest of the five. Shape refitted with the level of F4 and F5 held down: 3.6–6 kHz 6–8 dB lower, below 3.6 kHz unchanged within 1 dB. Nothing else changed.
- **v22 (listening: a, e, i still like a megaphone).** Compared with our own cello and oboe on the same notes: the voice was at full level and full brightness after 50 ms and then stood still, while the cello takes 0.3 s to fill; and "e", "i" had 2–5 kHz only 5–8 dB under the total (cello 8–15, "o", "u" 27). So (1) `bloom`: lung pressure and fold closure grow over 0.3 s and ease off at the end; (2) `ease`: folds 0.04–0.1 mm further apart on a, e, i, none on o, u, fading out over the octave above the voice's middle (a loose closure muffled high notes); (3) a, e, i shapes slightly more closed. No filter, no pitch slide.
- **v23 (listening: the cello string is better on "i", the folds on "a"; the played dynamics are better everywhere).** (1) `play`: lung pressure and fold closure swell inside a note and lean with the vibrato; no pitch slide. (2) `string`: on "i" a bowed string (the cello's bow, two delay lines, loss and friction curve, no wooden body) moves the air instead of the folds; throat and mouth unchanged. It is tuned (± 40 cents at most) to stay in step with the folds, so vowels pass from one to the other without beating, and gets its level from the folds' opening and the lung pressure. Voiceless consonants, breath, soft notes and the first moments of a note stay with the folds; breathy and old voices keep more of them. Bow force must stay above about 0.6: at 0.5 the string slips twice a cycle and the fundamental disappears.
- **v24 (listening: the presets are loved; "i" sounds odd).** In v23 the folds started every note and the string took over, pulled into step: "i" changed colour for half a second and could begin 39 cents flat, and the per-cycle jitter jerked the string's length (a rosin-like grit). Now the string is already swinging, in phase, when the phrase starts; the bow never stops, the breath sets the level; it plays the true pitch without jitter; the swell inside a note is halved on it. Other vowels unchanged. "e" stays on the folds (chosen by ear).
- **v25 (listening: every preset is better with sharpness 0).** `sharpness` is 0 by default and in all presets (was 0.25–0.8): folds 0.12 mm further apart, slower closure, a wider tube above them. The setting still goes up to 1.
- **v26 (listening, choir: note changes sound like a machine; "ch" like a cough).** Several notes on one vowel changed pitch with no level change at all, and making the step faster (20 ms) only made it more mechanical: trained singers take about 70 ms for the middle 75 % (Sundberg 1975). 't Hart, Collier & Cohen (1990): a level drop of 10–20 dB over some tens of ms hides a pitch change of up to half an octave. New setting `voice.detach` (default 0, presets unchanged): the lung pressure lets go for ±60 ms at such a step (0.8 = 10–12 dB). "ch" hiss −8 → −17 dB below the vowel. In choir scores spread the singers: about 0.1 s and 20 cents (Chandna et al. 2020, Choral Singing Dataset).
- **v27 (listening: a, e, i crack, like a poor loudspeaker; o, u fine).** Their formants lie where the folds' unsteadiness and hiss show; on o, u the same faults sit 10–20 dB lower. Formant bandwidths (about 100 Hz at F1 and F2) were not the cause, and no single source was. So: hiss under a sung vowel 0.3 + 1.6 × breath of the full amount (`noiseSung`; h, aspirated consonants and breathy voices keep theirs), pitch flutter 18 → 9 for young voices (old ones keep it), folds a little looser on a and e (`VOWEL_EASE` 0.3 → 0.9, 0.8 → 1.3: more fundamental), the string of "i" slightly darker (loop pole 0.42 → 0.34). Steady vowels at breath 0: cycle-to-cycle difference on a, e, i 5–9 dB smaller, fundamental up to 3 dB stronger. No filter.
- **v28 (listening: v27 much better, still cracks on high or loud notes).** On a and e 2–5 kHz rose 10–15 dB from a soft middle note to a loud high one, because the looser closure of `ease` faded out over the octave above the voice's middle and loud notes pressed the folds together. Now `ease` keeps at least 80 % on high notes and grows with effort above medium (× up to 2.2, `ease` at most 1.9): the louder singer gives more breath and lets the folds swing freely (flow phonation). Loud high a −3 to −6 dB, e −3 to −6 dB at 2–5 kHz, same overall level; o, u unchanged. No filter.
- **v29 (listening: a man's solo does not sound like a man, "lu" and "na" like two singers).** At C4–F4 a man's "u" (F1 355 Hz) kept only its fundamental (second harmonic 11–18 dB lower): it hooted like a flute, while "a" stayed full. A man now opens "u" earlier as he goes up (`tuneU` 1.4 × f0 instead of 1.08; women and children unchanged), so the second harmonic is 4–7 dB below. Notes below about A3 are unchanged. In scores, give a male solo A2–B3 to sound like a man.
- **v30 (listening, "la la la": the pitch still moves at each start; a little like a violin).** Notes with a rest under about 0.17 s were always sung on in one breath, because the consonant needs 0.11 s: short "la"s written apart were joined, so the pitch slid between them and the level fell only 4 dB. Now `staccato`, `accent` and `marcato` syllables keep their rest: the consonant takes 45 % of its time (`crispShare`) and the note starts afresh. For bouncy singing use `accent` on short notes with `voice.glide` 0 and `voice.overshoot` 0 (`staccato` also cuts the length to 45 %). Scores without these articulations are unchanged.
- **v31 (children only) was rejected by ear and removed:** higher breath hiss, less `ease` and a mouth shape varying per note made the child sound broken. Do not try that combination again.
- Known limits: no chest / head registers, no final consonants or words, "r" is a tap, choir is still additive.

A solo soprano/alto that sings vowels only. There are no lyrics or consonants yet. It does not imitate a real singer and uses no numbers measured from recordings. Numbers are literature values or design values. The code is split so that a later `male_voice` can use the same code with different numbers. The current version is v3. v1 and v2 were judged "robotic" in listening, so the source and the vocal tract were rebuilt.

```
lungs (Ps, reflection −0.8) ─► subglottal tube, 34 sections (bronchi → trachea 1.8 cm²)
   ─► geometric glottis (two edges, 50° phase lag, skew s, posterior chink) ── area a(t)
        flow U: Bernoulli + viscous + glottal inertance, solved together with tract-input and subglottal pressure
        └ turbulent aspiration p_n ∝ (Re² − Re_c²) → as a dipole at the first junction above the glottis
   ─► Kelly–Lochbaum vocal tract, 37 sections (per-section loss + mass–spring–resistance wall at every junction) ─► lip radiation
        └ velum 3-way junction → nasal tract, 28 sections → nostril radiation
```

**Why v2 sounded robotic (values measured from renders).** v2 had no "faults" such as a period locked to the sample grid. Instead, three things differed from a real voice.
- **Resonances too sharp.** Even with radiation, B1 and B2 were 38–82 Hz, and B3 and B4 of o and u were 31–68 Hz. The female vocal tract measured by Hanna, Smith & Wolfe (2016) is 70–100 Hz even with the glottis closed and radiation excluded. Narrow resonances make individual harmonics ring and give a "buzz in a tube" sound.
- **Almost no breath.** At 2–4 kHz, voicing was 29–45 dB above aspiration. Aspiration is common in the F3 band of female voices (Klatt & Klatt 1990). v2's HNR looked normal only because nearly all of its aperiodic part was pitch wobble.
- **Source shape did not change with dynamics.** The open quotient (OQ) was 63–71 % regardless of velocity, and Rd was 1.0–1.3 at every velocity. F3 grew only +8.4 dB per +10 dB of F1 (Fant 1995 data: +16 dB).

**Structure (v3).**
- **Glottis = geometric model.** Instead of self-oscillating like two masses, the vocal fold shape is prescribed (Titze 1984's geometric model in the form of Birkholz, Drechsel & Stone 2019).
  - Two edges (lower and upper) each move as x_i(y,t) = x_rest,i·(1 − y/L) + x_max·sin(πy/L)·sin β_i. The upper edge lags by 50°. The phase is twisted by skew s to make closure faster.
  - Area is A = 2∫max(x, 0)dy + A_chink, and the posterior chink is A_chink = 2·x_rest,1·4 mm.
  - Female values are L0 = 12 mm, T0 = 4 mm, f_nat = 200 Hz (Birkholz 2019's female setting). Length is L = L0·(f0/200)^0.5, clamped to 0.9–1.5·L0. Birkholz 2019 makes it proportional to f0, but over the wide range of singing that gets too long, so it was reduced (design value).
  - Amplitude is 1 mm at 800 Pa and proportional to √(transglottal pressure). Above 330 Hz it shrinks by (330/f0)^0.35 (design value).
  - **Pitch is set by integrating phase, so it is exact.** v2's tuning table and "ear" feedback were removed.
- **Flow.** At every internal sample we solve 2f_s − 2b − (Z_s + Z_1)U = (ρ/2)U|U|/a² + 12μTL²U/a³ + (ρT/a)·dU/dt. f_s and b are the waves on the subglottal and tract sides, and a is the narrower of the two edges. So source–tract interaction comes in automatically. Inertance skews the flow pulse to the right, and ripples appear in the flow near F1 (Titze 2008; volume and pages to be verified).
- **Dynamics = glottal shape.** At velocity h = 0 / 0.5 / 1: lung pressure 350 / 750 / 1500 Pa (× (f0/330)^0.6), rest position x_rest 0.55 / 0.35 / 0.15 mm, skew s 0 / 0.2 / 0.4. Values in between are interpolated.
  - The target is Fant's (1995) Rd: soft ≈ 1.6–2.0, medium ≈ 1.0–1.3, loud ≈ 0.5–0.7. This Rd assignment is an estimate.
  - The double-pulse parameter d is 0. Setting 0.05 produced a −35 dB component at subharmonic positions (half-f0 spacing). In Birkholz 2019, d = 0 and 0.05 were also preferred over 0.1 (the top-rated female setting had d = 0.05).
- **Aspiration.** When the Reynolds number Re = 2ρ|U|/(μL) exceeds 1200, p_n = gain·(Re² − Re_c²)·(noise through a 3-pole 2 kHz low-pass; v3 was 2-pole 3 kHz, v4 3-pole 2.5 kHz). It is injected as a dipole (front +p_n/2, back −p_n/2) at the first junction above the glottis. It is not a separately mixed noise layer.
  - Because it follows the flow, it pulses with each period and switches off when the glottis closes. Then it passes through the formants. The gain of 7 is a design value.
- **Tract loss and walls.** Each section has a frequency-independent loss g = 1 − (0.0022 + 0.0008/√(A/cm²)) (design value). Every oral junction has a mass–spring–resistance wall: mass per unit area 15 kg/m², stiffness 2.1×10⁵ Pa/m, resistance 1×10⁴ Pa·s/m, the female values in Table III of Hanna 2016 converted to unit area. Wall area is circumference (assuming a circle, estimate) × section length.
  - The walls raise F1 slightly and widen the bandwidth of low F1. The wall resonance is about 19 Hz.
- **Below the glottis.** Trachea 1.8 cm² plus bronchi widening toward the lungs (5 → 2 cm²), 34 sections (13.5 cm). The lung-end reflection is −0.8, driven so that the DC pressure equals Ps. All dimensions are estimates, and the female subglottal resonance values are to be verified.
- **Wobble (applied to vocal fold phase and amplitude and to lung pressure, not as output noise).**
  - Klatt flutter FL 25 %: Δf0/f0 = (FL/50/100)·[sin 2π·12.7t + sin 2π·7.1t + sin 2π·4.7t], with random phase per note (Klatt & Klatt 1990: 25 % is "quite realistic").
  - Per-period Gaussian variation with standard deviation 0.5 % in pitch and 5 % in amplitude. Lung pressure drifts below 2 Hz with 2 % rms (design value).
- **Vowels.** The area functions are not MRI data; they are fitted so that this tube (with walls, losses and radiation) hits target F1/F2/F3 (7 cosine terms of log area, 0.15–9 cm²).
  - a, i, u are the female averages from Peterson & Barney (1952).
  - **e and o are now Korean e (에) and Korean o (오).** Average F1/F2 of 5 Seoul women: 575/2520 Hz and 494/811 Hz (Seong Cheol-jae (성철재) 2004, Journal of the Acoustical Society of Korea (한국음향학회지) 23(6), Table 3; speech). F3 is not in that paper, so it is set to 3000 and 2700 Hz (estimate). v2's e and o were English /ɛ/ and /ɔ/.
- **Humming "m", formant tuning at high pitch, onsets and connections, vibrato** work the same as in v2.
  - At high pitch the shape is blended toward an "open jaw" shape to keep F1 ≥ 1.08·f0. If that is not enough, the larynx rises and shortens the tube by up to 6 sections. The tuning table (`FEMALE_JAW_F1`) was re-measured with the new tube.
  - Detached notes start with rising lung pressure. Accent and marcato press the folds together more and increase skew for a firm onset.
  - Legato glides pitch and vowel without a new onset. At the end, the folds open by 0.8 mm and lung pressure falls.
  - Vibrato is 60 cents, 5.8 Hz, starting after 0.35 s. Rate and depth waver slightly. `vibrato: "none"` gives a straight tone.
- Internal rate 88.2 kHz; downsampling to 44.1 kHz uses a half-band Kaiser FIR, plus DC blocking only. No output EQ or noise layer.

| add-on | Target | What changes physically |
|---|---|---|
| `voice.*` | voice | The singer's settings; see 4-15 and SKILL.md. |

**Measurements: acceptance criteria T1–T15, v2 → v3 (taken by rendering the model, C4 and A4, medium velocity).** Targets were set from the literature during the research phase, and some numeric targets are estimates.

| | Item | Target | v2 | v3 | Verdict |
|---|---|---|---|---|---|
| T1 | Tract only, no radiation, B1–B4 | 70–110 Hz | 38–82 Hz (with radiation) | 75–106 Hz | Pass |
| T2 | Bandwidth with radiation | B1 ≥ 60, B3·B4 ≥ 100 | B3·B4 31–68 (o·u) | B1 87–106; B3 125–347, only u 92 | Only u's B3 slightly short |
| T3 | Rd soft/medium/loud | 1.6–2.0 / 1.0–1.3 / 0.5–0.7 | all ≈ 1.0–1.3 | 1.57–2.04 / 0.99–1.20 / 0.48–0.58 | Mostly pass |
| T4 | H1/F2/F3/F4 per +10 dB F1 | +3–6 / 12–16 / 13–19 / 11–17 | 5.5 / 11.2 / 8.4 / 7.8 | C4 a: 3.8 / 10.6 / 11.3 / 12.3 | F2·F3 slightly short; smaller at A4 |
| T5 | OQ soft − loud | ≥ 0.2 | ≈ 0 (fixed at 63–71 %) | 0.67 → 0.44 (0.23) | Pass |
| T6 | 2–4 kHz voicing ÷ aspiration | ≈ 10–20 dB | 29–45 dB | C4: a 14.6, i 10.8, e 25.1, o 3.8, u 6.5; A4 24–37 | a·i pass; e and A4 too clean, o·u too breathy |
| T7 | Periodic pulsing of aspiration | ≥ 6 dB | 10 / 23 / > 100 dB (low level) | medium/loud > 300 dB (off when closed) | Pass |
| T8 | Broadband HNR | a·i 17–25 dB, u ≤ 40 | C4 a 21.6 … u 30.8 | C4 a 32.0, e 25.1, i 17.1, o 25.4, u 21.5 | a too clean |
| T9 | jitter / shimmer | 0.3–1 % / ≤ 0.5 dB | 0.3–0.5 % / 0.13–0.38 dB | 0.42–0.61 % / 0.10–0.56 dB | Pass (only A4 soft o at 0.56) |
| T10 | Slow wobble without vibrato | 6–12 cents rms | 3.6 | 5.8–6.6 | Borderline |
| T11 | Vibrato | 5.5–6.7 Hz, ±50–100 cents, rate variation ≥ 3 % | 5.6 Hz, 50 cents (variation not measured) | 5.77 Hz, ±63 cents, rate variation 5.4–5.8 % | Pass |
| T12 | Largest inharmonic component | ≤ −40 dB | −39 to −55 | −37 to −50; below −73 with all randomness off | No deterministic noise; −37 dB is the skirt of the wobble |
| T13 | Formants | target ±5 % | ±10 Hz vs P&B (e·o English) | ±1 Hz including Korean e·o | Pass |
| T14 | High-pitch F1 ≥ f0 | C5–C6 | Pass | Pass (C6: F1 1085, f0 1047) | Pass |
| T15 | No forced singer's formant | — | — | Not added | Pass |

v3 resonances (with radiation, F/B Hz): a 850/102, 1221/136, 2810/253 · e 575/87, 2519/273, 2999/347 · i 310/106, 2789/134, 3309/347 · o 493/94, 810/97, 2699/125 · u 370/95, 951/89, 2670/92.

- **Pitch:** measured 32 notes F3–C6 × 6 vowels × 3 velocity levels (576 cases). With wobble off, 573 are within ±5 cents; the other 3 (soft low i, up to 10.8 cents) are meter error. The glottal period itself is 0.00 cents off. With defaults, 575 are within ±5 cents, with a maximum of 7.0 cents.
- **Stability:** no NaN. Cases checked: all 576, out of range (D3, D#6), velocity 0.05 and 1, breath 1, accent and marcato, legato vowel changes, ±1 octave bends.
- **Mean flow** is 155–190 cm³/s at medium velocity. Render speed is about 22× real time. v2 was 50×; the subglottal tube and the walls made it slower.

**Demos (`out/vocal/`; v1 and v2 files kept, new files created).**
- `female_voice_demo_v3.wav` (45.0 s): the same score as v1 and v2.
- `female_voice_vowels_v3.wav` (77.1 s): the same layout as v2. a e i o u m at C4 at 0/3/6/9/12/15 s (no vibrato), the same order at A4 from 19 s (no vibrato), C4 from 38 s (vibrato), A4 from 57 s (vibrato).
- `female_voice_with_band_v3.wav` (27.5 s): with the band.
- All three have 0 clipping.

**v4 (2026-12-20, from listening: "tearing" sound, "clicks" when moving up and down through connected notes).**
- **Cause of the tearing:** above 5 kHz was mostly aspiration. The 2-pole noise spectrum plus lip radiation (+6 dB/oct) fell only 6 dB per octave above 3 kHz and hissed all the way to 20 kHz. On loud high notes, the instant the folds "snapped" shut (a kink in the area function) produced highs.
- **Fix (source structure, not an output filter):**
  - Changed the turbulence noise spectrum to 3-pole 2.5 kHz so it falls 12 dB per octave even after radiation (design value).
  - Soft contact of the fold cover: the edge opening x becomes (x + w)²/(4w) for |x| < w, so the folds close in a rounded way rather than in an instant. w = 0.15 mm (design value, chosen as roughly the thickness of compressed mucosa; to be verified). The same effect as the return phase (Ta) of the LF model.
  - Average spectrum of the whole demo (with reverb): 8–12 kHz −28.9 → −35.2 dB, 12–22 kHz −33.9 → −43.1 dB (relative to the total). Below 1–2 kHz it is nearly unchanged.
- **Cause of the clicks:** every legato note created a new voice and faded the previous one over 40 ms. The new voice came in at full level within 0.5 ms, and the two voices had different fold phases, so during the overlap the sound doubled and then shrank.
- **Fix: a phrase in one breath.** The renderer groups a chain of connected legato notes (and glides) into one voice (`InstrumentDef.phrase`, female_voice only, model style). Folds, tract and subglottal tube stay continuous. Pitch moves over 60 ms starting 25 ms before the note change; dynamics and level correction move over 60 ms; the vowel moves over 80 ms centered on the change (design values). Vibrato restarts for each note, and the previous note's vibrato fades over 0.12 s. Larynx height is set once from the highest note of the phrase (changing tube length mid-phrase clicks).
- Demos: `female_voice_demo_v4.wav`, `female_voice_vowels_v4.wav`, `female_voice_with_band_v4.wav` (same scores as v3; v1–v3 files kept). Renders of the other 15 instruments have the same md5 as v3.

**v5 (2026-12-20, from listening: a very short "beep" near the start of the sound; make it rounder).**
- **Cause of the beep:** lung pressure and fold settings (rest position, length, skew, pitch) changed in steps every 32 internal samples. While lung pressure rose at the onset, these steps (2756 Hz) excited the subglottal tube, and their 4th harmonic was exactly 11025 Hz. On vowel changes and on jaw movement at high pitch, steps in the tract shape created a 30 dB line at the same place. The problem had existed since v3.
- **Fix:** fold settings are now joined linearly per sample between blocks, and the tract shape moves every 2 samples (the remaining steps are at 44.1 kHz, removed by the downsampling filter). The 11 kHz share in the first 30 ms: −26 → −67 dB.
- **Rounder:** contact width 0.15 → 0.25 mm, aspiration low-pass 2.5 → 2 kHz (design values). Average demo spectrum: 8–12 kHz −35 → −40 dB, 12–22 kHz −43 → −50 dB (v3 was −29, −34). Below 2 kHz is unchanged.
- Demos: `female_voice_{demo,vowels,with_band}_v5.wav`. Renders of the other 15 instruments have the same md5.

**v6 (2026-12-20, from listening: "sizzle" when singing softly).**
- **Cause:** shimmer (per-period amplitude variation, 5 %) was changed at the instant the lower edge started a new period. At that moment the upper edge, 50° behind, was still open, so the glottal area jumped at once and a small click appeared every period. Soft singing never fully closes the folds, so this happened all the time.
- **Fix:** the amplitude now moves to the new value over one period. Kurtosis of the signal above 2.5 kHz (a click indicator; Gaussian = 3): soft C4 a 17.6 → 3.9, soft G4 o 7.9 → 4.4. The same as with shimmer off. The remaining 6–10 is unchanged with all wobble off, so it is the same pulse shape every period, not sizzle.
- Demos: `female_voice_{demo,vowels,with_band}_v6.wav`. Renders of the other 15 instruments have the same md5.

**v7 (2026-12-20, from listening: "like talking into a megaphone").**
- **Cause:** the sound was concentrated at 500–1500 Hz (C4 a: 1st harmonic −9 dB, 2–4 kHz −41 dB, relative to the strongest harmonic). It was a pressed voice, with the folds squeezed too tightly together. The source H1–H2 was 6 dB, while the female speaker average is reported as about 12 dB (Hanson 1997; value to be verified). On top of that, the rounding in v5 had made the source fall at about −11.5 dB per octave.
- **Fix (option B adopted):** widened the rest position x_rest to 0.70 / 0.50 / 0.30 mm (v3–v6: 0.55 / 0.35 / 0.15). Reduced skew s to 0 / 0.1 / 0.25 (before: 0 / 0.2 / 0.4). Contact width is 0.15 mm. Result: C4 a 1st harmonic −9 → −5 dB, 2–4 kHz −41 → −31 dB. Slightly more breath raised the content above 5 kHz by 4–5 dB. Rd and OQ (T3, T5) were not re-measured with these values (to be verified).
- Demos: `female_voice_{demo,with_band}_v7a.wav` (option A: rest position only), `_v7b.wav` (option B).

**v8 (2026-12-20, from listening: "sizzle" when singing softly; a faint dissonance with all wobble off).**
- **How we found it:** we made comparison files of the same soft phrase with aspiration, wobble and vibrato switched off one at a time (`out/vocal/soft_sizzle_check.wav`). The sizzle disappeared only with all three off, and a faint dissonance remained in that version.
- **Cause: internal aliasing.** The narrower of the two edges was chosen with `min()`. So every time the narrower edge switched (twice per period), the area had a kink. The kink produced harmonics above the internal Nyquist (44.1 kHz), and those folded back down to 88.2 kHz − k·f0. At A4 they were at 1080, 2840 and 6360 Hz at about −72 dB. That was the dissonance. Folded tones move opposite to the pitch, and much faster. So with ±60 cents of vibrato the 1080 Hz component (198th harmonic) swept ±3 kHz, and jitter and flutter scattered it into a sizzle. It was largest in soft singing where the folds do not fully close (folded components summed to −58 dB; −77 dB at medium velocity).
- **Fix:** a soft minimum a = (A1^−p + A2^−p)^(−1/p), p = 8 (design value, up to 9 % smaller than min). The point where the jet separates now moves continuously between the two edges. Folded components dropped from −58 → −115 dB. Medium and loud timbre is nearly unchanged. On soft C4 a the 2–4 kHz harmonics dropped −29 → −54 dB (much of that band had come from the kink). That band is now filled by aspiration.
- Demos: `female_voice_{demo,vowels,with_band}_v8.wav`, comparison file `soft_sizzle_check_v8.wav` (same layout). Renders of the other 15 instruments have the same md5.

**v9 (2026-12-20, from listening: "a tick" at 18.6 s in `with_band_v8`).**
- **Cause:** it happened at every change from humming "m" to another vowel (or back). When the velum opening was even slightly open, the 3-way junction fed the oral pressure into the nasal tube regardless of the opening size, and at the moment it reached 0 the nasal tube turned into a closed end. The wall vibration at that junction also switched on and off. It stuck out 30–44 dB above its surroundings above 4 kHz.
- **Fix:** the velum opening is now one short tube section of varying area in front of the nasal tube. As the opening closes, the wave toward the nose goes to 0 on its own, and the nose beyond it sees a closed end. The junction always uses the same formula (including the wall). Result: transitions involving "m" are now 9–11 dB, the same level as ordinary vowel transitions (as much as the brightening when the mouth opens). Vowels with a closed velum are computed as before; the humming sound changed slightly because of the wall at the velum junction.
- Demos: `female_voice_{demo,vowels,with_band}_v9.wav`. Renders of the other 15 instruments have the same md5.

**v10–v11 (2026-12-20, "a bit younger woman", "rounder", "still sounds like AI"). Default = v11 option D.** All are design values, and the relation to age was not verified in the literature (to be verified).
- **Younger (v10 option B):** fold length/thickness 12 / 4 → 11 / 3.4 mm, vibrato ±60 → ±40 cents, onset 0.35 → 0.45 s, jitter 0.5 → 0.4 %, shimmer 5 → 4 %. The tract is shortened by 2 sections (7.9 mm) (`tractShorten`, equivalent to the larynx sitting that much higher on every note), so all formants rise by 37/35 = about 6 %.
- **Rounder (v11 C):** rest position 0.70 / 0.55 / 0.35 mm, skew 0 / 0.05 / 0.15, contact 0.2 mm. C4 a at medium velocity: 1st harmonic −5 → −2 dB, 2–4 kHz −37 → −43 dB (relative to the strongest harmonic). The strong 1st harmonic puts it on the opposite side of the pre-v7 "megaphone" sound (weak 1st harmonic + a bulge in the middle).
- **Human habits (v11 D):** the first note of a phrase scoops up from 35 cents below with τ 50 ms and settles (`onset_pitch` add-on, `scoopCents`). Legato note transitions take 0.1 s and start 40 ms before the beat (`InstrumentDef.phrase = { step, lead }`, before: 0.06 s / 25 ms). Slow lung pressure drift is rms 2 → 3.5 %.
- Confirmed that the sizzle (kurtosis 2.6–3.9) and internal aliasing (below −111 dB) did not come back. Demos: `out/vocal/female_voice_{demo,bandsong_voiceonly}_v11d_round_human.wav` (bit-identical to the default), with v10a, v10b and v11c for comparison.

**Known limitations:**
- Above A4 there is too little breath (T6), and medium-velocity a has a high HNR of 32 dB (T8).
- At high pitch, the change in highs with dynamics is smaller than the target (T4, A4).
- Chest/head voice transitions (registers) are not handled separately.
- The area functions are fitted to formants, so they may differ from MRI shapes.
- Subglottal dimensions, nasal dimensions, larynx rise range and the F3 of e and o are estimates.
- No lyrics or consonants yet. v3 has not yet had a listening evaluation.

---

### 4-16. Electronic instruments (`physical/synth.ts`, `instruments/edm_synths.ts`, `instruments/edm_drums.ts`)

`supersaw`, `synth_pluck`, `bass_808`, `wobble_bass`, `drum_machine` and `transition_fx` are synthesizers, not acoustic bodies: oscillators, a resonant filter and an overdrive, computed in the time domain at twice the sample rate. The filter and the overdrive are parts of the instrument, as the bore is part of a flute; nothing is applied to the finished sound. All values are design values.

- **Oscillators:** band-limited steps (PolyBLEP; Välimäki & Huovilainen 2007). The supersaw has seven saws per side with uneven detuning, and its own phases left and right.
- **Filter:** state-variable with trapezoidal integrators (Zavalishin, *The Art of VA Filter Design*), stable while its cutoff moves fast.
- **In time with the music:** the voice is told the length of a beat, so a wobble or a chopped riser follows the tempo.
- **Styles:** `retro` and `model` are the same voice (`machine` in the instrument definition), notes are not humanized unless the score asks for it, and the settings work in both. `chip` has its own version.

## 5. Trial and error: fixing with filters and then reverting (clarinet)

| Round | What we did | Result |
|---|---|---|
| 1–3 | Output low-pass (5 kHz) and a multiplication trick to create even harmonics | High notes sounded mechanical. "There's no filter on the frequency band, right?" → decided to rebuild. |
| 4 | Removed all filters; added mouthpiece, 5 tone-hole lattices, bell, radiation d/dt | The structure was right, but **it was harsh when blown hard.** At f, the average of harmonics 6–10 was −8 to −24 dB relative to the strongest harmonic, flat up to 5 kHz. |
| 5 | Split bore-wall loss per section, added tone-hole loss and a **lumped volume in front of the reed (4 cm³)** | f at A4 and above became 14–20 dB darker. But the top register could not sound and produced only wind noise. |
| 6 | Volume 6 cm³, vocal tract resonance, per-fingering holes | The top notes came back. But D6 and D#6 went out of tune. |
| 6b | The cause was the tuning table: on those two notes the register jumped during tuning, so the tuner left the correction at 0 | Filled in the table and changed the fingering of that note → registered |

**Lesson:** the single volume in front of the reed decided "harshness of loud notes", "F#4 jumping to the twelfth" and "whether the altissimo speaks" all at once. A filter would have fixed one of the three and broken the others. Fixing the structure **makes the trade-offs visible.**

---

## 6. What we learned

### 6-1. Shrill sound mostly comes from "the moment a valve snaps shut"
When a reed or lips snap shut at once every period, that discontinuity fills the highs flat. The structural remedies that worked:
- Make the reed **roll shut gradually onto the lay** (for the oboe, from half of the opening)
- Raise the **contact damping** of the lips
- For brass, a deeper cup (trumpet 0.8 → 1.2 cm³)
- A soft upper limit on breath pressure

The flute had a different cause. The jet was over-amplified and was switching in and out of the bore like a square wave. So we reduced jet amplification and widened the lip slit to keep loudness through air volume.

### 6-2. Radiation (d/dt) is honest, and that is scary
Differentiating the flow that leaves the open holes and the bell adds +6 dB per octave. It is real physics, so we kept it. In exchange, **the source spectrum before it must fall off steeply, as in reality**. If the pressure inside the mouthpiece is round but only the radiated sound is harsh, the places to fix are the lattice, the losses and the valve.

### 6-3. Re-measure the tuning table whenever the model changes, and handle "jumping notes" separately
In a physical model, pitch is set by the interaction of breath, lips and bore, so a correction table is essential. But some notes have a **window where they jump** to another resonance near the correct pitch. If the auto-tuner skips such a note, a 0 stays in the table and the note is about a semitone off. Measure the true period (autocorrelation). Using "the strongest harmonic" misjudges instruments whose 3rd harmonic is naturally strong, such as the low clarinet.

### 6-4. Measurement tools are wrong too
If you measure harmonic levels at fixed k·f₀ frequencies, a note off by a few cents misses the peaks and gives false numbers like "the harmonic is −50 dB". So we re-detected f₀ precisely and searched for peaks within ±6 Hz of each harmonic. Measuring period irregularity with integer delays also produced fake noise, so we re-measured with fractional delays.

### 6-5. The accent-applied-three-times trap
There was a shared accent add-on from the additive engine days (+4–6 dB), the renderer raised accented note velocity ×1.2, and the brass model itself increased tongue force. In a physical model all three went into **breath pressure**, so accents jumped 11–16 dB above normal. Now the physical model plays the accent **itself, once**. As a result the instantaneous attack level is +4–6 dB above a normal note.

### 6-6. Grinding noise only when blowing hard
At first, breath turbulence was multiplied into the flow **at a constant ratio**, so pp was actually rougher (clarinet A3: p −24 dB, f −32 dB). Turbulence grows with flow speed (Reynolds number), so we changed it to follow velocity with `lo + (1−lo)·h²`. lo is 0.15 for woodwinds and brass and 0.35 for the flute (a flute should have a little breath noise even when played softly). But the **first 40 ms of the tongue release** really are rough, so the original turbulence is kept there. Without this first disturbance, low oboe notes at pp could not find their resonance. As a result, the rough component of woodwinds at soft dynamics dropped from −24 to −29 dB to −39 to −44 dB.

### 6-7. Level correction works per note group, so neighboring notes differ
Physical models have a different radiation efficiency for each fingering, so notes within the same 3-semitone group differ by ±3–5 dB. This is still an open task, except for the taepyeongso, whose lips and breath are set note by note: it is matched note by note (`levelStep: 1`, spread 2.5 dB → under 0.5 dB).

### 6-8. Sliding notes only where the instrument can actually do it
AIs writing scores often add glides between notes or scoops from below as "expression". But flute, oboe, clarinet, trumpet, horn, piano, harp and mallets cannot slide pitch continuously. At first we turned wide glides into semitone steps, but even semitone steps 0.05 seconds apart sounded like a smeared "zuuung" to the ear. So each instrument has a range it can slide continuously (`slideCents`) and whether it runs across frets beyond that (`slideRuns`).
- Strings, trombone, choir, synths: no limit
- Guitars (100–200 cents) and geomungo (400 cents): beyond that, a slide running across the frets
- Gayageum, koto: pressed notes up to 300 cents; beyond that, straight to the next note
- Winds, keyboards, mallets, harp: 0. A glide is just a slur (hold the previous note, then go straight to the next), and bends are rounded to semitones.

### 6-9. Instruments need their own seats to blend
When we played up to 20 instruments together, every instrument stood dead center at the very front, and the sound clumped into one mass. So `model` style tracks without `pan` sit at the usual seat for their instrument (`seating: "auto"`, `src/engine/seating.ts`). Violins left, cellos and contrabasses right, woodwinds behind the strings, brass, timpani and choir at the very back. Band instruments: drums and bass center, guitars and keyboards left and right. From 5 to 10 `model` tracks the seats move apart, up to ×1.5 and at most ±0.75; the solo violin, the basses and the drums stay in place.
Front-to-back distance (`row`) does only what distance does to sound in a hall (all design values).
- The direct sound drops: 4 dB from front to back. The inverse square law alone would give more, but the players and the hall fill in part of it (estimate).
- Reverb sounds about the same regardless of distance (diffuse field), so far instruments sound relatively "wetter". Reverb send rises by up to 1.8×.
- Sound arrives later: up to 15 ms (about 5 m) at the very back.
- Air absorbs a little of the highs: about 0.1–0.2 dB per meter near 8 kHz (ISO 9613-1, to be verified). At the very back this is a gentle one-pole low-pass with a 9 kHz corner. It is not a filter that fixes the instrument sound; it is the effect of distance on stage.
- Seen from the listener, the back occupies a narrower angle, so stereo width is narrowed by up to 30%.
`retro` and `chip` tracks and `seating: "none"` stay center and front, as before.

---

## 7. Current status

| Instrument | Method |
|---|---|
| Violin, cello, contrabass, string section | Physical model: friction + waveguide + body modes |
| Harp, pizzicato | Physical model: Karplus–Strong, two polarizations, body modes |
| Piano | Physical model: nonlinear hammer + dispersive strings + soundboard |
| Clarinet, oboe, flute | Physical model: reed/jet + bore + tone-hole lattice + bell |
| Trumpet, horn, trombone | Physical model: lips + cup + bore (nonlinear) + Bessel bell |
| Timpani | Physical model: drum membrane engine + kettle air + felt mallet (registered 2026-12-18) |
| Xylophone, bells, organ, electronic instruments | Additive/FM model (kept because listening evaluations were good) |
| Drum kit | Physical model: membrane/plate modes + contact + snare wires + nonlinear FDN cymbals, 6 technique add-ons (registered 2026-12-18) |
| Acoustic, electric, bass guitar | Physical model: steel-string waveguide + pick contact + body modes / pickup, coil, tubes, speaker, 4 technique add-ons (added 2026-12-18, not yet listening-evaluated) |
| Taepyeongso | Physical model: reuses the oboe double-reed voice, free reed inside the mouth + wide cone + metal bell (added 2026-12-18, not yet listening-evaluated) |
| Gayageum, geomungo | Physical model: silk-string waveguide (pressing = tension, gwae) + finger/suldae contact + paulownia body modes + suldae–daemo collision, upward nonghyeon (added 2026-12-18). Geomungo suldae techniques: suldae velocity model, tteul, jachul, multi-string sweep (added 2026-12-19, not yet listening-evaluated) |
| Koto | Physical model: the gayageum's string waveguide with one-gauge tense strings + hard fingerpick + long paulownia body, 3 technique add-ons (added 2026-12, sound approved by listening) |
| Shamisen | Physical model: modal strings + sawari ridge contact + sympathetic string 1 + skin body, 9 add-ons (added 2026-12, sound approved by listening) |
| Shakuhachi | Physical model: jet + face-covered window + five-hole bore, 8 add-ons (added 2026-12, not yet listening-evaluated) |
| Taiko, tsuzumi, small Japanese percussion | Physical model: hide heads with air coupling, struck solid bodies, 3 add-ons (added 2026-12, listening evaluation in progress) |
| Female voice | Physical model v4: geometric glottis (Titze/Birkholz) + flow-driven aspiration + Kelly–Lochbaum vocal tract, subglottal tube and nasal tract with walls and losses, vowels a, e (Korean e), i, o (Korean o), u + humming, formant tuning (added 2026-12-19, v3–v5 on 2026-12-20; v3 "much better", v5 "so much better", v7 "really good overall", v10b "better", v11 option D adopted (2026-12-20)) |
| Choir | On hold (keeps its additive formant voice) |

**Showcase test:** 28 tracks (the three guitar sections, the gayageum and geomungo sections and the female voice section come before the finale; the taepyeongso is registered but not in the showcase), 294 seconds rendered in about 108 seconds (faster than real time). 0 clipping, limiter 0 dB, and every instrument's section level is within 8 dB of the median (acoustic +1.9, electric −0.7, bass −2.0, gayageum −3.2, geomungo −5.1, female voice v3 +3.6 dB).

**Known issues**
- Reeds could jump to an upper resonance (a crack) in a few performances out of a hundred, depending on the random seed used for rendering. Fixed for clarinet, oboe and taepyeongso (4-6, 4-14); `scripts/test-notes.mjs` plays each of their notes 120 times to keep it so.
- The dynamic range of brass and oboe is narrower than the target (12–20 dB) in some registers.
- The attack of low brass notes is slow at 0.1–0.3 s.
- The attack of the trumpet's highest notes is 5–9 dB louder than the sustain (a "pop").
- A slur does not inherit the previous note's bore state; it starts fresh (only the female voice, from v4, sings a legato phrase as one voice). True legato for the other instruments is an engine-side task.
- The showcase piece has no drums. Drums are checked separately with demos such as `out/songs/drum_addons_demo.wav`.
- The taepyeongso has a weak fundamental, so renders must be measured with autocorrelation. E5 at medium velocity is −25 cents.
- The tuning, gwae spacing and body modes of the gayageum and geomungo are estimates pending literature verification. Demos are in `out/korean/`.
- Guitars go through the amp per note, so driven chords do not intermodulate like a real amp. Demos are in `out/guitar/`.

---

## 8. Try it yourself

```bash
npm run build
# render in the model style ("style": "model" in the score JSON)
node dist/cli.js render examples/model_showcase.json -o out/showcase.wav
npm test   # build + showcase test
```

All parameters live in `src/model/instruments/*_phys.ts` and `bowed.ts` with descriptions of their meaning (`effect` in META). To change the sound, do not add filters; change structural parameters and then re-measure the tuning table.

---

## 9. References

The header of each source file has more detailed sources and their verification status. Below are the works that formed the backbone of the structure. Marked items are those whose bibliographic details (volume, pages, chapter number) or constants have not yet been re-checked against the original.

**General / waveguides**
- J. O. Smith, *Physical Audio Signal Processing* (online book)
- P. R. Cook & G. P. Scavone, *The Synthesis ToolKit (STK)*: structural ideas for the Bowed, Clarinet, Flute and Brass models
- N. H. Fletcher & T. D. Rossing, *The Physics of Musical Instruments*, 2nd ed., Springer 1998 (chapter numbers and wall-loss coefficients to be verified)
- A. H. Benade, *Fundamentals of Musical Acoustics*, 1976
- C. J. Nederveen, *Acoustical Aspects of Woodwind Instruments*, 1969
- H. Levine & J. Schwinger, "On the radiation of sound from an unflanged circular pipe", *Phys. Rev.* 73, 1948

**Strings**
- M. E. McIntyre, R. T. Schumacher & J. Woodhouse, "On the oscillations of musical instruments", *JASA* 74, 1983
- D. A. Jaffe & J. O. Smith, "Extensions of the Karplus-Strong plucked-string algorithm", *CMJ* 7(2), 1983
- M. Karjalainen, V. Välimäki & T. Tolonen, "Plucked-string models: from the Karplus-Strong algorithm to digital waveguides and beyond", *CMJ* 22(3), 1998
- G. Weinreich, "Coupled piano strings", *JASA* 62, 1977
- J.-L. Le Carrou, F. Gautier & E. Foltête, "Experimental study of A0 and T1 modes of the concert harp", *JASA* 121, 2007
- T. Tolonen, V. Välimäki & M. Karjalainen, tension-modulation nonlinearity, *IEEE Trans. SAP* 8(3), 2000 (bibliographic details to be verified)

**Piano**
- A. Chaigne & A. Askenfelt, "Numerical simulations of piano strings. I", *JASA* 95(2), 1994
- S. A. Van Duyne & J. O. Smith, stiffness dispersion modeling, *ICMC* 1994; J. Rauhala & V. Välimäki, *IEEE SPL* 13(5), 2006
- J. O. Smith & S. A. Van Duyne, "Commuted piano synthesis", *ICMC* 1995
- H. Fletcher, "Normal vibration frequencies of a stiff piano string", *JASA* 36, 1964

**Woodwinds**
- R. T. Schumacher, "Ab initio calculations of the oscillations of a clarinet", *Acustica* 48, 1981
- J.-P. Dalmont, J. Gilbert & S. Ollivier, "Nonlinear characteristics of single-reed instruments", *JASA* 114, 2003
- D. H. Keefe, "Theory of the single woodwind tone hole" / "Experiments on the single woodwind tone hole", *JASA* 72, 1982
- G. P. Scavone & P. R. Cook, "Real-time computer modeling of woodwind instruments", 1998
- C. Vergez, A. Almeida, R. Caussé & X. Rodet, aerodynamic losses in double reeds, *Acta Acustica* 89, 2003 (bibliographic details to be verified)
- C. Fritz & J. Wolfe, vocal tract resonance adjustment by clarinet players, *JASA* 118, 2005
- M.-P. Verge, A. Hirschberg & R. Caussé, "Sound production in recorderlike instruments II", *JASA* 101, 1997
- B. Fabre & A. Hirschberg, "Physical modeling of flue instruments: a review of lumped models", *Acta Acustica* 86, 2000
- J. W. Coltman, "Jet drive mechanisms in edge tones and organ pipes", *JASA* 60, 1976

**Brass**
- N. H. Fletcher, "Excitation mechanisms in woodwind and brass instruments", *Acustica* 43, 1979
- S. Adachi & M. Sato, "Trumpet sound simulation using a two-dimensional lip vibration model", *JASA* 99, 1996
- A. Hirschberg, J. Gilbert, R. Msallam & A. P. J. Wijnands, "Shock waves in trombones", *JASA* 99, 1996
- N. H. Fletcher & A. Tarnopolsky, "Blowing pressure, power, and spectrum in trumpet playing", *JASA* 105, 1999
- M. Campbell, J. Gilbert & A. Myers, "Put a Sock in It! Mutes for Musical Horns", *Acoustics Today*, Summer 2021 (qualitative shapes of the mute responses; no values taken)

**Percussion**
- T. D. Rossing, *Science of Percussion Instruments*, World Scientific 2000
- A. H. Benade, *Fundamentals of Musical Acoustics*, 1976: timpani (m,1) mode ratios (the same book as under "General" above)
- K. H. Hunt & F. R. E. Crossley, "Coefficient of restitution interpreted as damping in vibroimpact", *J. Appl. Mech.* 42, 1975
- F. Avanzini & D. Rocchesso, "Modeling collision sounds: non-linear contact force", *DAFx* 2001
- F. Avanzini & R. Marogna, "Efficient synthesis of tension modulation in strings and membranes based on energy estimation", *JASA* 131(1), 2012
- S. Bilbao, "Time domain simulation and sound synthesis for the snare drum", *JASA* 131(1), 2012
- J.-M. Jot & A. Chaigne, feedback delay network (FDN) reverberation, *AES* 1991 (bibliographic details to be verified)
- J. R. Pierce & S. A. Van Duyne, "A passive nonlinear digital filter design which facilitates physics-based sound synthesis of highly nonlinear musical instruments", *JASA* 101(2), 1997
- A. Chaigne, C. Touzé & O. Thomas, nonlinear vibration of plates, *Acoust. Sci. Tech.* 26(5), 2005 (bibliographic details to be verified)
- L. Cremer & M. Heckl, *Structure-Borne Sound*
- B. H. Repp, "The sound of two hands clapping", *JASA* 81(4), 1987

**Guitar**
- O. Christensen & B. B. Vistisen, two-oscillator model of the guitar body, *JASA* 68(3), 1980 (bibliographic details to be verified)
- N. H. Fletcher & T. D. Rossing, *The Physics of Musical Instruments*, guitar chapter (recalled as chapter 9, to be verified)
- M. Karjalainen, V. Välimäki & Z. Jánosy, "Towards high-quality sound synthesis of the guitar and string instruments", *ICMC* 1993 (commuted synthesis; bibliographic details to be verified)
- V. Välimäki, J. Huopaniemi, M. Karjalainen & Z. Jánosy, "Physical modeling of plucked string instruments with application to real-time sound synthesis", *JAES* 44(5), 1996
- J. Parker, V. Zavalishin & E. Le Bivic, "Reducing the aliasing of nonlinear waveshaping using continuous-time convolution", *DAFx* 2016
- H. Fletcher, frequencies of a stiff string (the same work as under "Piano" above, the B formula)
- C. Rank & G. Kubin, waveguide model of slap bass, *ICASSP* 1997 (structural idea for fret buzz; bibliographic details to be verified)
- G. Evangelista & F. Eckerholm, touch and collision model for the guitar, *IEEE TASLP* 2010 (bibliographic details to be verified)

**Taepyeongso**
- Follows the double-reed and cone models from the oboe literature (under "Woodwinds" above). Levine & Schwinger 1948 (open end).
- We could not find and verify acoustic literature that measured the reed, bore and bell dimensions of the taepyeongso (to be verified).

**Female voice**
- I. R. Titze, "Parameterization of the glottal area, glottal flow, and vocal fold contact area", *JASA* 75(2), 1984, 570–580 (geometric glottis)
- P. Birkholz, S. Drechsel & S. Stone, "Perceptual optimization of an enhanced geometric vocal fold model for articulatory speech synthesis", *Proc. Interspeech* 2019, 3765–3769 (two edges, skew, posterior chink, female setting, listening results)
- G. Fant, "The LF-model revisited. Transformations and frequency domain analysis", *STL-QPSR* 36(2–3), 1995, 119–156 (Rd, spectral change with dynamics)
- N. Hanna, J. Smith & J. Wolfe, "Frequencies, bandwidths and magnitudes of vocal tract and surrounding tissue resonances, measured through the lips during phonation", *JASA* 139(5), 2016, 2924–2936 (female vocal tract bandwidths, wall values)
- D. H. Klatt & L. C. Klatt, "Analysis, synthesis, and perception of voice quality variations among female and male talkers", *JASA* 87(2), 1990 (flutter, aspiration, jitter)
- I. R. Titze, "Nonlinear source–filter coupling in phonation: Theory", *JASA* 123(5), 2008 (glottal inertance, interaction; pages to be verified)
- D. J. Hermes, pitch-synchronous aspiration noise (1991; bibliographic details to be verified)
- Seong Cheol-jae (성철재), "Acoustic analysis of eight Korean monophthongs" (「한국어 단모음 8개에 대한 음향분석」; English title is our translation), Journal of the Acoustical Society of Korea (한국음향학회지) 23(6), 2004, 454–461 (F1/F2 of Korean female e (에) and o (오))
- K. Ishizaka & J. L. Flanagan, "Synthesis of voiced sounds from a two-mass model of the vocal cords", *Bell Syst. Tech. J.* 51(6), 1972 (form of the viscous term; the two-mass model of v1 and v2)
- J. L. Kelly & C. C. Lochbaum, "Speech synthesis", *Proc. 4th Int. Congr. Acoustics*, 1962
- J. L. Flanagan, *Speech Analysis, Synthesis and Perception*, 2nd ed., Springer 1972 (radiation impedance, glottal noise source)
- G. E. Peterson & H. L. Barney, "Control methods used in a study of the vowels", *JASA* 24(2), 1952 (female formant averages)
- E. Joliveau, J. Smith & J. Wolfe, "Tuning of vocal tract resonance by sopranos", *Nature* 427, 2004, 116 (formant tuning; to be verified)
- J. Sundberg, *The Science of the Singing Voice*, Northern Illinois Univ. Press 1987 (lung pressure, vibrato; page numbers to be verified)
- E. Prame, "Measurements of the vibrato rate of ten singers", *JASA* 96(4), 1994; *JASA* 102(1), 1997 (vibrato rate and extent; original to be verified)
- W. T. Fitch & J. Giedd, "Morphology and development of the human vocal tract", *JASA* 106(3), 1999 (vocal tract length; to be verified)
- Structural ideas from: Pink Trombone (N. Thapen, MIT license; no code taken), VocalTractLab and KlattGrid (GPL; ideas only, no code)

**Gayageum, geomungo**
- Follows the string and commuted-body literature for the guitar (under "Strings" and "Guitar" above).
- We could not find and verify acoustic literature that measured the body modes, string tensions or gwae positions of the two instruments (to be verified). All numbers are design values derived from physical formulas.

**Koto**
- K. Coaldrake, "Measurement and modelling of the Japanese koto: Problems and solutions", Proc. ICA 2019, Aachen (air resonance and first plate mode; as cited in the source file).

---

*The figures in this document were measured by rendering the models in this repository. None were measured from recordings. License: Apache-2.0, Oscilla contributors.*
