import { circle, roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { Sphere } from '../primitives/Sphere';
import { Tube } from '../primitives/Tube';
import type { Vec3 } from '../projection';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const LENGTH = 0.86;
const WIDTH = 0.58;
const BODY_H = 0.32;
const COLLAR_H = 0.035;
const LEVER = 0.21;
const LEAN = 0.1;
const KNOB_R = 0.062;
const SWITCH_Y = -0.04;
const HEIGHT = BODY_H + COLLAR_H + LEVER + KNOB_R;

const body = roundedRect(LENGTH, WIDTH, 0.07);
const collar = circle(0.085, 8);

/** Two switches, back to front. One is thrown each way: one setting off, one on. */
const SWITCHES = [
  { x: -0.21, lean: -LEAN, on: false },
  { x: 0.21, lean: LEAN, on: true },
];
/** Two sliders on the front: where the track runs, and where its knob stands. */
const SLIDERS = [
  { y: 0.11, knob: 0.56 },
  { y: 0.215, knob: 0.3 },
];

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="top" origin={[0, 0, BODY_H]}>
        {SWITCHES.map((s) => (
          <g key={s.x}>
            <rect
              x={s.x - 0.15}
              y={SWITCH_Y - 0.11}
              width={0.3}
              height={0.22}
              rx={0.05}
              {...mark.panel}
            />
            <circle
              cx={s.x}
              cy={SWITCH_Y + 0.21}
              r={0.034}
              {...(s.on ? mark.light : mark.recess)}
            />
          </g>
        ))}
      </FacePlane>
      <FacePlane plane="left" origin={[-LENGTH / 2, WIDTH / 2, BODY_H]}>
        {SLIDERS.map((s) => (
          <g key={s.y}>
            <rect
              x={0.1}
              y={s.y - 0.017}
              width={LENGTH - 0.2}
              height={0.034}
              rx={0.017}
              {...mark.recess}
            />
            <circle cx={s.knob} cy={s.y} r={0.042} {...mark.glint} />
          </g>
        ))}
      </FacePlane>
    </>
  );
}

/** A control box with two lever switches on top and two sliders on the front: settings kept in one place. */
export function ConfigStore({ tone = 'neutral', ...frame }: ElementProps) {
  const foot = BODY_H + COLLAR_H - 0.01;
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={BODY_H} tone={tone} />
      <Marks tone={tone} />
      {SWITCHES.map((s) => {
        const lever: Vec3[] = [
          [0, 0, 0],
          [s.lean, 0, LEVER],
        ];
        return (
          <g key={s.x}>
            <Prism outline={collar} x={s.x} y={SWITCH_Y} z={BODY_H} h={COLLAR_H} tone={tone} />
            <Tube path={lever} r={0.034} x={s.x} y={SWITCH_Y} z={foot} tone={tone} />
            <Sphere x={s.x + s.lean} y={SWITCH_Y} z={foot + LEVER} r={KNOB_R} tone={tone} />
          </g>
        );
      })}
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
ConfigStore.shape = { footprint: body, height: HEIGHT };
