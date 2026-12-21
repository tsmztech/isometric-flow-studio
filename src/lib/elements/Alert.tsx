import { circle, roundedRect } from '../geometry/outline';
import { AboveDeck } from '../primitives/AboveDeck';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { Sphere } from '../primitives/Sphere';
import { project } from '../projection';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_W = 0.58;
const BASE_H = 0.17;
const COLLAR_H = 0.05;
const LAMP_R = 0.2;
const LAMP_H = 0.21;
const LAMP_Z = BASE_H + COLLAR_H;
const DOME_Z = LAMP_Z + LAMP_H;
/** The rays reach this far above the dome. */
const RAY_FROM = 0.39;
const RAY_TO = 0.53;
const HEIGHT = DOME_Z + LAMP_R + 0.2;

const base = roundedRect(BASE_W, BASE_W, 0.08);
const collar = circle(LAMP_R + 0.045, 12);
const lamp = circle(LAMP_R, 14);

/** Rays in the air around the dome, drawn straight on to the viewer. */
const RAYS = [-150, -120, -90, -60, -30]
  .map((deg) => {
    const a = (deg * Math.PI) / 180;
    const c = project(0, 0, DOME_Z + 0.03);
    const at = (r: number) =>
      `${(c.x + r * Math.cos(a)).toFixed(4)} ${(c.y + r * Math.sin(a)).toFixed(4)}`;
    return `M${at(RAY_FROM)}L${at(RAY_TO)}`;
  })
  .join('');

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  const front = LAMP_R * Math.SQRT1_2;
  return (
    <>
      <FacePlane plane="top" origin={[0, 0, BASE_H]}>
        <rect
          x={-BASE_W / 2 + 0.05}
          y={-BASE_W / 2 + 0.05}
          width={BASE_W - 0.1}
          height={BASE_W - 0.1}
          rx={0.05}
          {...mark.panel}
        />
      </FacePlane>
      <FacePlane plane="left" origin={[-BASE_W / 2, BASE_W / 2, BASE_H]}>
        <rect
          x={0.11}
          y={0.065}
          width={BASE_W - 0.22}
          height={0.045}
          rx={0.0225}
          {...mark.recess}
        />
      </FacePlane>
      <FacePlane plane="front" origin={[front, front, DOME_Z + 0.04]}>
        <rect x={-0.032} y={0} width={0.064} height={LAMP_H - 0.02} rx={0.032} {...mark.light} />
      </FacePlane>
    </>
  );
}

function Rays({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return <path d={RAYS} {...mark.signal} />;
}

/** A warning beacon: a domed lamp on a square base, with rays of light around it. Something needs attention now. */
export function Alert({ tone = 'neutral', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={base} height={HEIGHT}>
      <Prism outline={base} h={BASE_H} tone={tone} />
      <Rays tone={tone} />
      <Prism outline={collar} z={BASE_H} h={COLLAR_H} tone={tone} rim={false} />
      <Prism outline={lamp} z={LAMP_Z} h={LAMP_H} tone={tone} rim={false} />
      <AboveDeck outline={lamp} z={DOME_Z}>
        <Sphere z={DOME_Z} r={LAMP_R} tone={tone} />
      </AboveDeck>
      <Marks tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Alert.shape = { footprint: base, height: HEIGHT };
