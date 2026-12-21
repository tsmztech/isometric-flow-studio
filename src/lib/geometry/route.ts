/**
 * Routes: lines on the floor, in grid units. A route is a list of points; the
 * helpers here round its bends, measure it, cut pieces out of it and turn a
 * piece into a ribbon. Connectors and branches are built from these.
 */

import type { GridPoint } from '../projection';

export type P = readonly [number, number];

/** The waypoints with each bend rounded off. */
export function centreline(points: readonly GridPoint[], bend: number): P[] {
  const out: P[] = [[points[0][0], points[0][1]]];
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i - 1];
    const [cx, cy] = points[i];
    const [nx, ny] = points[i + 1];
    const inLen = Math.hypot(cx - px, cy - py);
    const outLen = Math.hypot(nx - cx, ny - cy);
    if (inLen < 1e-9 || outLen < 1e-9) continue;
    const r = Math.min(bend, inLen / 2, outLen / 2);
    const a: P = [cx - ((cx - px) / inLen) * r, cy - ((cy - py) / inLen) * r];
    const b: P = [cx + ((nx - cx) / outLen) * r, cy + ((ny - cy) / outLen) * r];
    const steps = 10;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      out.push([
        (1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * cx + t * t * b[0],
        (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * cy + t * t * b[1],
      ]);
    }
  }
  const last = points[points.length - 1];
  out.push([last[0], last[1]]);
  return out;
}

const gap = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export function lengthOf(line: readonly P[]): number {
  let total = 0;
  for (let i = 1; i < line.length; i++) total += gap(line[i - 1], line[i]);
  return total;
}

/** The point a given distance along the line, and the direction the line runs there. */
export function along(line: readonly P[], distance: number): { at: P; dir: P } {
  let left = Math.max(0, distance);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const len = gap(a, b);
    if (len < 1e-9) continue;
    if (left <= len || i === line.length - 1) {
      const t = Math.min(1, left / len);
      return {
        at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
        dir: [(b[0] - a[0]) / len, (b[1] - a[1]) / len],
      };
    }
    left -= len;
  }
  return { at: line[0], dir: [1, 0] };
}

/** The part of the line between two distances from its start. */
export function slice(line: readonly P[], from: number, to: number): P[] {
  const total = lengthOf(line);
  const start = Math.max(0, Math.min(total, from));
  const end = Math.max(start, Math.min(total, to));
  const out: P[] = [along(line, start).at];
  let walked = 0;
  for (let i = 1; i < line.length; i++) {
    walked += gap(line[i - 1], line[i]);
    if (walked > start + 1e-9 && walked < end - 1e-9) out.push(line[i]);
  }
  out.push(along(line, end).at);
  return out;
}

/** A band of the given width around the line, as a closed outline. */
export function ribbon(line: readonly P[], width: number): P[] {
  const left: P[] = [];
  const right: P[] = [];
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(line.length - 1, i + 1)];
    const len = gap(a, b) || 1;
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    left.push([p[0] + (nx * width) / 2, p[1] + (ny * width) / 2]);
    right.push([p[0] - (nx * width) / 2, p[1] - (ny * width) / 2]);
  });
  return [...left, ...right.reverse()];
}

export interface DashOptions {
  dash: number;
  gap: number;
  /** Begin with a gap instead of a dash. */
  startGap?: boolean;
  /** End with a gap instead of a dash. */
  endGap?: boolean;
  /**
   * Keep only what lies between these two distances from the line's start.
   * The pattern is still fitted to the whole line, so the dashes stay where
   * they are while a line draws itself.
   */
  from?: number;
  to?: number;
}

/**
 * The line cut into dashes. The pattern is stretched a little so it fits the
 * line exactly: a line never ends on half a dash.
 */
export function dashes(line: readonly P[], opts: DashOptions): P[][] {
  const total = lengthOf(line);
  if (total < 1e-6) return [];
  const { dash, gap: space, startGap = false, endGap = false } = opts;
  const gapsMore = (startGap ? 1 : 0) + (endGap ? 1 : 0) - 1;
  // count dashes and count + gapsMore gaps fill the line.
  const count = Math.max(1, Math.round((total - gapsMore * space) / (dash + space)));
  const scale = total / (count * dash + Math.max(0, count + gapsMore) * space);
  const lo = opts.from ?? 0;
  const hi = opts.to ?? total;
  const out: P[][] = [];
  for (let i = 0; i < count; i++) {
    const start = (i * (dash + space) + (startGap ? space : 0)) * scale;
    const a = Math.max(start, lo);
    const b = Math.min(start + dash * scale, hi);
    if (b > a + 1e-6) out.push(slice(line, a, b));
  }
  return out;
}

/** The middle of the longest straight run between waypoints, and its direction. */
export function longestRun(points: readonly GridPoint[]): { at: P; dir: P } {
  let best = 1;
  let bestLen = -1;
  for (let i = 1; i < points.length; i++) {
    const len = gap(points[i - 1], points[i]);
    if (len > bestLen + 1e-9) {
      bestLen = len;
      best = i;
    }
  }
  const a = points[best - 1];
  const b = points[best];
  const len = bestLen || 1;
  return {
    at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    dir: [(b[0] - a[0]) / len, (b[1] - a[1]) / len],
  };
}

/** How far along a line the point nearest to `target` is. */
export function nearest(line: readonly P[], target: P): number {
  let best = 0;
  let bestGap = Infinity;
  let walked = 0;
  for (let k = 0; k + 1 < line.length; k++) {
    const a = line[k];
    const b = line[k + 1];
    const len = gap(a, b);
    if (len < 1e-9) continue;
    const t = Math.max(
      0,
      Math.min(
        1,
        ((target[0] - a[0]) * (b[0] - a[0]) + (target[1] - a[1]) * (b[1] - a[1])) / (len * len),
      ),
    );
    const away = Math.hypot(
      a[0] + (b[0] - a[0]) * t - target[0],
      a[1] + (b[1] - a[1]) * t - target[1],
    );
    if (away < bestGap - 1e-9) {
      bestGap = away;
      best = walked + len * t;
    }
    walked += len;
  }
  return best;
}

/**
 * The line with extra points across each stretch of `half` either side of the
 * given distances, so that a shape built on it can curve there.
 */
export function refine(line: readonly P[], at: readonly number[], half: number, steps = 14): P[] {
  if (at.length === 0) return [...line];
  const total = lengthOf(line);
  const stops = new Set<number>();
  for (const d of at) {
    for (let s = 0; s <= steps; s++) {
      const stop = d - half + (2 * half * s) / steps;
      if (stop > 1e-6 && stop < total - 1e-6) stops.add(stop);
    }
  }
  let walked = 0;
  const marks: { d: number; p: P }[] = line.map((p, i) => {
    if (i > 0) walked += gap(line[i - 1], p);
    return { d: walked, p };
  });
  for (const stop of stops) marks.push({ d: stop, p: along(line, stop).at });
  marks.sort((a, b) => a.d - b.d);
  return marks.filter((m, i) => i === 0 || m.d - marks[i - 1].d > 1e-7).map((m) => m.p);
}

/** Where two lines cross each other, as points. Lines that only touch or share a stretch do not count. */
export function crossings(one: readonly P[], other: readonly P[]): P[] {
  const out: P[] = [];
  for (let i = 0; i + 1 < one.length; i++) {
    const [ax, ay] = one[i];
    const rx = one[i + 1][0] - ax;
    const ry = one[i + 1][1] - ay;
    for (let j = 0; j + 1 < other.length; j++) {
      const [cx, cy] = other[j];
      const sx = other[j + 1][0] - cx;
      const sy = other[j + 1][1] - cy;
      const det = rx * sy - ry * sx;
      if (Math.abs(det) < 1e-9) continue;
      const t = ((cx - ax) * sy - (cy - ay) * sx) / det;
      const u = ((cx - ax) * ry - (cy - ay) * rx) / det;
      if (t < 0 || t >= 1 || u < 0 || u >= 1) continue;
      const p: P = [ax + rx * t, ay + ry * t];
      if (!out.some((q) => gap(p, q) < 1e-3)) out.push(p);
    }
  }
  return out;
}
