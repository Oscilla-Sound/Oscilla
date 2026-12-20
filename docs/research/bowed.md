# bowed group research: violin, cello, contrabass, string_section

Scope: the base sound of the `model` style (source × resonator, phase, maxFreq, add-on defaults).
Recordings were not used as data. All comparisons are between model outputs only (v1 = previous model, v2 = this model).
Notation: **literature value (source)** = a value from papers, textbooks or expert sources; **design value** = a value set from physical principles and numerical analysis; **(estimate) / (to be verified)** = a value with a weak source or a secondary citation.

## 0. Shared: cues that make it "sound like a string instrument"

| # | Cue | Basis |
|---|---|---|
| C1 | The force on the bridge from Helmholtz motion is a **sawtooth (1/n)**. It is rich in harmonics and has both even and odd harmonics. | Literature value (Woodhouse, "The acoustics of the violin: a review", Rep. Prog. Phys. 77, 115901, 2014, §2.1 Fig. 2c) |
| C2 | Higher **bow pressure** sharpens the Helmholtz corner and adds high harmonics. Bowing hard near the bridge is brighter. The Schelleng diagram limits the pressure range. | Literature value (Cremer & Lazarus 1968; Cremer 1974; Woodhouse 2014 §2.1, §4: "bowing closer to the bridge and consequently pressing harder") |
| C3 | Bow position β: harmonics with n·β ≈ integer are weakened (comb). | Literature value (Raman, Schelleng 1973 JASA 53; Woodhouse 2014 §2) |
| C4 | **Signature modes** in the low body range: A0 (air), CBR, B1−, B1+. | Literature value: violin A0 270–290, CBR 380–420, B1− 430–480, B1+ 510–580 Hz ([Strad3D "The Signature Modes"](https://strad3d.org/st_4.html)); example CBR 436, B1− 454, B1+ 538 Hz (Woodhouse 2014 Fig. 16) |
| C5 | A cluster of modes at ~1 kHz and a **broad "bridge hill" at 2–3 kHz**. The hill peak is about as high as the B1 peaks, and the response falls fast above the hill. A mute moves the hill down. | Literature value (Woodhouse 2014 §3.3.3; Jansson; Woodhouse, "On the bridge hill of the violin", Acta Acust. 91, 2005) |
| C6 | Above 1–2 kHz, **modal overlap > 1**: modes overlap and the response looks random and jagged (dense peaks and dips). | Literature value (Woodhouse 2014 §3.1: "happens around 1–2 kHz in a typical violin") |
| C7 | **When vibrato sweeps across this jagged response**, each harmonic gets amplitude modulation with its own size and phase. This makes the violin "alive" and sets it apart from winds and electronic synthesizers. | Literature value (Woodhouse 2014 §4; Fletcher & Sanders, "Quality of violin vibrato tones", JASA 41, 1534–1544, 1967. Secondary citation: one harmonic swings 0 dB, another up to 20 dB; [Gough, ASA 146th meeting lay paper, 2003](https://acoustics.org/pressroom/httpdocs/146th/Gough.htm): "The frequency response of a violin is very jagged", "vibrato induces much larger changes in amplitude than in frequency", vibrato rate "around 5-6 cycles a second") |
| C8 | Timbre words per band (Dünnwald): 650–1300 Hz "nasal", 1300–4200 Hz "bright/brilliance", 4200–6400 Hz "harsh". Later sources put the nasal band at 700–1600 Hz. | Literature value (Dünnwald 1990, Woodhouse 2014 reference [172]; [Mores & Malhotra, DAGA 2010](https://mores.mt.haw-hamburg.de/paper/DAGA_2010_Berlin_Nasality.pdf)). Woodhouse classes this result as "informal" validation, so only the band edges were used as reference. |
| C9 | **Differential slipping** of bow hair becomes noise heard along with the note. It grows with bow position and pressure. | Literature value (Woodhouse 2014 §2.3) |
| C10 | The pressure from a small source (monopole) is proportional to ω × volume velocity. So at constant force, radiated pressure rises with frequency until the body is no longer a small source. | Physical principle (simple-source radiation; Woodhouse 2014 §3: the low range is approximated by net volume change / monopole) |

## 1. violin

**Problems with the previous model (v1)**
- The source knee at 1.8–4.5 kHz had −9 dB/oct, stacked on the body top at 4.8 kHz −15 dB/oct. So it got dark fast from the 5th harmonic. In a sustained G4, harmonics 5–10 were −17 to −42 dB.
- The body "ripple" was only 3 sines (±3.5 dB). Even with vibrato, harmonic levels changed only 2–4 dB, so it sounded smooth and wind-like (C6, C7 missing).
- There was no radiation rise (C10). So the fundamental was always the strongest (flute/oboe-type spectrum).
- Attack `hiLag 4 dB/oct`: high harmonics arrive late. That is how winds start. A bow attack is the opposite: rough and bright (C9, scratch).
- `saw` phase alignment 0.5–0.8: no effect of the body scattering phase.

**Changes (design values; basis in parentheses)**
- Source: knee changed from 1.8→4.5 kHz to 1.8→9 kHz (p→f). Slope after the knee reduced from −9 to −6 dB/oct (C1, C2: brightness range widens with pressure). β 0.13→0.085 (C3).
- Body `VIOLIN_BODY`:
  - A0 275 / CBR 405 (weak) / B1− 460 / B1+ 540 Hz, narrower Q 14–18 than before (within the C4 literature range)
  - 1 kHz cluster +2.5 dB
  - bridge hill 2.7 kHz +10 dB Q 1.5 (C5)
  - top 4.3 kHz −13 dB/oct
- **Dense modes** (`Body.modes`, new optional field):
  - Q 40 band-pass modes placed over 600 Hz–12 kHz with mean spacing 45 Hz (irregular, 0.25–1.75×). Sign and size are random and fixed by seed.
  - The summed complex response is detrended over ±1/6 oct, scaled to σ 5.5 dB, and dips are clipped at −18 dB. Precomputed on a 1-cent grid (WeakMap cache).
  - With Q 40 / 45 Hz, overlap ≈ f/(40·45), which reaches 1 near 1.8 kHz. This matches "1–2 kHz" in C6.
- Tilt +4.5 dB/oct, 350–2800 Hz (C10).
- Phase: align 0.15+0.15h (was 0.5+0.3h). Basis: body modes scatter phase; crest factor also drops.
- Add-on defaults:
  - bow noise −30→−24 dB (C9; earlier feedback that "the bow sound is too quiet")
  - scratch 9→5. The source is now bright, so the same dB boost carries much more energy.
  - attack hiLag 4→1, lagTime 1.2→0.8, attack 0.07→0.06 s
  - studio meta range: maxKnee 4000→6000

## 2. cello

**Cues**
- Literature value, secondary citation (to be verified): A0 ≈ 104 Hz (Bynum & Rossing, "Holographic studies of cello vibrations", IOA proceedings; only an OCR of the original was checked).
- The B1 mode is the highest low-range peak below 300 Hz and relates to the C-string wolf note (secondary citation from patent literature + Woodhouse 2014 §2.4: the wolf is "more common still in the cello").
- The bridge hill position is an estimate.

**Previous problem**: knee 1.0–2.8 kHz −9 dB/oct. The 1–4 kHz share was −12.7 dB and the centroid 372 Hz: very dark and dull.

**Changes (design values)**
- A0 102, B1− 185, B1+ 220 Hz
- hill 1.5 kHz (estimate)
- dense modes 260 Hz–9 kHz, spacing 14 Hz, Q 35, σ 5 dB. Plate area is about 4–5× and plates are slightly thicker, so mode spacing was set to about 1/3 of the violin's (estimate).
- tilt 4.5 dB/oct, 130–1600 Hz
- knee 1.1→5.5 kHz, bow −33→−26, scratch 8→5, align 0.2

## 3. contrabass

**Cues**
- (estimate): The lowest air resonance is near the low A string (≈55 Hz; Mottola, an article on acoustic bass design, secondary), and B1 is about 100 Hz (secondary citation from patent literature).
- The original source is Askenfelt, "Eigenmodes and tone quality of the double bass", STL-QPSR 4/1982, but the full text was not checked.

**Previous problem**: knee 0.6–1.8 kHz. Centroid 180 Hz, 1–4 kHz share −20 dB: an almost sine-like drone.

**Changes (design values)**
- A0 58, B1 98/125 Hz
- hill 900 Hz (estimate), top 2.2 kHz
- modes 150 Hz–6.5 kHz, spacing 8 Hz, Q 30, σ 4.5 dB
- tilt 70–950 Hz
- knee 0.65→3.2 kHz, bow −26, scratch 4, align 0.25

## 4. string_section

**Cues**
- Several instruments each have their own body and their own vibrato phase. So the harmonic level swings are mutually uncorrelated and average out smooth (chorus).
- Pitch also spreads by a few cents.
- No quantitative values were found (the relevant chapter of Meyer, *Acoustics and the Performance of Music* is to be verified). So the previous design values were kept: detune 7 cents, 4 players, etc.

**Changes**
- Applied the new dense modes to the violin and viola bodies. The viola is about 0.85× the violin's frequencies, with hill 2.25 kHz (estimate).
- knee 1.5→7 kHz, bow −36→−30, scratch 3, align 0.1 (phase scatters more in an ensemble)

**Limitation**: the engine uses the same body for every player in an ensemble. A real section has a different body per instrument. For now, detune and per-player vibrato stand in for this difference.

## 5. Numeric comparison (model only, `out/ab/<inst>_v1.wav` vs `_v2.wav`, plus direct renders)

| Instrument | Median centroid v1 → v2 | 1–4 kHz share v1 → v2 |
|---|---|---|
| violin | 846 → 2123 Hz | −5.8 → −1.1 dB |
| cello | 372 → 1145 Hz | −12.7 → −2.8 dB |
| contrabass | 180 → 697 Hz | −20.0 → −6.4 dB |
| string_section | 913 → 2063 Hz | −6.5 → −0.8 dB |

Per-harmonic level change during vibrato (p95−p5, dB, harmonics 1–16):

| Note | v1 | v2 |
|---|---|---|
| violin G4 | 2 2 2 2 4 4 2 4 3 4 7 6 4 5 3 4 | 3 3 6 10 3 11 11 5 12 9 2 3 10 10 8 10 |
| cello D3 | 1 2 4 3 2 1 4 2 2 2 4 3 5 2 3 2 | 2 3 2 4 3 2 2 10 8 6 13 5 10 2 17 4 |

The v2 range is the same order as Fletcher & Sanders' "0–20 dB".

## 6. Out-of-scope proposals (not built)

- **engine**: an option to use a different body (seed) per ensemble player. This produces the spectral averaging of a real section.
- **add-on**: beyond pulsing bow noise in sync with the Helmholtz period (`pulse` already exists), a `bowed.slip` that changes the amount of differential-slipping noise with bow pressure and position.
- **add-on**: the bright amount of `sul_ponticello` and `accent`. The base sound is now brighter, so the same dB boost carries more energy than before (per-note peak rises). May need retuning.

## 7. Things to check by ear

- This version is near the bright end. If it sounds harsh, lower `body` (peaks and modes) to 0.8 or lower kneeF. Tilt is independent of `body`.
- Mode placement is random but fixed. So on some notes the 2nd or 3rd harmonic falls into a dip (e.g. 784 Hz on G4). Real instruments do this too, but if a specific note sounds odd, change the seed.
- Pizzicato (owned by plucked) uses the same body. Modes and tilt now apply, so it is brighter than before.
