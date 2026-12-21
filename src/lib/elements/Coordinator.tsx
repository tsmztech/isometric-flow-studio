import { circle, polygon, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_R = 0.52;
const BASE_H = 0.08;
const NODE = 0.21;
const RING = 0.27;
const POLE_H = 0.4;
const FLAG_L = 0.21;
const FLAG_H = 0.15;
const HEIGHT = BASE_H + NODE + POLE_H;

const base = polygon(6, BASE_R, 0.06);
const node = roundedRect(NODE, NODE, 0.035, 3);
const pole = circle(0.018, 3);
const flag = [
  { x: 0, y: 0 },
  { x: FLAG_L, y: FLAG_H / 2 },
  { x: 0, y: FLAG_H },
];

/** Three nodes at the corners of a triangle. The one at the back leads. */
const NODES = [225, 345, 105].map((deg, i) => {
  const a = (deg * Math.PI) / 180;
  return { x: RING * Math.cos(a), y: RING * Math.sin(a), leads: i === 0 };
});

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, BASE_H]}>
      <circle r={RING} {...mark.bold} />
    </FacePlane>
  );
}

function Agreed({ tone, x, y }: { tone: ToneName; x: number; y: number }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[x, y, BASE_H + NODE]}>
      <circle r={0.045} {...mark.light} />
    </FacePlane>
  );
}

/**
 * Three nodes joined in a ring on a six-sided base, one of them flying a
 * flag: a cluster kept in agreement on which node leads.
 */
export function Coordinator({ tone = 'neutral', ...frame }: ElementProps) {
  const top = BASE_H + NODE;
  return (
    <ElementFrame {...frame} tone={tone} footprint={base} height={HEIGHT}>
      <Prism outline={base} h={BASE_H} tone={tone} />
      <Marks tone={tone} />
      {NODES.map((n) => (
        <g key={`${n.x},${n.y}`}>
          <Prism outline={node} x={n.x} y={n.y} z={BASE_H} h={NODE} tone={tone} />
          {n.leads ? (
            <>
              <Prism outline={pole} x={n.x} y={n.y} z={top} h={POLE_H} tone={tone} rim={false} />
              <Board
                profile={flag}
                thickness={0.03}
                x={n.x + 0.018}
                y={n.y}
                z={top + POLE_H - FLAG_H}
                tone={tone}
                rim={false}
              />
            </>
          ) : (
            <Agreed tone={tone} x={n.x} y={n.y} />
          )}
        </g>
      ))}
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Coordinator.shape = { footprint: base, height: HEIGHT };
