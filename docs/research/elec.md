# Electronic group base tone redesign (model style)

Targets: `bass_synth`, `lead_8bit`, `fm_ep`, `pad_strings`, `synth_brass`.
Files changed: `src/model/instruments/electronic.ts`, `src/model/addons/electronic.ts` (only the `FM_DEFAULTS` defaults changed).
No recordings were used. Analysis used model output only: single notes, 4096-point Hann window, partial dB, spectral centroid, crest factor.

Notation
- **Literature value (source)**: a value from the literature
- **Design value**: a value set from principles and by ear
- **(To be verified) / (estimate)**: a value with an uncertain basis

## References

| Short name | Reference |
|---|---|
| Chowning 1973 | J. Chowning, "The Synthesis of Complex Audio Spectra by Means of Frequency Modulation", *J. Audio Eng. Soc.* 21(7), 526–534, 1973. https://web.eecs.umich.edu/~fessler/course/100/misc/chowning-73-tso.pdf |
| Stilson & Smith | T. Stilson, J. O. Smith, "Analyzing the Moog VCF with Considerations for Digital Implementation", CCRMA. https://ccrma.stanford.edu/~stilti/papers/Welcome.html (the year 1996 is from citing papers; to be verified) |
| Smith Moog | J. O. Smith, "The Moog VCF" (CCRMA, Mohonk05 notes). https://ccrma.stanford.edu/~jos/Mohonk05/The_Moog_VCF_1966.html |
| Reid 2001 | G. Reid, "Synthesizing Brass Instruments", *Sound On Sound* Synth Secrets, 2001-05. https://www.soundonsound.com/techniques/synthesizing-brass-instruments |
| Reid 2003 | G. Reid, "Synthesizing Strings: String Machines", *Sound On Sound* Synth Secrets, 2003-02. https://www.soundonsound.com/techniques/synthesizing-strings-string-machines |
| NESdev Pulse | NESdev Wiki, "APU Pulse". https://www.nesdev.org/wiki/APU_Pulse |
| NESdev Mixer | NESdev Wiki, "APU Mixer". https://www.nesdev.org/wiki/APU_Mixer |
| Muzines DX7 | "Yamaha DX7" article (describes the operator pairs of E.PIANO 1, algorithm 5). https://www.muzines.co.uk/articles/yamaha-dx7/4733 |

---

## bass_synth: subtractive mono bass (Moog family)

### Identity cues
- A sawtooth or square oscillator through a 4-pole (24 dB/oct) ladder lowpass. Resonance comes from feedback; raising it creates a peak at the cutoff. Literature value (Stilson & Smith; Smith Moog)
- A fast filter-envelope decay creates the "pluck": it opens bright for a short time, then closes to a round sustain. Design value, general principle of subtractive synthesis
- Even in sustained notes, partials near the cutoff should be slightly emphasized by resonance. That keeps the "squelch" character. Design value

### Problems with the previous base tone
- At m36 (65 Hz), v0.8, the sustained centroid was 118 Hz, too dark. From the 7th partial on, levels fell below −23 dB, leaving effectively 5 partials.
- The attack (t = 30 ms) centroid was also 133 Hz, so the pluck was weak.

### Changes (all design values)

| Item | Before | After |
|---|---|---|
| cutoff (at C4) | 400 Hz | 660 Hz |
| keyTrack | 0.4 | 0.5 |
| res Q | 2.2 | 2.6 |
| envOct | 3 | 3.6 |
| fDecay | 0.16 s | 0.22 s |
| fSustain | 0.12 | 0.2 |
| sub | −5 dB | −6 dB |

### Results (m36, v0.8)
- Sustained centroid: 118 → 149 Hz
- 9th partial: −35 → −13 dB. The cutoff peak is around 588 Hz.
- 20th partial at t = 30 ms: −64 → −27 dB. A pluck with the sawtooth almost fully open.

---

## lead_8bit: NES pulse

### Identity cues
- Four duty cycles: 12.5 %, 25 %, 50 %, 25 % negated. Literature value (NESdev Pulse)
- The coefficients of a pulse with duty w are (2/nπ)·sin(πnw). When n is a multiple of 1/w the coefficient is 0. At 25 %, partials 4, 8, 12… are missing. Mathematical fact
- The waveform is a rectangle with a flat top. The coefficient **signs** alternate, so dropping the signs turns the waveform into a click train.
- The NES output stage has a 1st-order high-pass at 90 Hz and a 1st-order low-pass at 14 kHz. Literature value (NESdev Mixer). For the Famicom only a 37 Hz HPF is specified.
- Chip sound has stepped pitch. It lands on the pitch directly without sliding. Design value, genre convention

### Problems with the previous base tone
- All partials were aligned at cosine phase 0.25. The magnitude spectrum was right, but the waveform was a spiky pulse train. Crest factor was 11.8 dB, while the theoretical value for a rectangular 25 % pulse is 4.8 dB.
- A −35 cent scoop made it sound unlike a chip.

### Changes
- Wired up `SourceOut.phase`, which was a pending follow-up task. Phase 0.25 if sin(πnw) ≥ 0, 0.75 if negative. Negative coefficients are expressed as a half-period shift.
- Added the NES output filter as a resonator: `highpassDb(f, 90, 6) + rolloffDb(f, 14000, −6)`. Literature value (NESdev Mixer)
- Design value changes:
  - scoop −35 → 0 cent
  - vibDepth 8 → 10 cent
  - sustain −3.5 → −2.5 dB
  - release 0.06 → 0.03 s
- The width default stays 0.25. The studio description lists the three NES duty cycles.

### Results (m72)
- Crest factor: 11.8 → 5.9 dB. Close to the theoretical 4.8 dB once Gibbs overshoot from band limiting is accounted for.
- Partials at multiples of 4 stay at −99 dB.

---

## fm_ep: classic FM electric piano (DX7 E.PIANO 1 family)

### Identity cues
- A 1:1 carrier:modulator pair produces a harmonic spectrum. Each partial's amplitude follows the Bessel function J_n(β), and negative sidebands fold back with flipped sign. Brightness decays as index β falls over time. Literature value (Chowning 1973)
- E.PIANO 1 uses three pairs in algorithm 5. Two pairs make the body and one pair makes the tine "tinkle". Literature value (Muzines DX7)
- A tine-pair modulator ratio of 14 is the value used in a Yamaha tutorial reproduction. Whether it is the factory patch value is to be verified. Ratio 14 creates short bell components at partials 13 and 15 (and 27, 29).
- The sustain is close to a sine, but the 2nd partial remains. Design value

### Problems with the previous base tone
- On soft notes (v0.3) the tine was −36 dB and vanished in 50 ms. So it was closer to a sine organ than an "electric piano".
- The sustained 2nd partial was −15 dB and sounded like a flute.
- Bessel signs were dropped; only a phase rule was used.

### Changes
- Added `fmSigns()`. It computes signed amplitudes at t = 0.
  - 1:1 pair: J_{m−1}(β) + (−1)^m J_{m+1}(β)
  - Tine pair: +J1 at R±1, +J2 at 2R+1, −J2 at 2R−1
  - If negative, phase is set to 0.5 cycle. Formula from the literature (Chowning 1973)
- Design value changes (`FM_DEFAULTS` set to the same values):
  - betaP 0.8 → 0.9
  - betaSus 0.3 → 0.55
  - tineLevel −14 → −10 dB
  - tineTau 0.05 → 0.1 s

### Results (C4)
- v0.3 tine at t = 30 ms (partials 13 and 15): −36 → −25 dB. At 150 ms: −65 → −37 dB.
- Sustained (t = 1.2 s) 2nd partial: −15 → −10 dB.
- v0.9 onset crest factor: 8.9 → 6.0 dB. The effect of adding signs.

---

## pad_strings: string machine / ensemble

### Identity cues (all literature values, Reid 2003)
- Uses a divide-down sawtooth or a similarly spiky waveform.
- The lowpass is left "about halfway closed", with moderate key-follow. No filter modulation.
- Beating and irregular modulation of detuned oscillators create the "ensemble" texture.
- The amp contour is trapezoidal and does not respond to velocity.
- The Solina ensemble is said to use 3 modulated delay lines. This is a secondary source (vintagesynth), so to be verified.

### Problems with the previous base tone
- It had a 0.7 oct filter bloom and a velocity → brightness link. This made it move like a synth pad, not a string machine.
- The unison floor was −24 dB, cutting deep holes in partials. So the swirl was rough.

### Changes (design values; direction follows Reid 2003)

| Item | Before | After |
|---|---|---|
| bloom | 0.7 oct | 0 |
| velOct / velEnv | 0.6 / 0.4 | 0 / 0 |
| cutoff | 1500 Hz | 2400 Hz |
| keyTrack | 0.35 | 0.5 |
| res Q | 0.9 | 0.8 |
| detune | ±12 cent | ±9 cent |
| sideDetune | ±4 cent | ±5 cent |
| unison floor | −24 dB | −14 dB |
| unison keep | 500 Hz | 400 Hz |
| sustain | −1.5 dB | −0.5 dB |
| phase align | 0.6 | 0.7 |

### Results (C4, v0.7)
- Centroid at t = 30 ms: 431 → 487 Hz. Brighter and steadier.
- Timbre is now independent of velocity.

---

## synth_brass: classic analogue brass patch

### Identity cues (all literature values, Reid 2001)
- A sawtooth contains most of the characteristic brass harmonics.
- The start of the note is the brightest and falls relatively fast to a softer tone. So the filter contour matters.
- Louder means more harmonics. Loudness moves the cutoff, and resonance also rises with loudness.
- Higher harmonics grow later. This is an identity cue.

### Problems with the previous base tone
- Sustained velocity differences were small (velOct 0.5).
- The unison floor was −24 dB, so partials 2 and 3 swung more than ±10 dB over time. The stable brass body wobbled.

### Changes (design values)

| Item | Before | After |
|---|---|---|
| velOct | 0.5 | 0.9 |
| velEnv | 0.6 | 0.5 |
| cutoff | 550 Hz | 600 Hz |
| res Q | 1.3 | 1.5 |
| swellOct | 2.6 | 2.8 |
| swellTime | 0.08 s | 0.07 s |
| fDecay | 0.45 s | 0.5 s |
| fSustain | 0.55 | 0.45 |
| detune | ±7 cent | ±6 cent |
| unison floor | −24 dB | −14 dB |

### Results (C4)
- v0.95 20th partial at t = 30 ms: −37 → −27 dB. The initial blat is brighter.
- Sustained centroid: p 351 Hz, f 439 Hz. The gap between them keeps the dynamic brightness difference.

---

## Out of scope (proposed only, not implemented)
- **Ladder character**: a real Moog ladder loses passband when resonance rises (bass loss). The 4-pole in `synth.filter` is a 2-pole resonance times a Butterworth, so it lacks this. An option using the ladder response |g⁴/((1+s)⁴ + k)| would help.
- **Resonance tied to velocity** (Reid 2001) and **filter attack that shortens with velocity**: needs new parameters in `synth.filter`.
- **Third pair of fm_ep**: that a slightly detuned third pair in E.PIANO 1 creates a chorus is an estimate. It could be imitated with `synth.unison` voices 2, about ±1–2 cent, but adding the add-on was deferred to the next stage.
- **Time-varying signs in fm_ep**: `synth.fm` updates magnitudes only. So when β falls and the sign of J_n flips, the t = 0 sign stays.
- **Tine on high notes**: on high notes the tine (14·f0) exceeds maxHz 12 kHz and disappears, e.g. from C6 up.
- **pad_strings ensemble**: a Solina-style ensemble modulates delay lines with fast and slow LFOs. A proper chorus add-on would get closer than the current unison beating.
- **NES non-band-limiting**: a real NES pulse has aliasing and 4-bit volume steps. The engine's sine synthesis cannot reproduce them.
