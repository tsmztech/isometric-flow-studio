import { outlinePath, polygon } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const RADIUS = 0.46;
const BASE_H = 0.3;
const GAP = 0.06;
const LID_H = 0.13;
const HEIGHT = BASE_H + GAP + LID_H;

const body = polygon(6, RADIUS, 0.06);
const spacer = polygon(6, RADIUS - 0.08, 0.04);
const panel = outlinePath(polygon(6, RADIUS - 0.17, 0.04));

function Lid({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
      <path d={panel} {...mark.panel} />
      <circle r={0.055} {...mark.light} />
    </FacePlane>
  );
}

/** A six-sided module with a lid: one service among many, compact enough to tile. */
export function Service({ tone = 'compute', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={BASE_H} tone={tone} />
      <Prism outline={spacer} z={BASE_H} h={GAP} tone={tone} variant="recess" rim={false} />
      <Prism outline={body} z={BASE_H + GAP} h={LID_H} tone={tone} />
      <Lid tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Service.shape = { footprint: body, height: HEIGHT };
