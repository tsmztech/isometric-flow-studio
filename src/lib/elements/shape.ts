/**
 * Where the parts of an element sit, worked out without drawing anything.
 * The element frame draws from these numbers and the scene layer lays a
 * diagram out with them, so the two can never disagree.
 */

import { textBox, union, type Box } from '../geometry/box';
import { expand, scaleOutline, type OutlinePt } from '../geometry/outline';
import { project, type Pt } from '../projection';
import type { PlatePad } from '../render/labels';
import { wrapLabel } from '../text';

/** What an element takes up: its floor area and how tall it stands. */
export interface ElementShape {
  footprint: OutlinePt[];
  height: number;
}

/** Where a label is written, in screen units from the element's tile centre. */
export interface LabelSpot {
  /** The x the text is anchored to. */
  x: number;
  /** The top of the first line. */
  y: number;
  anchor: 'start' | 'middle' | 'end';
  lines: string[];
  /** The sub-label's lines, written below in a smaller, quieter hand. */
  sub?: string[];
}

/** small, standard or large: importance or capacity. */
export type ElementSize = 'small' | 'standard' | 'large';
const SIZE_SCALE: Record<ElementSize, number> = { small: 0.76, standard: 1, large: 1.28 };
export const sizeScale = (size: ElementSize | undefined) => SIZE_SCALE[size ?? 'standard'] ?? 1;

/** The shape of an element drawn at the given size. */
export function sized(shape: ElementShape, size: ElementSize | undefined): ElementShape {
  const k = sizeScale(size);
  return k === 1
    ? shape
    : { footprint: scaleOutline(shape.footprint, k), height: shape.height * k };
}

/** Size of a sub-label, in label font sizes, and the gap above it. */
export const SUB_SCALE = 0.84;
export const SUB_GAP = 0.3;

/** Height of a label with its sub-label, for a label font of `font`. */
export function labelHeight(spot: Pick<LabelSpot, 'lines' | 'sub'>, font: number): number {
  const main = spot.lines.length ? font * (1 + (spot.lines.length - 1) * LABEL_LEADING) : 0;
  const sub = spot.sub?.length
    ? font * SUB_GAP + font * SUB_SCALE * (1 + (spot.sub.length - 1) * LABEL_LEADING)
    : 0;
  return main + sub;
}

/** A sub-label broken into lines. */
export const wrapSub = (text: string | undefined) => (text ? wrapLabel(text, 20) : undefined);

export const RING_MARGIN = 0.17;
export const LIFT = 0.1;
export const LABEL_GAP = 0.14;
/** How high above the element its badge floats. */
export const BADGE_RISE = 0.36;
/** Line height of a label, in font sizes. */
export const LABEL_LEADING = 1.2;

/** Size of element labels, in screen units. Never smaller than 10 pixels. */
export const labelFont = (unit: number) => Math.min(15, Math.max(10, unit * 0.3)) / unit;

/** Radius of step numbers and status badges, in screen units. Never smaller than 8 pixels. */
export const badgeRadius = (unit: number) => Math.max(0.21, 8 / unit);

export interface Anatomy {
  /** The highlight ring, on screen. */
  ring: Pt[];
  /** The lowest point of the ring: the element's front corner. */
  lowest: number;
  /** Centre of the step number, when there is one. It sits at x = 0. */
  stepY: number;
  /** Top of the label in its usual place below the front corner. */
  labelTop: number;
  /** Centre of the status badge above the element. */
  badge: Pt;
  badgeR: number;
  font: number;
}

export function anatomy(
  shape: ElementShape,
  opts: { unit: number; step?: number | string; lift?: number },
): Anatomy {
  const ring = expand(shape.footprint, RING_MARGIN).map((p) => project(p.x, p.y));
  const lowest = ring.reduce((m, p) => Math.max(m, p.y), -Infinity);
  const badgeR = badgeRadius(opts.unit);
  const stepY = lowest + badgeR * 0.25;
  return {
    ring,
    lowest,
    stepY,
    labelTop: opts.step !== undefined ? stepY + badgeR + LABEL_GAP * 0.6 : lowest + LABEL_GAP,
    badge: project(0, 0, shape.height + BADGE_RISE + (opts.lift ?? 0)),
    badgeR,
    font: labelFont(opts.unit),
  };
}

/**
 * The usual place for a label: centred below the element's front corner. A
 * label on a plate starts lower by the plate's own edge.
 */
export function defaultLabel(
  label: string,
  a: Anatomy,
  sublabel?: string,
  pad?: PlatePad,
): LabelSpot {
  return {
    x: 0,
    y: a.labelTop + (pad?.y ?? 0),
    anchor: 'middle',
    lines: wrapLabel(label),
    sub: wrapSub(sublabel),
  };
}

/**
 * The plate behind a label, and how far its text moves sideways to leave
 * room for the plate's colour dot. The frame draws from this and the scene
 * layer lays out with it.
 */
export function labelPlate(spot: LabelSpot, font: number, pad: PlatePad): { box: Box; dx: number } {
  const dx = spot.anchor === 'middle' ? pad.lead / 2 : spot.anchor === 'start' ? pad.lead : 0;
  const boxes = [textBox(spot.lines, spot.x + dx, spot.y, spot.anchor, font, LABEL_LEADING)];
  if (spot.sub?.length) {
    const top = spot.y + labelHeight({ lines: spot.lines }, font) + font * SUB_GAP;
    boxes.push(textBox(spot.sub, spot.x + dx, top, spot.anchor, font * SUB_SCALE, LABEL_LEADING));
  }
  const text = union(boxes);
  return {
    box: {
      x0: text.x0 - pad.x - pad.lead,
      y0: text.y0 - pad.y,
      x1: text.x1 + pad.x,
      y1: text.y1 + pad.y,
    },
    dx,
  };
}
