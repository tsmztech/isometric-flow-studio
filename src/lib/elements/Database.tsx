import { circle } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const RADIUS = 0.42;
const DISC_H = 0.24;
const GAP = 0.06;
const DISCS = 3;
const HEIGHT = DISCS * DISC_H + (DISCS - 1) * GAP;

const disc = circle(RADIUS, 16);
const spacer = circle(RADIUS - 0.07, 16);

function Lid({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
      <circle r={RADIUS - 0.14} {...mark.panel} />
    </FacePlane>
  );
}

/** Three stacked discs: the classic data-store drum. */
export function Database({ tone = 'data', ...frame }: ElementProps) {
  const levels = Array.from({ length: DISCS }, (_, i) => i * (DISC_H + GAP));
  return (
    <ElementFrame {...frame} tone={tone} footprint={disc} height={HEIGHT}>
      {levels.map((z, i) => (
        <g key={i}>
          {i > 0 && (
            <Prism outline={spacer} z={z - GAP} h={GAP} tone={tone} variant="recess" rim={false} />
          )}
          <Prism outline={disc} z={z} h={DISC_H} tone={tone} />
        </g>
      ))}
      <Lid tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Database.shape = { footprint: disc, height: HEIGHT };
