import { offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const FOOT_H = 0.05;
const NECK_H = 0.17;
const WIDTH = 0.94;
const TALL = 0.6;
const THICK = 0.07;
const SCREEN_Z = FOOT_H + NECK_H;
const SCREEN_Y = 0.03;
const HEIGHT = SCREEN_Z + TALL;

const foot = roundedRect(0.5, 0.32, 0.09);
const neck = roundedRect(0.12, 0.07, 0.02, 2);
const screen = offsetOutline(roundedRect(WIDTH, TALL, 0.05, 4), 0, TALL / 2);
const footprint = roundedRect(0.98, 0.36, 0.09);
const edge = roundedRect(WIDTH, THICK, 0.02, 2);

/** A bar chart: `x`, then how tall. The third bar is the one to look at. */
const BARS = [
  [0.11, 0.13],
  [0.2, 0.22],
  [0.29, 0.31],
  [0.38, 0.19],
];
const BASELINE = 0.49;
/** A dial: half a disc with a pointer. */
const DIAL = 'M0.56 0.29A0.13 0.13 0 0 1 0.82 0.29Z';
const POINTER = 'M0.672 0.283L0.778 0.196L0.705 0.303Z';

function Picture({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[-WIDTH / 2, SCREEN_Y + THICK / 2, HEIGHT]}>
      <rect
        x={0.045}
        y={0.045}
        width={WIDTH - 0.09}
        height={TALL - 0.09}
        rx={0.03}
        {...mark.recess}
      />
      {BARS.map(([x, h], i) => (
        <rect
          key={x}
          x={x}
          y={BASELINE - h}
          width={0.062}
          height={h}
          rx={0.014}
          {...(i === 2 ? mark.light : mark.glint)}
        />
      ))}
      <path d={DIAL} {...mark.glint} />
      <path d={POINTER} {...mark.light} />
      <rect x={0.56} y={0.36} width={0.26} height={0.048} rx={0.024} {...mark.glint} />
      <rect x={0.56} y={0.442} width={0.17} height={0.048} rx={0.024} {...mark.glint} />
    </FacePlane>
  );
}

/** A wide screen on a stand, showing a bar chart, a dial and two readings: the system's health at a glance. */
export function Dashboard({ tone = 'neutral', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} shadowOutline={edge} height={HEIGHT}>
      <Prism outline={foot} h={FOOT_H} tone={tone} />
      <Prism outline={neck} z={FOOT_H} h={NECK_H} tone={tone} rim={false} />
      <Board profile={screen} thickness={THICK} y={SCREEN_Y} z={SCREEN_Z} tone={tone} />
      <Picture tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Dashboard.shape = { footprint: footprint, height: HEIGHT };
