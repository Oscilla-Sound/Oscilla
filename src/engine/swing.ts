/**
 * Swing: a time warp of note positions. The beat line is cut into cells of two grid steps (`swing_beats`, default
 * 0.5 = eighth notes in x/4): an on-beat step and an off-beat step. Inside each cell the on-beat half is stretched to
 * `swing` of the cell and the off-beat half squeezed into the rest, so a note on the off-beat moves to the swing
 * position, a note ending there ends there too, and nothing crosses the next on-beat (cell boundaries stay put).
 * 0.5 = straight, 2/3 ≈ triplet swing, 0.75 = dotted (hard shuffle).
 */
export function swingWarp(swing: number | undefined, grid = 0.5): (beat: number) => number {
  if (swing === undefined || Math.abs(swing - 0.5) < 1e-9 || !(grid > 0)) return (b) => b;
  const cell = 2 * grid;
  return (b) => {
    const k = Math.floor(b / cell + 1e-9);
    const x = b - k * cell;
    const y = x <= grid ? x * 2 * swing : cell * swing + (x - grid) * 2 * (1 - swing);
    return k * cell + y;
  };
}
