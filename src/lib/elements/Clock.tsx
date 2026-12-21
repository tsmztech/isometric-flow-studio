import { circle, offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const STAND_H = 0.07;
const RADIUS = 0.37;
const THICK = 0.14;
/** The case rests a little way into its stand. */
const CENTRE_Z = STAND_H - 0.02 + RADIUS;
const HEIGHT = CENTRE_Z + RADIUS;
const DIAL = RADIUS - 0.07;

const stand = roundedRect(0.52, 0.32, 0.08);
const face = offsetOutline(circle(RADIUS, 10), 0, RADIUS);
const footprint = roundedRect(0.8, 0.36, 0.12);

/** Marks at twelve, three, six and nine. */
const TICKS = [0, 90, 180, 270]
  .map((deg) => {
    const a = (deg * Math.PI) / 180;
    const f = (r: number) => `${(r * Math.sin(a)).toFixed(4)} ${(-r * Math.cos(a)).toFixed(4)}`;
    return `M${f(DIAL - 0.075)}L${f(DIAL - 0.025)}`;
  })
  .join('');
/** Ten past ten, nearly: the long hand up, the short hand towards four. */
const HANDS = 'M0 0L0 -0.2M0 0L0.12 0.075';

function Dial({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[0, THICK / 2, CENTRE_Z]}>
      <circle r={DIAL} {...mark.panel} />
      <path d={TICKS} {...mark.line} />
      <path d={HANDS} {...mark.bold} />
      <circle r={0.034} {...mark.ink} />
    </FacePlane>
  );
}

/** A round clock standing upright on a small stand, with two hands on its dial. */
export function Clock({ tone = 'neutral', ...frame }: ElementProps) {
  return (
    <ElementFrame
      {...frame}
      tone={tone}
      footprint={footprint}
      shadowOutline={stand}
      height={HEIGHT}
    >
      <Prism outline={stand} h={STAND_H} tone={tone} />
      <Board profile={face} thickness={THICK} z={CENTRE_Z - RADIUS} tone={tone} />
      <Dial tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Clock.shape = { footprint: footprint, height: HEIGHT };
