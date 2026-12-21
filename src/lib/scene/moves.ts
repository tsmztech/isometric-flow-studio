/**
 * Moving elements from tile to tile. One beat may move several elements at
 * once, so two may swap places: what matters is where everything stands when
 * the beat is over.
 */

export type Tile = [number, number];

/** Whether a value read from a file is a place on the grid: two numbers. */
export const isTile = (v: unknown): v is Tile =>
  Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && Number.isFinite(n));

export interface Refusal {
  id: string;
  why: 'not an element' | 'not a whole tile' | 'taken';
  /** For a taken tile: who stands there, and where. */
  by?: string;
  to?: Tile;
}

/**
 * Where everything stands after the moves of one beat. A move that cannot be
 * made is left out and listed in `refused`.
 */
export function applyMoves(
  stands: ReadonlyMap<string, Tile>,
  moves: Record<string, unknown>,
): { stands: Map<string, Tile>; moved: boolean; refused: Refusal[] } {
  const refused: Refusal[] = [];
  const wanted = new Map<string, Tile>();
  for (const [id, to] of Object.entries(moves)) {
    if (!stands.has(id)) {
      refused.push({ id, why: 'not an element' });
    } else if (!Array.isArray(to) || !Number.isInteger(to[0]) || !Number.isInteger(to[1])) {
      refused.push({ id, why: 'not a whole tile' });
    } else {
      wanted.set(id, [to[0], to[1]]);
    }
  }
  const same = (a: Tile, b: Tile) => a[0] === b[0] && a[1] === b[1];
  const next = new Map(stands);
  for (const [id, to] of wanted) next.set(id, to);
  // A move onto a tile that is still taken is undone. Undoing one can leave
  // another without its tile, so look again until nothing changes.
  for (let again = true; again;) {
    again = false;
    for (const [id, to] of wanted) {
      const there = [...next].find(([other, at]) => other !== id && same(at, to));
      if (!there) continue;
      refused.push({ id, why: 'taken', by: there[0], to });
      next.set(id, stands.get(id) as Tile);
      wanted.delete(id);
      again = true;
    }
  }
  const moved = [...wanted].some(([id, to]) => !same(to, stands.get(id) as Tile));
  return { stands: next, moved, refused };
}
