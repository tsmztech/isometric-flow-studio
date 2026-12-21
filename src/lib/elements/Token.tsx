import { circle, outlinePath, polygon } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const RADIUS = 0.23;
const BODY_H = 0.1;
/** A token travels with a request, so it hovers above the floor. */
const HOVER = 0.2;
const HEIGHT = HOVER + BODY_H;

const body = polygon(6, RADIUS, 0.03);
const footprint = circle(0.27, 14);
const inner = outlinePath(polygon(6, RADIUS - 0.07, 0.02));

function Top({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
      <path d={inner} {...mark.panel} />
      <circle r={0.055} {...mark.light} />
    </FacePlane>
  );
}

/** A flat six-sided tag hovering above the floor: the proof of identity a request carries with it. */
export function Token({ tone = 'security', ...frame }: ElementProps) {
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
Token.shape = { footprint: footprint, height: HEIGHT };
