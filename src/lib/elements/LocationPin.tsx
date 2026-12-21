import { circle, roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Board } from '../primitives/Board';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_R = 0.31;
const BASE_H = 0.05;
const HEAD_R = 0.25;
/** Height of the middle of the round head above the point. */
const HEAD_Y = 0.5;
const THICK = 0.13;
const HEIGHT = BASE_H + HEAD_Y + HEAD_R;

const base = circle(BASE_R, 14);
const edge = roundedRect(2 * HEAD_R, THICK, 0.02, 2);
/** A teardrop: the point, then round the head from one tangent to the other. */
const pin = [
  { x: 0, y: 0 },
  ...Array.from({ length: 21 }, (_, i) => {
    const a = ((-30 + i * 12) * Math.PI) / 180;
    return { x: HEAD_R * Math.cos(a), y: HEAD_Y + HEAD_R * Math.sin(a) };
  }),
];

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[0, THICK / 2, BASE_H + HEAD_Y]}>
      <circle r={0.105} {...mark.recess} />
    </FacePlane>
  );
}

function Spot({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, BASE_H]}>
      <circle r={0.2} {...mark.line} />
    </FacePlane>
  );
}

/** A map pin standing on its point: a round head with a hole, on a small patch of map. */
export function LocationPin({ tone = 'network', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={base} shadowOutline={edge} height={HEIGHT}>
      <Prism outline={base} h={BASE_H} tone="neutral" />
      <Spot tone="neutral" />
      <Board profile={pin} thickness={THICK} z={BASE_H} tone={tone} />
      <Marks tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
LocationPin.shape = { footprint: base, height: HEIGHT };
