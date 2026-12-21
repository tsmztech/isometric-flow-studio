import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const LENGTH = 0.98;
const WIDTH = 0.52;
const HEIGHT = 0.24;
const INSET = 0.09;

const pill = roundedRect(LENGTH, WIDTH, WIDTH / 2, 10);

function Top({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  const w = WIDTH - 2 * INSET;
  return (
    <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
      <rect
        x={-LENGTH / 2 + INSET}
        y={-w / 2}
        width={LENGTH - 2 * INSET}
        height={w}
        rx={w / 2}
        {...mark.panel}
      />
    </FacePlane>
  );
}

/** The flowchart pill as a solid: a low slab with fully rounded ends. Where a flow starts or ends. */
export function Terminator({ tone = 'logic', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={pill} height={HEIGHT}>
      <Prism outline={pill} h={HEIGHT} tone={tone} />
      <Top tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Terminator.shape = { footprint: pill, height: HEIGHT };
