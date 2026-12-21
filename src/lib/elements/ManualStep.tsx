import { convex, outlinePath } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';
import { Peg, PEG_HEIGHT } from './Person';

const BACK = 0.48;
const FRONT = 0.33;
const DEPTH = 0.31;
const SLAB_H = 0.3;
const INSET = 0.1;
const FIGURE = 0.5;
const HEIGHT = SLAB_H + PEG_HEIGHT * FIGURE;

/** Long edge at the back, short edge at the front. */
const tapering = (back: number, front: number, depth: number, r: number) =>
  convex(
    [
      [-back, -depth],
      [back, -depth],
      [front, depth],
      [-front, depth],
    ],
    r,
  );

const slab = tapering(BACK, FRONT, DEPTH, 0.06);
const panel = outlinePath(
  tapering(BACK - INSET - 0.04, FRONT - INSET - 0.02, DEPTH - INSET, 0.035),
);

function Top({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, SLAB_H]}>
      <path d={panel} {...mark.panel} />
    </FacePlane>
  );
}

/**
 * The flowchart shape for work done by hand, as a solid: a low slab with one
 * long edge and one short, and a small figure standing on it.
 */
export function ManualStep({ tone = 'logic', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={slab} height={HEIGHT}>
      <Prism outline={slab} h={SLAB_H} tone={tone} />
      <Top tone={tone} />
      <Peg z={SLAB_H} scale={FIGURE} tone="people" />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
ManualStep.shape = { footprint: slab, height: HEIGHT };
