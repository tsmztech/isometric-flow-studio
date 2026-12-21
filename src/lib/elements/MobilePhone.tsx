import { offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const DOCK_H = 0.08;
const WIDTH = 0.42;
const TALL = 0.76;
const THICK = 0.075;
const HEIGHT = DOCK_H + TALL;

const dock = roundedRect(0.58, 0.38, 0.1);
const body = offsetOutline(roundedRect(WIDTH, TALL, 0.075, 5), 0, TALL / 2);

function Screen({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[-WIDTH / 2, THICK / 2, HEIGHT]}>
      <rect x={0.035} y={0.045} width={0.35} height={0.67} rx={0.045} {...mark.recess} />
      <rect x={0.16} y={0.075} width={0.1} height={0.024} rx={0.012} {...mark.glint} />
      <rect x={0.08} y={0.15} width={0.11} height={0.11} rx={0.028} {...mark.light} />
      <rect x={0.23} y={0.15} width={0.11} height={0.11} rx={0.028} {...mark.glint} />
      <rect x={0.08} y={0.3} width={0.11} height={0.11} rx={0.028} {...mark.glint} />
      <rect x={0.23} y={0.3} width={0.11} height={0.11} rx={0.028} {...mark.glint} />
      <rect x={0.08} y={0.47} width={0.26} height={0.04} rx={0.02} {...mark.glint} />
      <rect x={0.08} y={0.545} width={0.17} height={0.04} rx={0.02} {...mark.glint} />
    </FacePlane>
  );
}

/** A phone standing in a small dock, its screen showing a few app tiles. */
export function MobilePhone({ tone = 'people', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={dock} height={HEIGHT}>
      <Prism outline={dock} h={DOCK_H} tone={tone} />
      <Board profile={body} thickness={THICK} z={DOCK_H} tone={tone} />
      <Screen tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
MobilePhone.shape = { footprint: dock, height: HEIGHT };
