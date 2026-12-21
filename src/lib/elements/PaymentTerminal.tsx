import { offsetOutline, roundedRect } from '../geometry/outline';
import { pathFrom, project } from '../projection';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { plate, Solid } from '../primitives/Solid';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.52;
const HALF = 0.33;
const BACK_H = 0.44;
const FRONT_H = 0.14;
const SLIP_W = 0.28;
const SLIP_H = 0.22;
const SLIP_Y = -HALF + 0.07;
const SLIP_Z = BACK_H - 0.05;
const HEIGHT = SLIP_Z + SLIP_H;

const footprint = roundedRect(WIDTH + 0.04, 2 * HALF + 0.04, 0.05, 3);
/** Seen from the side: a wedge, high at the back, with the keys on the slope. */
const body = plate(
  [
    [-HALF, 0],
    [HALF, 0],
    [HALF, FRONT_H],
    [-HALF, BACK_H],
  ],
  'y',
  WIDTH,
);
const slip = offsetOutline(roundedRect(SLIP_W, SLIP_H, 0.015, 1), 0, SLIP_H / 2);

/** A patch of the slope: u runs across it, v runs down it from 0 at the back to 1 at the front. */
const patch = (u0: number, u1: number, v0: number, v1: number) => {
  const at = (u: number, v: number) =>
    project(u, -HALF + 2 * HALF * v, BACK_H - (BACK_H - FRONT_H) * v);
  return pathFrom([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]);
};

const SCREEN = patch(-0.2, 0.2, 0.09, 0.43);
const READOUT = patch(-0.15, 0.04, 0.2, 0.27);
const KEYS = [0.53, 0.67, 0.81].flatMap((v) =>
  [-0.13, 0, 0.13].map((u) => patch(u - 0.045, u + 0.045, v, v + 0.085)),
);

function Face({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <g strokeLinejoin="round">
      <path d={SCREEN} {...mark.recess} />
      <path d={READOUT} {...mark.glint} />
      {KEYS.map((d, i) => (
        <path key={d} d={d} {...(i === KEYS.length - 1 ? mark.light : mark.recess)} />
      ))}
      <FacePlane plane="left" origin={[-WIDTH / 2, HALF, FRONT_H]}>
        <rect x={0.09} y={0.055} width={0.34} height={0.034} rx={0.017} {...mark.recess} />
      </FacePlane>
    </g>
  );
}

function Print({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[-SLIP_W / 2, SLIP_Y + 0.015, HEIGHT]}>
      <rect x={0.05} y={0.045} width={0.18} height={0.024} rx={0.012} {...mark.recess} />
      <rect x={0.05} y={0.095} width={0.12} height={0.024} rx={0.012} {...mark.recess} />
    </FacePlane>
  );
}

/** A card reader: a wedge with a screen and keys on its slope, and a receipt coming out of the back. */
export function PaymentTerminal({ tone = 'people', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} height={HEIGHT}>
      <Solid faces={body} tone={tone} soften={0.02} />
      <Face tone={tone} />
      <Board profile={slip} thickness={0.03} y={SLIP_Y} z={SLIP_Z} tone="neutral" rim={false} />
      <Print tone="neutral" />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
PaymentTerminal.shape = { footprint: footprint, height: HEIGHT };
