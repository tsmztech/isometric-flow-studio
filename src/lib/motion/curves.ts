/**
 * The shapes of motion: how a value gets from one place to another, and what
 * a hop or a shake looks like over its course. Every function here takes a
 * progress from 0 to 1 and nothing else, so motion is a pure function of time.
 */

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Slow start, slow stop: for anything that travels. */
export function inOut(t: number): number {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
}

/** Quick start, slow stop: for anything that spreads out and fades. */
export function out(t: number): number {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

/** A little past the end and back again: how an element pops up from the floor. */
export function overshoot(t: number, by = 1.4): number {
  const u = clamp01(t) - 1;
  return 1 + (by + 1) * u * u * u + by * u * u;
}

/** The height of a pulse over its course: one hop, then a smaller one. From 0 to 1. */
export function hop(t: number): number {
  const u = clamp01(t);
  if (u < 0.62) {
    const v = u / 0.62;
    return 4 * v * (1 - v);
  }
  const v = (u - 0.62) / 0.38;
  return 0.28 * 4 * v * (1 - v);
}

/** The sideways swing of a shake over its course: quick swings that die away. From -1 to 1. */
export function swing(t: number): number {
  const u = clamp01(t);
  return Math.sin(u * Math.PI * 7) * (1 - u) * (1 - u);
}
