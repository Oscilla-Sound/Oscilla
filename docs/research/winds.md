# Winds — base tone research and redesign

Targets: flute, organ, clarinet, oboe, trumpet, french_horn, trombone.
Files: `src/model/instruments/winds.ts`, `src/model/families/winds_lip.ts` (`src/model/addons/winds.ts` unchanged).

Notation
- **Literature value (source)**: a value found in published acoustics literature.
- **Design value**: a value we chose to fit the principle and will tune by ear. Not a number backed by literature.
- **(To be verified)**: a value recalled from memory or seen only in a secondary source. Not checked against the original.
- Recordings were not used as data. All "before → after" numbers below come from analyzing `model` output only. The analysis scripts are `crest2.mjs` (base tone only, 0.6–1.4 s) and `lim.mjs` (the same ff-in-mix limiter check as verify.mjs).

## References (actually opened for this work)

1. J. Wolfe, UNSW Music Acoustics, "Flute acoustics": https://newt.phys.unsw.edu.au/jw/fluteacoustics.html
2. J. Wolfe, UNSW, "Clarinet acoustics": https://newt.phys.unsw.edu.au/jw/clarinetacoustics.html
3. J. Wolfe, UNSW, "Cutoff frequencies, crossfingering and half-holing in woodwinds": https://newt.phys.unsw.edu.au/jw/cutoff.html
4. J. Wolfe, UNSW, "Brass instrument (lip reed) acoustics": https://newt.phys.unsw.edu.au/jw/brassacoustics.html
5. J. Wolfe, UNSW, "Double reed acoustics": https://newt.phys.unsw.edu.au/jw/double-reed-acoustics.html
6. R. Nave, HyperPhysics, "Formant frequencies" (source: Backus, *The Acoustical Foundations of Music*, Ch.6 Table I): https://hyperphysics.gsu.edu/hbase/Music/orchins.html
7. Hirschberg, Gilbert, Msallam, Wijnands, "Shock waves in trombones", JASA 99, 1754–1758 (1996). Cited in [4]. The original was not opened.
8. Myers, Pyle, Gilbert, Campbell et al., "Effects of nonlinear sound propagation on the characteristic timbres of brass instruments", JASA (2012). Volume and pages to be verified. Also consulted IOA conference papers by Campbell, Gilbert and Myers: brassiness potential is set by bore shape alone and trades off against bore size. Checked at abstract level only.
9. Guillemain et al., "The link between the tonehole lattice cutoff frequency and clarinet sound radiation: a quantitative study", Acta Acustica (2020): https://hal.archives-ouvertes.fr/hal-03026360v1. Only a search summary was read; only the qualitative conclusion was used.
10. Fletcher & Douglas, "Harmonic generation in organ pipes, recorders, and flutes", JASA 68 (1980): https://newt.phys.unsw.edu.au/music/people/publications/Fletcheretal1980.pdf. Checked at abstract level only.
11. N. H. Fletcher, "Acoustical correlates of flute performance technique", JASA 57, 233 (1975): https://openresearch-repository.anu.edu.au/bitstream/1885/125582/1/Acoustical%20correlates%20of%20flute%20performance%20technique.pdf. Only the title and citation were checked; harmonic numbers per dynamic were not used.
12. Meyer, *Acoustics and the Performance of Music* (Springer 2009). Values such as the oboe main formant ≈1.1 kHz are from memory (to be verified). Not used in this design.

---

## Flute

**Identifying cues**
- At pianissimo the fundamental dominates; the harder you blow, the more high harmonics matter (literature value, qualitative [1]).
- The tone-hole lattice cutoff of the Boehm flute is "a little above 2 kHz". Above it, bore resonances suddenly weaken (literature value [1][3]).
  - The cutoff works in absolute Hz. So in the 3rd octave only the fundamental stays below it, giving a nearly pure tone.
- Formant I ≈ 800 Hz (literature value, Backus [6]).
- The noise is jet turbulence. Jet speed is 20–60 m/s (literature value [1]). [1] gives no numbers for the noise spectrum or level. The levels here are design values.

**Problems with the old base tone**
- The rolloff corner was 3 kHz × 1.4 (f). At f, from the 9th harmonic on, a flat tail at about −19…−30 dB continued up to 4–6 kHz.
- Breath was −24 dB, and the 6 kHz hiss was −4 dB (relative). This is why the user said it was "too airy".

**Changes**
- `cutoff` 3000 → 2100 Hz (literature value). ×1.3 at f, with `cutSlope` −15 dB/oct above (design value).
- 800 Hz `formant` +3 dB (Backus position; level is a design value).
- `slopeP` −15 → −13: keeps the p low register from becoming too pure.
- `second` 4 → 5, `highSine` −6 → −3: reduced because the cutoff already makes the 3rd octave a pure tone.
- Breath −24 → −32 dB, band 3 kHz → 2.2 kHz, `hiss` −4 → −16 dB @ 7 kHz (all design values).
- Result (C4, base tone): f 9th harmonic −19 → −20 dB, 14th harmonic −23 → −30 dB, centroid 573 → 540 Hz. p centroid 284 → 312 Hz.

## Organ

**Identifying cues**
- In most flue pipes the fundamental is the strongest in the radiated sound (literature value, Fletcher & Douglas 1980 [10]).
- Regulated wind means no timbre change with dynamics. No vibrato, and a chiff at the onset.
- The principal (diapason) is "the characteristic organ sound" (Acoustics Today 2017 Spring, search summary).
- Much of the organ character comes from an 8'+4'+2' principal chorus (pure octaves) (design judgment).

**Old problem**: only 8'+4' (−4 dB), so even harmonics were almost as strong as the fundamental (2nd harmonic −2 dB). It sounded like simple octave doubling.

**Changes**: `r4` −4 → −6, `r2` off → −14 dB (design values). Pipe spectrum, chiff and wind unchanged. C4 result: 2nd harmonic −2 → −4, 4th −12 → −11, 8th −21 → −20 (the added 2' gives "ring").

## Clarinet

**Identifying cues**
- Chalumeau: strong odd harmonics, weak even harmonics (literature value [2]).
- In the throat notes (written E4–A#4), even harmonics matter more (literature value [2]).
- Clarion: "no strong differences between even and odd" (literature value [2]).
- Tone-hole lattice cutoff ≈ 1.5 kHz, almost independent of fingering (literature value [3], Benade).
  - The odd/even rule holds only below this frequency, i.e. in absolute Hz.
  - Even harmonics grow toward the cutoff, and a reinforced band appears near it (literature value, qualitative [9]).
- Formants 1500–1700 Hz, 3700–4300 Hz (literature value, Backus [6]).
- Played softly it is nearly a sine; as it gets louder, high harmonics grow much faster than the fundamental (literature value [2]).

**Old problems**
- Only two register stages, with no throat range. The clarion even-harmonic dip was also too deep at −8 dB.
- The cutoff moved as 1600 Hz × (1+0.3h).
- The 3 kHz bell bump did not match the literature formant position (≈4 kHz).

**Changes**
- Split the even-harmonic dip into three stages: chalumeau −24, throat (`throat` = from midi 62) −12, clarion −3 (design values; boundary positions follow the literature).
- The dip fades smoothly over one octave below the cutoff.
- Fixed `cutoff` at 1500 Hz (only the rolloff corner moves ×1.15–1.3 at f).
- `cutPeak` +4 dB @1.5 kHz, upper formant `bellHz` 4000 Hz.
- Result (C4 f): odd 3rd and 5th harmonics −8/−11 → −7/−8. Even 2nd harmonic stays deep, −24 → −29. Near the cutoff (6th harmonic, 1.57 kHz) it rose from −32 → −9.
- Result (D5 f, clarion): 2nd harmonic −4 dB.

## Oboe

**Identifying cues**
- Conical bore, so all harmonics are present. In the low register the fundamental is often weaker than some higher harmonics (literature value [5]).
- Formants ≈1400 Hz and ≈3000 Hz (literature value, Backus [6]).
  - Meyer is recalled to place the main formant near 1.1 kHz (to be verified). So 1300 Hz was chosen as a design value.
- "Nasal" = a fixed 1–1.5 kHz emphasis + a valley between the two formants (design judgment, by analogy with vowel formants).

**Old problems**
- f1 was 1150 Hz, with no valley.
- Pulse alignment was 0.25+0.35h. As a result the f crest was 14.3 dB, and it sounded quiet after normalization.

**Changes**
- `f1Hz` 1150 → 1300, `dipHz` 2000 Hz / `dipDb` −4 (design values).
- Phase align 0.15+0.2h.
- Result (C4 f, base): crest 14.3 → 10.3 dB, centroid 1867 → 1945 Hz. Whole-phrase rms (after peak normalization) −16.5 → −13.9 dB.

## Brass, shared (`winds_lip.ts`)

**Identifying cues**
- In a trombone crescendo the fundamental grows +8 dB and the 9th harmonic and above +45 dB (literature value [4]).
  - So brightness changes late and strongly with dynamics (`curve`).
- Above 700–800 Hz a trombone behaves more like a megaphone than a resonator (literature value [4]). This is the bell cutoff.
  - The trumpet is a "one-half scale model of the trombone" (literature value [4]).
- At ff, nonlinear propagation inside the bore steepens the wavefront into a shock wave (Hirschberg 1996 [7]).
  - Brassiness is large in instruments with long cylindrical sections (trombone, trumpet) and small in the early-flaring horn (Myers et al. 2012 [8]).
- Formants: trumpet 1200–1400 / 2500 Hz, trombone 600–800 Hz, horn 400–500 Hz (literature value, Backus [6]).
- The horn player puts a hand in the bell. This increases high-frequency reflection, making the sound darker and quieter (literature value, qualitative [4]).
  - The bell faces backward, so listeners mostly hear reflected sound.

**Old problems**
- All harmonics were cosine (pulse) aligned (0.2+0.4h). At ff this became a sharp spike train.
  - C4 ff crest: trumpet 16.1 dB, trombone 14.1 dB.
  - After peak normalization the effective level dropped by close to 6 dB. This is the known "brass ff is quiet" problem.
- Only one formant, at positions that disagreed with the literature (trumpet 1150, trombone 580, horn 600).
- The horn's high cutoff opened with dynamics (1300 Hz × 2.2).

**Changes (new parameters: `formant2Hz/Db`, `topSlope`, `handHz`, `shock`, `disp`, `jitter`; meta synced)**
- Phase is set directly in the source.
  - p = smooth pulse (cos) → ff = shock front (sin-aligned, like a sawtooth). `shock` sets how far this transition goes.
  - `disp` (design value): reflects bell dispersion so high harmonics lead. φ = −disp·f[kHz]². At 0.1 this is about 1 ms at 5 kHz.
  - `jitter` (design value): fixed per-harmonic phase scatter.
  - It uses a deterministic hash, not rng, so output is deterministic.
- Made the ff upper slope gentler (`topSlope` +5 dB/oct). A too-flat high tail increases crest, so trumpet `slopeF` was adjusted −2.5 → −4.
- Result (C4 ff, base tone):

  | Instrument | crest (before → after) | centroid (before → after) |
  |---|---|---|
  | trumpet | 16.1 → 9.0 dB | 2755 → 2005 Hz |
  | trombone | 14.1 → 8.6 dB | 1527 → 1251 Hz |
  | horn | 7.5 → 7.2 dB | 1041 → 679 Hz |

  - Phrase rms (after peak normalization): trumpet −20.1 → −13.9 dB, trombone −20.8 → −16.4 dB.
  - The verify-style ff-in-mix limiter is trumpet 0, horn 0, trombone 0 dB (before: 0.07 / 0 / 0.63).

**Trumpet**: formants 1300 + 2500 Hz, `shock` 1, `jitter` 0.2. The bite add-on and its parameters (`bite` 11, `rough` 4) were left as is. The attack "bite" the user likes is kept.

**Trombone**
- `bellHz` 600, formants 700 + 1400 Hz (second formant is a design value), `slopeP` −12 → −14 to make p darker.
- `shock` 1. In a crescendo the relative change of the 9th harmonic is about +39 dB (target: Wolfe's +45−8 = +37).

**French horn**
- Formant 450 Hz, `handHz` 2200 Hz applies a −9 dB/oct lowpass independent of dynamics (design value). `topHz` 1100.
- `shock` 0.5: conical, so brassiness is small.
- `jitter` 0.3: sound from the backward-facing bell is heard mostly as reflections.
- The limiter check result is 0 dB (meets the < 1 dB condition).

---

## Out of scope (proposals only)
- Breath noise clustering at harmonic positions like a comb: flute noise is filtered by the bore resonances. The current `breath` add-on has only one band. A comb option would give more realistic breath without being "airy".
- Phase should follow dynamics. Currently phase is fixed by h at note start. A crescendo within a note does not form a shock front. The engine would need to support time-varying phase.
- The horn's cuivré (metallic at ff) is a change over time, so it is better handled as an add-on.
