import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.9;
const DEPTH = 0.4;
const SILL_H = 0.05;
const POST_W = 0.2;
const POST_H = 0.52;
const BEAM_H = 0.2;
const HEIGHT = SILL_H + POST_H + BEAM_H;
const POST_Y = (WIDTH - POST_W) / 2 - 0.02;

/** The gate spans the grid's y axis, so traffic along the x axis passes through it. */
const sill = roundedRect(DEPTH, WIDTH, 0.06);
const post = roundedRect(DEPTH - 0.08, POST_W, 0.04);
const beam = roundedRect(DEPTH, WIDTH, 0.06);

function BeamFace({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="right" origin={[DEPTH / 2, WIDTH / 2, HEIGHT]}>
      <rect x={0.27} y={0.075} width={0.36} height={0.05} rx={0.025} {...mark.recess} />
      <circle cx={0.16} cy={0.1} r={0.032} {...mark.light} />
      <circle cx={0.74} cy={0.1} r={0.032} {...mark.glint} />
    </FacePlane>
  );
}

/** A gateway to walk through: two posts and a beam over a sill. Every call passes under it. */
export function ApiGateway({ tone = 'network', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={sill} height={HEIGHT}>
      <Prism outline={sill} h={SILL_H} tone={tone} rim={false} />
      <Prism outline={post} y={-POST_Y} z={SILL_H} h={POST_H} tone={tone} rim={false} />
      <Prism outline={post} y={POST_Y} z={SILL_H} h={POST_H} tone={tone} rim={false} />
      <Prism outline={beam} z={SILL_H + POST_H} h={BEAM_H} tone={tone} />
      <BeamFace tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
ApiGateway.shape = { footprint: sill, height: HEIGHT };
