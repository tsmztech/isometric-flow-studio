import { circle, roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { Sphere } from '../primitives/Sphere';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const SIZE = 0.54;
const BODY_H = 0.2;
const DOME_R = 0.13;
const AERIAL = -0.17;
const AERIAL_H = 0.36;
const TIP_Z = BODY_H + AERIAL_H + 0.02;
const HEIGHT = TIP_Z + 0.2;

const body = roundedRect(SIZE, SIZE, 0.14);
const aerial = circle(0.022, 4);

/** A piece of a ring round the aerial's tip, to one side of it. */
const wave = (r: number, side: 1 | -1) => {
  const k = (r * Math.SQRT1_2).toFixed(4);
  return `M${side * +k} ${-k}A${r} ${r} 0 0 ${side > 0 ? 1 : 0} ${side * +k} ${k}`;
};
const WAVES = [0.11, 0.2];

function Waves({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="front" origin={[AERIAL, AERIAL, TIP_Z]}>
      {WAVES.map((r, i) => (
        <g key={r} opacity={i === 0 ? 1 : 0.55}>
          <path d={wave(r, 1)} {...mark.signal} />
          <path d={wave(r, -1)} {...mark.signal} />
        </g>
      ))}
    </FacePlane>
  );
}

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="left" origin={[-SIZE / 2, SIZE / 2, BODY_H]}>
        <circle cx={0.17} cy={0.1} r={0.03} {...mark.light} />
        <rect x={0.25} y={0.078} width={0.15} height={0.044} rx={0.022} {...mark.recess} />
      </FacePlane>
      <FacePlane plane="top" origin={[0.03, 0.03, BODY_H]}>
        <circle r={DOME_R + 0.04} {...mark.recess} />
      </FacePlane>
    </>
  );
}

/** A small sensor: a rounded puck with a dome on top and an aerial sending out a signal. */
export function IotDevice({ tone = 'people', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={BODY_H} tone={tone} />
      <Marks tone={tone} />
      <Prism
        outline={aerial}
        x={AERIAL}
        y={AERIAL}
        z={BODY_H}
        h={AERIAL_H}
        tone={tone}
        rim={false}
      />
      <Sphere x={AERIAL} y={AERIAL} z={TIP_Z} r={0.04} tone={tone} />
      <Waves tone={tone} />
      <Sphere x={0.03} y={0.03} z={BODY_H + 0.02} r={DOME_R} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
IotDevice.shape = { footprint: body, height: HEIGHT };
