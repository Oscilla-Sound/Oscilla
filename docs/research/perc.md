# Percussion (perc) — base sound redesign research

Targets: timpani, drum_kit (kick, snare, side stick, clap, toms, hi-hats, crash, ride), xylophone, bell.
Files changed: `src/model/instruments/percussion.ts`, `src/model/families/percussion.ts`. Add-on definitions were not changed (`src/model/addons/percussion.ts` as is).

Notation:
- **Literature value (source)**: a number from published literature
- **Design value**: a value computed from physical principles or set by ear/analysis
- **(To be verified) / (estimate)**: content whose original source was not checked directly

Recordings were not used as data. All "before/after" numbers below come from analyzing `model` output only (the v1 build and the new build). The analysis scripts are in the scratchpad: `perc/pa.mjs`, `modes.mjs`, `lim2.mjs`.

---

## 1. Timpani

### Identifying cues
1. **A drum with clear pitch.** The air inside the kettle loads the membrane and pulls the (m,1) modes close to harmonic ratios. Here (1,1) is the principal, (2,1) a fifth above, and (3,1) an octave above.
   - Literature value (Benade, *Fundamentals of Musical Acoustics* ch. 9, C3 timpani measurement, cited by [HyperPhysics "The Timpani"](https://hyperphysics.gsu.edu/hbase/Music/timpani.html)): 1.00 : 1.504 : 1.742 : 2.00 : 2.245 : 2.494 : 2.800 : 2.852 : 2.979 : 3.462.
   - Of these, the (m,1) chain is 1 : 1.504 : 2.00 : 2.494 : 2.979, within 1% of 2:3:4:5:6. The mapping of the other table values to modes is to be verified against the original table.
   - Air-loading mechanism: Christian, Davis, Tubis, Anderson, Mills & Rossing, "Effects of air loading on timpani membrane vibrations", *JASA* 76, 1336–1345 (1984).
   - Ideal membrane (vacuum) ratios are 1 : 1.34 : 1.66 : 1.99 … (same HyperPhysics table, computed from Bessel zeros).
2. **The (0,1) mode is a short "thump".** This mode radiates well, so it dies fast and is not used musically (HyperPhysics).
3. **Strike point.** 1/2–3/4 of the way from center to edge. It excites the (m,1) modes well and (0,1) less (HyperPhysics). The model keeps r/a = 0.72.
4. **Soft impact sound of a felt mallet.**

### Problems with the old base sound
- With airLoad 0.93 the (m,1) chain was 1 : 1.489 : 1.977 : 2.464 : 2.950. The fifth was about 17 cents below Benade's 1.504, and the octave about 20 cents low.
- Modes went only up to j ≤ 12.5, so on D3 there was nothing above 650 Hz.
- Inharmonic n ≥ 2 modes were the strongest in the static spectrum (0 dB in the mode table was (1,2)). So the first impression was closer to a "drum".

### Changes
- airLoad 1 (based on literature values). (m,1) chain = 1 : 1.5 : 2 : 2.5 : 3.
- Modes with m > 5 get `exp(−(m−5)/2.5)` so their air loading is reduced (design value: shorter wavelengths move a smaller mass of air).
- jMax 12.5 → 17, modes 19 → 34.
- New parameter `others` (−9 dB, design value) lowers inharmonic n ≥ 2 modes.
- Felt impact changed from −26 → −21 dB, 450 → 550 Hz (design value).
- Result (model ff, same conditions as verify): limiter 0.09 dB (meets the < 1 dB condition).

## 2. Drum kit

### Kick
**Identifying cues**
- A 50–60 Hz boom and an initial pitch drop.
- A 2–4 kHz beater "click" (design value / general principle).
- A front (resonant) head.

Principle of the pitch glide:
- At large amplitude the membrane tension rises and the pitch goes up. The short-time average of the tension change is nearly proportional to vibration energy (Avanzini & Marogna, "Efficient synthesis of tension modulation in strings and membranes based on energy estimation", *JASA* 2012, [air.unimi.it](https://air.unimi.it/handle/2434/654153)).
- This glide contributes strongly to tom-tom timbre (Marogna & Avanzini & Bank, DAFx 2009, [PDF](https://people.ece.cornell.edu/land/courses/ece5760/LABS/s2016/MarognaAvanziniBank_tension_modulation.pdf)).
- → Energy is amplitude squared, so the glide time constant was set to τ = T60 / (2·ln 1000) (design value, computed from the principle). Kick T60 0.5 s → τ 36 ms (was 28 ms).

**Old problems**
- Effectively no click. In the 5–30 ms window the 1–4 kHz band was −64 dB below the boom.
- No resonant head.

**Changes**
- Added the resonant head (0,1) at 1.12× and set it, together with its (1,1), to `kickReso` −6 dB (design value. The principle of two heads coupled through air is in Rossing's drum research, but the ratio is an estimate).
- `kickClick` −20 dB (3.2 kHz, τ 4 ms). As a result the 1–4 kHz band went −64 → −45 dB.
- A louder click exceeds the ff limiter condition (< 3 dB). Because of this cost it stopped at −20 dB (see "Limiter" below).

### Snare
**Identifying cues**
- Head (0,1) at about 190 Hz and the modes above it. Hitting the center mainly excites modes 01, 02, 03 (Sundberg, cited by HyperPhysics).
- The rattle of the snare wires hitting the lower head. Not a steady hiss but a buzz pulsing with the head motion. Research on snare-membrane collision: Bilbao et al. NESS, [Snare_final.pdf](https://www.ness.music.ed.ac.uk/wp-content/uploads/2014/05/Snare_final.pdf) and Rossing, "Acoustics of drums", *Physics Today* 45(3), 1992 (mentions snare research with Zhao, Bork, Fystrom). The quantitative spectrum of wire buzz is to be verified in the original.

**Old problems**
- Wire noise (2–8 kHz, 0 dB) covered the head. Attack centroid 5.5 kHz, a "hiss".

**Changes**
- wires 0 → −8 dB, band 1.2–9 kHz, buzz 0.35 → 0.7 (pulsing with the head period), tail t60b = 2.2×.
- Head modes jMax 18 → 22.
- Result: attack centroid 5469 → 4084 Hz. Low band (<200 Hz) −25 → −22 dB.

### Side stick
**Identifying cues**
- The woody "tok" of the stick hitting the hoop (rim), and a short ring of the head near the rim.
- Stick = free-free hickory bar. Length about 40 cm, diameter about 1.5 cm, E ≈ 15 GPa, ρ ≈ 800 kg/m³ gives f1 ≈ 360–450 Hz (design value: computed with the Euler–Bernoulli formula). Material constants are generic wood values, so (estimate).

**Old problems**
- The stick fundamental was 1100 Hz.
- Wire noise and a 3.5 kHz click put the attack centroid at 3.3 kHz, and 6 kHz after 50 ms. This is why it sounded harsh.

**Changes**
- `stickHz` 420 Hz (new parameter). Four modes with T60 = 0.07/√n to represent damping from the hand pressing it.
- Wire noise −14 → −16 dB, band 1.5–7 kHz.
- Click 1.8 kHz, q 1.
- Result: attack centroid 3294 → 830 Hz. The 200–1000 Hz band dominates.

### Clap
**Identifying cues**
- A few short noise bursts (palms meeting several times) and a broad resonance of the air pocket between cupped hands.
- Repp, "The sound of two hands clapping", *JASA* 81(4), 1100–1109 (1987) showed that the spectrum varies with hand shape and that listeners can tell them apart. Specific peak frequencies are to be verified in the original.

**Old problems**
- The resonance used 3 sines (1050/1700/2500 Hz) with T60 30–50 ms, leaving a "beep" pitch over the noise (estimated cause).

**Changes**
- Reduced resonance modes to 2 (950/1500 Hz) with T60 20–25 ms for broader peaks.
- Burst q 0.8 → 0.6 (wider band), 1150 Hz, tail 55 ms.
- Spectral centroid is almost unchanged (3.3 kHz). The roughness improvement is to be verified by ear.

### Toms
**Identifying cues**
- Pitched (0,1) and (1,1), and a clear pitch drop from medium-hard hits up (Avanzini, above).
- A 1–2 kHz "skin" sound where the stick lands.

**Old problems**
- With jMax 14 the floor tom had no modes above 470 Hz. After 50 ms, 1–4 kHz was −81 dB.

**Changes**
- jMax 24.
- Glide τ = T60/13.8, 150 cents.
- Result: 1–4 kHz at 50 ms −81 → −71 dB.

### Hi-hat / Crash / Ride (fixing the "sine cloud")
**Identifying cues**
- The core of cymbal and gong sound is geometric nonlinearity. Hard hits drive the vibration into chaos, and energy flows from low modes to high modes (energy cascade, wave turbulence), giving a broadband spectrum.
  - Sources: [Touzé, cymbals](https://perso.ensta.fr/~touze/cymbals.html); Touzé & Chaigne, *Acta Acustica* 86 (2000); Chaigne, Touzé & Thomas, "Nonlinear vibrations and chaos in gongs and cymbals", *Acoust. Sci. Tech.* 26(5), 403–409 (2005).
- In a crash the taper (thin edge) makes the cascade very fast, so it fills up to the highest frequencies right after the hit. A gong takes up to 0.5 s (Nguyen & Touzé, *JASA* 2019 line of work, based on a search summary; to be verified).
- The mode density of a linear plate is constant regardless of frequency. For a 16" brass plate (1 mm thick) it is about 1 per 100 Hz, and twice that when degenerate pairs split (design value, computed from plate theory n = A/(4π)·√(ρh/D)).
- So the modes are not that dense. It sounds like noise because nonlinear coupling smears the lines.

**Old problems (model analysis)**
- Crash: 72 modes. At 1.5 s the centroid was 493 Hz with only low dome modes left, ringing like a gong. 500–3000 Hz flatness 0.001–0.01: a line spectrum.
- Closed hat: centroid 2.5 kHz after 50 ms (dome modes remained).
- Ride: 3–12 kHz flatness 0.09–0.2.

**Changes**
- Added a `split` option to `plateCloud`. Every body mode becomes a twin pair split by ±0.4–0.6% (degenerate-mode splitting of an asymmetric plate, design value).
- Mode counts:
  - Crash 64 → 200 pairs (408 modes)
  - Hat 48 → 110 pairs
  - Ride 44 → 110 pairs
- Attached the existing generic `fluctuation` add-on by default (cents 0, ampDb 0, specDb = `cymbalChaos` 5 dB × per-instrument factor).
  - Each mode's level wobbles randomly, and the rate grows with k, so higher modes smear faster.
  - A design value imitating line smearing from wave turbulence. With the new parameter `cymbalChaos` at 0, the modes are clean as before.
- Lowered the sizzle noise start (crash 5.5 → 1.8 kHz, ride 6 → 2.2 kHz), and cut the top with lpHz 12–14 kHz instead.
- Crash bloom (plate.spread) 14 → 8 dB, 50 → 20 ms (taper → fast cascade).
- Dome level: crash −3 → −8 dB, ride +3 → −5 dB. T60 slope (hiExp): crash 0.35 → 0.2, ride 0.5 → 0.2.
- Closed/pedal hat: assuming that clamping two plates presses hardest on the large-area low modes, hiExp = −0.3 makes the low modes shorter (design value).

**Results (500–3000 Hz flatness / 3–12 kHz flatness; near 0 = sine lines, 1 = white noise)**

| | v1 | v2 |
|---|---|---|
| crash 0.05 s | 0.011 / 0.38 | 0.22 / 0.48 |
| crash 1.5 s | 0.001 / 0.44, centroid 493 Hz | 0.13 / 0.41, centroid 1.9 kHz |
| open hat 0.05 s | 0.006 / 0.26 | 0.010 / 0.40 |
| ride 0.2 s | 0.001 / 0.17 | 0.021 / 0.24 |
| closed hat 0.05 s centroid | 2.5 kHz | 12 kHz |

Render speed: one crash note (5.5 s) 76 → 375 ms (still about 15× real time). The whole ff kit, 6 s: 0.4 → 1.0 s.

### Limiter (ff in mix, criterion < 3 dB)
- The kit calibration gain hits the cap (×20) in both v1 and v2. So the limiter value depends on how piece peaks overlap. Mode phases are random, so it varies ±1 dB by seed.
- Default seed: v1 1.66 dB → v2 2.42 dB.
- Mean of 10 seeds: v1 3.99 dB, v2 3.98 dB (same level).
- The largest contributor is the overlap of the two kicks. Raising the kick click to −16 dB raises the mean by about 0.5 dB.

## 3. Xylophone

### Identifying cues
1. Undercutting tunes the 2nd mode to 3f (a twelfth). Marimba uses 4f and 10f ([HyperPhysics "Xylophone and Marimba"](https://hyperphysics.gsu.edu/hbase/Music/xylo.html)). This twelfth gives the xylophone its bright, "hollow" sound.
2. Some xylophones tune the 3rd mode to 6f (from the task instructions and recollection of Fletcher & Rossing; to be verified). Undercutting alone puts the 3rd mode at about 5.88f (design value calculation).
3. A closed resonator tube tuned to the fundamental boosts both the fundamental and 3f, because it resonates only on odd harmonics (HyperPhysics).
4. Hard mallet = short contact = bright "tock".
5. Wood has high internal loss, so it rings briefly.

### Old problems
- With hiExp 1.3 the 3f mode died too fast (T60 0.22 s at C5; 1–4 kHz at −50 dB after 0.2 s). The twelfth was audible only at the attack.
- Only 4 modes.

### Changes
- `tune3` 6 (new parameter; 0 means the undercut position).
- Added a 5th mode.
- hiExp 1, pitchExp 0.85: with a constant loss factor, every mode rings for the same number of cycles (design-value principle).
- Mallet 2.2/7 → 2.5/9 kHz, click −16 → −13 dB.
- Result: C5 3f T60 0.22 → 0.30 s. 1–4 kHz at 0.05 s −18 → −11 dB, at 0.2 s −50 → −31 dB. Limiter 0.56 dB.

## 4. Bell — choice and basis

Candidates:
- **Tubular bells (chimes).** Partials relative to the strike tone: P2 0.65, P3 1.25, P4 1.99, P5 2.86, P6 3.81, P7 4.86. The strike tone is a virtual pitch formed by P4–P6 and is heard an octave below P4 (literature value, Hibbert, [Tubular bells](https://www.hibberts.co.uk/tubular-bells/), average of 217 tubes). The measured tubes span about 1.9 octaves (same source).
- **Church bells.** hum 0.5, prime 1, tierce 1.2 (minor third), quint 1.5, nominal 2; the strike tone is set by the nominal (literature value, Hibbert, [The musical sound quality of church bells](https://www.hibberts.co.uk/the-musical-sound-quality-of-church-bells/); [Wikipedia "Strike tone"](https://en.wikipedia.org/wiki/Strike_tone)).
- **Glockenspiel (steel bars).** 1 : 2.756 : 5.404 : 8.933 : 13.34 : 18.64 (free-free bar formula). Modes 4–6 are nearly 2 : 3 : 4 (Rossing textbook exercise, [UVic HW scan](https://web.uvic.ca/~aschloss/course_mat/MU401C/MUS%20401C%20reference%20files/HW%20scans/HW5-p308.pdf), to be verified).

Choice: **keep the glockenspiel bar.** Reasons:
1. This instrument's range is C5–C8 and its role is melody/harmony. Its description is "celesta/glockenspiel bell, music-box", and the real style is also a glockenspiel. The glockenspiel is the instrument actually played at this height.
2. Tubular bells span less than 2 octaves. The strike tone is a virtual pitch, so at C7–C8 P4 and above exceed the audible limit (about 16 kHz) and the pitch collapses. E.g. C8 strike tone 4186 Hz → P4 8.3 kHz, P6 16 kHz.
3. Church bells carry a tierce (minor third) on every note. It clashes in major chords, and the hum (an octave below) blurs pitch judgment. Bells sized for C5–C8 are handbells, which are a different family with their own tuning (3f twelfth, etc.) (to be verified).
4. Note: in MIDI export (`midi.ts`) bell is GM 14 (Tubular Bells, counting from 0). This does not match the model choice, so the user should check it (file outside our scope).

Change: `modes` 5 → 6. Mode 6 enters the audible range only on low notes. Everything else was left as is.

---

## Out-of-scope proposals (not built)
- **plate.chaos (new add-on).** Per-mode frequency wobble (FM) and a time function for the energy cascade. Currently only level wobble (AM) is possible. The "shhh" texture of a cymbal tail would likely be more natural with FM (estimate).
- **Kit level for strike/noise.** The generic `strike` does not apply the levelDb gain to noise (noiseFollowsAmp false). So the snare (−15 dB) strike sound is relatively 15 dB louder. Multiplying strike by levelDb in the engine/add-on would make level design easier.
- **Drum mode onset phase.** Random phases make the ff limiter value vary ±1 dB per seed. Fixing them to the physical velocity phase (cos) needs a way to manage peaks.
- **Only one noise slot.** The snare wants wire buzz and sizzle at the same time; cymbals want sizzle and low wash at the same time.
