/**
 * Routing: where the lines of a diagram run.
 *
 * A link only names the elements it joins. The router finds each line a path
 * on the floor that follows the grid axes, stays clear of every element,
 * bends as little as it can, and avoids crossing or running along other
 * lines. Lines that must share a lane are then spread side by side.
 *
 * Paths are searched on a lattice of half tiles: a line runs through tile
 * centres or along the edges between tiles.
 */

import type { P } from '../geometry/route';

/** An element as the router sees it: a rectangle of floor, in grid units. */
export interface Body {
  id: string;
  at: P;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** A rectangle whose edges lines should not run along: a zone or a boundary. */
export interface Fence {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** A link to route. `root` is its single end; `leaves` are the other ends. */
export interface Wire {
  index: number;
  root: string;
  leaves: string[];
  /** single: root to its one leaf. split: root to every leaf. join: every leaf to root. */
  flow: 'single' | 'split' | 'join';
}

export type Routed =
  | { index: number; kind: 'line'; points: P[] }
  | { index: number; kind: 'tree'; flow: 'split' | 'join'; trunk: P[]; branches: P[][] };

export interface Routing {
  routes: Routed[];
  problems: string[];
  /** The ends of each line that found no way through: these need more room. */
  stuck: [string, string][];
}

const STEP = 0.5;
/** Lines keep at least this far from an element they do not belong to. */
const CLEAR = 0.2;
/** How far from an element's edge a line starts and ends. */
const PORT_GAP = 0.19;
/** The least straight run between an element and the first bend. */
const LEAD = 0.3;
/** How far apart lines that share a lane are spread. */
const LANE_GAP = 0.24;

const COST = {
  bend: 1.2,
  /** A bend right beside an element: there is little room for it. */
  tightBend: 0.5,
  cross: 1.5,
  /** Per step along a lane another line already uses. */
  shared: 0.5,
  /** Per step along a lane a sister branch uses: half price, the line is already there. */
  sister: 0.25,
  /** Per step close to an element. */
  near: 0.4,
  /** Per step through the place an element's label is written. */
  label: 0.3,
  /** Per step along the edge of a zone. */
  fence: 0.6,
  /** Per step outside the area the elements stand on. */
  outside: 0.15,
  /** Leaving or arriving on a side another line already uses. */
  busySide: 1.2,
};

// Sides and directions: 0 is +x, 1 is +y, 2 is -x, 3 is -y.
const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];
const opposite = (d: number) => (d + 2) % 4;

interface Port {
  side: number;
  /** Where the line touches the element. */
  at: P;
  /** The lattice point the line reaches first. */
  i: number;
  j: number;
}

class Heap {
  private keys: number[] = [];
  private vals: number[] = [];
  get size() {
    return this.keys.length;
  }
  push(key: number, val: number) {
    const k = this.keys;
    const v = this.vals;
    let n = k.length;
    k.push(key);
    v.push(val);
    while (n > 0) {
      const up = (n - 1) >> 1;
      if (k[up] <= k[n]) break;
      [k[up], k[n]] = [k[n], k[up]];
      [v[up], v[n]] = [v[n], v[up]];
      n = up;
    }
  }
  pop(): [number, number] {
    const k = this.keys;
    const v = this.vals;
    const top: [number, number] = [k[0], v[0]];
    const lastK = k.pop() as number;
    const lastV = v.pop() as number;
    if (k.length > 0) {
      k[0] = lastK;
      v[0] = lastV;
      let n = 0;
      for (;;) {
        const l = 2 * n + 1;
        const r = l + 1;
        let m = n;
        if (l < k.length && k[l] < k[m]) m = l;
        if (r < k.length && k[r] < k[m]) m = r;
        if (m === n) break;
        [k[m], k[n]] = [k[n], k[m]];
        [v[m], v[n]] = [v[n], v[m]];
        n = m;
      }
    }
    return top;
  }
}

interface Found {
  cost: number;
  /** Lattice points from the first port to the last, as indices. */
  cells: [number, number][];
  from: Port;
  to: Port;
}

export function routeScene(bodies: Body[], wires: Wire[], fences: Fence[]): Routing {
  const problems: string[] = [];
  const stuck: [string, string][] = [];
  if (bodies.length === 0) return { routes: [], problems, stuck };
  const byId = new Map(bodies.map((b) => [b.id, b]));

  // The lattice covers the elements and one tile around them.
  const minX = Math.min(...bodies.map((b) => b.at[0])) - 1;
  const minY = Math.min(...bodies.map((b) => b.at[1])) - 1;
  const maxX = Math.max(...bodies.map((b) => b.at[0])) + 1;
  const maxY = Math.max(...bodies.map((b) => b.at[1])) + 1;
  const nx = Math.round((maxX - minX) / STEP) + 1;
  const ny = Math.round((maxY - minY) / STEP) + 1;
  const gx = (i: number) => minX + i * STEP;
  const gy = (j: number) => minY + j * STEP;
  const ix = (x: number) => Math.round((x - minX) / STEP);
  const iy = (y: number) => Math.round((y - minY) / STEP);
  const cell = (i: number, j: number) => j * nx + i;
  const inside = (i: number, j: number) => i >= 0 && j >= 0 && i < nx && j < ny;

  const within = (
    b: { x0: number; y0: number; x1: number; y1: number },
    x: number,
    y: number,
    by: number,
  ) => x > b.x0 - by + 1e-9 && x < b.x1 + by - 1e-9 && y > b.y0 - by + 1e-9 && y < b.y1 + by - 1e-9;

  const blocked = new Uint8Array(nx * ny);
  const ground = new Float32Array(nx * ny);
  /** Extra cost of running along x (0) or along y (1) through a point: zone edges. */
  const lane = [new Float32Array(nx * ny), new Float32Array(nx * ny)];
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = gx(i);
      const y = gy(j);
      const c = cell(i, j);
      for (const b of bodies) {
        if (within(b, x, y, CLEAR)) blocked[c] = 1;
        else if (within(b, x, y, 0.5)) ground[c] += COST.near;
        // The label is written below the front corner, which on the floor is
        // the tile corner towards +x and +y.
        const fx = x - b.at[0];
        const fy = y - b.at[1];
        if (fx > 0.25 && fy > 0.25 && fx < 1.25 && fy < 1.25) ground[c] += COST.label;
      }
      if (x < minX + 0.75 || x > maxX - 0.75 || y < minY + 0.75 || y > maxY - 0.75) {
        ground[c] += COST.outside;
      }
      for (const f of fences) {
        const alongX = x > f.x0 - 0.1 && x < f.x1 + 0.1;
        const alongY = y > f.y0 - 0.1 && y < f.y1 + 0.1;
        if (alongX && (Math.abs(y - f.y0) < 0.15 || Math.abs(y - f.y1) < 0.15))
          lane[0][c] += COST.fence;
        if (alongY && (Math.abs(x - f.x0) < 0.15 || Math.abs(x - f.x1) < 0.15))
          lane[1][c] += COST.fence;
      }
    }
  }

  /** Where a line can leave or reach each side of an element. */
  const portsOf = (b: Body): Port[] => {
    const ports: Port[] = [];
    for (let side = 0; side < 4; side++) {
      const reach =
        side === 0
          ? b.x1 - b.at[0]
          : side === 1
            ? b.y1 - b.at[1]
            : side === 2
              ? b.at[0] - b.x0
              : b.at[1] - b.y0;
      const d = reach + PORT_GAP;
      const steps = Math.ceil((d + LEAD) / STEP - 1e-9);
      const i = ix(b.at[0]) + DX[side] * steps;
      const j = iy(b.at[1]) + DY[side] * steps;
      if (!inside(i, j) || blocked[cell(i, j)]) continue;
      // Nothing else may stand between the element and that point.
      let free = true;
      for (let k = 1; k < steps; k++) {
        const x = b.at[0] + DX[side] * k * STEP;
        const y = b.at[1] + DY[side] * k * STEP;
        if (bodies.some((o) => o !== b && within(o, x, y, CLEAR))) free = false;
      }
      if (!free) continue;
      ports.push({ side, at: [b.at[0] + DX[side] * d, b.at[1] + DY[side] * d], i, j });
    }
    return ports;
  };
  const ports = new Map(bodies.map((b) => [b.id, portsOf(b)]));
  const portDistance = (b: Body, side: number) =>
    (side === 0
      ? b.x1 - b.at[0]
      : side === 1
        ? b.y1 - b.at[1]
        : side === 2
          ? b.at[0] - b.x0
          : b.at[1] - b.y0) + PORT_GAP;

  // What earlier lines use. An edge joins a lattice point to the next one
  // along x (orientation 0) or along y (orientation 1).
  const edgeUse = new Map<number, number[]>();
  const pointUse = [new Map<number, number[]>(), new Map<number, number[]>()];
  const sideUse = new Map<string, number[]>();
  const edgeKey = (i: number, j: number, d: number) => {
    // The edge from (i, j) in direction d, named by its lower end.
    const li = d === 2 ? i - 1 : i;
    const lj = d === 3 ? j - 1 : j;
    return (cell(li, lj) << 1) | (d % 2);
  };
  const add = <K>(map: Map<K, number[]>, key: K, wire: number) => {
    const list = map.get(key);
    if (!list) map.set(key, [wire]);
    else if (!list.includes(wire)) list.push(wire);
  };
  const claim = (found: Found, wire: number, root: Body, leaf: Body) => {
    const { cells } = found;
    for (let k = 0; k < cells.length; k++) {
      const [i, j] = cells[k];
      if (k > 0) {
        const [pi, pj] = cells[k - 1];
        const d = i > pi ? 0 : i < pi ? 2 : j > pj ? 1 : 3;
        add(edgeUse, edgeKey(pi, pj, d), wire);
        add(pointUse[d % 2], cell(pi, pj), wire);
        add(pointUse[d % 2], cell(i, j), wire);
      }
    }
    // The stubs between the elements and the lattice count too.
    const first = cells[0];
    const last = cells[cells.length - 1];
    add(pointUse[found.from.side % 2], cell(first[0], first[1]), wire);
    add(pointUse[found.to.side % 2], cell(last[0], last[1]), wire);
    add(sideUse, `${root.id}:${found.from.side}`, wire);
    add(sideUse, `${leaf.id}:${found.to.side}`, wire);
  };

  /**
   * The cheapest path from one element to another. `sides` limits where it
   * may leave the first element.
   */
  const search = (from: Body, to: Body, wire: number, sides?: number[]): Found | null => {
    const starts = (ports.get(from.id) ?? []).filter((p) => !sides || sides.includes(p.side));
    const ends = ports.get(to.id) ?? [];
    if (starts.length === 0 || ends.length === 0) return null;

    const tight = new Uint8Array(nx * ny);
    for (const p of [...starts, ...ends]) tight[cell(p.i, p.j)] = 1;

    const dist = new Float64Array(nx * ny * 4).fill(Infinity);
    const prev = new Int32Array(nx * ny * 4).fill(-1);
    const heap = new Heap();
    const busy = (b: Body, side: number) =>
      (sideUse.get(`${b.id}:${side}`) ?? []).some((w) => w !== wire) ? COST.busySide : 0;

    for (const p of starts) {
      const s = cell(p.i, p.j) * 4 + p.side;
      const d0 =
        Math.hypot(gx(p.i) - p.at[0], gy(p.j) - p.at[1]) +
        busy(from, p.side) +
        ground[cell(p.i, p.j)];
      if (d0 < dist[s]) {
        dist[s] = d0;
        heap.push(d0, s);
      }
    }

    while (heap.size > 0) {
      const [d, s] = heap.pop();
      if (d > dist[s] + 1e-12) continue;
      const dir = s & 3;
      const c = s >> 2;
      const i = c % nx;
      const j = (c - i) / nx;
      for (let nd = 0; nd < 4; nd++) {
        if (nd === opposite(dir)) continue;
        const ni = i + DX[nd];
        const nj = j + DY[nd];
        if (!inside(ni, nj)) continue;
        const nc = cell(ni, nj);
        if (blocked[nc]) continue;
        let step = STEP + ground[nc] + lane[nd % 2][nc];
        if (nd !== dir) step += COST.bend + (tight[c] ? COST.tightBend : 0);
        const users = edgeUse.get(edgeKey(i, j, nd));
        if (users) {
          if (users.includes(wire)) step += COST.sister - STEP;
          if (users.some((w) => w !== wire)) step += COST.shared;
        }
        const crossing = pointUse[1 - (nd % 2)].get(nc);
        if (crossing && crossing.some((w) => w !== wire)) step += COST.cross;
        const ns = nc * 4 + nd;
        if (d + step < dist[ns] - 1e-12) {
          dist[ns] = d + step;
          prev[ns] = s;
          heap.push(d + step, ns);
        }
      }
    }

    let best = Infinity;
    let bestState = -1;
    let bestPort: Port | null = null;
    for (const p of ends) {
      const c = cell(p.i, p.j);
      for (let dir = 0; dir < 4; dir++) {
        // A line reaches a side by moving against it.
        if (dir === p.side) continue;
        let total = dist[c * 4 + dir];
        if (!Number.isFinite(total)) continue;
        if (dir !== opposite(p.side)) total += COST.bend + COST.tightBend;
        total += Math.hypot(gx(p.i) - p.at[0], gy(p.j) - p.at[1]) + busy(to, p.side);
        if (total < best - 1e-9) {
          best = total;
          bestState = c * 4 + dir;
          bestPort = p;
        }
      }
    }
    if (!bestPort) return null;

    const cells: [number, number][] = [];
    let s = bestState;
    while (s >= 0) {
      const c = s >> 2;
      const i = c % nx;
      cells.push([i, (c - i) / nx]);
      s = prev[s];
    }
    cells.reverse();
    const first = cells[0];
    const start = starts.find((p) => p.i === first[0] && p.j === first[1]) as Port;
    return { cost: best, cells, from: start, to: bestPort };
  };

  /** A straight line between two elements in the same row, when nothing stands between. */
  const straight = (from: Body, to: Body): P[] | null => {
    const dx = to.at[0] - from.at[0];
    const dy = to.at[1] - from.at[1];
    if (dx !== 0 && dy !== 0) return null;
    const side = dx > 0 ? 0 : dx < 0 ? 2 : dy > 0 ? 1 : 3;
    const a: P = [
      from.at[0] + DX[side] * portDistance(from, side),
      from.at[1] + DY[side] * portDistance(from, side),
    ];
    const back = opposite(side);
    const b: P = [
      to.at[0] + DX[back] * portDistance(to, back),
      to.at[1] + DY[back] * portDistance(to, back),
    ];
    const length = (b[0] - a[0]) * DX[side] + (b[1] - a[1]) * DY[side];
    if (length < 0.3) return null;
    for (const o of bodies) {
      if (o === from || o === to) continue;
      const lo: P = [Math.min(a[0], b[0]), Math.min(a[1], b[1])];
      const hi: P = [Math.max(a[0], b[0]), Math.max(a[1], b[1])];
      if (
        hi[0] > o.x0 - CLEAR &&
        lo[0] < o.x1 + CLEAR &&
        hi[1] > o.y0 - CLEAR &&
        lo[1] < o.y1 + CLEAR
      ) {
        return null;
      }
    }
    return [a, b];
  };

  const claimStraight = (line: P[], wire: number, from: Body, to: Body) => {
    const [a, b] = line;
    const side = b[0] > a[0] ? 0 : b[0] < a[0] ? 2 : b[1] > a[1] ? 1 : 3;
    const i0 = Math.ceil((Math.min(a[0], b[0]) - minX) / STEP - 1e-9);
    const i1 = Math.floor((Math.max(a[0], b[0]) - minX) / STEP + 1e-9);
    const j0 = Math.ceil((Math.min(a[1], b[1]) - minY) / STEP - 1e-9);
    const j1 = Math.floor((Math.max(a[1], b[1]) - minY) / STEP + 1e-9);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        add(pointUse[side % 2], cell(i, j), wire);
        const ni = i + (side % 2 === 0 ? 1 : 0);
        const nj = j + (side % 2 === 1 ? 1 : 0);
        if (ni <= i1 && nj <= j1) add(edgeUse, edgeKey(i, j, side % 2), wire);
      }
    }
    add(sideUse, `${from.id}:${side}`, wire);
    add(sideUse, `${to.id}:${opposite(side)}`, wire);
  };

  const toPoints = (found: Found): P[] => [
    found.from.at,
    ...found.cells.map(([i, j]): P => [gx(i), gy(j)]),
    found.to.at,
  ];

  const routes: Routed[] = [];
  const done = new Set<number>();
  const usable = wires.filter((w) => byId.has(w.root) && w.leaves.every((l) => byId.has(l)));
  const span = (w: Wire) => {
    const r = byId.get(w.root) as Body;
    return Math.max(
      ...w.leaves.map((l) => {
        const b = byId.get(l) as Body;
        return Math.abs(b.at[0] - r.at[0]) + Math.abs(b.at[1] - r.at[1]);
      }),
    );
  };
  const unroutable = (w: Wire, leaf: string) => {
    stuck.push([w.root, leaf]);
    problems.push(
      `No room for a line between "${w.root}" and "${leaf}". Move them further apart, or free a side of one of them.`,
    );
  };

  // Straight lines first: they have no choice to make, and the others can
  // then keep out of their way.
  for (const w of usable) {
    if (w.flow !== 'single') continue;
    const from = byId.get(w.root) as Body;
    const to = byId.get(w.leaves[0]) as Body;
    const line = straight(from, to);
    if (line) {
      claimStraight(line, w.index, from, to);
      routes.push({ index: w.index, kind: 'line', points: line });
      done.add(w.index);
    }
  }

  const rest = usable
    .filter((w) => !done.has(w.index))
    .sort((a, b) => span(a) - span(b) || a.index - b.index);
  for (const w of rest) {
    const root = byId.get(w.root) as Body;

    if (w.flow === 'single') {
      const leaf = byId.get(w.leaves[0]) as Body;
      const found = search(root, leaf, w.index);
      if (!found) {
        unroutable(w, leaf.id);
        continue;
      }
      claim(found, w.index, root, leaf);
      routes.push({ index: w.index, kind: 'line', points: tidy(toPoints(found)) });
      continue;
    }

    // A tree leaves its root on one side. Try each side and keep the cheapest.
    const leaves = [...w.leaves]
      .map((id) => byId.get(id) as Body)
      .sort(
        (a, b) =>
          Math.abs(a.at[0] - root.at[0]) +
          Math.abs(a.at[1] - root.at[1]) -
          (Math.abs(b.at[0] - root.at[0]) + Math.abs(b.at[1] - root.at[1])),
      );
    const snapshot = () => ({
      edge: new Map([...edgeUse].map(([k, v]) => [k, [...v]])),
      point: pointUse.map((m) => new Map([...m].map(([k, v]) => [k, [...v]]))),
      side: new Map([...sideUse].map(([k, v]) => [k, [...v]])),
    });
    const restore = (s: ReturnType<typeof snapshot>) => {
      edgeUse.clear();
      s.edge.forEach((v, k) => edgeUse.set(k, v));
      pointUse.forEach((m, o) => {
        m.clear();
        s.point[o].forEach((v, k) => m.set(k, v));
      });
      sideUse.clear();
      s.side.forEach((v, k) => sideUse.set(k, v));
    };

    const before = snapshot();
    let bestTree: { cost: number; arms: Found[]; state: ReturnType<typeof snapshot> } | null = null;
    for (let side = 0; side < 4; side++) {
      restore(before);
      const arms: Found[] = [];
      let cost = 0;
      for (const leaf of leaves) {
        const found = search(root, leaf, w.index, [side]);
        if (!found) break;
        claim(found, w.index, root, leaf);
        arms.push(found);
        cost += found.cost;
      }
      if (arms.length === leaves.length && (!bestTree || cost < bestTree.cost - 1e-9)) {
        bestTree = { cost, arms, state: snapshot() };
      }
    }

    // When one side serves the leaves badly, separate lines are clearer.
    restore(before);
    let apart = 0;
    const separate: Found[] = [];
    for (const leaf of leaves) {
      const found = search(root, leaf, w.index);
      if (!found) break;
      separate.push(found);
      apart += found.cost;
    }
    restore(before);

    if (bestTree && (separate.length < leaves.length || bestTree.cost <= apart + 3)) {
      restore(bestTree.state);
      const arms = bestTree.arms.map(toPoints);
      routes.push({ index: w.index, kind: 'tree', flow: w.flow, ...asTree(arms) });
      continue;
    }
    if (separate.length < leaves.length) {
      unroutable(w, leaves[separate.length].id);
      continue;
    }
    separate.forEach((found, k) => {
      claim(found, w.index, root, leaves[k]);
      const points = tidy(toPoints(found));
      routes.push({
        index: w.index,
        kind: 'line',
        points: w.flow === 'join' ? [...points].reverse() : points,
      });
    });
  }

  spread(routes);
  routes.sort((a, b) => a.index - b.index);
  return { routes, problems, stuck };
}

const same = (a: P, b: P) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
const collinear = (a: P, b: P, c: P) =>
  Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < 1e-9;

/** Drop the waypoints a line passes straight through, except the ones in `keep`. */
function tidy(points: P[], keep: P[] = []): P[] {
  const out: P[] = [];
  for (const p of points) {
    if (out.length === 0 || !same(out[out.length - 1], p)) out.push(p);
  }
  for (let k = out.length - 2; k >= 1; k--) {
    if (collinear(out[k - 1], out[k], out[k + 1]) && !keep.some((q) => same(q, out[k]))) {
      out.splice(k, 1);
    }
  }
  return out;
}

/**
 * Several paths from one root, as a trunk and its branches. Branches list the
 * point where they part from another branch, so the part they share is drawn
 * once.
 */
function asTree(arms: P[][]): { trunk: P[]; branches: P[][] } {
  const shared = (a: P[], b: P[]) => {
    let n = 0;
    while (n < a.length && n < b.length && same(a[n], b[n])) n++;
    return n;
  };
  const keep: P[] = [];
  let common = arms[0].length - 1;
  for (let i = 0; i < arms.length; i++) {
    for (let j = i + 1; j < arms.length; j++) {
      const n = shared(arms[i], arms[j]);
      keep.push(arms[i][n - 1]);
      common = Math.min(common, n);
    }
  }
  common = Math.max(2, common);
  const fork = arms[0][common - 1];
  const trunk = tidy(arms[0].slice(0, common), [fork]);
  const branches = arms.map((arm) => {
    const whole = tidy(arm, keep);
    const at = whole.findIndex((p) => same(p, fork));
    return whole.slice(at + 1);
  });
  return { trunk, branches };
}

interface Run {
  route: number;
  /** Index of the run's first point in its line. Trees have no index: they stay put. */
  seg: number;
  /** 0 when the run lies along x, 1 along y. */
  orient: number;
  fixed: number;
  lo: number;
  hi: number;
  /** Which way the line turns away from the run at its ends, across the lane. */
  lean: number;
  tree: boolean;
}

/**
 * Lines that ended up in the same lane are moved apart, side by side. A tree
 * keeps its place and single lines move around it.
 */
function spread(routes: Routed[]) {
  const runs: Run[] = [];
  const runsOf = (points: P[], route: number, tree: boolean) => {
    for (let k = 0; k + 1 < points.length; k++) {
      const a = points[k];
      const b = points[k + 1];
      const orient = Math.abs(a[1] - b[1]) < 1e-6 ? 0 : 1;
      const along = orient === 0 ? 0 : 1;
      const across = 1 - along;
      const before = points[k - 1];
      const after = points[k + 2];
      const lean =
        (before ? Math.sign(before[across] - a[across]) : 0) +
        (after ? Math.sign(after[across] - b[across]) : 0);
      runs.push({
        route,
        seg: k,
        orient,
        fixed: a[across],
        lo: Math.min(a[along], b[along]),
        hi: Math.max(a[along], b[along]),
        lean,
        tree,
      });
    }
  };
  routes.forEach((r, n) => {
    if (r.kind === 'line') runsOf(r.points, n, false);
    else r.branches.forEach((b) => runsOf([...r.trunk, ...b], n, true));
  });

  // Group the runs that lie on top of one another.
  const group = runs.map((_, k) => k);
  const find = (k: number): number => (group[k] === k ? k : (group[k] = find(group[k])));
  for (let a = 0; a < runs.length; a++) {
    for (let b = a + 1; b < runs.length; b++) {
      const p = runs[a];
      const q = runs[b];
      if (p.route === q.route || p.orient !== q.orient) continue;
      if (Math.abs(p.fixed - q.fixed) > 1e-6) continue;
      if (Math.min(p.hi, q.hi) - Math.max(p.lo, q.lo) < 0.05) continue;
      group[find(a)] = find(b);
    }
  }
  const groups = new Map<number, number[]>();
  runs.forEach((_, k) => {
    const g = find(k);
    groups.set(g, [...(groups.get(g) ?? []), k]);
  });

  const moves: { route: number; seg: number; by: number }[] = [];
  for (const members of groups.values()) {
    // One slot for each line; a tree takes one slot however many of its runs are here.
    const slots = new Map<number, Run>();
    for (const k of members) if (!slots.has(runs[k].route)) slots.set(runs[k].route, runs[k]);
    if (slots.size < 2) continue;
    const order = [...slots.values()].sort((a, b) => a.lean - b.lean || a.route - b.route);
    const anchor = order.findIndex((r) => r.tree);
    const middle = anchor >= 0 ? anchor : (order.length - 1) / 2;
    order.forEach((slot, rank) => {
      if (slot.tree) return;
      for (const k of members) {
        if (runs[k].route === slot.route) {
          moves.push({ route: slot.route, seg: runs[k].seg, by: (rank - middle) * LANE_GAP });
        }
      }
    });
  }

  for (const move of moves) {
    const r = routes[move.route];
    if (r.kind !== 'line') continue;
    const a = r.points[move.seg];
    const b = r.points[move.seg + 1];
    const across = Math.abs(a[1] - b[1]) < 1e-6 ? 1 : 0;
    const shifted = (p: P): P => (across === 0 ? [p[0] + move.by, p[1]] : [p[0], p[1] + move.by]);
    r.points[move.seg] = shifted(a);
    r.points[move.seg + 1] = shifted(b);
  }
}
