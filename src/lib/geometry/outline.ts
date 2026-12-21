/**
 * Footprint outlines: closed convex shapes on the floor, in grid units, centred
 * on the element origin. Each point carries its outward normal so walls can be
 * shaded and the viewer-facing part can be found.
 *
 * Points are ordered by decreasing normal angle, starting at the far-left side
 * and passing through the front corner. Every outline in the library keeps
 * this order.
 */

export interface OutlinePt {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

export function roundedRect(w: number, d: number, r: number, seg = 8): OutlinePt[] {
  const rr = Math.max(0, Math.min(r, w / 2, d / 2));
  const hx = w / 2 - rr;
  const hy = d / 2 - rr;
  const corners: [number, number, number][] = [
    [-hx, hy, 180],
    [hx, hy, 90],
    [hx, -hy, 0],
    [-hx, -hy, -90],
  ];
  const steps = rr === 0 ? 1 : seg;
  const pts: OutlinePt[] = [];
  for (const [cx, cy, start] of corners) {
    for (let i = 0; i <= steps; i++) {
      const th = ((start - (90 * i) / steps) * Math.PI) / 180;
      const nx = Math.cos(th);
      const ny = Math.sin(th);
      pts.push({ x: cx + rr * nx, y: cy + rr * ny, nx, ny });
    }
  }
  return pts;
}

export const circle = (r: number, seg = 12): OutlinePt[] => roundedRect(2 * r, 2 * r, r, seg);

/**
 * A regular polygon. `first` is the direction, in degrees, that its first face
 * looks; the default turns one face of a hexagon straight towards the viewer.
 * `r` rounds the corners.
 */
export function polygon(sides: number, radius: number, r = 0, first = 165, seg = 3): OutlinePt[] {
  const step = 360 / sides;
  const half = ((step / 2) * Math.PI) / 180;
  const rr = Math.max(0, Math.min(r, radius * Math.cos(half) * 0.9));
  const steps = rr === 0 ? 1 : seg;
  const centre = radius - rr / Math.cos(half);
  const pts: OutlinePt[] = [];
  for (let k = 0; k < sides; k++) {
    const face = first - k * step;
    const corner = ((face - step / 2) * Math.PI) / 180;
    const cx = centre * Math.cos(corner);
    const cy = centre * Math.sin(corner);
    for (let i = 0; i <= steps; i++) {
      const th = ((face - (step * i) / steps) * Math.PI) / 180;
      const nx = Math.cos(th);
      const ny = Math.sin(th);
      pts.push({ x: cx + rr * nx, y: cy + rr * ny, nx, ny });
    }
  }
  return pts;
}

/**
 * Any convex shape, from its corners in order round the shape. `r` rounds
 * every corner. A curve can be given as many corners close together.
 */
export function convex(corners: (readonly [number, number])[], r = 0, seg = 4): OutlinePt[] {
  const count = corners.length;
  const area = corners.reduce((sum, p, i) => {
    const q = corners[(i + 1) % count];
    return sum + p[0] * q[1] - q[0] * p[1];
  }, 0);
  // Walk the shape so that the direction its edge faces turns the same way as in every outline.
  const ring = area > 0 ? [...corners].reverse() : corners;
  const facing = (p: readonly [number, number], q: readonly [number, number]) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [-(q[1] - p[1]) / len, (q[0] - p[0]) / len];
  };
  const steps = r === 0 ? 1 : seg;
  const pts: OutlinePt[] = [];
  ring.forEach((v, i) => {
    const before = facing(ring[(i + count - 1) % count], v);
    const after = facing(v, ring[(i + 1) % count]);
    const from = Math.atan2(before[1], before[0]);
    let turn = from - Math.atan2(after[1], after[0]);
    while (turn < 0) turn += 2 * Math.PI;
    const dot = before[0] * after[0] + before[1] * after[1];
    const cx = v[0] - (r * (before[0] + after[0])) / (1 + dot);
    const cy = v[1] - (r * (before[1] + after[1])) / (1 + dot);
    for (let k = 0; k <= steps; k++) {
      const th = from - (turn * k) / steps;
      const nx = Math.cos(th);
      const ny = Math.sin(th);
      pts.push({ x: cx + r * nx, y: cy + r * ny, nx, ny });
    }
  });
  return pts;
}

/** The outline as a flat SVG path, for drawing it on a top face. */
export function outlinePath(outline: OutlinePt[]): string {
  const n = (v: number) => v.toFixed(4).replace(/\.?0+$/, '');
  return `${outline.map((p, i) => `${i === 0 ? 'M' : 'L'}${n(p.x)} ${n(p.y)}`).join('')}Z`;
}

/** Push every point outwards along its normal. */
export function expand(outline: OutlinePt[], by: number): OutlinePt[] {
  return outline.map((p) => ({ ...p, x: p.x + p.nx * by, y: p.y + p.ny * by }));
}

export function scaleOutline(outline: OutlinePt[], s: number): OutlinePt[] {
  return outline.map((p) => ({ ...p, x: p.x * s, y: p.y * s }));
}

export function offsetOutline(outline: OutlinePt[], dx: number, dy: number): OutlinePt[] {
  return outline.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy }));
}

/** The contiguous part of the outline whose wall faces the viewer, left to right on screen. */
export function visibleRun(outline: OutlinePt[]): OutlinePt[] {
  const count = outline.length;
  const vis = outline.map((p) => p.nx + p.ny >= -1e-9);
  const start = vis.findIndex((v, i) => v && !vis[(i - 1 + count) % count]);
  if (start < 0) return outline;
  const run: OutlinePt[] = [];
  for (let k = 0; k < count; k++) {
    const i = (start + k) % count;
    if (!vis[i]) break;
    run.push(outline[i]);
  }
  return run;
}

/**
 * The area a convex outline covers when dragged along a vector: points facing
 * the direction of travel move, the rest stay. Used for cast shadows.
 */
export function sweep(outline: OutlinePt[], vx: number, vy: number): OutlinePt[] {
  return outline.map((p) => (p.nx * vx + p.ny * vy > 0 ? { ...p, x: p.x + vx, y: p.y + vy } : p));
}

/** Largest distance from the origin, used to estimate wall slope on tapered solids. */
export function reach(outline: OutlinePt[]): number {
  return outline.reduce((m, p) => Math.max(m, Math.hypot(p.x, p.y)), 0);
}
