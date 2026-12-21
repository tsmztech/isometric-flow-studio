/**
 * Draw order: what is painted in front of what.
 *
 * Sorting by tile position alone is right while every element fits on its own
 * tile. An element that covers more floor (a cloud, anything wider
 * than a tile) can stand in front of one neighbour and behind another whose
 * tile is no further away. So the order is worked out pair by pair from the
 * floor each element covers.
 */

export interface Slab {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const EPS = 1e-6;

/** -1 when `a` must be drawn before `b`, 1 for the reverse, 0 when it does not matter. */
function order(a: Slab, b: Slab): number {
  const aBehindX = a.x1 <= b.x0 + EPS;
  const bBehindX = b.x1 <= a.x0 + EPS;
  const aBehindY = a.y1 <= b.y0 + EPS;
  const bBehindY = b.y1 <= a.y0 + EPS;
  // Behind on one axis and in front on the other: the two are side by side
  // on screen and never cover each other.
  if ((aBehindX && !bBehindY) || (aBehindY && !bBehindX)) return -1;
  if ((bBehindX && !aBehindY) || (bBehindY && !aBehindX)) return 1;
  return 0;
}

/**
 * A draw-order key for each slab: 0 is drawn first. Slabs that do not
 * constrain each other fall back to the distance of their centres.
 */
export function drawOrder(slabs: Slab[]): number[] {
  const n = slabs.length;
  const centre = slabs.map((s) => (s.x0 + s.x1 + s.y0 + s.y1) / 2);
  const after: number[][] = slabs.map(() => []);
  const waiting = new Array<number>(n).fill(0);
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      const o = order(slabs[a], slabs[b]);
      if (o < 0) {
        after[a].push(b);
        waiting[b]++;
      } else if (o > 0) {
        after[b].push(a);
        waiting[a]++;
      }
    }
  }
  const rank = new Array<number>(n).fill(-1);
  const left = new Set(slabs.map((_, k) => k));
  for (let next = 0; next < n; next++) {
    // Of the slabs with nothing left behind them, take the furthest back.
    let free = [...left].filter((k) => waiting[k] === 0);
    // A cycle cannot be drawn correctly by sorting alone: break it at the furthest slab.
    if (free.length === 0) free = [...left];
    const pick = free.reduce((m, k) => (centre[k] < centre[m] - EPS ? k : m), free[0]);
    rank[pick] = next;
    left.delete(pick);
    for (const k of after[pick]) waiting[k]--;
  }
  return rank;
}
