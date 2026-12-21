import { circle } from '../geometry/outline';
import { project } from '../projection';
import { Prism } from '../primitives/Prism';
import { Sphere, sphereFacing, spherePoint } from '../primitives/Sphere';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const STAND_R = 0.27;
const STAND_H = 0.1;
const GLOBE_R = 0.36;
const GLOBE_Z = STAND_H + GLOBE_R * 0.9;
const HEIGHT = GLOBE_Z + GLOBE_R;

const stand = circle(STAND_R, 14);
const footprint = circle(GLOBE_R + 0.03, 14);

const LINES = { latitudes: [-38, 0, 38], meridians: [15, 75, 135] };

/** Edge locations, as latitude and longitude on the globe. */
const NODES: [number, number][] = [
  [38, 75],
  [0, 15],
  [0, 105],
  [-38, 45],
];

function Nodes({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      {NODES.map(([lat, lon]) => {
        const n = spherePoint(lat, lon);
        if (!sphereFacing(n)) return null;
        const p = project(n[0] * GLOBE_R, n[1] * GLOBE_R, GLOBE_Z + n[2] * GLOBE_R);
        return <circle key={`${lat} ${lon}`} cx={p.x} cy={p.y} r={0.05} {...mark.light} />;
      })}
    </>
  );
}

/** A globe on a stand, with bright points where content is served close to its readers. */
export function Cdn({ tone = 'network', ...frame }: ElementProps) {
  return (
    <ElementFrame
      {...frame}
      tone={tone}
      footprint={footprint}
      shadowOutline={stand}
      height={HEIGHT}
    >
      <Prism outline={stand} h={STAND_H} topScale={0.8} tone={tone} />
      <Sphere z={GLOBE_Z} r={GLOBE_R} tone={tone} lines={LINES} />
      <Nodes tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Cdn.shape = { footprint: footprint, height: HEIGHT };
