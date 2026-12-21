import { circle } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const RADIUS = 0.18;
const BODY_H = 0.22;
/** A reply is on its way, so it hovers above the floor. */
const HOVER = 0.16;
const HEIGHT = HOVER + BODY_H;

const body = circle(RADIUS, 14);
const footprint = circle(0.25, 14);

/** An arrow that goes out and turns back. */
const TURN = 'M0.065 0.06H-0.01A0.05 0.05 0 0 1 -0.01 -0.04H0.07';
const HEAD = 'M0.03 -0.085L0.085 -0.04L0.03 0.005Z';

function Top({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
      <circle r={RADIUS - 0.045} {...mark.panel} />
      <path d={TURN} {...mark.line} />
      <path d={HEAD} {...mark.ink} />
    </FacePlane>
  );
}

/** A small round puck hovering above the floor, marked with an arrow that turns back: the answer on its way home. */
export function Reply({ tone = 'network', ...frame }: ElementProps) {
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
Reply.shape = { footprint: footprint, height: HEIGHT };
