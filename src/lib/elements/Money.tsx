import { circle } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const PLATE_R = 0.47;
const PLATE_H = 0.05;
const COIN_R = 0.22;
const COIN_H = 0.066;

const plate = circle(PLATE_R, 16);
const coin = circle(COIN_R, 14);

/** No stack is perfectly straight: each coin sits a little off the one below. */
const NUDGE = [
  [0, 0],
  [0.012, -0.008],
  [-0.01, 0.007],
  [0.007, 0.012],
  [-0.008, -0.01],
  [0.005, 0.004],
];

/** A tall stack behind and a short one in front, drawn back to front. */
const STACKS = [
  { x: 0.12, y: -0.18, coins: 6 },
  { x: -0.12, y: 0.2, coins: 3 },
];
const HEIGHT = PLATE_H + STACKS[0].coins * COIN_H;

function Stack({ x, y, coins, tone }: { x: number; y: number; coins: number; tone: ToneName }) {
  const mark = useMarks(tone);
  const last = NUDGE[(coins - 1) % NUDGE.length];
  return (
    <g>
      {Array.from({ length: coins }, (_, i) => (
        <Prism
          key={i}
          outline={coin}
          x={x + NUDGE[i % NUDGE.length][0]}
          y={y + NUDGE[i % NUDGE.length][1]}
          z={PLATE_H + i * COIN_H}
          h={COIN_H}
          tone={tone}
        />
      ))}
      <FacePlane plane="top" origin={[x + last[0], y + last[1], PLATE_H + coins * COIN_H]}>
        <circle r={COIN_R - 0.07} {...mark.line} />
      </FacePlane>
    </g>
  );
}

/** Two stacks of coins on a plate. */
export function Money({ tone = 'data', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={plate} height={HEIGHT}>
      <Prism outline={plate} h={PLATE_H} tone="neutral" />
      {STACKS.map((s) => (
        <Stack key={s.coins} {...s} tone={tone} />
      ))}
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Money.shape = { footprint: plate, height: HEIGHT };
