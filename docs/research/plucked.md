# plucked group research: harp, pizzicato, piano

Scope: the base sound of the `model` style (source × resonator, phase, maxFreq, and the defaults passed to existing add-ons).
Recordings were not used as data. Comparisons are between model outputs only (v1 = previous model, v2 = this model).
Notation: **literature value (source)** = a value from papers or textbooks; **design value** = a value set from physical principles and numerical analysis; **(estimate) / (to be verified)** = a value with a weak source or a secondary citation.

Analysis tools (all model-only): `stat.mjs` (static source+resonator harmonic table), `rend.mjs` (after rendering: harmonic levels at 0 s / 0.3 s, centroid, 50 ms crest, −20 dB time), `pzstep.mjs` (per-semitone change of the pizzicato body response), `ph.mjs` (phantom partial levels). (The analysis scripts are not in the repository.)

---

## 1. harp

### Identity cues

| # | Cue | Basis |
|---|---|---|
| H1 | Harpists pluck the string **about 1/3–2/5 of the way from the soundboard toward the neck**. There is no significant difference in pluck position between players. → a comb that weakens harmonics near the 3rd (β=1/3) or 5th (β=2/5). | Literature value (Chadefaux, Le Carrou, Fabre, Daudet, "Experimentally based description of harp plucking", JASA 131(1), 844–855, 2012, 290 observations) |
| H1b | General-audience sources say "plucking at the middle of the string reduces even harmonics". This is less precise than the measurement in H1, so H1 was followed. | Literature (Acoustics Today, Oct 2005, "What's new in string instruments?", p.46. Author to be verified) |
| H2 | The high cutoff from finger width (max ≈2 cm) is high, at 6.7–9.8 kHz. It is effectively point excitation. | Literature value (Chadefaux et al. 2012, Table V: D♭2 6757 Hz … D♭5 9760 Hz) |
| H3 | At the end of the pluck the string has not only displacement but also **velocity**. Kinetic energy is 15–37 % of the total. High harmonics are cut less than in an ideal displacement-only pluck (bridge force ∝ 1/n, −6 dB/oct). | Literature value (Chadefaux et al. 2012) |
| H4 | Soundboard and soundbox: low structural modes ≈61.5, 84.5, 124.5 Hz. **T1/A0 pair ≈154/172 Hz** coupled with the air piston of the holes (Table II modes 4 and 6). Radiation is strongest at **140–230 Hz**. A0 is above T1, so the soundbox barely helps low-frequency radiation. Modes are dense above 200 Hz. | Literature value (Le Carrou, Gautier, Foltête, "Experimental study of A0 and T1 modes of the concert harp", JASA 121, 559–567, 2007). Reading modes 4 and 6 as T1 and A0 is an interpretation matching the text ("the first two peaks … correspond to T1 and A0") to the table (to be verified). |
| H5 | The soundboard must radiate the full 7-octave range, and the radiation is uneven. | Literature (Le Carrou, Leclère, Gautier, "Some characteristics of the concert harp's acoustic radiation", JASA 127, 2010. Abstract level) |
| H6 | Strong coupling between strings through the soundboard, and a **long pulsing tail** as elliptical polarization grows and shrinks. | Literature (Acoustics Today 2005 p.46; Le Carrou et al., research on sympathetic string modes) |
| H7 | Gut/nylon strings: internal damping makes high harmonics fade fast, while the fundamental and low harmonics ring long. | General principle (applied as a design value) |

### Problems with the previous model (v1)
- β = 0.42 with comb depth 0.7: the weakened positions were the 2.4th, 4.8th and 7.1st harmonics. This did not match the literature (H1).
- Finger slope −12/−8 dB/oct stacked with `hiExp 1` (5th harmonic decays 5× faster). At C4 0.3 s, harmonics 5–6 were −49 dB and from the 7th on −140 dB. Almost a sine.
- Body peaks at 180/400/900/2000 Hz had no basis. The T1/A0 band (H4) was not reflected.

### Changes
| Item | v1 → v2 | Type |
|---|---|---|
| Pluck point β | 0.42 → **0.37** | Middle of the literature range 1/3–2/5 (H1) |
| Comb depth | 0.7 → **0.6** (exposed as studio parameter `comb`) | Design value (pluck position varies per note, so the notches are never fully empty) |
| Slope p/f | −12/−8 → **−9/−5.5 dB/oct** | Design value (H2 point excitation, H3 velocity component → near −6 dB/oct) |
| hiExp | 1 → **0.6** | Design value (H7) |
| t60 / t60b | 3.5/9 → **4.5/12 s** (C4) | Design value (H6 long tail) |
| HARP_BODY | Literature modes 62, 85, 125, **154 (+6 dB), 172 (+5 dB)** Hz. Low-end corner 140 Hz, 6 dB/oct. Ripple ±3 dB from 250 Hz. Broad bump at 900 Hz | Frequencies = literature values (H4). Heights/Q/slopes = design values |
| maxFreq / partial cap | 10 kHz/64 → **8 kHz/40** | Design value (render cost; offsets the cost added by the long tail and preserved high harmonics) |

### Numbers (model-only, `rend.mjs`)
- C4 v0.4, harmonics 1–8 at 0.3 s: v1 `0 −20 −27 −36 −49 −49 −140 −78` → v2 `0 −13 −19 −21 −29 −30 −33 −45`.
- C4 v0.95 centroid (0.05 s): 288 → 421 Hz. −20 dB time: 1.7 → 2.1 s.
- E2 (midi 40): the 2nd harmonic (165 Hz) falls in the T1/A0 band and is as strong as the fundamental (`0 0 −14 …`). This reflects "radiation peaks at 140–230 Hz" from H4.

---

## 2. pizzicato (section pizzicato)

### Identity cues
| # | Cue | Basis |
|---|---|---|
| P1 | It passes through the bowed-string body as is (A0, B1−/B1+, bridge hill, dense modes). So it sounds like "the same instrument" as arco on the same body. | Body used by the bowed group (docs/research/bowed.md: Woodhouse 2014 etc.) |
| P2 | Short decay: partials above the body resonances lose energy faster through the bridge. Higher partials vanish sooner, giving a "thunk". | Principle (Woodhouse, "On the synthesis of guitar plucks", Acta Acustica united with Acustica 90, 2004. Citation to be verified) + design value |
| P3 | The pluck point is almost fixed near the end of the fingerboard. As the stopped note rises the vibrating length shortens, so the relative position β moves toward the middle of the string. | Geometric principle (design value) |
| P4 | In a section, overlapping ranges are played by two instrument groups together (e.g. cello + viola). The body does not switch all at once at a range boundary. | Orchestration principle (design value) |

### Problems with the previous model (v1)
- **The body jumped at fixed boundaries**: midi < 48 used the cello body, < 57 the viola body, and above that the violin body. At the boundaries the body response changed by RMS **9.0 dB** (47→48) and **6.3 dB** (56→57) within one semitone.
- β = 0.3 was fixed for every note, with comb depth 0.8. On every note the 3rd harmonic dropped by more than −10 dB (static table `0 −4 −21 …`).

### Changes
| Item | v1 → v2 | Type |
|---|---|---|
| Body | boundary switch → **power-weighted sum of three bodies**. Cello→viola blends with smoothstep over midi 44–52, viola→violin over 53–61. The spec is cached per note. | Design value (P4) |
| Pluck point | fixed 0.3 → **β(midi) = 0.21·2^(0.45·(midi−55)/12)**, max 0.42. New parameter `betaRise` | Design value (P3) |
| Comb depth | 0.8 → **0.6** | Design value (width of the fingertip) |
| Slope p/f | −11/−8 → **−10/−7 dB/oct** | Design value |
| Decay | t60 1.1 → **1.3 s**, t60b 3 → 3, hiExp 0.8 → **0.5**, couple 0.6 → **0.3** (new parameter `couple`) | Design value. The new body has peaks up to +15–20 dB. So with couple at 0.9, upper harmonics fell to −120 dB within 0.3 s. Lowered to 0.3. |
| body | 1 → 1.1. maxFreq 8–9 kHz → **6–7 kHz**, partial cap 40 | Design value (render cost) |

### Numbers
- Per-semitone RMS change of the body response (100 Hz–5 kHz, midi 43→66): v1-style boundary switching max **9.0 dB**, v2 blending max **2.0 dB** (mostly 0.8–1.5 dB).
- Harmonics 1–3 at 0.3 s for midi 56→57: v1 `0 −11 −45 → 0 −3 −26` (adjacent notes, yet the 2nd harmonic jumps 8 dB) → v2 `−1 0 −25 → −1 0 −13` (1st and 2nd harmonics unchanged; the 3rd differs because of the body's dense modes).
- The 0 s spectrum is brighter (G4 centroid at 0.05 s: 424 → 598 Hz). After 0.3 s it settles to mostly the fundamental (upper harmonics below −40 dB).

---

## 3. piano

### Identity cues
| # | Cue | Basis |
|---|---|---|
| K1 | Hammer-string contact time: ≈4 ms in the bass, <1 ms at the top. At C4 it changes only about ±20 % relative to mf between p and ff. In the bass, contact is ≈10 % of the fundamental period, so the spectrum is rich up to around the 10th harmonic. In the treble even the fundamental is not optimally excited, so higher harmonics get progressively weaker. | Literature value (Askenfelt & Jansson, "From touch to string vibration", Five Lectures on the Acoustics of the Piano, Royal Swedish Academy of Music, 1990. [KTH](https://www.speech.kth.se/music/5_lectures/askenflt/stricont.html)) |
| K2 | Felt gets stiffer as it compresses (nonlinear stiffness). Harder strikes give a sharper force pulse and many more high harmonics. This large change is not explained by the contact time change alone (±20 % in K1). | Literature (Askenfelt & Jansson 1990, "The nonlinear hammer"; Hall & Askenfelt, "Piano string excitation V: Spectra for real hammers and strings", JASA 83, 1988 (citation to be verified); D. Russell, "Hammer nonlinearity, dynamics and the piano sound", 1997, [PSU](https://www.acs.psu.edu/drussell/Piano/Dynamics.html)) |
| K3 | Harmonic width per register: C2 has 50–60 harmonics up to ≈5 kHz, C4 has 20–30 up to ≈7 kHz, C6 has fewer than 10 up to ≈10 kHz. | Literature value (Russell 1997) |
| K4 | Inharmonicity B is smallest in the tenor and grows toward the treble. The measured maximum at the top is B ≈ 0.024. | Literature value (Fletcher, "Normal vibration frequencies of a stiff piano string", JASA 36, 203, 1964). B ≈ 3–4·10⁻⁴ at middle C is a commonly cited magnitude (estimate; original table to be verified. Young 1952 JASA 24). |
| K5 | **Phantom partials** in the bass: the longitudinal force from string stretching creates new components at sum frequencies f_m+f_n of the transverse partials. Their size is proportional to amplitude squared. It is a quasi-harmonic spectrum with formant-like peaks at the longitudinal mode frequencies. It contributes strongly to the distinctive bass character. | Literature (Conklin, "Generation of partials due to nonlinear mixing in a stringed instrument", JASA 105, 536–545, 1999; Bank & Sujbert, "Generation of longitudinal vibrations in piano strings: From physics to sound synthesis", JASA 117(4), 2268–2278, 2005, [example page](https://home.mit.bme.hu/~bank/publist/jasa-longitud/index.html)) |
| K6 | Longitudinal mode / transverse fundamental ratio ≈ √(E/σ). With steel E ≈ 200 GPa and working stress σ ≈ 1 GPa, it is about 14. Wound strings are similar if the core stress is similar. | Physical principle (estimate) |
| K7 | Soundboard: a large ribbed spruce plate. Modes are dense from a few hundred Hz. The fundamentals of the lowest notes radiate weakly. | Literature (Conklin, "Design and tone in the mechanoacoustic piano", Part I–III, JASA 99/100, 1996; Giordano, "Mechanical impedance of a piano soundboard", JASA 103, 1998). Numbers not copied |
| K8 | Two-stage decay (prompt/after sound) and unison coupling: 2–3 strings couple through the bridge and are slightly mistuned. | Literature (Weinreich, "Coupled piano strings", JASA 62, 1474–1484, 1977). Handled by add-ons (`string.decay`, `piano.unison`). The existing default of 0.8 cent does not contradict Weinreich's description of "small mistuning around 1 cent", so it was kept. |
| K9 | Key bottom collision: nearly simultaneous with the string strike at mf, up to ≈20 ms later at p, and possibly earlier than the strike at f. | Literature value (Askenfelt & Jansson 1990, [key bottom](https://www.speech.kth.se/music/5_lectures/askenflt/keybott.html)). No frequency information. The `piano.hammer` thump value was kept (see out of scope below). |

### Problems with the previous model (v1)
- Dynamics were handled only by shifting the corner frequency (2.6 octaves). This did not match K1 (±20 % contact time), and there was no "shape change" from felt nonlinearity (K2).
- The strike-point notch floor was −24 dB, so the 8th harmonic dropped deeper than with a real hammer (1–2 cm wide).
- B at the top was ≈0.0098, less than half the literature maximum of 0.024.
- No phantom partials (K5). The bass sounded smooth, like an "electric piano".
- Phase was fully random. There was no aligned onset from the hammer impact (velocity impulse).

### Changes
| Item | v1 → v2 | Type |
|---|---|---|
| Corner shift `hardness` | 2.6 → **1.5 octaves** | Design value (K1: contact time change is small) |
| Slope above the corner | fixed −12 → **p −18 / f −8 dB/oct** (`slopeP`, `slopeF`) | Design value (K2: felt nonlinearity → pulse shape) |
| Register dependence of the corner | f0^0.35 kept | Derived from literature values: 4 ms → <1 ms over 7.25 octaves gives exponent ≥0.28 (K1) |
| Strike-point notch floor | 0.06 → **0.15** | Design value (hammer width) |
| trebleRise | 1.2 → **1.45** → B ≈ 0.0195 at C8 | Matched to the magnitude of literature value K4 (0.024) |
| Phantom partials | none → f_a+f_b (a = ⌊N/2⌋, b = N−a, N = 3…26). Level = L_a + L_b − L_1 + phantom(−8 dB) + 24·(h−1) + formant(centered at 14·f0, +10 dB, Q 1.2). Fades out over midi 52–64. | Structure = literature (K5), ratio 14 = estimate (K6), level and width = design values |
| Onset phase | random → **sine phase matched to the sign of sin(kπβ)**, deterministic jitter (1−coherent)=0.4 | Design value (physics of a velocity impulse) |
| PIANO_BOARD ripple | ±1.5 dB (from 300 Hz) → **±2.5 dB (from 180 Hz)** | Design value (K7 mode density) |

### Numbers
- B at C8: 0.0098 → **0.0195**. A2 (minimum) 1.0·10⁻⁴, C4 3.5·10⁻⁴.
- A1 (midi 33) ff phantoms: −12 to −21 dB relative to the strongest transverse partial (N = 3–12). At pp they are −28 to −51 dB, so they change about 17 dB more with dynamics. Phantoms fill the strike-point notch (8th–9th) (N = 9: phantom −12, transverse −14).
- C4 10th harmonic at 0.3 s, p vs ff: v1 −35 / −14 dB (difference 21) → v2 −42 / −17 dB (difference 25).
- First 50 ms crest: A1 8.6 → 10.7 dB, C4 ff 9.4 → 10.0 dB (a more percussive onset).

---

## Out of scope (not done this time; proposals)
- **Piano sustain pedal**: lifting the dampers lets all strings resonate and ring after key-up. This needs pedal events in score/renderer and an add-on (`piano.damper` reading pedal state). It changes engine/types, so it was not done.
- **Free longitudinal modes (precursor)**: a short metallic component at f_L right after the strike. It is a time function, so it belongs to add-ons.
- **Harp sympathetic strings**: other strings ringing along. This is an interaction between notes, so it is renderer-level.
- **Pizzicato body knock**: the finger hitting the fingerboard. Currently handled only by `strike` (band noise). An add-on with an impulse that excites body modes directly (body IR) would be more realistic.
- **Timing difference of the hammer thump** (K9: late at p, early at f): `piano.hammer` has no time offset parameter.

## Things to check by ear
- Harp E2–G2: the 2nd harmonic sits in the T1/A0 band and is as loud as the fundamental. If it is too "boomy", lower the HARP_BODY 154/172 Hz peaks (studio `body`).
- Piano bass ff phantoms (`phantom` −8 dB): if too metallic, lower to about −14 dB.
- Piano phase alignment (`coherent` 0.6): if the onset "clicks", lower to 0.3.
- Pizzicato uses the bowed body (new dense modes, tilt) as is. Color varies quite a lot per note (jaggedness of the body). It changes along with any change to the bowed body values.
