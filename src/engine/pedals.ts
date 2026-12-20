import type { Score } from "../schema.js";

export const controllers = { sustain: 64, sostenuto: 66, soft: 67 } as const;
export type Pedal = keyof typeof controllers;
export type PianoControl = {
  soft: number;
  // Local sample offsets, starting at key-up. 1 = damper fully lifted.
  lifts: { at: number; depth: number }[];
};

export function pedalEvents(score: Score) {
  const events = (Object.keys(controllers) as Pedal[]).flatMap(kind =>
    (score.pedals?.[kind] ?? []).map(p => ({ ...p, kind })));
  return events.sort((a, b) => a.beat - b.beat);
}

// Build once for all hands. Sostenuto is an edge-triggered latch, not another sustain.
export function pianoTimeline(score: Score, sampleAt: (beat: number) => number, end: number, sr: number) {
  const sustain = [{ at: -1, depth: 0 }];
  const soft = [{ at: -1, depth: 0 }];
  const holds: { at: number; until: number }[] = [];
  for (const { beat, value, kind } of pedalEvents(score)) {
    const at = sampleAt(beat);
    if (at >= end) break;
    if (kind === "sostenuto") {
      const last = holds[holds.length - 1];
      if (last?.until === end) {
        if (value < 0.5) last.until = at;
      } else if (value >= 0.5) holds.push({ at, until: end });
    } else {
      (kind === "soft" ? soft : sustain).push({ at, depth: value });
    }
  }
  sustain.push({ at: end, depth: 0 });
  function index(points: { at: number }[], sample: number) {
    let lo = -1, hi = points.length;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >>> 1;
      if (points[mid].at <= sample) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  return (start: number, duration: number): PianoControl => {
    const up = start + duration;
    const hold = holds[index(holds, up - 1)];
    const release = hold && hold.at > start ? Math.max(up, hold.until) : up;
    const lifts = release > up ? [{ at: duration, depth: 1 }] : [];
    const i = index(sustain, release);
    lifts.push({ at: release - start, depth: sustain[i].depth });
    for (let j = i + 1; j < sustain.length; j++) {
      const p = sustain[j];
      if (p.depth === lifts[lifts.length - 1].depth) continue;
      // A fully damped string cannot be brought back by a much later press.
      if (lifts[lifts.length - 1].depth === 0 &&
          p.at - start - lifts[lifts.length - 1].at > 5 * sr) break;
      lifts.push({ at: p.at - start, depth: p.depth });
    }
    return { soft: soft[index(soft, start)].depth, lifts };
  };
}
