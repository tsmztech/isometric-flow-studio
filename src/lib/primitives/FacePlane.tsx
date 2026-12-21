import type { ReactNode } from 'react';
import { project, type Vec3 } from '../projection';

export interface FacePlaneProps {
  /**
   * top: children use grid x and y.
   * left: a face looking +y. x runs along the face, y runs down from the origin.
   * right: a face looking +x. x runs along the face away from the front corner, y runs down.
   * front: a face looking straight at the viewer, between +x and +y. x runs along the
   *   face to the right, y runs down.
   */
  plane: 'top' | 'left' | 'right' | 'front';
  /** Where the plane's (0, 0) sits in the element's space. */
  origin: Vec3;
  children: ReactNode;
}

/**
 * Lets surface details (slots, lights, glyphs) be drawn flat, in grid units,
 * and placed onto a face. The transform is built from the projection of the
 * face's own axes, so details foreshorten exactly like the face they sit on.
 */
export function FacePlane({ plane, origin, children }: FacePlaneProps) {
  const o = project(origin[0], origin[1], origin[2]);
  const ex =
    plane === 'right'
      ? project(0, -1, 0)
      : plane === 'front'
        ? project(Math.SQRT1_2, -Math.SQRT1_2, 0)
        : project(1, 0, 0);
  const ey = plane === 'top' ? project(0, 1, 0) : project(0, 0, -1);
  return (
    <g transform={`matrix(${ex.x} ${ex.y} ${ey.x} ${ey.y} ${o.x} ${o.y})`}>{children}</g>
  );
}
