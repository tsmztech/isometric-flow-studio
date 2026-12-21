import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const LENGTH = 0.94;
const WIDTH = 0.64;
const HEIGHT = 0.32;
const INSET = 0.1;

const slab = roundedRect(LENGTH, WIDTH, 0.07);

function Top({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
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

/** The flowchart rectangle as a solid: a low, wide slab. One step in a flow. */
export function Process({ tone = 'logic', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={slab} height={HEIGHT}>
      <Prism outline={slab} h={HEIGHT} tone={tone} />
      <Top tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Process.shape = { footprint: slab, height: HEIGHT };
