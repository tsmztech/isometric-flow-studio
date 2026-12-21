import { circle } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { Solid } from '../primitives/Solid';
import type { Vec3 } from '../projection';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_R = 0.33;
const BASE_H = 0.1;
const RISE = 0.4;
const SPAN = 0.35;
const WAIST = 0.085;
const THICK = 0.08;
/** The lowest point of the star is let a little way into the base. */
const STAR_Z = BASE_H + RISE - 0.025;
const HEIGHT = STAR_Z + RISE;

const base = circle(BASE_R, 14);

/**
 * A four-pointed star standing upright and facing the viewer squarely, centred
 * on the local origin. `rise` is the length of the upright points, `span` of
 * the level ones, and `waist` how far in the corners between them sit.
 *
 * It is not convex, so the faces are listed back to front: the far face, the
 * edges, then the near face.
 */
export function sparkle(rise: number, span: number, waist: number, thickness: number): Vec3[][] {
  const pts: [number, number][] = [
    [-waist, -waist],
    [0, -rise],
    [waist, -waist],
    [span, 0],
    [waist, waist],
    [0, rise],
    [-waist, waist],
    [-span, 0],
  ];
  // Across the star runs along the screen; its thickness runs straight away from the viewer.
  const h = Math.SQRT1_2;
  const t = (thickness / 2) * h;
  const near = (p: [number, number]): Vec3 => [p[0] * h + t, -p[0] * h + t, p[1]];
  const far = (p: [number, number]): Vec3 => [p[0] * h - t, -p[0] * h - t, p[1]];
  const edges = pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length];
    return [near(p), near(q), far(q), far(p)];
  });
  // Each face starts on a point of the star, so its first corner turns the way the whole face does.
  const front = [2, 1, 0, 7, 6, 5, 4, 3].map((i) => near(pts[i]));
  return [pts.map(far), ...edges, front];
}

const star = sparkle(RISE, SPAN, WAIST, THICK);

function Lid({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, BASE_H]}>
      <circle r={BASE_R - 0.07} {...mark.panel} />
    </FacePlane>
  );
}

/** A four-pointed star standing on a round base: the mark people know as "made by AI". */
export function AiModel({ tone = 'compute', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={base} height={HEIGHT}>
      <Prism outline={base} h={BASE_H} tone={tone} />
      <Lid tone={tone} />
      <Solid faces={star} z={STAR_Z} tone={tone} soften={0.014} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
AiModel.shape = { footprint: base, height: HEIGHT };
