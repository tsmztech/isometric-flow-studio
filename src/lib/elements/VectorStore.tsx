import { circle } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { Sphere } from '../primitives/Sphere';
import { pathFrom, project } from '../projection';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_R = 0.44;
const BASE_H = 0.12;
const BALL = 0.078;

const base = circle(BASE_R, 16);
const pin = circle(0.019, 3);

/** Points in space, as pins of different heights. The last two stand close together. */
const PINS = [
  { x: -0.23, y: -0.21, h: 0.62 },
  { x: -0.27, y: 0.12, h: 0.28 },
  { x: 0.2, y: -0.25, h: 0.4 },
  { x: -0.03, y: -0.03, h: 0.5 },
  { x: 0.09, y: 0.25, h: 0.2 },
  { x: 0.28, y: 0.07, h: 0.25 },
].sort((a, b) => a.x + a.y - (b.x + b.y));
const NEAR = PINS.slice(-2);
const HEIGHT = BASE_H + Math.max(...PINS.map((p) => p.h)) + BALL;

function Lid({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, BASE_H]}>
      <circle r={BASE_R - 0.09} {...mark.panel} />
    </FacePlane>
  );
}

/** The line joining the two points that lie nearest each other. */
function Nearest({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  const ends = NEAR.map((p) => project(p.x, p.y, BASE_H + p.h));
  return <path d={pathFrom(ends, false)} {...mark.signal} />;
}

/**
 * Pins of different heights on a data disc, like points plotted in space, with
 * the two nearest joined: a store that finds what is most alike.
 */
export function VectorStore({ tone = 'data', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={base} height={HEIGHT}>
      <Prism outline={base} h={BASE_H} tone={tone} />
      <Lid tone={tone} />
      {PINS.map((p) => (
        <Prism
          key={`${p.x},${p.y}`}
          outline={pin}
          x={p.x}
          y={p.y}
          z={BASE_H}
          h={p.h}
          tone={tone}
          rim={false}
        />
      ))}
      <Nearest tone={tone} />
      {PINS.map((p) => (
        <Sphere key={`${p.x},${p.y}`} x={p.x} y={p.y} z={BASE_H + p.h} r={BALL} tone={tone} />
      ))}
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
VectorStore.shape = { footprint: base, height: HEIGHT };
