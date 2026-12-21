import { circle, offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const REEL_R = 0.33;
const REEL_T = 0.2;
const REEL_X = -0.19;
const TAPE_W = 0.19;
const TAPE_H = 0.035;
const TAPE_END = 0.52;
const HEIGHT = 2 * REEL_R;

/** The reel seen face-on, standing on its rim. */
const reel = offsetOutline(circle(REEL_R, 10), 0, REEL_R);
/** The tape leaves the bottom of the reel and runs out along the floor. */
const tape = roundedRect(TAPE_END - REEL_X, TAPE_W, 0.02, 2);
const TAPE_X = (TAPE_END + REEL_X) / 2;
const footprint = roundedRect(1.06, 0.36, 0.12);

/** Three windows cut in the side of the reel. */
const WINDOWS = [-90, 30, 150].map((deg) => {
  const a = (deg * Math.PI) / 180;
  return [REEL_R + 0.185 * Math.cos(a), REEL_R + 0.185 * Math.sin(a)];
});
/** The events on the tape, oldest first. The last is the newest. */
const CELLS = [0.18, 0.295, 0.41];

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="top" origin={[0, 0, TAPE_H]}>
        {CELLS.map((x, i) => (
          <rect
            key={x}
            x={x}
            y={-0.06}
            width={0.09}
            height={0.12}
            rx={0.018}
            {...(i === CELLS.length - 1 ? mark.light : mark.glint)}
          />
        ))}
      </FacePlane>
    </>
  );
}

function Side({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[REEL_X - REEL_R, REEL_T / 2, HEIGHT]}>
      <circle cx={REEL_R} cy={REEL_R} r={REEL_R - 0.045} {...mark.line} />
      {WINDOWS.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={0.078} {...mark.recess} />
      ))}
      <circle cx={REEL_R} cy={REEL_R} r={0.05} {...mark.glint} />
    </FacePlane>
  );
}

/** A reel of tape with its end run out along the floor: events kept in order, to be played again. */
export function EventStream({ tone = 'messaging', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} height={HEIGHT}>
      <Prism outline={tape} x={TAPE_X} h={TAPE_H} tone={tone} rim={false} />
      <Marks tone={tone} />
      <Board profile={reel} thickness={REEL_T} x={REEL_X} tone={tone} />
      <Side tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
EventStream.shape = { footprint: footprint, height: HEIGHT };
