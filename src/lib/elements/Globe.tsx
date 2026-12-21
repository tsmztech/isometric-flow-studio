import { circle } from '../geometry/outline';
import { pathFrom, project, type Vec3 } from '../projection';
import { Prism } from '../primitives/Prism';
import { Sphere, spherePoint } from '../primitives/Sphere';
import { Tube } from '../primitives/Tube';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_R = 0.25;
const BASE_H = 0.06;
const NECK_H = 0.09;
const GLOBE_R = 0.33;
const RING_R = 0.375;
/** The ring faces the viewer, so the ball leans back from its foot. */
const LEAN = RING_R * Math.sqrt(0.125);
const RISE = RING_R * Math.sqrt(0.75);
const FOOT = 0.07;
const CENTRE = FOOT - LEAN;
const GLOBE_Z = BASE_H + NECK_H + RISE;
const HEIGHT = GLOBE_Z + RISE + 0.04;

const base = circle(BASE_R, 14);
const neck = circle(0.05, 6);
const footprint = circle(GLOBE_R + 0.05, 14);

/** Half a ring round the ball, from its foot up one side to its top. */
const ring = (from: number, to: number): Vec3[] =>
  Array.from({ length: 13 }, (_, i) => {
    const a = ((from + ((to - from) * i) / 12) * Math.PI) / 180;
    const side = RING_R * Math.cos(a) * Math.SQRT1_2;
    const up = Math.sin(a);
    return [-side - LEAN * up, side - LEAN * up, RISE * up] as const;
  });
const LOWER = ring(-90, 0);
const UPPER = ring(0, 90);

/**
 * Land, as uneven blobs: where each one is centred (latitude, longitude) and
 * how far it reaches, in degrees, in eight directions round that centre.
 */
const LAND: { at: [number, number]; reach: number[] }[] = [
  { at: [38, 78], reach: [30, 17, 24, 12, 22, 27, 13, 21] },
  { at: [4, 10], reach: [15, 24, 13, 30, 17, 11, 21, 26] },
  { at: [-30, 70], reach: [17, 9, 14, 19, 8, 13, 11, 16] },
  { at: [62, 8], reach: [15, 8, 11, 13, 7, 10, 14, 9] },
];
const STEPS = 40;
const LAND_PATHS = LAND.map(({ at, reach }) =>
  pathFrom(
    Array.from({ length: STEPS }, (_, i) => {
      const turn = (i / STEPS) * reach.length;
      const k = Math.floor(turn);
      // Ease from one reach to the next, so the coast has no corners.
      const t = (1 - Math.cos((turn - k) * Math.PI)) / 2;
      const r = reach[k] * (1 - t) + reach[(k + 1) % reach.length] * t;
      const a = (i / STEPS) * 2 * Math.PI;
      const lat = at[0] + r * Math.sin(a);
      const lon = at[1] + (r * Math.cos(a)) / Math.cos((at[0] * Math.PI) / 180);
      const n = spherePoint(lat, lon);
      return project(CENTRE + n[0] * GLOBE_R, CENTRE + n[1] * GLOBE_R, GLOBE_Z + n[2] * GLOBE_R);
    }),
  ),
);

function Land({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      {LAND_PATHS.map((d) => (
        <path key={d} d={d} strokeLinejoin="round" {...mark.recess} />
      ))}
    </>
  );
}

/** A desk globe: a ball with land on it, held in a half ring on a foot. */
export function Globe({ tone = 'neutral', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} shadowOutline={base} height={HEIGHT}>
      <Prism outline={base} x={FOOT} y={FOOT} h={BASE_H} topScale={0.85} tone={tone} />
      <Prism
        outline={neck}
        x={FOOT}
        y={FOOT}
        z={BASE_H}
        h={NECK_H + 0.02}
        tone={tone}
        rim={false}
      />
      <Tube path={LOWER} r={0.028} x={CENTRE} y={CENTRE} z={GLOBE_Z} tone={tone} />
      <Sphere x={CENTRE} y={CENTRE} z={GLOBE_Z} r={GLOBE_R} tone={tone} />
      <Land tone={tone} />
      <Tube path={UPPER} r={0.028} x={CENTRE} y={CENTRE} z={GLOBE_Z} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Globe.shape = { footprint: footprint, height: HEIGHT };
