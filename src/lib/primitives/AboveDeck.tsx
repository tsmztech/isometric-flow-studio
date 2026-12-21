import { useId, type ReactNode } from 'react';
import { visibleRun, type OutlinePt } from '../geometry/outline';
import { pathFrom, project } from '../projection';
import { cleanId } from './Prism';

export interface AboveDeckProps {
  /** Outline of the deck the children rise out of. */
  outline: OutlinePt[];
  /** Height of the deck. */
  z: number;
  children: ReactNode;
}

/**
 * Hides whatever falls below the front edge of a deck, so rounded forms can
 * rise out of a flat-topped body as if they were one piece with it.
 */
export function AboveDeck({ outline, z, children }: AboveDeckProps) {
  const id = cleanId(useId());
  const edge = visibleRun(outline).map((p) => project(p.x, p.y, z));
  const first = edge[0];
  const last = edge[edge.length - 1];
  const far = 6;
  const region = pathFrom([
    ...edge,
    { x: last.x + far, y: last.y },
    { x: last.x + far, y: first.y - far },
    { x: first.x - far, y: first.y - far },
    { x: first.x - far, y: first.y },
  ]);
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <path d={region} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>{children}</g>
    </g>
  );
}
