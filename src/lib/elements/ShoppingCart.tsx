import { circle, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { plate, Solid } from '../primitives/Solid';
import { Tube } from '../primitives/Tube';
import type { Vec3 } from '../projection';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WHEEL_R = 0.075;
const FLOOR_Z = 0.2;
const RIM_Z = 0.58;
const HALF_W = 0.23;
/** The basket seen from the side: wider at the rim than at the floor. */
const BACK = { low: -0.3, rim: -0.4 };
const FRONT = { low: 0.22, rim: 0.28 };
const HANDLE_X = 0.46;
const HANDLE_Z = 0.86;
const HEIGHT = HANDLE_Z + 0.03;

const footprint = roundedRect(0.92, 0.56, 0.1);
const shadow = roundedRect(0.66, 0.48, 0.06);
const basket = plate(
  [
    [BACK.low, FLOOR_Z],
    [FRONT.low, FLOOR_Z],
    [FRONT.rim, RIM_Z],
    [BACK.rim, RIM_Z],
  ],
  'x',
  2 * HALF_W,
);
const frame = roundedRect(0.46, 2 * HALF_W - 0.08, 0.03, 2);
const wheel = [...circle(WHEEL_R, 8)].map((p) => ({ x: p.x, y: p.y + WHEEL_R }));
const WHEELS = [-0.23, 0.15];
const ARM_Y = HALF_W - 0.04;
/** The push bar, and the two arms that hold it out from the rim. */
const arm = (y: number): Vec3[] => [
  [FRONT.rim - 0.03, y, RIM_Z - 0.04],
  [HANDLE_X, y, HANDLE_Z],
];
const bar: Vec3[] = [
  [HANDLE_X, -ARM_Y - 0.03, HANDLE_Z],
  [HANDLE_X, ARM_Y + 0.03, HANDLE_Z],
];

/** The wire of the basket, on the side that faces the viewer. */
const DROP = RIM_Z - FLOOR_Z;
const side = (depth: number) => {
  const t = depth / DROP;
  const left = (BACK.low - BACK.rim) * t;
  const right = FRONT.rim - BACK.rim + (FRONT.low - FRONT.rim) * t;
  return [left, right];
};
const WIRES = [
  ...[0.12, 0.25].map((d) => {
    const [l, r] = side(d);
    return `M${l + 0.03} ${d}L${r - 0.03} ${d}`;
  }),
  ...[0.25, 0.5, 0.75].map((f) => {
    const [l0, r0] = side(0.03);
    const [l1, r1] = side(DROP - 0.03);
    return `M${l0 + (r0 - l0) * f} 0.03L${l1 + (r1 - l1) * f} ${DROP - 0.03}`;
  }),
].join('');

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  const w = FRONT.rim - BACK.rim;
  return (
    <>
      <FacePlane plane="top" origin={[BACK.rim, -HALF_W, RIM_Z]}>
        <rect
          x={0.045}
          y={0.045}
          width={w - 0.09}
          height={2 * HALF_W - 0.09}
          rx={0.03}
          {...mark.recess}
        />
      </FacePlane>
      <FacePlane plane="left" origin={[BACK.rim, HALF_W, RIM_Z]}>
        <path d={WIRES} {...mark.line} />
      </FacePlane>
    </>
  );
}

/** A shopping trolley: an open wire basket on four wheels, with a push bar. */
export function ShoppingCart({ tone = 'neutral', ...rest }: ElementProps) {
  const wheels = (y: number) =>
    WHEELS.map((x) => (
      <Board key={x} profile={wheel} thickness={0.05} x={x} y={y} tone={tone} rim={false} />
    ));
  return (
    <ElementFrame
      {...rest}
      tone={tone}
      footprint={footprint}
      shadowOutline={shadow}
      height={HEIGHT}
    >
      {wheels(-HALF_W + 0.04)}
      <Prism outline={frame} x={-0.04} z={0.09} h={FLOOR_Z - 0.09} tone={tone} rim={false} />
      {wheels(HALF_W - 0.04)}
      <Solid faces={basket} tone={tone} soften={0.02} />
      <Marks tone={tone} />
      <Tube path={arm(-ARM_Y)} r={0.03} tone={tone} />
      <Tube path={arm(ARM_Y)} r={0.03} tone={tone} />
      <Tube path={bar} r={0.042} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
ShoppingCart.shape = { footprint: footprint, height: HEIGHT };
