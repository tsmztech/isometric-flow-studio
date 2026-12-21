import { useId } from 'react';
import { reach, visibleRun, type OutlinePt } from '../geometry/outline';
import { pathFrom, project, type Pt } from '../projection';
import { usePen } from '../render/pen';
import { toneColor, tonePosition } from '../shading';
import type { ToneName } from '../theme/types';

export interface PrismProps {
  /** Footprint, centred on the local origin. */
  outline: OutlinePt[];
  x?: number;
  y?: number;
  /** Height of the base above the floor. */
  z?: number;
  h: number;
  tone: ToneName;
  /** Below 1 tapers the solid towards its top (a frustum). */
  topScale?: number;
  /** Highlight along the front top edge. */
  rim?: boolean;
  /** A recess is a sunken gap between parts, painted in the detail colour. */
  variant?: 'solid' | 'recess';
  /** Draw only the wall or only the top, for when other parts sit between them. */
  parts?: 'all' | 'wall' | 'top';
}

export const cleanId = (id: string) => `iso${id.replace(/[^a-zA-Z0-9]/g, '')}`;

/** A wall turns sharply enough here to show as an edge line. */
const CREASE = Math.cos((35 * Math.PI) / 180);

/**
 * The library's basic solid: any convex footprint pushed straight up. Blocks,
 * slabs, cylinders and tapered pegs are all prisms with different outlines.
 * Only the visible faces are drawn: the wall facing the viewer, then the top.
 *
 * In the hollow style the same faces are also drawn as edge lines:
 * the wall's silhouette, the top, and any sharp corner in between.
 */
export function Prism({
  outline,
  x = 0,
  y = 0,
  z = 0,
  h,
  tone,
  topScale = 1,
  rim = true,
  variant = 'solid',
  parts = 'all',
}: PrismProps) {
  const pen = usePen(tone);
  const { fam, style } = pen;
  const gradId = cleanId(useId());

  const low = (p: OutlinePt) => project(x + p.x, y + p.y, z);
  const high = (p: OutlinePt) => project(x + p.x * topScale, y + p.y * topScale, z + h);

  const run = visibleRun(outline);
  const bottom = run.map(low);
  const topEdge = run.map(high);
  const wall = pathFrom([...bottom, ...[...topEdge].reverse()]);
  const top = pathFrom(outline.map(high));

  const x1 = bottom[0].x;
  const x2 = bottom[bottom.length - 1].x;
  const span = x2 - x1 || 1;
  const slope = ((1 - topScale) * reach(outline)) / h;
  const recess = variant === 'recess';
  const topFill = pen.face(recess ? fam.right : fam.top);
  const lined = style !== 'solid';

  if (parts === 'top') {
    return <path d={top} {...(lined ? pen.edge : {})} fill={topFill} />;
  }

  // Sharp corners, where the wall shows a vertical edge.
  const creases: Pt[][] = [];
  if (lined && !recess) {
    const count = outline.length;
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % count];
      const visible = p.nx + p.ny > 1e-9 || q.nx + q.ny > 1e-9;
      if (visible && p.nx * q.nx + p.ny * q.ny < CREASE) creases.push([low(p), high(p)]);
    });
  }
  return (
    <g>
      <defs>
        <linearGradient id={gradId} gradientUnits="userSpaceOnUse" x1={x1} y1={0} x2={x2} y2={0}>
          {run.map((p, i) => (
            <stop
              key={i}
              offset={Math.min(1, Math.max(0, (bottom[i].x - x1) / span))}
              stopColor={
                recess
                  ? pen.face(lined ? fam.line : fam.detail)
                  : pen.face(toneColor(fam, tonePosition([p.nx, p.ny, slope])))
              }
            />
          ))}
        </linearGradient>
      </defs>
      <path d={wall} {...(lined ? pen.edge : {})} fill={`url(#${gradId})`} />
      {creases.map((line, i) => (
        <path key={i} d={pathFrom(line, false)} {...pen.edge} />
      ))}
      {parts === 'all' && <path d={top} {...(lined ? pen.edge : {})} fill={topFill} />}
      {rim && !recess && !lined && (
        <path
          d={pathFrom(topEdge, false)}
          fill="none"
          stroke={fam.rim}
          strokeWidth={0.022}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}
