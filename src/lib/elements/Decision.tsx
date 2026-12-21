import { roundedRect } from '../geometry/outline';
import { Prism } from '../primitives/Prism';
import { bipyramid, Solid } from '../primitives/Solid';
import { ElementFrame, type ElementProps } from './ElementFrame';

const HALF = 0.3;
const RISE = 0.5;
const BASE_H = 0.12;
const CENTRE_Z = BASE_H + RISE - 0.03;
const HEIGHT = CENTRE_Z + RISE;

const gem = bipyramid(HALF, RISE);
const base = roundedRect(0.5, 0.5, 0.1);
const footprint = roundedRect(0.72, 0.72, 0.12);

/**
 * The flowchart diamond as a solid: a faceted gem balanced on a small base.
 * Its outline is a diamond from this view, which is what makes it read as a
 * decision without a label.
 */
export function Decision({ tone = 'logic', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} shadowOutline={base} height={HEIGHT}>
      <Prism outline={base} h={BASE_H} tone="neutral" />
      <Solid faces={gem} z={CENTRE_Z} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Decision.shape = { footprint: footprint, height: HEIGHT };
