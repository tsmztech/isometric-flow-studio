/**
 * The one place grid coordinates become screen coordinates.
 *
 * Projection is 2:1 isometric (dimetric): a grid tile is a diamond twice as
 * wide as it is tall. Screen units are "half tile widths"; the Stage scales
 * them to pixels through the SVG viewBox.
 *
 * Convention: tiles are centred on integer grid coordinates, +x runs towards
 * the lower right of the screen, +y towards the lower left, +z straight up.
 */

export type Vec3 = readonly [number, number, number];
export type GridPoint = readonly [number, number];
export interface Pt {
  x: number;
  y: number;
}

/**
 * Screen length of one grid unit of height. With a 2:1 ground plane the camera
 * sits 30 degrees above the horizon, which makes this sqrt(1.5): a unit cube
 * then projects as a true cube.
 */
export const Z_SCALE = Math.sqrt(1.5);

/** Screen length of one grid unit seen face-on (used for sphere radii). */
export const TRUE_SCALE = Math.SQRT2;

export function project(x: number, y: number, z = 0): Pt {
  return { x: x - y, y: (x + y) / 2 - z * Z_SCALE };
}

/** Painter's-algorithm key: larger means closer to the viewer, drawn later. */
export function depthKey(x: number, y: number, z = 0): number {
  return x + y + z * 1e-3;
}

const n = (v: number) => (Math.abs(v) < 5e-5 ? '0' : v.toFixed(4).replace(/\.?0+$/, ''));

export function pathFrom(points: Pt[], close = true): string {
  if (points.length === 0) return '';
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${n(p.x)} ${n(p.y)}`).join('');
  return close ? `${d}Z` : d;
}

export function translate(p: Pt): string {
  return `translate(${n(p.x)} ${n(p.y)})`;
}
