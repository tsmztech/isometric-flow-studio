import { offsetOutline, polygon, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_H = 0.07;
const RADIUS = 0.47;
const ROUND = 0.07;
const THICK = 0.09;
/** The middle of the sign is this far above its bottom edge. */
const RISE = RADIUS / 2;
const CENTRE_Z = BASE_H - 0.015 + RISE;
const HEIGHT = CENTRE_Z + RADIUS - ROUND;

const base = roundedRect(0.58, 0.32, 0.08);
const sign = offsetOutline(polygon(3, RADIUS, ROUND, 150, 4), 0, RISE);
const footprint = roundedRect(0.84, 0.36, 0.12);
const edge = roundedRect(0.7, THICK, 0.02, 2);
/** A line just inside the edge of the sign. */
const BORDER = `M${polygon(3, RADIUS - 0.13, 0.035, 150, 3)
  .map((p) => `${p.x.toFixed(4)} ${(-p.y).toFixed(4)}`)
  .join('L')}Z`;

function Mark({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[0, THICK / 2, CENTRE_Z]}>
      <path d={BORDER} {...mark.line} />
      <rect x={-0.038} y={-0.2} width={0.076} height={0.22} rx={0.038} {...mark.light} />
      <circle cy={0.1} r={0.042} {...mark.light} />
    </FacePlane>
  );
}

/** A three-sided warning sign standing on a small base, with an exclamation mark. */
export function Warning({ tone = 'security', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} shadowOutline={edge} height={HEIGHT}>
      <Prism outline={base} h={BASE_H} tone="neutral" />
      <Board profile={sign} thickness={THICK} z={CENTRE_Z - RISE} tone={tone} />
      <Mark tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Warning.shape = { footprint: footprint, height: HEIGHT };
