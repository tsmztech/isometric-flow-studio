import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const SIZE = 0.32;
const BODY_H = 0.26;
/** It was on its way, so it still hovers above the floor. */
const HOVER = 0.16;
/** The piece that has broken off, and how far it has dropped. */
const MAIN_W = 0.21;
const CHIP_W = 0.1;
const CHIP_D = 0.2;
const CHIP_H = 0.15;
const GAP = 0.06;
const DROP = 0.1;
const HEIGHT = HOVER + BODY_H;

const main = roundedRect(MAIN_W, SIZE, 0.04, 3);
const chip = roundedRect(CHIP_W, CHIP_D, 0.03, 3);
const whole = roundedRect(SIZE + GAP, SIZE, 0.06, 4);
const footprint = roundedRect(0.5, 0.44, 0.12);
const MAIN_X = -(CHIP_W + GAP) / 2;
const CHIP_X = (MAIN_W + GAP) / 2;

/** Two strokes along the grid, which the viewer sees as a cross. */
const CROSS = 'M-0.055 0H0.055M0 -0.085V0.085';

function Cross({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[MAIN_X, 0, HEIGHT]}>
      <path d={CROSS} {...mark.bold} />
    </FacePlane>
  );
}

/** A packet with a cross on it and a piece broken off and falling: a request that was rejected or lost. */
export function ErrorPacket({ tone = 'network', ...frame }: ElementProps) {
  return (
    <ElementFrame
      {...frame}
      tone={tone}
      footprint={footprint}
      shadowOutline={whole}
      height={HEIGHT}
      floating={HOVER - DROP}
    >
      <Prism outline={main} x={MAIN_X} z={HOVER} h={BODY_H} tone={tone} />
      <Cross tone={tone} />
      <Prism outline={chip} x={CHIP_X} y={0.03} z={HOVER - DROP} h={CHIP_H} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
ErrorPacket.shape = { footprint: footprint, height: HEIGHT };
