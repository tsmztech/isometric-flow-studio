import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const SIZE = 0.32;
const BODY_H = 0.26;
/** A packet is on its way, so it hovers above the floor. */
const HOVER = 0.16;
const HEIGHT = HOVER + BODY_H;

const body = roundedRect(SIZE, SIZE, 0.06, 4);
const footprint = roundedRect(0.44, 0.44, 0.12);

function Top({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
      <rect x={-0.09} y={-0.09} width={0.18} height={0.18} rx={0.04} {...mark.panel} />
    </FacePlane>
  );
}

/** A small cube hovering above the floor: one request, or one piece of data, on its way. */
export function Packet({ tone = 'network', ...frame }: ElementProps) {
  return (
    <ElementFrame
      {...frame}
      tone={tone}
      footprint={footprint}
      shadowOutline={body}
      height={HEIGHT}
      floating={HOVER}
    >
      <Prism outline={body} z={HOVER} h={BODY_H} tone={tone} />
      <Top tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Packet.shape = { footprint: footprint, height: HEIGHT };
