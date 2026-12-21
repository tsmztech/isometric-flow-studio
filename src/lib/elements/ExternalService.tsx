import { circle, roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const SIZE = 0.76;
const BODY_H = 0.42;
const PIN_R = 0.075;
const PIN_H = 0.22;
const HEIGHT = BODY_H + PIN_H;
/** The two pins stand side by side as the viewer sees them. */
const PIN_AT = 0.125;

const body = roundedRect(SIZE, SIZE, 0.16);
const pin = circle(PIN_R, 10);

function Socket({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, BODY_H]}>
      <rect x={-0.26} y={-0.26} width={0.52} height={0.52} rx={0.12} {...mark.panel} />
    </FacePlane>
  );
}

/** A rounded module with two connector pins on top: a system you plug into and do not own. */
export function ExternalService({ tone = 'cloud', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={BODY_H} tone={tone} />
      <Socket tone={tone} />
      <Prism outline={pin} x={-PIN_AT} y={PIN_AT} z={BODY_H} h={PIN_H} tone={tone} />
      <Prism outline={pin} x={PIN_AT} y={-PIN_AT} z={BODY_H} h={PIN_H} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
ExternalService.shape = { footprint: body, height: HEIGHT };
