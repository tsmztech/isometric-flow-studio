import { offsetOutline, roundedRect } from '../geometry/outline';
import { pathFrom, project } from '../projection';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { plate, Solid } from '../primitives/Solid';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.82;
const DEPTH = 0.62;
/** The building stands back so its awning stays on the tile. */
const BACK = -0.11;
const FRONT = BACK + DEPTH / 2;
const BODY_H = 0.5;
const SIGN_H = 0.17;
const HEIGHT = BODY_H + SIGN_H;
/** The awning: where it meets the wall, and where its edge hangs. */
const REACH = 0.25;
const AWNING_TOP = 0.4;
const AWNING_LOW = 0.29;
const LIP = 0.05;
const STRIPES = 7;

const footprint = roundedRect(WIDTH + 0.02, 0.9, 0.05, 3);
const body = roundedRect(WIDTH, DEPTH, 0.04, 3);
const sign = offsetOutline(roundedRect(0.46, SIGN_H + 0.03, 0.04, 3), 0, SIGN_H / 2 - 0.015);
const awning = plate(
  [
    [FRONT - 0.02, AWNING_TOP],
    [FRONT + REACH, AWNING_LOW],
    [FRONT + REACH, AWNING_LOW - LIP],
    [FRONT - 0.02, AWNING_TOP - LIP],
  ],
  'y',
  WIDTH,
);

/** Every other stripe of the awning: down the slope, then down the hanging edge. */
const STRIPE_PATHS = Array.from({ length: STRIPES }, (_, i) => i)
  .filter((i) => i % 2 === 0)
  .map((i) => {
    const a = -WIDTH / 2 + (i * WIDTH) / STRIPES;
    const b = a + WIDTH / STRIPES;
    return pathFrom([
      project(a, FRONT, AWNING_TOP),
      project(b, FRONT, AWNING_TOP),
      project(b, FRONT + REACH, AWNING_LOW),
      project(b, FRONT + REACH, AWNING_LOW - LIP),
      project(a, FRONT + REACH, AWNING_LOW - LIP),
      project(a, FRONT + REACH, AWNING_LOW),
    ]);
  });

function Front({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="left" origin={[-WIDTH / 2, FRONT, BODY_H]}>
        <rect x={0.07} y={0.17} width={0.4} height={0.26} rx={0.02} {...mark.recess} />
        <rect x={0.11} y={0.3} width={0.14} height={0.03} rx={0.015} {...mark.glint} />
        <rect x={0.55} y={0.17} width={0.2} height={0.33} rx={0.02} {...mark.recess} />
        <circle cx={0.59} cy={0.36} r={0.018} {...mark.glint} />
      </FacePlane>
      <FacePlane plane="right" origin={[WIDTH / 2, FRONT, BODY_H]}>
        <rect x={0.2} y={0.14} width={0.26} height={0.2} rx={0.02} {...mark.recess} />
      </FacePlane>
    </>
  );
}

function Stripes({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      {STRIPE_PATHS.map((d) => (
        <path key={d} d={d} {...mark.glint} />
      ))}
    </>
  );
}

function Sign({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[-0.23, FRONT - 0.07, HEIGHT]}>
      <rect x={0.07} y={0.055} width={0.32} height={0.055} rx={0.027} {...mark.light} />
    </FacePlane>
  );
}

/** A small shop: a striped awning over a wide window and a door, and a sign on the roof. */
export function Store({ tone = 'neutral', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} height={HEIGHT}>
      <Prism outline={body} y={BACK} h={BODY_H} tone={tone} />
      <Board profile={sign} thickness={0.06} y={FRONT - 0.1} z={BODY_H} tone={tone} />
      <Sign tone={tone} />
      <Front tone={tone} />
      <Solid faces={awning} tone={tone} soften={0.012} />
      <Stripes tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Store.shape = { footprint: footprint, height: HEIGHT };
