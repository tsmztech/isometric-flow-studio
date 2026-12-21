import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const LENGTH = 0.96;
const WIDTH = 0.5;
const TRAY_H = 0.1;
const ITEM_L = 0.2;
const ITEM_W = 0.32;
const ITEM_H = 0.26;
const HEIGHT = TRAY_H + ITEM_H;

const tray = roundedRect(LENGTH, WIDTH, 0.09);
const item = roundedRect(ITEM_L, ITEM_W, 0.04, 4);
/** Three messages waiting in line along the x axis, drawn back to front. */
const SLOTS = [-0.28, 0, 0.28];

function Channel({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, TRAY_H]}>
      <rect
        x={-LENGTH / 2 + 0.06}
        y={-ITEM_W / 2 - 0.03}
        width={LENGTH - 0.12}
        height={ITEM_W + 0.06}
        rx={0.05}
        {...mark.panel}
      />
    </FacePlane>
  );
}

/** A tray holding three messages in a line: first in, first out. */
export function Queue({ tone = 'messaging', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={tray} height={HEIGHT}>
      <Prism outline={tray} h={TRAY_H} tone={tone} />
      <Channel tone={tone} />
      {SLOTS.map((x) => (
        <Prism key={x} outline={item} x={x} z={TRAY_H} h={ITEM_H} tone={tone} />
      ))}
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Queue.shape = { footprint: tray, height: HEIGHT };
