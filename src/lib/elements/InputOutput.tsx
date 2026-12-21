import { offsetOutline, roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { plate, Solid } from '../primitives/Solid';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const LENGTH = 0.74;
const WIDTH = 0.62;
const HEIGHT = 0.34;
/** How far the top is pushed along from the bottom. */
const LEAN = 0.22;
const INSET = 0.1;

const BASE_X = -LEAN / 2;
const TOP_X = LEAN / 2;
/** Seen from the side: a rectangle pushed over, so its ends lean. */
const slab = plate(
  [
    [BASE_X - LENGTH / 2, 0],
    [BASE_X + LENGTH / 2, 0],
    [TOP_X + LENGTH / 2, HEIGHT],
    [TOP_X - LENGTH / 2, HEIGHT],
  ],
  'x',
  WIDTH,
);
const footprint = roundedRect(LENGTH + LEAN, WIDTH, 0.05);
const shadow = offsetOutline(roundedRect(LENGTH, WIDTH, 0.05), BASE_X, 0);

function Top({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[TOP_X, 0, HEIGHT]}>
      <rect
        x={-LENGTH / 2 + INSET}
        y={-WIDTH / 2 + INSET}
        width={LENGTH - 2 * INSET}
        height={WIDTH - 2 * INSET}
        rx={0.04}
        {...mark.panel}
      />
    </FacePlane>
  );
}

/** The flowchart parallelogram as a solid: a low slab pushed over, so that both its ends lean. Data coming in or going out. */
export function InputOutput({ tone = 'logic', ...frame }: ElementProps) {
  return (
    <ElementFrame
      {...frame}
      tone={tone}
      footprint={footprint}
      shadowOutline={shadow}
      height={HEIGHT}
    >
      <Solid faces={slab} tone={tone} soften={0.05} />
      <Top tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
InputOutput.shape = { footprint: footprint, height: HEIGHT };
