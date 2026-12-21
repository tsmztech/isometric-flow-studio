import { circle, roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const LENGTH = 1;
const WIDTH = 0.4;
const BELT_H = 0.12;
const SEAM = 0.02;
const HOUSE_L = 0.28;
/** The machine stands a little forward of the middle, so what goes in can be seen behind it. */
const HOUSE_X = 0.06;
const HOUSE_H = 0.34;
const HOUSE_Z = BELT_H + SEAM;
const HEIGHT = HOUSE_Z + HOUSE_H;
const IN_X = -0.35;
const OUT_X = 0.37;

const belt = roundedRect(LENGTH, WIDTH, WIDTH / 2, 8);
const house = roundedRect(HOUSE_L, WIDTH, 0.05, 3);
const seam = roundedRect(HOUSE_L - 0.03, WIDTH - 0.03, 0.04, 3);
/** What goes in is square; what comes out is round. */
const before = roundedRect(0.17, 0.17, 0.025, 2);
const after = circle(0.095, 8);

const CHEVRONS = 'M0.07 0.09L0.14 0.17L0.07 0.25M0.16 0.09L0.23 0.17L0.16 0.25';

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="left" origin={[HOUSE_X - HOUSE_L / 2, WIDTH / 2, HEIGHT]}>
        <path d={CHEVRONS} {...mark.bold} />
      </FacePlane>
      <FacePlane plane="top" origin={[HOUSE_X, 0, HEIGHT]}>
        <rect x={-0.085} y={-0.13} width={0.17} height={0.26} rx={0.035} {...mark.panel} />
        <circle r={0.04} {...mark.light} />
      </FacePlane>
    </>
  );
}

function Surface({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, BELT_H]}>
      <rect
        x={-LENGTH / 2 + 0.06}
        y={-WIDTH / 2 + 0.06}
        width={LENGTH - 0.12}
        height={WIDTH - 0.12}
        rx={WIDTH / 2 - 0.06}
        {...mark.panel}
      />
    </FacePlane>
  );
}

/**
 * A conveyor running through a machine: a square piece goes in at the back
 * and a round one comes out at the front. Data moved, and changed on the way.
 */
export function DataPipeline({ tone = 'messaging', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={belt} height={HEIGHT}>
      <Prism outline={belt} h={BELT_H} tone={tone} />
      <Surface tone={tone} />
      <Prism outline={before} x={IN_X} z={BELT_H} h={0.17} tone={tone} />
      <Prism outline={seam} x={HOUSE_X} z={BELT_H} h={SEAM} tone={tone} variant="recess" />
      <Prism outline={house} x={HOUSE_X} z={HOUSE_Z} h={HOUSE_H} tone={tone} />
      <Marks tone={tone} />
      <Prism outline={after} x={OUT_X} z={BELT_H} h={0.15} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
DataPipeline.shape = { footprint: belt, height: HEIGHT };
