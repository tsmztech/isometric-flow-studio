import { useId } from 'react';
import { pathFrom, project, TRUE_SCALE, type Vec3 } from '../projection';
import { usePen } from '../render/pen';
import { LIGHT, VIEW } from '../shading';
import type { ToneName } from '../theme/types';
import { cleanId } from './Prism';

export interface SphereProps {
  x?: number;
  y?: number;
  /** Height of the centre above the floor. */
  z: number;
  r: number;
  tone: ToneName;
  /** Soft spheres have gentler shading and no bright spot: for matte, cloudy forms. */
  soft?: boolean;
  /** Lines drawn on the surface, as on a globe. Angles are in degrees. */
  lines?: { latitudes?: number[]; meridians?: number[] };
}

const LINE_STEPS = 72;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** The point on a unit sphere at this latitude and longitude. */
export function spherePoint(latitude: number, longitude: number): Vec3 {
  const lat = rad(latitude);
  const lon = rad(longitude);
  return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
}

/** True when this point of a sphere is on the side the viewer sees. */
export function sphereFacing(n: Vec3): boolean {
  return n[0] * VIEW[0] + n[1] * VIEW[1] + n[2] * VIEW[2] > 0.03;
}

/** The parts of a circle on the sphere that face the viewer, as separate runs. */
function facingRuns(points: Vec3[]): Vec3[][] {
  const count = points.length;
  const start = points.findIndex((p) => !sphereFacing(p));
  if (start < 0) return [[...points, points[0]]];
  const runs: Vec3[][] = [];
  let run: Vec3[] = [];
  for (let k = 1; k <= count; k++) {
    const p = points[(start + k) % count];
    if (sphereFacing(p)) run.push(p);
    else if (run.length) {
      runs.push(run);
      run = [];
    }
  }
  return runs;
}

/**
 * A ball. Its outline is a true circle under this projection; the shading runs
 * through the same top / left / right tones as flat faces, centred on the point
 * that faces the library light.
 */
export function Sphere({ x = 0, y = 0, z, r, tone, soft = false, lines }: SphereProps) {
  const pen = usePen(tone);
  const { fam, style } = pen;
  const gradId = cleanId(useId());
  const c = project(x, y, z);
  const lit = project(x + LIGHT[0] * r, y + LIGHT[1] * r, z + LIGHT[2] * r);
  const radius = r * TRUE_SCALE;

  const circles: Vec3[][] = [];
  if (lines) {
    const turn = Array.from({ length: LINE_STEPS }, (_, i) => (i / LINE_STEPS) * 360);
    for (const lat of lines.latitudes ?? []) circles.push(turn.map((a) => spherePoint(lat, a)));
    for (const lon of lines.meridians ?? []) {
      circles.push(
        turn.map((a) => (a <= 180 ? spherePoint(a - 90, lon) : spherePoint(270 - a, lon + 180))),
      );
    }
  }
  const surface = circles
    .flatMap(facingRuns)
    .map((run) =>
      pathFrom(
        run.map((n) => project(x + n[0] * r, y + n[1] * r, z + n[2] * r)),
        false,
      ),
    )
    .join('');
  const surfaceLines = surface && (
    <path
      d={surface}
      {...pen.edge}
      stroke={style === 'solid' ? fam.detail : fam.line}
      strokeWidth={style === 'solid' ? 0.02 : pen.width * 0.7}
      strokeOpacity={style === 'solid' ? 0.42 : 0.8}
    />
  );

  return (
    <g>
      <defs>
        <radialGradient
          id={gradId}
          gradientUnits="userSpaceOnUse"
          cx={lit.x}
          cy={lit.y}
          r={radius * 1.75}
        >
          {!soft && <stop offset={0} stopColor={pen.face(fam.rim)} />}
          <stop offset={soft ? 0.3 : 0.16} stopColor={pen.face(fam.top)} />
          <stop offset={soft ? 0.74 : 0.52} stopColor={pen.face(fam.left)} />
          <stop offset={soft ? 1.25 : 0.92} stopColor={pen.face(fam.right)} />
        </radialGradient>
      </defs>
      <circle
        cx={c.x}
        cy={c.y}
        r={radius}
        {...(style === 'hollow' ? pen.edge : {})}
        fill={`url(#${gradId})`}
      />
      {surfaceLines}
    </g>
  );
}
