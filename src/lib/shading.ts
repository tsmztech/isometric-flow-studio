/**
 * The library's single light. Every face of every element is shaded from the
 * same direction: top faces lightest, left-facing sides in mid tone,
 * right-facing sides darkest.
 */

import { mix, type Hex } from './color';
import type { Vec3 } from './projection';
import type { ToneFamily } from './theme/types';

const normalize = (v: Vec3): Vec3 => {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
};
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Direction towards the light: above, and a little in front and to the left. */
export const LIGHT: Vec3 = normalize([0.25, 0.6, 1]);

/** Direction towards the viewer (30 degrees above the horizon, on the diagonal). */
export const VIEW: Vec3 = [Math.sqrt(0.375), Math.sqrt(0.375), 0.5];

const L_TOP = dot([0, 0, 1], LIGHT);
const L_LEFT = dot([0, 1, 0], LIGHT);
const L_RIGHT = dot([1, 0, 0], LIGHT);

/** True when a surface with this normal faces the viewer. */
export function isFacing(normal: Vec3): boolean {
  return dot(normalize(normal), VIEW) > 1e-6;
}

/**
 * Where a surface sits on the tone ramp: 0 = top token, 1 = left token,
 * 2 = right token. Curved and slanted surfaces land in between.
 */
export function tonePosition(normal: Vec3): number {
  const l = dot(normalize(normal), LIGHT);
  if (l >= L_TOP) return 0;
  if (l >= L_LEFT) return 1 - (l - L_LEFT) / (L_TOP - L_LEFT);
  if (l >= L_RIGHT) return 2 - (l - L_RIGHT) / (L_LEFT - L_RIGHT);
  return 2;
}

export function toneColor(family: ToneFamily, position: number): Hex {
  return position <= 1
    ? mix(family.top, family.left, position)
    : mix(family.left, family.right, position - 1);
}

/** Ground displacement of a cast shadow, per grid unit of height. */
export const SHADOW_VECTOR: readonly [number, number] = [
  (-LIGHT[0] / LIGHT[2]) * 0.55,
  (-LIGHT[1] / LIGHT[2]) * 0.55,
];
