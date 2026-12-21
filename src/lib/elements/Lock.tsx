import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { arch, Tube } from '../primitives/Tube';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.64;
const DEPTH = 0.36;
const BODY_H = 0.46;
const SPAN = 0.17;
const LEG = 0.14;
const BAR = 0.05;
const HEIGHT = BODY_H + LEG + SPAN + BAR;

const body = roundedRect(WIDTH, DEPTH, 0.08);
const hoop = arch(SPAN, LEG);

/** A keyhole: a round hole over a slot that widens downwards. */
const SLOT = 'M-0.028 0.03L0.028 0.03L0.048 0.15L-0.048 0.15Z';

function Keyhole({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[0, DEPTH / 2, BODY_H - 0.17]}>
      <circle r={0.062} {...mark.light} />
      <path d={SLOT} {...mark.light} />
    </FacePlane>
  );
}

/** A padlock: a solid body with a keyhole, and a steel hoop closed over the top. */
export function Lock({ tone = 'security', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={BODY_H} tone={tone} />
      <Tube path={hoop} r={BAR} z={BODY_H} tone="neutral" />
      <Keyhole tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Lock.shape = { footprint: body, height: HEIGHT };
