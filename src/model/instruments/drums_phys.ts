/**
 * Physical drum kit (drum_kit): replaces the additive kit in instruments/percussion.ts.
 *
 * Design values; sources: see physical/drums.ts (circular membrane modes, air loading, air coupling of two heads, Hunt–Crossley contact,
 * tension modulation, snare wire contact, nonlinear allpass FDN cymbals). Sizes are common kit specs (kick 22"×16", snare 14"×5.5",
 * toms 10–16", hi-hat 14", crash 18", ride 20"), heads are the common 10 mil / 3 mil films, and stick/beater mass,
 * speed, contact time, damping and levels are design values set by ear (estimate). The level balance inside the kit follows the additive kit's
 * (percussion.ts) balance (0.1 s rms, relative to the kick). No numbers measured from recordings are used.
 */
import type { InstrumentModel, ModelSpec, NoteInfo, ParamMeta, PhysIO } from "../types.js";
import { renderClap, renderDrum, renderPlate, renderStick, lcg, type DrumDef, type Hit, type PlateDef, type PlateHit, type PlatePair, type Stroke } from "../physical/drums.js";
import { drumPiece } from "../addons/drums.js";
import type { Family } from "../types.js";

export const DRUM_PARAMS = {
  /** kick batter (0,1), Hz (default from the chosen KICK_SHELLS entry) */
  kickHz: 32,
  /** kick ring (T60 of the low modes), s */
  kickDecay: 4.2,
  /** beater contact time, ms */
  kickBeater: 6.5,
  /** snare batter (0,1), Hz */
  snareHz: 190,
  /** snare head ring, s */
  snareDecay: 0.6,
  /** snare strainer preload per wire group, N (lower = looser, longer buzz) */
  snareTension: 0.12,
  /** wire buzz level */
  wires: 1.5,
  /** floor tom (0,1), Hz; semitones of drum per semitone of note; ring s */
  tomLow: 80,
  tomSpread: 1.5,
  tomDecay: 0.9,
  /**
   * hi-hat T60, s. closed: friction of the two plates pressed together by the foot, at DC (the friction T60 at
   * Nyquist is 3× this). Design value; source: a closed hat is short because of friction between the two pressed plates (Coulomb friction, estimate) — 0.14 → 0.07 s so that
   * the measured closed-hat T60 (2–16 kHz) stays at the earlier 0.08–0.1 s (estimate). open: the free plates (openDecay)
   */
  hatDecay: 0.07,
  openDecay: 1.1,
  /** crash and ride T60 of the low modes, s */
  crashDecay: 3.5,
  rideDecay: 4,
  /** cymbal nonlinearity: higher = the plate goes chaotic (washy) at lower force */
  cymbalChaos: 1,
  /** stick speed at velocity 0.7, m/s (all sticks) */
  stickSpeed: 3,
  /** side stick: stick fundamental, Hz */
  stickHz: 420,
};
type DrumP = typeof DRUM_PARAMS & Record<string, number>;

const META: { [K in keyof typeof DRUM_PARAMS]: ParamMeta } = {
  kickHz: { min: 25, max: 90, step: 1, effect: "higher = tighter, higher kick" },
  kickDecay: { min: 0.1, max: 5, step: 0.01, effect: "longer = boomier kick" },
  kickBeater: { min: 1, max: 10, step: 0.1, effect: "shorter = harder beater, more click" },
  snareHz: { min: 140, max: 300, step: 1, effect: "higher = tighter, higher snare" },
  snareDecay: { min: 0.1, max: 1.5, step: 0.01, effect: "longer = more ringing snare head" },
  snareTension: { min: 0.05, max: 2, step: 0.01, effect: "higher = tighter wires (shorter, drier buzz)" },
  wires: { min: 0, max: 3, step: 0.05, effect: "more = louder wire buzz" },
  tomLow: { min: 55, max: 130, step: 1, effect: "pitch of the floor tom (all toms follow)" },
  tomSpread: { min: 0.5, max: 3, step: 0.05, effect: "higher = wider pitch steps between toms" },
  tomDecay: { min: 0.15, max: 2.5, step: 0.05, effect: "longer = more resonant toms" },
  hatDecay: { min: 0.03, max: 0.4, step: 0.005, effect: "longer = looser closed hi-hat" },
  openDecay: { min: 0.3, max: 3, step: 0.05, effect: "longer = longer open hi-hat wash" },
  crashDecay: { min: 0.8, max: 8, step: 0.1, effect: "longer crash" },
  rideDecay: { min: 1, max: 10, step: 0.1, effect: "longer ride wash" },
  cymbalChaos: { min: 0, max: 3, step: 0.05, effect: "more = washier, noisier cymbals; 0 = clean, glassy ring" },
  stickSpeed: { min: 1, max: 6, step: 0.1, effect: "faster sticks = louder and brighter at the same velocity" },
  stickHz: { min: 250, max: 900, step: 5, effect: "higher = higher, thinner side-stick 'tock'" },
};

/** kit balance: 0.1 s rms at velocity 0.7 re. the kick, dB (the additive kit's balance) */
const LEVEL: Record<string, number> = {
  // Design value: the club-style kick (L1) louder inside the kit — +8 dB at the user's listening request (2026-12-18, +4 → +8). kick2 follows.
  kick: 8,
  side_stick: -11.5,
  snare: -10,
  snare_rim: -9,
  clap: -7,
  tom: -5,
  closed_hat: -15,
  pedal_hat: -14,
  open_hat: -9,
  crash: -3,
  ride: -6,
};

// ---------------------------------------------------------------------------
// drum definitions
// ---------------------------------------------------------------------------

const stick = (p: DrumP) => ({ mass: 0.03, alpha: 1.5, tau: 0.0012, vRef: p.stickSpeed, lambda: 0.25, vExp: 1.2 });

/**
 * Kick shells (v2, user listening: "lower, more ringing, the frequency is too high"). All design values; no recording numbers.
 *  - Size: 22"×18", 24"×18" deep shells are common kick sizes (design value; source: general drum specs). Membrane frequency f ∝ √(T/σ)/a, so
 *    a larger diameter and heavier head are lower at the same tension (Fletcher & Rossing ch. 18). Shell modes also move in inverse proportion to diameter.
 *  - Batter head: single-ply 10 mil (σ 0.35 kg/m²) or two-ply 7+7 mil (thickness 0.356 mm, σ = 1380 kg/m³ × 0.356 mm ≈ 0.49 kg/m²,
 *    computed from PET density). Heavy two-ply head = low and weighty, high modes excited less (smaller acceleration for the same force).
 *  - air: with a small or no port in the resonant head, the air in the shell escapes less and the two heads couple strongly (1 = no port, estimate 0.9 = small port).
 *  - Ring: kickDecay 1.0–1.3 s = pillow just touching or removed (design value, estimate). hiExp 0.9: the decay of the side modes ((1,1) etc.)
 *    is made less steep so the tail doesn't end as a single sine ("boing") but two or three modes live together (estimate).
 *  - Mic: a mic in front of the resonant head hears almost none of the batter's near field → near 0.15 → 0.04, batter-side high-mode
 *    field (hiLevel) 20 → 8 (design value of the physical mic position, estimate). No output EQ or filters are used.
 *  - Beater: a wide felt face has a longer contact time on a hard surface → kickBeater 4 → 5.5–6.5 ms (design value, estimate). The click remains
 *    only as the share from the felt compressing and stiffening (α = 3) on hard strokes.
 * A warm and long / B deep and heavy / C in between.
 *
 * v3 (user listening: "A is the best of them; is there really a shell? not 'tong' but 'kuuung'"). A2, A3 starting from A:
 *  - Measuring showed the owner of the "tong" was not the shell modes but the batter's high membrane modes (100–250 Hz, (0,2)·(1,2)·(0,3)…)
 *    ringing for hundreds of ms (with shellLevel 0 the 250–1000 Hz ratio stayed the same). So the shell mode values were left as they were, and:
 *  - hiExp 0.9 → 1.5–1.6: much faster decay for higher modes (design value; source: a muffle ring/pillow touching the batter edge
 *    catches the high modes, whose edge slope is large, much more than (0,1) — the edge slope of the mode shape J_m(j r/a) is proportional
 *    to j, estimate). (0,1) long, side modes short → the low end remains instead of "tong".
 *  - out 0.7 → 1.8–2.0: the mic is placed in front of the resonant head. The batter is farther, at the back of the shell and shaded by it → the front head
 *    radiates about 2× the batter (distance/shading ratio, estimate). The front head radiates the low modes where both heads move together through the air in the shell.
 *  - Loose tuning kickHz 42 / 38: at the same amplitude ΔT/T0 = (Eh/2T0)⟨|∇u|²⟩ grows in inverse proportion to T0
 *    (Avanzini & Marogna 2012) → a deeper pitch drop ("uung"). The longer the ring, the slower the energy falls, so the drop is slower too.
 *  - kickDecay 1.6 / 2.2: pillow removed, unported resonant head (design value, estimate). Beater: wider, softer felt 6.5 / 7.5 ms.
 * A2 = A + stronger shell (medium length), A3 = a longer, looser "kuuung".
 *
 * v4 (user listening: "A3 is also too high in pitch, almost tom 1"). Measured cause: the 150–600 Hz (about 160 Hz) in the first 50 ms of the attack was the
 * "breathing" mode where both heads move inward together and compress the air in the shell (removing the resonant head: 150–600 Hz −4 → −15 dB; removing only the batter's
 * high modes: 159 Hz stays the maximum). In an unported 22"×18" the air spring K = ρc²/V is about 6× the loose head's stiffness, so
 * this mode is pushed up to about 3.6× the fundamental (≈ 150 Hz), and as a monopole it radiates well. The low mode (both heads in the same
 * direction, air not compressed) is a dipole and cancels at a distance. So (design value; source: air coupling of double-headed drums, Rossing 2000):
 *  - A large port in the resonant head: air moves in and out through the hole and the air spring weakens → air 1.0 → 0.06 / 0.12 (estimate; the
 *    frequency-dependent Helmholtz flow simplified to one constant). The breathing mode comes down to 45–60 Hz and becomes the "oomph" (fundamental).
 *  - Mic moved a little away from the kick: hears both heads with equal weight (far field = sum of both heads' volume accelerations) → out 2.0 → 1.0.
 *  - Batter tension looser (kickHz 32 / 38): breathing mode = head stiffness + remaining air stiffness, so the audible pitch is higher than this
 *    (K1 ≈ 47 Hz, K2 ≈ 60 Hz). The looser, the deeper the tension-modulation drop. Tail length and high-mode decay (hiExp 1.6) as in A3.
 * K1 = deep in the 45 Hz range, K2 = punchy in the 60 Hz range.
 *
 * v5 (user listening: "lower, more ringing, less of the high note on the hit, 'kuuung' like a club bass"). Measured causes and structure (design values):
 *  - The attack's 80–150 Hz (113 Hz) and 150–600 Hz (176·230 Hz) were the batter's axisymmetric modes (0,2)·(0,3) → the strike point moves to the
 *    nodal circle of (0,2), r = (j01/j02)·a ≈ 0.44a (Bessel zeros; the beater hits about 12 cm above center). This mode is then
 *    barely excited. And a pillow leaning on the batter: high-mode decay slope hiExpB 2.5 (estimate).
 *  - The attack's ~500 Hz was the beater rattling against the head on the felt spring (felt–mass resonance) → the felt's hysteresis loss
 *    is applied to the actual compression speed δ̇, the original Hunt–Crossley form (relDamp, λ = 1 s/m, estimate), which kills the rattle.
 *  - The 1.38 kHz stripes above 1 kHz were an artifact (sr/32) of updating tension modulation in steps every 32 samples → for the kick only,
 *    update every 4 samples (glideBlk 4). Not a filter that cuts the sound, but a shorter computation interval.
 *  - The "drrr" beating (the second low mode, both heads moving in the same direction): at mic distance ratio out 1.2 the two heads' contributions
 *    cancel (dipole cancellation; distance ratio is an estimate) → below −45 dB in the tail.
 *  - "Kuuung" pitch: a hard foot (vRef 3.5 m/s, a foot stomping hard as in a club, estimate) → large amplitude, large tension modulation; the ceiling
 *    was widened to glideMax 2.5 (ΔT/T0 ≤ 2.5, the Avanzini & Marogna formula as is). The long ring (kickDecay 3.6–4.2) spreads the drop over hundreds of ms.
 * L1 = 47 Hz long (default), L2 = 50 Hz a little shorter.
 */
interface KickShell {
  a: number;
  depth: number;
  sigma: number;
  h: number;
  air: number;
  ratio: number;
  out: number;
  hiExp?: number;
  kickHz: number;
  kickDecay: number;
  kickBeater: number;
  /** v5: batter's own hiExp, strike radius / a, beater speed m/s & damping, contact damping form, glide cap & step */
  hiExpB?: number;
  strikeR?: number;
  vRef?: number;
  lambda?: number;
  relDamp?: boolean;
  glideMax?: number;
  glideBlk?: number;
}
const CLUB = {
  a: 0.2794, depth: 0.457, sigma: 0.35, h: 0.254e-3, ratio: 1.06, out: 1.2, hiExp: 1.6, hiExpB: 2.5, kickBeater: 7.5,
  strikeR: 0.44, vRef: 3.5, lambda: 1, relDamp: true, glideMax: 2.5, glideBlk: 4,
};
export const KICK_SHELLS = {
  A: { a: 0.2794, depth: 0.457, sigma: 0.35, h: 0.254e-3, air: 1.0, ratio: 1.06, out: 0.7, kickHz: 44, kickDecay: 1.3, kickBeater: 6.5 },
  B: { a: 0.3048, depth: 0.457, sigma: 0.49, h: 0.356e-3, air: 0.9, ratio: 1.08, out: 0.6, kickHz: 41, kickDecay: 1.1, kickBeater: 5.5 },
  C: { a: 0.2794, depth: 0.457, sigma: 0.49, h: 0.356e-3, air: 0.9, ratio: 1.08, out: 0.6, kickHz: 44, kickDecay: 1.0, kickBeater: 6 },
  A2: { a: 0.2794, depth: 0.457, sigma: 0.35, h: 0.254e-3, air: 1.0, ratio: 1.06, out: 1.8, hiExp: 1.6, kickHz: 42, kickDecay: 1.6, kickBeater: 6.5 },
  A3: { a: 0.2794, depth: 0.457, sigma: 0.35, h: 0.254e-3, air: 1.0, ratio: 1.06, out: 2.0, hiExp: 1.6, kickHz: 38, kickDecay: 2.2, kickBeater: 7.5 },
  K1: { a: 0.2794, depth: 0.457, sigma: 0.35, h: 0.254e-3, air: 0.06, ratio: 1.06, out: 1.0, hiExp: 1.6, kickHz: 32, kickDecay: 2.2, kickBeater: 7.5 },
  K2: { a: 0.2794, depth: 0.457, sigma: 0.35, h: 0.254e-3, air: 0.12, ratio: 1.06, out: 1.0, hiExp: 1.6, kickHz: 38, kickDecay: 2.2, kickBeater: 7.5 },
  // v6: user request "a little of the earlier high note too" — move the strike point slightly inward from the (0,2) nodal circle (0.44a) to 0.36a
  // to re-excite the (0,2)·(0,3) modes a bit, and shorten the beater contact a little (7.5 → 6.5 ms) for a slight 'ttak' on hard hits (design value, estimate).
  L1: { ...CLUB, air: 0.06, kickHz: 32, kickDecay: 4.2, strikeR: 0.36, kickBeater: 6.5 },
  L2: { ...CLUB, air: 0.07, kickHz: 34, kickDecay: 3.6 },
} as Record<string, KickShell>;
export const KICK_SHELL = "L1";

export function kickDef(p: DrumP, hzK: number, tK: number): DrumDef {
  const k = KICK_SHELLS[KICK_SHELL];
  const d = p.kickDecay * tK;
  // shell modes scale with 1/diameter (re. the 22" shell's 320/560/910 Hz)
  const sh = 0.2794 / k.a;
  return {
    a: k.a,
    depth: k.depth,
    f01: p.kickHz * hzK,
    batter: { sigma: k.sigma, h: k.h, jMax: 14, t60_01: d * 0.7, t60: d, hiExp: k.hiExpB ?? k.hiExp ?? 0.9 },
    reso: { sigma: 0.25, h: 0.18e-3, jMax: 9, t60_01: d * 0.8, t60: d, hiExp: k.hiExp ?? 0.9, ratio: k.ratio, out: k.out },
    air: k.air,
    airLoad: 1,
    strikeR: k.strikeR ?? 0.12,
    micR: 0.3,
    micTh: 0.5,
    near: 0.04,
    // Design value; source: felt stiffens as it is compressed (F = kδ^α). From the exponent range of piano hammer felt models (α ≈ 2–3.5,
    // hammer felt description in Fletcher & Rossing ch. 12) the hard end α = 3 was chosen (estimate). The larger α, the more the contact time
    // depends on speed (τ ∝ v^((1−α)/(1+α)): 2.5 → v^−0.43, 3 → v^−0.5), so only hard hits give a short, bright 'tak'.
    // vExp 1 → 1.3: design value widening the foot speed range (estimate). Unchanged at 0.7 (vRef); soft hits slower and rounder,
    // hard hits faster → the click and the tension-modulation pitch drop grow with velocity. Level kept at the 0.7 reference via the LEVEL table.
    beater: { mass: 0.08, alpha: 3, tau: p.kickBeater * 1e-3, vRef: k.vRef ?? 2, lambda: k.lambda ?? 0.2, vExp: 1.3, ...(k.relDamp ? { relDamp: true } : {}) },
    hiLevel: 8,
    hiT60: 0.05,
    shell: [[320 * sh, 25, 1], [560 * sh, 30, 0.6], [910 * sh, 30, 0.4]],
    shellLevel: 1,
    glide: 1,
    lpHz: 9000,
    ...(k.glideMax ? { glideMax: k.glideMax } : {}),
    ...(k.glideBlk ? { glideBlk: k.glideBlk } : {}),
  };
}

export function snareDef(p: DrumP): DrumDef {
  return {
    a: 0.1778,
    depth: 0.14,
    f01: p.snareHz,
    batter: { sigma: 0.4, h: 0.254e-3, jMax: 22, t60_01: p.snareDecay * 0.5, t60: p.snareDecay, hiExp: 0.6 },
    // thin snare-side head (3 mil), tuned above the batter (common practice, estimate)
    reso: { sigma: 0.11, h: 0.076e-3, jMax: 16, t60_01: 0.3, t60: 0.4, hiExp: 0.5, ratio: 1.45, out: 0.5 },
    air: 1,
    airLoad: 1,
    strikeR: 0.3,
    micR: 0.6,
    micTh: 0.8,
    near: 0.2,
    beater: stick(p),
    hiLevel: 3,
    hiT60: 0.15,
    shell: [[680, 25, 1], [1150, 30, 0.6], [1780, 30, 0.4]],
    shellLevel: 1,
    glide: 1,
    wires: {
      groups: 8,
      mass: 0.003,
      preload: p.snareTension,
      fw: 60,
      qw: 1.5,
      fc: 4000,
      ring: [[2400, 3], [3500, 3], [5000, 3], [7200, 2.5]],
      level: p.wires,
      // The wires are not a few lumped masses but tensioned strings (a distributed system). Design value; source: the snare model of
      // Bilbao 2012 (JASA 131(1)) — a wire is a thin tensioned string that collides one-sidedly with the membrane at many points. The wire's local impedance
      // √(Tμ) is small, so it separates and slaps from the first period of the head's return (one lump with the head's "tak"), and the buzz is chopped
      // finely by the head motion. groups/mass/preload/fw/qw above are not used on this path (fc, ring, level are).
      strand: {
        // Design value; source: a common 14" snare wire set has 20 strands (estimate)
        count: 20,
        // Design value; source: 8 N tension per strand (coil spring stretched by the strainer, estimate). c = √(T/μ) ≈ 52 m/s
        tension: 8,
        // Design value; source: linear density of a tightly wound coil of 0.3 mm steel wire ≈ 3 g/m (computed from steel density × coil geometry, estimate)
        mu: 0.003,
        // Design value; source: 20 strands in 5 bundles of 4, 9 points on the head per bundle (compromise between cost and ≈ 3.5 cm point spacing, estimate)
        bundles: 5,
        points: 9,
        // Design value; source: strand spacing ≈ 4 mm × 20 ≈ 8 cm width = 0.45a (estimate)
        width: 0.45,
        // Design value; source: total force of the strainer pulling the wires over the snare bed onto the head ≈ 10 N (estimate). This force
        // becomes the "separation threshold" (pressing force per point / point mass): on soft hits the wires stay almost attached (ghost = mostly head),
        // and the harder the hit, the larger the share that separates and slaps. Proportional to the snareTension knob (default 0.12).
        press: 10 * (p.snareTension / 0.12),
        // Design value; source: a real wire set is not perfectly flat, so each strand presses with a different force (±90 %, estimate).
        // Lightly touching strands separate first even on small motion, so a light "chii" remains even on soft hits.
        pressSpread: 0.9,
        // Design value; source: damping of the wire itself from friction between coils, T60 0.15 s (estimate)
        t60: 0.15,
        // Design value; source: radiation size set by ear (estimate) — wires/head ≈ −2 dB at velocity 0.7, ≈ −12 dB at 0.2
        out: 0.04,
        // Design value; source: the wire slap force rings the lower head's high modes (Weyl-formula density) — same structure as the batter's high-mode
        // field. The sound comes only from the collision force, not a noise generator. T60 0.12 s (estimate)
        field: 1,
        fieldT60: 0.12,
        // Design value; source: the wires are never fully at rest from previous hits and the hands — start velocity ≈ 1 mm/s rms (estimate)
        jitter: 0.001,
      },
    },
    lpHz: 12000,
  };
}

export function tomDef(p: DrumP, midi: number): DrumDef {
  const f = p.tomLow * Math.pow(2, ((midi - 41) * p.tomSpread) / 12);
  // bigger drum for a lower tom: 16" floor tom at 80 Hz down to 10" (estimated relation)
  const a = Math.max(0.127, Math.min(0.229, 0.2032 * Math.pow(80 / f, 0.6)));
  const t = p.tomDecay * Math.pow(80 / f, 0.3);
  return {
    a,
    depth: 1.6 * a,
    f01: f,
    batter: { sigma: 0.35, h: 0.254e-3, jMax: 18, t60_01: t * 0.6, t60: t, hiExp: 0.8 },
    reso: { sigma: 0.35, h: 0.254e-3, jMax: 12, t60_01: t * 0.6, t60: t, hiExp: 0.8, ratio: 1.04, out: 0.5 },
    air: 1,
    airLoad: 1,
    strikeR: 0.35,
    micR: 0.5,
    micTh: 0.7,
    near: 0.1,
    beater: stick(p),
    hiLevel: 3.5,
    hiT60: 0.1,
    shell: [[(480 * 0.2) / a, 25, 1], [(800 * 0.2) / a, 30, 0.6]],
    shellLevel: 1,
    glide: 1,
    lpHz: 10000,
  };
}

const HAT = { diam: 0.356, h: 0.9e-3, density: 6, tau: 0.0004, nlLo: 0.12, hpHz: 500, lpHz: 10000, seed: 0x4a7c01 };
/**
 * Hi-hat = two plates on the rod (PlatePair in physical/drums.ts). Closed, open and pedal are the same two
 * plates; only the foot changes: how far apart they are held (gap) and whether the stick or the plates' own
 * impact excites them. Design values; sources:
 *  - Bottom plate thickness 1.2 mm: the bottom plate is commonly heavier than the top (estimate). Mode density is computed from the plate formula, the FDN factor
 *    is 6 as for the top plate (split degenerate mode pairs etc., same reasoning as the top).
 *  - Free decay of both plates is the same as the open hat (plate material and air loss don't depend on the foot). The closed sound is short because of
 *    friction between the two plates pressed by the foot → hatDecay is the T60 (DC) of contact friction (Coulomb friction, estimate). Friction is proportional to
 *    rim displacement, and displacement is large for low modes (displacement ∝ velocity/ω) → friction T60 is longer at high frequencies: 3× at Nyquist
 *    (estimate). So in a closed hat the low "tong" dies first and the "chik" remains (the old closed/pedal-only hpHz 1500/1200
 *    patch is removed; all three sounds use the same plate radiation hpHz 500).
 *  - gap unit is the plate displacement rms of a vel 0.7 hit. Closed −2 (preloaded by the foot: soft hits stay together, hard hits lift the plates
 *    and they clash → brighter and rougher the harder), open +0.5 (top plate floats slightly: from medium level up the vibration exceeds the gap
 *    and the plates clash in a "chiii" wash; as vibration falls the clashing stops and it fades naturally) (estimate).
 *  - gapJit 0.6: hit-to-hit variation of foot pressure (estimate). press 2 = full friction at the closed preload.
 *  - 16 contact points (the rim ring in 16 segments), soft 0.05 (hard metal-rim-to-rim contact: nearly on/off),
 *    theta 1.5 rad (while touching, the plates exchange a lot of energy per cycle) (estimate).
 *  - disp 200 Hz: the low-mode band of a 14" plate — displacement is dominated by modes below this (estimate).
 *  - spread 3 octaves: the amplitude where nonlinearity starts differs over the plate (hammer marks, edge/bow thickness differences) →
 *    harder hits push more lines into the nonlinear region and the brightness changes in steps (estimate).
 *  - Bottom plate sound share 0.7: shaded by the top plate and facing down (estimate).
 *  - Pedal: plate-to-plate contact time 0.4 ms (thin rim metal-to-metal contact, same order as a stick's 0.4 ms), time to travel around the rim
 *    1.5 ms (tilted bottom plate, estimate).
 *  - flip 0.25: strike scatter of about 1 cm vs bending wavelength about 3.4 cm (5 kHz) → some high modes change sign (estimate).
 */
export function hatDef(p: DrumP, kind: "closed" | "open" | "pedal", open?: number): PlateDef {
  const c = Math.max(0.05, p.cymbalChaos);
  const pair: PlatePair = {
    h: 1.2e-3,
    density: 6,
    t60lo: p.openDecay,
    t60hi: p.openDecay * 0.45,
    // hat.open (0..1): the foot's opening, continuous between the closed preload −2 and the open rest gap +0.5
    gap: open !== undefined ? lerp(-2, 0.5, open) : kind === "open" ? 0.5 : -2,
    gapJit: 0.6,
    points: 16,
    soft: 0.05,
    theta: 1.5,
    t60c: p.hatDecay,
    t60cHi: p.hatDecay * 3,
    press: 2,
    out: 0.7,
    disp: 200,
    spread: 3,
    stagger: 0.0015,
    flip: 0.25,
  };
  const top = { ...HAT, t60lo: p.openDecay, t60hi: p.openDecay * 0.45, pair };
  // half-open: the plate's nonlinearity settings move with the opening too (endpoints = closed / open exactly)
  if (open !== undefined) return { ...top, nlHi: lerp(0.7, 0.75, open), nlThr: lerp(0.3, 0.35, open) / c };
  if (kind === "closed") return { ...top, nlHi: 0.7, nlThr: 0.3 / c };
  if (kind === "pedal") return { ...top, nlHi: 0.7, nlThr: 0.25 / c };
  return { ...top, nlHi: 0.75, nlThr: 0.35 / c };
}
/** a·(1−w) + b·w: exactly a at w = 0 and b at w = 1 */
const lerp = (a: number, b: number, w: number) => a * (1 - w) + b * w;

export const crashDef = (p: DrumP): PlateDef => ({ diam: 0.457, h: 0.9e-3, density: 6, t60lo: p.crashDecay, t60hi: p.crashDecay * 0.25, tau: 0.0006, nlLo: 0.12, nlHi: 0.8, nlThr: 0.6 / Math.max(0.05, p.cymbalChaos), hpHz: 300, lpHz: 7000, seed: 0xc4a581 });
export const rideDef = (p: DrumP): PlateDef => ({ diam: 0.508, h: 1.6e-3, density: 5, t60lo: p.rideDecay, t60hi: p.rideDecay * 0.3, tau: 0.0003, nlLo: 0.18, nlHi: 0.6, nlThr: 1 / Math.max(0.05, p.cymbalChaos), hpHz: 300, lpHz: 8000, seed: 0x91de07 });

// ---------------------------------------------------------------------------
// articulations → strike
// ---------------------------------------------------------------------------

function velOf(n: NoteInfo): number {
  const a = n.articulation;
  const k = a === "marcato" ? 1.3 : a === "accent" ? 1.15 : a === "pizzicato" ? 0.8 : 1;
  return Math.min(1.2, n.vel * k);
}
const muted = (a: NoteInfo["articulation"]) => a === "staccato" || a === "choke";

function memHit(n: NoteInfo, jit: number): Hit {
  const a = n.articulation;
  return {
    vel: velOf(n),
    dr: (a === "sul_ponticello" ? 0.45 : a === "harmonics" ? -1 : 0) + jit,
    hard: a === "col_legno" ? 4 : a === "pizzicato" ? 0.15 : a === "marcato" ? 1.5 : 1,
    mute: muted(a) ? Math.max(0.02, n.dur) : Infinity,
    stick: true,
  };
}

/**
 * Snare strokes never land twice on the same spot at the same speed: a little scatter of the strike point
 * (radius and azimuth re. the wires) and of the stick speed, so rolls and repeated backbeats are not
 * copies (no "machine gun"). Design value; source: hand strikes scatter by a few cm in position and a few % in speed (estimate) —
 * radius ±0.04a (about ±0.7 cm), azimuth ±0.25 rad (about ±1.3 cm at strike point r≈0.3a), speed ±4 %.
 */
function snareScatter(_n: NoteInfo, h: Hit, rng: () => number): Hit {
  return { ...h, dr: h.dr + (rng() - 0.5) * 0.08, th: (rng() - 0.5) * 0.5, vK: 1 + (rng() - 0.5) * 0.08 };
}

function plateHit(n: NoteInfo): PlateHit {
  const a = n.articulation;
  return {
    vel: velOf(n),
    tauK: a === "pizzicato" ? 3 : a === "col_legno" ? 1.5 : a === "harmonics" ? 0.7 : 1,
    nlK: a === "sul_ponticello" ? 1.5 : a === "col_legno" ? 1.5 : a === "harmonics" ? 0.5 : 1,
    mute: muted(a) ? Math.max(0.02, n.dur) : Infinity,
    muteT60: 0.08,
  };
}

/**
 * Kick: the foot never hits twice the same way (design value; source: repeated human foot motion differs a little each time — estimate).
 *  - Beater speed ±2 % (standard deviation): hit-to-hit variation of ankle force.
 *  - Strike radius ±0.03 a extra: the beater comes in an arc, and heel position / pedal shaft flex shift the contact point a little.
 *  - Felt stiffness ±7 %: the angle at which the beater face lands and how compressed the felt is differ every time.
 * All of these only vary the physical inputs (speed, position, contact stiffness). No noise is added to the sound.
 */
function kickHit(n: NoteInfo, h: Hit, rng: () => number): Hit {
  const g = rng() + rng() + rng() - 1.5; // ≈ normal, sd 0.5
  return { ...h, vel: h.vel * (1 + 0.04 * g), dr: h.dr + (rng() - 0.5) * 0.06, hard: h.hard * (1 + 0.14 * (rng() - 0.5)) };
}

// ---------------------------------------------------------------------------
// voices with the kit balance
// ---------------------------------------------------------------------------

/** cap: longest render, s (the level reference needs only the first 0.1 s) */
type Raw = (n: NoteInfo, sr: number, rng: () => number, cap?: number) => Float32Array;

const REF_LEN = 0.1;
/**
 * The kit keeps its own balance: the specs set `ownLevel` (the engine does not re-calibrate them), and each
 * piece is scaled here so that a velocity-0.7 hit has the LEVEL table's 0.1 s rms.
 */
function voice(level: number, raw: Raw) {
  const cache = new Map<number, number>();
  const norm = (sr: number) => {
    let g = cache.get(sr);
    if (g === undefined) {
      const n: NoteInfo = { midi: 60, f0: 261.6, dur: 0.3, vel: 0.7, h: 0.69, sr, articulation: "normal", attackScale: 1 };
      // average over a few hits (strike position and plate contact vary from hit to hit)
      let e = 0;
      for (const seed of [12345, 2, 77, 901]) {
        const x = raw(n, sr, lcg(seed), REF_LEN + 0.02);
        const N = Math.min(x.length, Math.round(REF_LEN * sr));
        for (let i = 0; i < N; i++) e += x[i] * x[i];
      }
      const rms = Math.sqrt(e / (4 * Math.round(REF_LEN * sr)));
      g = rms > 1e-12 ? Math.pow(10, level / 20) / rms : 1;
      cache.set(sr, g);
    }
    return g;
  };
  const v = (n: NoteInfo, io: PhysIO): Float32Array => {
    const sr = io.sr;
    const x = raw(n, sr, io.rng);
    const g = norm(sr) * KIT_GAIN;
    for (let i = 0; i < x.length; i++) x[i] *= g;
    return x;
  };
  return Object.assign(v, { norm });
}
/** whole-kit level (the engine's style calibration matches the kit to the retro kit anyway) */
const KIT_GAIN = 0.105;

function membrane(level: number, def: DrumDef, maxSec: number, extra?: (n: NoteInfo, h: Hit, rng: () => number) => Hit, piece?: string): ReturnType<typeof voice> {
  return voice(level, (n, sr, rng, cap = Infinity) => {
    let h = memHit(n, (rng() - 0.5) * 0.06);
    if (extra) h = extra(n, h, rng);
    // drum add-ons (only when chosen: the plain stroke above stays exactly as it was)
    if (piece && needsPlan(n)) {
      const plan = strokePlan(n, h, rng, piece);
      return renderDrum(kitDef(def, n, piece), plan.hit, sr, Math.min(cap, maxSec + plan.extra), rng);
    }
    return renderDrum(def, h, sr, Math.min(cap, maxSec), rng);
  });
}

// ---------------------------------------------------------------------------
// drum add-ons (addons/drums.ts): the physics of the stroke, chosen per note
// ---------------------------------------------------------------------------

const aw = (n: NoteInfo, id: string) => n.addons?.[id];
function needsPlan(n: NoteInfo): boolean {
  const a = n.addons;
  return !!a && (a["snare.buzz"] !== undefined || a["drum.flam"] !== undefined || a["drum.drag"] !== undefined || a["snare.off"] !== undefined || a["kick.mute"] !== undefined);
}

/**
 * The drum itself, changed by the add-ons. Design values; sources:
 *  - snare.off (strainer release): the force pressing the wires on the head drops by (1 − w)×, wire tension is pulled less, (1 − 0.5w)×,
 *    and with less coil friction the wires' own ring T60 is (1 + w)× (estimate). With the lever fully released the wire set drops below the head:
 *    gap 4 mm · w⁶ (4 mm at w = 1 — larger than the head amplitude (under 1 mm), so the wires don't touch: a tom-like sound; at middle values
 *    it is nearly 0, so the loose wires buzz longer and looser; estimate).
 *  - kick.mute (pillow): a pillow leaning on the batter soaks up mode energy — the damping rates add, so T60 becomes 1/(1 + 14w)×
 *    (w = 1: 4.2 s → about 0.2 s "puk", estimate). The pillow also touches the resonant head a little: 1/(1 + 5w)×. A pillow pressing
 *    the edge catches high modes more: batter hiExp + 0.5w (estimate).
 */
function kitDef(def: DrumDef, n: NoteInfo, piece: string): DrumDef {
  let d = def;
  const off = aw(n, "snare.off");
  if (off !== undefined && piece === "snare" && d.wires?.strand) {
    const st = d.wires.strand;
    d = { ...d, wires: { ...d.wires, strand: { ...st, press: st.press * (1 - off), tension: st.tension * (1 - 0.5 * off), t60: st.t60 * (1 + off), gap: 0.004 * Math.pow(off, 6) } } };
  }
  const mute = aw(n, "kick.mute");
  if (mute !== undefined && piece === "kick") {
    const kb = 1 / (1 + 14 * mute);
    const kr = 1 / (1 + 5 * mute);
    d = {
      ...d,
      batter: { ...d.batter, t60_01: d.batter.t60_01 * kb, t60: d.batter.t60 * kb, hiExp: d.batter.hiExp + 0.5 * mute },
      reso: d.reso ? { ...d.reso, t60_01: d.reso.t60_01 * kr, t60: d.reso.t60 * kr } : d.reso,
    };
  }
  return d;
}

/**
 * Strokes of one note. Design values; sources (all estimates):
 *  - Rolls (tremolo) are made by the renderer as repeated strokes (common to all drums). Here only the physics of each stroke changes.
 *  - Two hands: grace strokes are the other hand — strike point 0.4 rad away in azimuth (about 2 cm at r ≈ 0.3a), and per-stroke scatter is
 *    the same as snareScatter.
 *  - snare.buzz (press): the hand presses the stick toward the head with 3 + 9w N. When the stick bounces up this force sends it back
 *    down, so the bounce interval ≈ 2·m·v/F (m = 30 g) shrinks by the restitution each time, and in the end it rests pressed on the head,
 *    damping it. It presses for 0.12 + 0.18w s and then lifts. In a roll it presses until just before the same hand's next stroke.
 *    Damping of the fingers gripping the stick 0.9·(1 − 0.5w) N·s/m: a tight grip kills the bounces fast (w = 0: 4–5), a looser hand pressing
 *    deeper keeps short bounces going longer (w = 1: 10 or so, interval 18 ms → 10 ms). Bounce count, interval and decay come from the contact
 *    and the head's losses — not a preset pattern.
 *  - drum.flam: the other hand's grace stroke 30 ms earlier (middle of the common flam spacing 25–40 ms), strength = main stroke × (0.15 + 0.45w).
 *    drum.drag: two graces (a double by the same hand, 28 ms apart, the second ×0.85), main stroke 62 ms after the first grace.
 *    A note can't start before start_beat, so the grace falls on the note start and the main stroke comes that much later.
 */
function strokePlan(n: NoteInfo, h: Hit, rng: () => number, piece: string): { hit: Hit; extra: number } {
  const scatter = () => ({ dr: (rng() - 0.5) * 0.08, th: (rng() - 0.5) * 0.5, vK: 1 + (rng() - 0.5) * 0.08 });
  const HAND_TH = 0.4;
  const list0: Stroke[] = [{ t: 0, vel: h.vel, dr: h.dr, th: h.th, vK: h.vK, hand: 0 }];
  // grace strokes (other hand) before the first stroke; everything after them moves later
  const flam = aw(n, "drum.flam");
  const drag = aw(n, "drum.drag");
  let shift = 0;
  const graces: Stroke[] = [];
  if (flam !== undefined || drag !== undefined) {
    const g = h.vel * (0.15 + 0.45 * (flam ?? drag)!);
    const sc = scatter();
    if (flam !== undefined) {
      graces.push({ t: 0, vel: g, dr: h.dr + sc.dr, th: sc.th + HAND_TH, vK: sc.vK, hand: 1 });
      shift = 0.03;
    } else {
      const sc2 = scatter();
      graces.push({ t: 0, vel: g, dr: h.dr + sc.dr, th: sc.th + HAND_TH, vK: sc.vK, hand: 1 }, { t: 0.028, vel: g * 0.85, dr: h.dr + sc2.dr, th: sc2.th + HAND_TH, vK: sc2.vK, hand: 1 });
      shift = 0.062;
    }
  }
  let list = [...graces, ...list0.map((k) => ({ ...k, t: k.t + shift }))];
  // the first stroke is the hit's own stick (hand 0)
  if (list[0].hand === 1) list = list.map((k) => ({ ...k, hand: (1 - k.hand) as 0 | 1 }));
  const first = list[0];
  const hit: Hit = { ...h, vel: first.vel, dr: first.dr, th: first.th, vK: first.vK };
  // a rimshot's rim pulse belongs to the main stroke, not to a grace
  if (h.rimF && shift) hit.rimT = shift;
  if (list.length > 1) hit.strokes = list.slice(1);
  let extra = list[list.length - 1].t;
  const buzz = aw(n, "snare.buzz");
  if (buzz !== undefined && piece === "snare") {
    hit.press = 3 + 9 * buzz;
    // in a roll (articulation tremolo: the renderer plays it as repeated strokes, n.dur = the stroke spacing)
    // each hand keeps pressing until just before its next stroke, two spacings later
    hit.pressSec = n.articulation === "tremolo" ? 2 * n.dur * 0.85 : 0.12 + 0.18 * buzz;
    hit.grip = 0.9 * (1 - 0.5 * buzz);
    extra += hit.pressSec;
  }
  return { hit, extra };
}

function plate(level: number, def: PlateDef, maxSec: number, tweak?: (h: PlateHit) => PlateHit): ReturnType<typeof voice> {
  return voice(level, (n, sr, rng, cap = Infinity) => {
    let h = plateHit(n);
    if (tweak) h = tweak(h);
    const len = Math.min(cap, Number.isFinite(h.mute) ? Math.min(maxSec, h.mute + 0.6) : maxSec);
    return renderPlate(def, h, sr, len, rng);
  });
}

const PLATES = new Set(["hat", "pedal_hat", "crash", "ride"]);
function spec(name: string, physical: ReturnType<typeof voice>, midi: number): ModelSpec {
  const piece = drumPiece(midi);
  // family and piece only steer which add-ons a note accepts (the voice is physical either way)
  const family: Family = piece && PLATES.has(piece) ? "plate" : "membrane";
  return {
    name: `drum_kit:${name}`,
    family,
    piece,
    mono: false,
    source: () => ({ ratio: [1], db: [0] }),
    phase: { rule: "random", align: () => 0 },
    physical,
    ownLevel: true,
    addons: [],
  };
}

function sideStick(p: DrumP): ReturnType<typeof voice> {
  const def = { ...snareDef(p), wires: { ...snareDef(p).wires!, level: p.wires * 0.5 } };
  return voice(LEVEL.side_stick, (n, sr, rng, cap = Infinity) => {
    const v = velOf(n);
    const vv = Math.pow(Math.max(0.03, v) / 0.7, 1.2);
    // the shaft hits the hoop: a short, stiff wood-on-metal pulse that also shakes the head through the rim
    const drum = renderDrum(aw(n, "snare.off") !== undefined ? kitDef(def, n, "snare") : def, { vel: v, dr: 0, hard: 1, rimF: 60 * vv, rimTau: 2.5e-4, mute: Infinity, stick: false }, sr, Math.min(cap, 0.5), rng);
    const st = renderStick(p.stickHz, 18, v, sr, drum.length, 2.5e-4);
    let a = 0;
    let b = 0;
    for (let i = 0; i < drum.length; i++) {
      a += drum[i] * drum[i];
      b += st[i] * st[i];
    }
    const k = b > 0 ? (1.2 * Math.sqrt(a / b)) : 0;
    for (let i = 0; i < drum.length; i++) drum[i] += k * st[i] * (0.4 + 0.6 * Math.min(1.5, vv));
    return drum;
  });
}

/**
 * Stick-played hi-hat (F#2 closed, A#2 open) with hat.open: one pair of plates whose rest gap follows the opening
 * (hatDef). The two pieces keep their own kit levels (LEVEL table); a half-open hat sits between them in dB.
 * Without the add-on each note plays its own piece exactly as before; hat.open 0 / 1 = the closed / open piece.
 */
function hatVoice(p: DrumP, kind: "closed" | "open"): ReturnType<typeof voice> {
  const openLen = Math.max(1, p.openDecay * 2.5);
  const cV = plate(LEVEL.closed_hat, hatDef(p, "closed"), 0.6);
  const oV = plate(LEVEL.open_hat, hatDef(p, "open"), openLen);
  const own = kind === "closed" ? cV : oV;
  const v = (n: NoteInfo, io: PhysIO): Float32Array => {
    const w = aw(n, "hat.open");
    if (w === undefined) return own(n, io);
    if (w <= 0) return cV(n, io);
    if (w >= 1) return oV(n, io);
    const h = plateHit(n);
    const len = Number.isFinite(h.mute) ? Math.min(openLen, h.mute + 0.6) : openLen;
    const x = renderPlate(hatDef(p, "open", w), h, io.sr, len, io.rng);
    const g = Math.exp(lerp(Math.log(cV.norm(io.sr)), Math.log(oV.norm(io.sr)), w)) * KIT_GAIN;
    for (let i = 0; i < x.length; i++) x[i] *= g;
    return x;
  };
  return Object.assign(v, { norm: own.norm });
}

const clap = voice(LEVEL.clap, (n, sr, rng) =>
  renderClap({ nMin: 3, nMax: 5, gap: 0.009, cavHz: 1100, cavQ: 1.5, roomT60: 0.35, roomDelay: 0.006, room: 0.35 }, velOf(n), sr, rng),
);

const drumKit: InstrumentModel<DrumP> = {
  name: "drum_kit",
  family: "membrane",
  params: DRUM_PARAMS as DrumP,
  meta: META as InstrumentModel<DrumP>["meta"],
  build(p) {
    const cache = new Map<number, ModelSpec | null>();
    const make = (midi: number): ModelSpec | null => {
      switch (midi) {
        case 35:
          return spec("kick2", membrane(LEVEL.kick + 0.5, kickDef(p, Math.pow(2, -2 / 12), 1.2), Math.max(1.5, 1.8 * p.kickDecay), kickHit, "kick"), midi);
        case 36:
          return spec("kick", membrane(LEVEL.kick, kickDef(p, 1, 1), Math.max(1.5, 1.5 * p.kickDecay), kickHit, "kick"), midi);
        case 37:
          return spec("side_stick", sideStick(p), midi);
        case 38:
          return spec("snare", membrane(LEVEL.snare, snareDef(p), 1.2, snareScatter, "snare"), midi);
        case 39:
          return spec("clap", clap, midi);
        case 40: // struck nearer the rim, harder, with a rimshot pulse
          return spec(
            "snare_rim",
            membrane(LEVEL.snare_rim, snareDef(p), 1.2, (n, h0, rng) => {
              const h = snareScatter(n, h0, rng);
              return { ...h, dr: h.dr + 0.35, hard: h.hard * 1.5, rimF: 40 * Math.pow(Math.max(0.03, h.vel) / 0.7, 1.2), rimTau: 3e-4 };
            }, "snare"),
            midi,
          );
        case 41:
        case 43:
        case 45:
        case 47:
        case 48:
        case 50:
          return spec("tom", membrane(LEVEL.tom, tomDef(p, midi), 2.5, undefined, "tom"), midi);
        case 42:
          return spec("closed_hat", hatVoice(p, "closed"), midi);
        case 44:
          return spec("pedal_hat", plate(LEVEL.pedal_hat, hatDef(p, "pedal"), 0.5, (h) => ({ ...h, vel: h.vel * 0.8, drop: 0.0004 })), midi);
        case 46:
          return spec("open_hat", hatVoice(p, "open"), midi);
        case 49:
          return spec("crash", plate(LEVEL.crash, crashDef(p), Math.max(1, p.crashDecay * 1.6)), midi);
        case 51:
          return spec("ride", plate(LEVEL.ride, rideDef(p), Math.max(1, p.rideDecay * 1.4)), midi);
        default:
          return null;
      }
    };
    return (midi: number) => {
      if (!cache.has(midi)) cache.set(midi, make(midi));
      return cache.get(midi)!;
    };
  },
};

/** physical kit (same object as the registered one; kept so older demo scripts still import it) */
export const DRUM_KIT_PHYS_PREVIEW = drumKit;
/**
 * registered physical drums: model-style drum_kit is the physical kit.
 * Registered after the user's listening OK on 2026-12-18 (kick L1, snare, hi-hat). Toms, crash, ride and clap are not yet refined.
 */
export const DRUM_PHYS_MODELS: Record<string, InstrumentModel<any>> = { drum_kit: drumKit };
