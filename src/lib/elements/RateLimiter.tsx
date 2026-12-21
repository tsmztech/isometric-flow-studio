import { circle, offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const PIPE_R = 0.15;
const FLANGE_R = 0.24;
const COLLAR_R = 0.19;
const FLANGE_T = 0.07;
const FLANGE_X = 0.4;
const COLLAR_L = 0.22;
/** Height of the pipe's centre: the flanges stand on the floor. */
const PIPE_Z = FLANGE_R + 0.01;
const STEM_Z = PIPE_Z + COLLAR_R - 0.01;
const STEM_H = 0.16;
const WHEEL_R = 0.2;
const WHEEL_H = 0.045;
const HEIGHT = STEM_Z + STEM_H + WHEEL_H;

/** A disc seen face-on, standing on its lowest point. */
const disc = (r: number) => offsetOutline(circle(r, 8), 0, r);
const stem = circle(0.036, 4);
const wheel = circle(WHEEL_R, 14);
const footprint = roundedRect(0.94, 0.52, 0.12);

/** The pipe is built in lengths from back to front, so each hides the end of the one behind. */
const SECTION = (FLANGE_X - FLANGE_T / 2 - COLLAR_L / 2) / 2 + COLLAR_L / 2;
const LENGTHS = [
  { x: -FLANGE_X, r: FLANGE_R, t: FLANGE_T },
  { x: -SECTION, r: PIPE_R, t: FLANGE_X - FLANGE_T / 2 - COLLAR_L / 2 },
  { x: 0, r: COLLAR_R, t: COLLAR_L },
  { x: SECTION, r: PIPE_R, t: FLANGE_X - FLANGE_T / 2 - COLLAR_L / 2 },
  { x: FLANGE_X, r: FLANGE_R, t: FLANGE_T },
];

/** The gaps between the spokes of the hand wheel. */
const GAPS = [45, 135, 225, 315].map((deg) => {
  const a = (deg * Math.PI) / 180;
  return [0.115 * Math.cos(a), 0.115 * Math.sin(a)];
});

function Wheel({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
      {GAPS.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={0.052} {...mark.recess} />
      ))}
      <circle r={0.036} {...mark.light} />
    </FacePlane>
  );
}

/** A length of pipe with a hand wheel on top: a valve that lets only so much through. */
export function RateLimiter({ tone = 'network', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} height={HEIGHT}>
      {LENGTHS.map((l) => (
        <Board
          key={l.x}
          profile={disc(l.r)}
          along="y"
          thickness={l.t}
          x={l.x}
          z={PIPE_Z - l.r}
          tone={tone}
        />
      ))}
      <Prism outline={stem} z={STEM_Z} h={STEM_H} tone={tone} rim={false} />
      <Prism outline={wheel} z={STEM_Z + STEM_H} h={WHEEL_H} tone={tone} />
      <Wheel tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
RateLimiter.shape = { footprint: footprint, height: HEIGHT };
