import { circle, scaleOutline } from '../geometry/outline';
import { depthKey } from '../projection';
import { Prism } from '../primitives/Prism';
import { Sphere } from '../primitives/Sphere';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

export const BODY_R = 0.27;
const BODY_H = 0.58;
const TAPER = 0.68;
export const HEAD_R = 0.2;
export const HEAD_Z = BODY_H + HEAD_R * 0.82;
export const PEG_HEIGHT = HEAD_Z + HEAD_R;
const HEIGHT = PEG_HEIGHT;

const bodyOutline = circle(BODY_R, 14);

interface PegProps {
  x?: number;
  y?: number;
  /** Height of the surface the figure stands on. */
  z?: number;
  scale?: number;
  tone: ToneName;
}

/** One peg figure: a tapered body with a ball head. */
export function Peg({ x = 0, y = 0, z = 0, scale = 1, tone }: PegProps) {
  return (
    <g>
      <Prism
        outline={scaleOutline(bodyOutline, scale)}
        x={x}
        y={y}
        z={z}
        h={BODY_H * scale}
        topScale={TAPER}
        tone={tone}
      />
      <Sphere x={x} y={y} z={z + HEAD_Z * scale} r={HEAD_R * scale} tone={tone} />
    </g>
  );
}

const personFootprint = circle(BODY_R + 0.06, 14);

/** A single person, drawn as a peg figure. */
export function Person({ tone = 'people', ...frame }: ElementProps) {
  return (
    <ElementFrame
      {...frame}
      tone={tone}
      footprint={personFootprint}
      shadowOutline={bodyOutline}
      height={HEIGHT}
    >
      <Peg tone={tone} />
    </ElementFrame>
  );
}

const PLATFORM_R = 0.62;
const PLATFORM_H = 0.07;
const platform = circle(PLATFORM_R, 16);

/** Two figures behind, one in front; drawn back to front. */
const MEMBERS = [
  { x: -0.29, y: 0.07, scale: 0.88 },
  { x: 0.07, y: -0.29, scale: 0.88 },
  { x: 0.2, y: 0.2, scale: 1 },
].sort((a, b) => depthKey(a.x, a.y) - depthKey(b.x, b.y));

/** Three peg figures sharing a low round platform. */
export function PeopleGroup({ tone = 'people', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={platform} height={PLATFORM_H + HEIGHT}>
      <Prism outline={platform} h={PLATFORM_H} tone="neutral" />
      {MEMBERS.map((m, i) => (
        <Peg key={i} {...m} z={PLATFORM_H} tone={tone} />
      ))}
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Person.shape = { footprint: personFootprint, height: HEIGHT };
PeopleGroup.shape = { footprint: platform, height: PLATFORM_H + HEIGHT };
