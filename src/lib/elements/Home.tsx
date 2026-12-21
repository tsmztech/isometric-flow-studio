import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { plate, Solid } from '../primitives/Solid';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.64;
const DEPTH = 0.6;
const BODY_H = 0.4;
const ROOF_H = 0.32;
const EAVE = 0.07;
const HEIGHT = BODY_H + ROOF_H + 0.06;
const CHIMNEY_X = 0.2;
const CHIMNEY_Y = -0.12;

const footprint = roundedRect(WIDTH + 2 * EAVE, DEPTH + 0.06, 0.03, 2);
const body = roundedRect(WIDTH, DEPTH, 0.03, 2);
const chimney = roundedRect(0.11, 0.11, 0.012, 1);
const roof = plate(
  [
    [-WIDTH / 2 - EAVE, 0],
    [WIDTH / 2 + EAVE, 0],
    [0, ROOF_H],
  ],
  'x',
  DEPTH + 0.06,
);

function Walls({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="left" origin={[-WIDTH / 2, DEPTH / 2, BODY_H]}>
        <rect x={0.1} y={0.15} width={0.15} height={0.25} rx={0.02} {...mark.recess} />
        <circle cx={0.215} cy={0.29} r={0.016} {...mark.glint} />
        <rect x={0.36} y={0.14} width={0.17} height={0.14} rx={0.02} {...mark.light} />
      </FacePlane>
      <FacePlane plane="left" origin={[0, DEPTH / 2 + 0.03, BODY_H]}>
        <circle cx={0} cy={-0.11} r={0.045} {...mark.recess} />
      </FacePlane>
      <FacePlane plane="right" origin={[WIDTH / 2, DEPTH / 2, BODY_H]}>
        <rect x={0.11} y={0.13} width={0.15} height={0.14} rx={0.02} {...mark.recess} />
        <rect x={0.35} y={0.13} width={0.15} height={0.14} rx={0.02} {...mark.recess} />
      </FacePlane>
    </>
  );
}

/** A little house: a steep roof with a chimney, a door, and a window with the light on. */
export function Home({ tone = 'neutral', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} shadowOutline={body} height={HEIGHT}>
      <Prism outline={body} h={BODY_H} tone={tone} />
      <Solid faces={roof} z={BODY_H} tone={tone} soften={0.014} />
      <Walls tone={tone} />
      <Prism
        outline={chimney}
        x={CHIMNEY_X}
        y={CHIMNEY_Y}
        z={BODY_H + 0.1}
        h={ROOF_H - 0.04}
        tone={tone}
      />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Home.shape = { footprint: footprint, height: HEIGHT };
