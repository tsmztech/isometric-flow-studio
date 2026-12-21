import { circle } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { Sphere } from '../primitives/Sphere';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_R = 0.3;
const BASE_H = 0.1;
const MAST_R = 0.065;
const MAST_H = 0.58;
const TIP_R = 0.08;
const TIP_Z = BASE_H + MAST_H + TIP_R * 0.6;
const HEIGHT = TIP_Z + TIP_R;
const RINGS = [0.2, 0.34];

const base = circle(BASE_R, 14);
const mast = circle(MAST_R, 8);
const footprint = circle(0.4, 14);

/** The signal: rings in the air around the tip of the mast, level with the floor. */
function Signal({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, TIP_Z]}>
      {RINGS.map((r) => (
        <circle key={r} r={r} {...mark.signal} />
      ))}
    </FacePlane>
  );
}

/** A transmitter mast with signal rings spreading from its tip: one event, sent to everyone listening. */
export function Topic({ tone = 'messaging', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} shadowOutline={base} height={HEIGHT}>
      <Prism outline={base} h={BASE_H} topScale={0.85} tone={tone} />
      <Prism outline={mast} z={BASE_H} h={MAST_H} topScale={0.5} tone={tone} rim={false} />
      <Sphere z={TIP_Z} r={TIP_R} tone={tone} />
      <Signal tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Topic.shape = { footprint: footprint, height: HEIGHT };
