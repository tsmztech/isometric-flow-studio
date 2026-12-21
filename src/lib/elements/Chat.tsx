import { offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.86;
const TALL = 0.52;
const TAIL = 0.2;
const THICK = 0.1;
const HEIGHT = TAIL + TALL;

const bubble = offsetOutline(roundedRect(WIDTH, TALL, 0.15, 6), 0, TAIL + TALL / 2);
/** The tail runs down from the bubble to a point on the floor. */
const tail = [
  { x: -0.25, y: TAIL + 0.06 },
  { x: -0.02, y: TAIL + 0.06 },
  { x: -0.29, y: 0 },
];
const footprint = roundedRect(0.96, 0.36, 0.1);
const edge = roundedRect(WIDTH, THICK, 0.02, 2);

function Dots({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[0, THICK / 2, TAIL + TALL / 2]}>
      {[-0.19, 0, 0.19].map((x) => (
        <circle key={x} cx={x} r={0.052} {...mark.recess} />
      ))}
    </FacePlane>
  );
}

/** A speech bubble standing on its tail, with three dots in it. */
export function Chat({ tone = 'messaging', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} shadowOutline={edge} height={HEIGHT}>
      <Board profile={tail} thickness={THICK} tone={tone} rim={false} />
      <Board profile={bubble} thickness={THICK} tone={tone} />
      <Dots tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Chat.shape = { footprint: footprint, height: HEIGHT };
