import { circle } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Sphere } from '../primitives/Sphere';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const RADIUS = 0.12;
/** An event is on its way, so it hovers above the floor. */
const HOVER = 0.16;
const CENTRE = HOVER + RADIUS;
const HEIGHT = HOVER + 2 * RADIUS;
const RINGS = [0.21, 0.31];

const footprint = circle(0.33, 14);
const ball = circle(RADIUS, 12);

/** Half of a level ring: the half behind the ball, or the half in front of it. */
function half(r: number, front: boolean): string {
  const k = r * Math.SQRT1_2;
  const a = `${k.toFixed(4)} ${(-k).toFixed(4)}`;
  const b = `${(-k).toFixed(4)} ${k.toFixed(4)}`;
  return front ? `M${a}A${r} ${r} 0 0 1 ${b}` : `M${b}A${r} ${r} 0 0 1 ${a}`;
}

function Rings({ tone, front }: { tone: ToneName; front: boolean }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, CENTRE]}>
      {RINGS.map((r, i) => (
        <path key={r} d={half(r, front)} {...mark.signal} opacity={i === 0 ? 1 : 0.55} />
      ))}
    </FacePlane>
  );
}

/** A small ball hovering above the floor with rings spreading from it: a signal that goes out to everyone listening. */
export function EventPulse({ tone = 'messaging', ...frame }: ElementProps) {
  return (
    <ElementFrame
      {...frame}
      tone={tone}
      footprint={footprint}
      shadowOutline={ball}
      height={HEIGHT}
      floating={HOVER}
    >
      <Rings tone={tone} front={false} />
      <Sphere z={CENTRE} r={RADIUS} tone={tone} />
      <Rings tone={tone} front />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
EventPulse.shape = { footprint: footprint, height: HEIGHT };
