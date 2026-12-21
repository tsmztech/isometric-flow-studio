import { outlinePath, polygon } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const RADIUS = 0.46;
const BASE_H = 0.52;
const GAP = 0.06;
const LID_H = 0.13;
const HEIGHT = BASE_H + GAP + LID_H;
/** Distance from the centre to the middle of the face that looks at the viewer. */
const FACE = (RADIUS * Math.cos(Math.PI / 6)) / Math.SQRT2;

const body = polygon(6, RADIUS, 0.06);
const spacer = polygon(6, RADIUS - 0.08, 0.04);
const panel = outlinePath(polygon(6, RADIUS - 0.17, 0.04));

/** Head and shoulders. */
const SHOULDERS = 'M-0.085 0.37A0.085 0.1 0 0 1 0.085 0.37Z';

function Badge({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="front" origin={[FACE, FACE, BASE_H]}>
      <rect x={-0.135} y={0.075} width={0.27} height={0.36} rx={0.04} {...mark.recess} />
      <circle cx={0} cy={0.2} r={0.052} {...mark.light} />
      <path d={SHOULDERS} {...mark.light} />
    </FacePlane>
  );
}

function Lid({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
      <path d={panel} {...mark.panel} />
      <circle r={0.055} {...mark.light} />
    </FacePlane>
  );
}

/** A tall six-sided service wearing an identity badge on its front: it checks who is calling. */
export function AuthService({ tone = 'security', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={BASE_H} tone={tone} />
      <Badge tone={tone} />
      <Prism outline={spacer} z={BASE_H} h={GAP} tone={tone} variant="recess" rim={false} />
      <Prism outline={body} z={BASE_H + GAP} h={LID_H} tone={tone} />
      <Lid tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
AuthService.shape = { footprint: body, height: HEIGHT };
