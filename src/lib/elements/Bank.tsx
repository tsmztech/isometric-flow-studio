import { circle, roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { plate, Solid } from '../primitives/Solid';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.96;
const DEPTH = 0.8;
const STEP_H = 0.06;
const FLOOR = 2 * STEP_H;
const COLUMN_H = 0.36;
const BEAM_Z = FLOOR + COLUMN_H;
const BEAM_H = 0.07;
const ROOF_Z = BEAM_Z + BEAM_H;
const ROOF_H = 0.2;
const HEIGHT = ROOF_Z + ROOF_H;
const HALL_W = 0.72;
const HALL_D = 0.5;
const HALL_Y = -0.07;
const ROOF_W = 0.9;
const ROOF_D = 0.72;
const COLUMN_Y = 0.25;
const COLUMNS = [-0.33, -0.11, 0.11, 0.33];

const base = roundedRect(WIDTH, DEPTH, 0.03, 2);
const step = roundedRect(WIDTH - 0.08, DEPTH - 0.08, 0.03, 2);
const hall = roundedRect(HALL_W, HALL_D, 0.02, 2);
const column = circle(0.05, 8);
const beam = roundedRect(ROOF_W, ROOF_D, 0.02, 2);
const roof = plate(
  [
    [-ROOF_W / 2, 0],
    [ROOF_W / 2, 0],
    [0, ROOF_H],
  ],
  'x',
  ROOF_D,
);

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[0, ROOF_D / 2, ROOF_Z]}>
      <circle cx={0} cy={-0.075} r={0.048} {...mark.light} />
    </FacePlane>
  );
}

function Door({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[0, HALL_Y + HALL_D / 2, BEAM_Z]}>
      <rect x={-0.075} y={0.1} width={0.15} height={COLUMN_H - 0.1} rx={0.02} {...mark.recess} />
    </FacePlane>
  );
}

/** A temple front: steps, a row of columns and a triangular roof with a coin in it. */
export function Bank({ tone = 'neutral', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={base} height={HEIGHT}>
      <Prism outline={base} h={STEP_H} tone={tone} />
      <Prism outline={step} z={STEP_H} h={STEP_H} tone={tone} />
      <Prism outline={hall} y={HALL_Y} z={FLOOR} h={COLUMN_H} tone={tone} />
      <Door tone={tone} />
      {COLUMNS.map((x) => (
        <Prism key={x} outline={column} x={x} y={COLUMN_Y} z={FLOOR} h={COLUMN_H} tone={tone} />
      ))}
      <Prism outline={beam} z={BEAM_Z} h={BEAM_H} tone={tone} />
      <Solid faces={roof} z={ROOF_Z} tone={tone} soften={0.014} />
      <Marks tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Bank.shape = { footprint: base, height: HEIGHT };
