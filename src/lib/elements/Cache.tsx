import { circle } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const RADIUS = 0.44;
const DISC_H = 0.2;
const GAP = 0.06;
const HEIGHT = 2 * DISC_H + GAP;

const disc = circle(RADIUS, 16);
const spacer = circle(RADIUS - 0.07, 16);

/** A lightning bolt lying on the lid, running along the grid's x axis. */
const BOLT = 'M-0.3 0.07L0.05 -0.15L0.05 -0.02L0.3 -0.07L-0.05 0.15L-0.05 0.02Z';

function Lid({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
      <circle r={RADIUS - 0.08} {...mark.panel} />
      <path d={BOLT} {...mark.light} />
    </FacePlane>
  );
}

/** A short two-disc drum with a lightning bolt on its lid: a small, fast data store. */
export function Cache({ tone = 'data', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={disc} height={HEIGHT}>
      <Prism outline={disc} h={DISC_H} tone={tone} />
      <Prism outline={spacer} z={DISC_H} h={GAP} tone={tone} variant="recess" rim={false} />
      <Prism outline={disc} z={DISC_H + GAP} h={DISC_H} tone={tone} />
      <Lid tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Cache.shape = { footprint: disc, height: HEIGHT };
