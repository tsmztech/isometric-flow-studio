import { offsetOutline, roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { Tube } from '../primitives/Tube';
import type { Vec3 } from '../projection';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_H = 0.05;
const LENS_R = 0.27;
const RING = 0.05;
const GRIP = 0.068;
const LENS_X = -0.19;
const LENS_Z = 0.6;
const HEIGHT = LENS_Z + LENS_R + RING;

const footprint = roundedRect(0.84, 0.36, 0.12);
const base = roundedRect(0.46, 0.32, 0.09);
const BASE_X = 0.19;
const DIAGONAL = Math.SQRT1_2;
/** Where the handle meets the ring, and where it meets the floor. */
const JOIN: Vec3 = [LENS_X + LENS_R * DIAGONAL, 0, LENS_Z - LENS_R * DIAGONAL];
const FOOT: Vec3 = [JOIN[0] + (JOIN[2] - BASE_H), 0, BASE_H];
/** The ring, starting and ending where the handle hides the join. */
const ring: Vec3[] = Array.from({ length: 37 }, (_, i) => {
  const a = ((-45 + i * 10) * Math.PI) / 180;
  return [LENS_X + LENS_R * Math.cos(a), 0, LENS_Z + LENS_R * Math.sin(a)];
});

function Glass({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[LENS_X, 0, LENS_Z]}>
      <circle r={LENS_R} {...mark.recess} />
      <ellipse
        cx={-0.09}
        cy={-0.09}
        rx={0.1}
        ry={0.032}
        transform="rotate(-45 -0.09 -0.09)"
        {...mark.glint}
      />
    </FacePlane>
  );
}

/** A magnifying glass standing on the end of its handle. */
export function Search({ tone = 'neutral', ...frame }: ElementProps) {
  return (
    <ElementFrame
      {...frame}
      tone={tone}
      footprint={footprint}
      shadowOutline={offsetOutline(base, BASE_X, 0)}
      height={HEIGHT}
    >
      <Prism outline={base} x={BASE_X} h={BASE_H} tone="neutral" />
      <Glass tone={tone} />
      <Tube path={ring} r={RING} tone={tone} />
      <Tube path={[JOIN, FOOT]} r={GRIP} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Search.shape = { footprint: footprint, height: HEIGHT };
