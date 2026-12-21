import { useId } from 'react';
import { pathFrom, project, TRUE_SCALE, type Pt, type Vec3 } from '../projection';
import { usePen } from '../render/pen';
import { LIGHT } from '../shading';
import type { ToneName } from '../theme/types';
import { cleanId } from './Prism';

export interface TubeProps {
  /** The centreline of the bar, as points in the element's space. */
  path: Vec3[];
  /** Radius of the bar. */
  r: number;
  x?: number;
  y?: number;
  z?: number;
  tone: ToneName;
}

/** Points along an arch standing in the plane of the x axis: up one leg, over, down the other. */
export function arch(halfSpan: number, legHeight: number, steps = 16): Vec3[] {
  const pts: Vec3[] = [[-halfSpan, 0, 0]];
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI - (i / steps) * Math.PI;
    pts.push([halfSpan * Math.cos(a), 0, legHeight + halfSpan * Math.sin(a)]);
  }
  pts.push([halfSpan, 0, 0]);
  return pts;
}

/**
 * A round bar that follows a path: a handle, a hoop, a pipe. Seen from this
 * view a round bar is as wide as a ball of the same radius everywhere along
 * its length, so its outline is the centreline pushed out to both sides.
 * The ends are cut flat; they are meant to disappear into another part.
 */
export function Tube({ path, r, x = 0, y = 0, z = 0, tone }: TubeProps) {
  const pen = usePen(tone);
  const { fam, style } = pen;
  const clipId = cleanId(useId());
  const radius = r * TRUE_SCALE;

  const centre = path.map((p) => project(x + p[0], y + p[1], z + p[2]));
  const left: Pt[] = [];
  const right: Pt[] = [];
  centre.forEach((p, i) => {
    const a = centre[Math.max(0, i - 1)];
    const b = centre[Math.min(centre.length - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = (-(b.y - a.y) / len) * radius;
    const ny = ((b.x - a.x) / len) * radius;
    left.push({ x: p.x + nx, y: p.y + ny });
    right.push({ x: p.x - nx, y: p.y - ny });
  });
  const outline = pathFrom([...left, ...right.reverse()]);

  if (style !== 'solid') {
    return <path d={outline} {...pen.edge} fill={pen.face(fam.left)} />;
  }

  // The lit side of the bar is the side towards the library light, as seen on screen.
  const towards = project(LIGHT[0], LIGHT[1], LIGHT[2]);
  const len = Math.hypot(towards.x, towards.y) || 1;
  const shift = (amount: number) =>
    pathFrom(
      centre.map((p) => ({
        x: p.x + (towards.x / len) * radius * amount,
        y: p.y + (towards.y / len) * radius * amount,
      })),
      false,
    );

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <path d={outline} />
        </clipPath>
      </defs>
      <path d={outline} fill={fam.left} />
      <g clipPath={`url(#${clipId})`} fill="none" strokeLinejoin="round">
        <path d={shift(-0.75)} stroke={fam.right} strokeWidth={radius * 0.9} />
        <path d={shift(0.6)} stroke={fam.top} strokeWidth={radius * 0.75} />
      </g>
    </g>
  );
}
