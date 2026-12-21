import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { plate, Solid } from '../primitives/Solid';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 1;
const DEPTH = 0.68;
/** The shed stands back to leave room for the crates at its door. */
const BACK = -0.12;
const FRONT = BACK + DEPTH / 2;
const BODY_H = 0.38;
const ROOF_H = 0.15;
const HEIGHT = BODY_H + ROOF_H;
const CRATE = 0.17;
const CRATE_X = 0.3;
const CRATE_Y = FRONT + 0.13;

const footprint = roundedRect(WIDTH + 0.02, 0.94, 0.04, 3);
const body = roundedRect(WIDTH, DEPTH, 0.03, 2);
const crate = roundedRect(CRATE, CRATE, 0.02, 2);
const smallCrate = roundedRect(0.12, 0.12, 0.02, 2);
const roof = plate(
  [
    [BACK - DEPTH / 2 - 0.03, 0],
    [FRONT + 0.03, 0],
    [BACK, ROOF_H],
  ],
  'y',
  WIDTH + 0.04,
);
const SLATS = [0, 1, 2, 3].map((i) => 0.135 + i * 0.062);

function Walls({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="left" origin={[-WIDTH / 2, FRONT, BODY_H]}>
        <rect x={0.1} y={0.09} width={0.46} height={0.29} rx={0.02} {...mark.recess} />
        {SLATS.map((y) => (
          <rect key={y} x={0.13} y={y} width={0.4} height={0.02} rx={0.01} {...mark.glint} />
        ))}
        <circle cx={0.33} cy={0.045} r={0.022} {...mark.light} />
      </FacePlane>
      <FacePlane plane="right" origin={[WIDTH / 2, FRONT, BODY_H]}>
        {[0.1, 0.28, 0.46].map((x) => (
          <rect key={x} x={x} y={0.07} width={0.12} height={0.08} rx={0.015} {...mark.recess} />
        ))}
      </FacePlane>
    </>
  );
}

function Tape({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[CRATE_X, CRATE_Y, CRATE]}>
      <rect x={-CRATE / 2} y={-0.018} width={CRATE} height={0.036} {...mark.panel} />
    </FacePlane>
  );
}

/** A wide shed with a shallow roof and a big roller door, and two crates waiting outside. */
export function Warehouse({ tone = 'neutral', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} height={HEIGHT}>
      <Prism outline={body} y={BACK} h={BODY_H} tone={tone} />
      <Walls tone={tone} />
      <Solid faces={roof} z={BODY_H} tone={tone} soften={0.014} />
      <Prism outline={smallCrate} x={CRATE_X - 0.2} y={CRATE_Y + 0.02} h={0.12} tone={tone} />
      <Prism outline={crate} x={CRATE_X} y={CRATE_Y} h={CRATE} tone={tone} />
      <Tape tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Warehouse.shape = { footprint: footprint, height: HEIGHT };
