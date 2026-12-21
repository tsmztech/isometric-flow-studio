import { convex, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_H = 0.14;
const HALF = 0.3;
const CAP_H = 0.05;
const GLASS_H = 0.5;
const GLASS_W = 0.2;
const NECK = 0.03;
const THICK = 0.13;
const GLASS_Z = BASE_H + CAP_H;
const HEIGHT = GLASS_Z + GLASS_H + CAP_H;

/** The flowchart shape for a delay: square at one end, round at the other. */
const base = convex(
  [
    [-0.43, -HALF],
    [-0.43, HALF],
    ...Array.from({ length: 13 }, (_, i): [number, number] => {
      const a = ((90 - i * 15) * Math.PI) / 180;
      return [0.13 + HALF * Math.cos(a), HALF * Math.sin(a)];
    }),
  ],
  0.05,
  2,
);
const cap = roundedRect(0.5, 0.22, 0.05);
const lower = [
  { x: -GLASS_W, y: 0 },
  { x: GLASS_W, y: 0 },
  { x: NECK, y: GLASS_H / 2 },
  { x: -NECK, y: GLASS_H / 2 },
];
const upper = [
  { x: -NECK, y: GLASS_H / 2 },
  { x: NECK, y: GLASS_H / 2 },
  { x: GLASS_W, y: GLASS_H },
  { x: -GLASS_W, y: GLASS_H },
];

/** Sand: a heap that has fallen, what is still to fall, and the thread between them. */
const HEAP = `M-0.14 -0.025L0.14 -0.025L0 -0.14Z`;
const LEFT = `M-0.075 ${-GLASS_H + 0.13}L0.075 ${-GLASS_H + 0.13}L0.015 ${-GLASS_H / 2 - 0.02}L-0.015 ${-GLASS_H / 2 - 0.02}Z`;
const THREAD = `M0 ${-GLASS_H / 2 - 0.02}L0 -0.12`;

function Sand({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[0, THICK / 2, GLASS_Z]}>
      <path d={LEFT} {...mark.recess} />
      <path d={THREAD} {...mark.line} />
      <path d={HEAP} {...mark.recess} />
    </FacePlane>
  );
}

/** An hourglass standing on the flowchart shape for a delay. The flow stops here for a while. */
export function Wait({ tone = 'logic', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={base} height={HEIGHT}>
      <Prism outline={base} h={BASE_H} tone={tone} />
      <Prism outline={cap} z={BASE_H} h={CAP_H} tone={tone} rim={false} />
      <Board profile={lower} thickness={THICK} z={GLASS_Z} tone="neutral" rim={false} />
      <Board profile={upper} thickness={THICK} z={GLASS_Z} tone="neutral" rim={false} />
      <Sand tone={tone} />
      <Prism outline={cap} z={GLASS_Z + GLASS_H} h={CAP_H} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Wait.shape = { footprint: base, height: HEIGHT };
