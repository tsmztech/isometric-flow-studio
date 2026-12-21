import { pathFrom, project, type Vec3 } from '../projection';
import { usePen } from '../render/pen';
import { isFacing, toneColor, tonePosition } from '../shading';
import type { ToneName } from '../theme/types';

export interface SolidProps {
  /** Flat faces of a convex solid, each wound counter-clockwise seen from outside. */
  faces: Vec3[][];
  x?: number;
  y?: number;
  z?: number;
  tone: ToneName;
  /** Corner softening, in grid units. */
  soften?: number;
}

function faceNormal(face: Vec3[]): Vec3 {
  const [a, b, c] = face;
  const u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}

/**
 * A faceted convex solid. Faces turned away from the viewer are skipped; the
 * rest are shaded from the library light by their slant. Used where a shape
 * has sloping faces a prism cannot describe.
 */
export function Solid({ faces, x = 0, y = 0, z = 0, tone, soften = 0.035 }: SolidProps) {
  const pen = usePen(tone);
  const { fam, style } = pen;
  const shape = (face: Vec3[]) => pathFrom(face.map((p) => project(x + p[0], y + p[1], z + p[2])));
  const facing = faces.map((face) => isFacing(faceNormal(face)));

  if (style !== 'solid') {
    return (
      <g>
        {faces.map((face, i) =>
          facing[i] ? (
            <path
              key={i}
              d={shape(face)}
              {...pen.edge}
              fill={pen.face(toneColor(fam, tonePosition(faceNormal(face))))}
            />
          ) : null,
        )}
      </g>
    );
  }

  return (
    <g strokeLinejoin="round">
      {faces.map((face, i) => {
        if (!facing[i]) return null;
        const fill = toneColor(fam, tonePosition(faceNormal(face)));
        return <path key={i} d={shape(face)} fill={fill} stroke={fill} strokeWidth={soften} />;
      })}
    </g>
  );
}

/**
 * Two square pyramids joined at their bases, with the square aligned to the
 * grid. Its outline on screen is a symmetrical diamond.
 */
export function bipyramid(half: number, rise: number): Vec3[][] {
  const front: Vec3 = [half, half, 0];
  const right: Vec3 = [half, -half, 0];
  const back: Vec3 = [-half, -half, 0];
  const left: Vec3 = [-half, half, 0];
  const top: Vec3 = [0, 0, rise];
  const bottom: Vec3 = [0, 0, -rise];
  const ring = [front, left, back, right];
  const faces: Vec3[][] = [];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length];
    faces.push([top, p, q]);
    faces.push([bottom, q, p]);
  });
  return faces;
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const centroid = (pts: Vec3[]): Vec3 => {
  const sum = pts.reduce<[number, number, number]>(
    (m, p) => [m[0] + p[0], m[1] + p[1], m[2] + p[2]],
    [0, 0, 0],
  );
  return [sum[0] / pts.length, sum[1] / pts.length, sum[2] / pts.length];
};

/** Turn every face of a convex solid so it is wound as seen from outside. */
function outward(faces: Vec3[][]): Vec3[][] {
  const middle = centroid(faces.flat());
  return faces.map((face) => {
    const n = faceNormal(face);
    const out = sub(centroid(face), middle);
    return n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? [...face].reverse() : face;
  });
}

/**
 * A flat board standing upright: a convex profile drawn in a vertical plane,
 * as [distance along the axis, height] pairs, given a thickness. The board is
 * centred on the plane through the local origin.
 */
export function plate(profile: [number, number][], along: 'x' | 'y', thickness: number): Vec3[][] {
  const t = thickness / 2;
  const at = (u: number, side: number, z: number): Vec3 =>
    along === 'x' ? [u, side, z] : [side, u, z];
  const front = profile.map(([u, z]) => at(u, t, z));
  const back = profile.map(([u, z]) => at(u, -t, z));
  const faces: Vec3[][] = [front, back];
  profile.forEach((_, i) => {
    const j = (i + 1) % profile.length;
    faces.push([front[i], front[j], back[j], back[i]]);
  });
  return outward(faces);
}
