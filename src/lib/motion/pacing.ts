/**
 * How long things take, in seconds. This is the one place the pace of every
 * animation is set, the way `shading.ts` is the one place the light is set.
 *
 * A scene never gives durations. The timeline works them out from these
 * numbers, so every diagram moves at the same pace.
 */
export const PACING = {
  /** An element appears. */
  appear: 0.5,
  /** An element, line or group disappears. */
  disappear: 0.35,
  /** A line draws itself: a fixed part, plus more for each tile of its length. */
  draw: { base: 0.3, perTile: 0.1, most: 0.9 },
  /** How far into an element's appearing its lines begin to draw, from 0 to 1. */
  lineAfter: 0.55,
  /** Highlight, dimming and failure fade in or out. */
  change: 0.35,
  /** One pulse. */
  pulse: 0.7,
  /** The shake when an element fails. */
  shake: 0.55,
  /** An arrow turns round to point the other way. */
  turn: 0.3,
  /**
   * The text beside a line fades in, fades out, or gives way to another: the
   * old one goes in the first half, and the new one comes in the second.
   */
  words: 0.4,
  /** The least a text beside a line is there before another takes its place. */
  wordsAtLeast: 1.4,
  /** A packet travels along a line. */
  send: { base: 0.45, perTile: 0.2, most: 2 },
  /** An element moves to another tile. */
  move: { base: 0.55, perTile: 0.16, most: 1.6 },
  /** The view moves or zooms. */
  camera: 0.9,
  /** The pause between one beat and the next. */
  between: 0.12,
  /** How long the finished picture rests before the next step. */
  hold: 0.9,
  /**
   * When a viewer plays every step in a row: the time a step is given for
   * reading its words, counted from the moment it begins. A fixed part, plus
   * more for each word.
   */
  read: { base: 2.5, perWord: 0.26, most: 16 },
  /** The same: the least a finished picture rests before the next step begins. */
  restAtLeast: 1.2,
} as const;

/** A duration that grows with distance, up to a limit. */
export const paced = (p: { base: number; perTile: number; most: number }, tiles: number): number =>
  Math.min(p.most, p.base + p.perTile * tiles);
