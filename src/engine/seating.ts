/**
 * Seating: where each track sits on the stage, left–right (pan) and front–back (depth).
 *
 * A track without `pan` gets its instrument's usual seat when the score's `seating` is "auto" (the default) and the
 * track plays in style "model"; "retro"/"chip" tracks stay centred, as before. Several tracks of the same
 * instrument without a pan are spread around that seat. A track's `row` ("front" | "middle" | "back" | 0..1) sets
 * its depth; without it the seat's depth is used (auto seating) or 0 (front).
 *
 * The seats are for a small group. A large ensemble fills the stage: from 5 to 10 `model` tracks the seats move apart, up
 * to ×1.5 and never beyond ±0.75 (design values; tried on three orchestral climaxes: 0.4 to 0.7 dB more side against mid,
 * with every track heard as well as before). The solo violin, the basses and the drums stay: the violin mostly has the
 * tune and pulled the whole mix to the left, and a low end off to one side sounds lopsided.
 *
 * Depth is rendered by what distance does to a sound in a hall, nothing more (design values; sources):
 *  - direct sound falls with distance (1/r); the players and the hall make up part of it, so the stage spans only
 *    4 dB front → back (design value, estimate — the inverse-square law alone would give 9–12 dB for 3 m → 9–12 m);
 *  - the reverberant part stays roughly constant with distance in a hall (diffuse field), so the far sources sound
 *    "wetter": the reverb send rises to ×1.8 at the back (design value, estimate);
 *  - sound arrives later from the back: up to 15 ms (≈ 5 m at 343 m/s) of extra delay on the direct sound, which
 *    also shortens the gap to the reverb (design value);
 *  - air absorbs high frequencies: ISO 9613-1 gives roughly 0.1–0.2 dB/m near 8 kHz at 20 °C / 50 % RH (to be verified),
 *    i.e. a dB or two over a stage; modelled as a gentle one-pole low-pass whose corner falls from off (front) to
 *    9 kHz (back) (design value);
 *  - the back of the stage subtends a smaller angle from the listener: pan × (1 − 0.3·depth) (design value).
 * Seats follow the common orchestral layout (violins left, cellos/basses right, winds behind the strings, brass and
 * percussion at the back) and a common band mix (drums and bass centred, guitars/keys left and right); all estimates.
 */
import type { InstrumentName } from "./instruments/index.js";
import type { Style } from "./styles.js";

export interface Seat {
  pan: number;
  depth: number;
}

const SEATS: Partial<Record<InstrumentName, Seat>> = {
  // strings (front)
  violin: { pan: -0.45, depth: 0.1 },
  string_section: { pan: -0.3, depth: 0.15 },
  pizzicato: { pan: -0.25, depth: 0.15 },
  cello: { pan: 0.3, depth: 0.15 },
  contrabass: { pan: 0.5, depth: 0.35 },
  harp: { pan: -0.6, depth: 0.35 },
  piano: { pan: -0.2, depth: 0.2 },
  // woodwinds (behind the strings)
  flute: { pan: -0.12, depth: 0.45 },
  oboe: { pan: 0.1, depth: 0.45 },
  clarinet: { pan: -0.18, depth: 0.55 },
  taepyeongso: { pan: 0.05, depth: 0.45 },
  // brass and percussion (back)
  french_horn: { pan: -0.35, depth: 0.7 },
  trumpet: { pan: 0.12, depth: 0.75 },
  trombone: { pan: 0.32, depth: 0.75 },
  timpani: { pan: 0.05, depth: 0.9 },
  xylophone: { pan: -0.3, depth: 0.85 },
  bell: { pan: 0.35, depth: 0.85 },
  organ: { pan: 0, depth: 0.8 },
  choir: { pan: 0, depth: 1 },
  // solo voice: centre front
  voice: { pan: 0, depth: 0.05 },
  // band
  drum_kit: { pan: 0, depth: 0.45 },
  bass_guitar: { pan: 0, depth: 0.3 },
  acoustic_guitar: { pan: -0.4, depth: 0.3 },
  electric_guitar: { pan: 0.45, depth: 0.3 },
  fm_ep: { pan: -0.3, depth: 0.3 },
  // synths
  pad_strings: { pan: 0, depth: 0.5 },
  lead_8bit: { pan: 0, depth: 0.1 },
  synth_brass: { pan: 0.25, depth: 0.4 },
  bass_synth: { pan: 0, depth: 0.2 },
  supersaw: { pan: 0, depth: 0 },
  synth_pluck: { pan: 0, depth: 0 },
  bass_808: { pan: 0, depth: 0 },
  wobble_bass: { pan: 0, depth: 0 },
  drum_machine: { pan: 0, depth: 0 },
  transition_fx: { pan: 0, depth: 0 },
  // Korean zithers
  gayageum: { pan: -0.35, depth: 0.2 },
  geomungo: { pan: 0.35, depth: 0.25 },
  janggu: { pan: 0, depth: 0.35 },
  // Japanese
  taiko: { pan: 0, depth: 0.6 },
  tsuzumi: { pan: 0.25, depth: 0.3 },
  japanese_perc: { pan: -0.2, depth: 0.35 },
  shakuhachi: { pan: 0.15, depth: 0.3 },
  koto: { pan: -0.3, depth: 0.2 },
  shamisen: { pan: 0.2, depth: 0.15 },
};

const WIDEST = 0.75;
/** Instruments that keep their seat however large the ensemble is. */
const STAY = new Set(["violin", "contrabass", "bass_guitar", "bass_synth", "timpani", "taiko", "janggu", "drum_kit"]);
/** How far the seats move apart, by the number of tracks on stage. */
const spread = (players: number) => 1 + 0.5 * Math.max(0, Math.min(1, (players - 4) / 6));

const ROWS: Record<string, number> = { front: 0, middle: 0.5, back: 1 };

interface TrackLike {
  instrument: string;
  pan?: number;
  row?: "front" | "middle" | "back" | number;
}

/** Resolved pan and depth per track. `styles` = each track's resolved style. */
export function resolveSeats(tracks: TrackLike[], styles: Style[], seating: "auto" | "none" = "auto"): Seat[] {
  // spread repeated instruments around their seat: ±0.15, ±0.3 … alternately
  const seen = new Map<string, number>();
  const wide = spread(styles.filter((s) => s === "model").length);
  return tracks.map((tr, i) => {
    const auto = seating === "auto" && styles[i] === "model";
    const seat = auto ? SEATS[tr.instrument as InstrumentName] : undefined;
    let pan = tr.pan ?? 0;
    if (tr.pan === undefined && seat) {
      const k = seen.get(tr.instrument) ?? 0;
      seen.set(tr.instrument, k + 1);
      const off = k === 0 ? 0 : (k % 2 ? 1 : -1) * 0.15 * Math.ceil(k / 2);
      pan = seat.pan + off;
      if (wide > 1 && !STAY.has(tr.instrument)) pan = Math.sign(pan) * Math.max(Math.abs(pan), Math.min(WIDEST, Math.abs(pan) * wide));
      pan = Math.max(-1, Math.min(1, pan));
    }
    const depth = tr.row !== undefined ? (typeof tr.row === "number" ? tr.row : ROWS[tr.row]) : seat ? seat.depth : 0;
    return { pan, depth: Math.max(0, Math.min(1, depth)) };
  });
}

/** What depth does to a track (see the header). depth 0 = no change. */
export function depthShape(depth: number, sr: number): { gain: number; send: number; delay: number; lp: number; panK: number } {
  const d = Math.max(0, Math.min(1, depth));
  // one-pole coefficient: corner 9 kHz at the back, rising (inversely with depth) to off at the front
  const fc = d > 0 ? 9000 / d : Infinity;
  const lp = Number.isFinite(fc) && fc < 0.45 * sr ? Math.exp((-2 * Math.PI * fc) / sr) : 0;
  return {
    gain: Math.pow(10, (-4 * d) / 20),
    send: 1 + 0.8 * d,
    delay: Math.round(0.015 * d * sr),
    lp,
    panK: 1 - 0.3 * d,
  };
}
