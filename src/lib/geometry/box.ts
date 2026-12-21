/** Rectangles on screen, used to keep text and badges from covering one another. */

import type { Pt } from '../projection';
import { textWidth } from '../text';

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export const grow = (b: Box, by: number): Box => ({
  x0: b.x0 - by,
  y0: b.y0 - by,
  x1: b.x1 + by,
  y1: b.y1 + by,
});

export const shift = (b: Box, dx: number, dy: number): Box => ({
  x0: b.x0 + dx,
  y0: b.y0 + dy,
  x1: b.x1 + dx,
  y1: b.y1 + dy,
});

export const around = (c: Pt, halfW: number, halfH: number): Box => ({
  x0: c.x - halfW,
  y0: c.y - halfH,
  x1: c.x + halfW,
  y1: c.y + halfH,
});

/** Area two boxes share, or 0. */
export function overlap(a: Box, b: Box): number {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return w > 0 && h > 0 ? w * h : 0;
}

export function union(boxes: Box[]): Box {
  return boxes.reduce(
    (u, b) => ({
      x0: Math.min(u.x0, b.x0),
      y0: Math.min(u.y0, b.y0),
      x1: Math.max(u.x1, b.x1),
      y1: Math.max(u.y1, b.y1),
    }),
    { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity },
  );
}

/** The box a block of text covers. `top` is the top of its first line. */
export function textBox(
  lines: string[],
  x: number,
  top: number,
  anchor: 'start' | 'middle' | 'end',
  font: number,
  leading = 1.2,
  letterSpacing = 0,
): Box {
  const w = lines.reduce((m, l) => Math.max(m, textWidth(l, font, letterSpacing)), 0);
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  const h = font * (1 + (lines.length - 1) * leading);
  return { x0, y0: top, x1: x0 + w, y1: top + h };
}

/** The convex hull of some points, in order around it. */
export function hull(points: Pt[]): Pt[] {
  const pts = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (pts.length < 3) return pts;
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = (list: Pt[]) => {
    const out: Pt[] = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(pts), ...half(pts.reverse())];
}

/** True when a convex shape and a box share some area. */
export function hullMeetsBox(shape: Pt[], b: Box): boolean {
  if (shape.length < 3) return false;
  const corners: Pt[] = [
    { x: b.x0, y: b.y0 },
    { x: b.x1, y: b.y0 },
    { x: b.x1, y: b.y1 },
    { x: b.x0, y: b.y1 },
  ];
  const xs = shape.map((p) => p.x);
  const ys = shape.map((p) => p.y);
  if (Math.max(...xs) <= b.x0 || Math.min(...xs) >= b.x1) return false;
  if (Math.max(...ys) <= b.y0 || Math.min(...ys) >= b.y1) return false;
  // Separating axis: one of the shape's own edges keeps the whole box outside.
  for (let i = 0; i < shape.length; i++) {
    const a = shape[i];
    const c = shape[(i + 1) % shape.length];
    const nx = c.y - a.y;
    const ny = -(c.x - a.x);
    const side = (p: Pt) => (p.x - a.x) * nx + (p.y - a.y) * ny;
    const inner = shape.reduce((m, p) => (Math.abs(side(p)) > Math.abs(m) ? side(p) : m), 0);
    if (corners.every((p) => side(p) * inner <= 1e-9)) return false;
  }
  return true;
}

/** True when a line of the given half width crosses a box. */
export function segmentMeetsBox(a: Pt, c: Pt, halfWidth: number, b: Box): boolean {
  const g = grow(b, halfWidth);
  // Liang-Barsky clip of the segment against the grown box.
  let t0 = 0;
  let t1 = 1;
  const dx = c.x - a.x;
  const dy = c.y - a.y;
  const clip = (p: number, q: number) => {
    if (Math.abs(p) < 1e-12) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };
  return (
    clip(-dx, a.x - g.x0) && clip(dx, g.x1 - a.x) && clip(-dy, a.y - g.y0) && clip(dy, g.y1 - a.y)
  );
}

/** True when two convex shapes share some area. Touching does not count. */
export function convexMeet(a: Pt[], b: Pt[]): boolean {
  const apart = (p: Pt[], q: Pt[]) => {
    for (let i = 0; i < p.length; i++) {
      const s = p[i];
      const e = p[(i + 1) % p.length];
      const nx = e.y - s.y;
      const ny = -(e.x - s.x);
      if (Math.hypot(nx, ny) < 1e-9) continue;
      const side = (pt: Pt) => (pt.x - s.x) * nx + (pt.y - s.y) * ny;
      const inner = p.reduce((m, pt) => (Math.abs(side(pt)) > Math.abs(m) ? side(pt) : m), 0);
      // Every point of q lies on the far side of this edge: the edge separates them.
      if (q.every((pt) => side(pt) * inner <= 1e-6)) return true;
    }
    return false;
  };
  return a.length >= 3 && b.length >= 3 && !apart(a, b) && !apart(b, a);
}
