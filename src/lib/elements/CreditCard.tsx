import { offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.86;
const HEIGHT = 0.56;
const THICK = 0.06;

const card = offsetOutline(roundedRect(WIDTH, HEIGHT, 0.06, 4), 0, HEIGHT / 2);
const footprint = roundedRect(0.96, 0.36, 0.1);
const edge = roundedRect(WIDTH, THICK, 0.02, 2);

/** The card number, in four groups. */
const GROUPS = [0.09, 0.265, 0.44, 0.615];

function Face({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[-WIDTH / 2, THICK / 2, HEIGHT]}>
      <rect x={0.012} y={0.08} width={WIDTH - 0.024} height={0.105} {...mark.recess} />
      <rect x={0.09} y={0.255} width={0.16} height={0.115} rx={0.025} {...mark.light} />
      {GROUPS.map((x) => (
        <rect key={x} x={x} y={0.43} width={0.135} height={0.045} rx={0.0225} {...mark.glint} />
      ))}
    </FacePlane>
  );
}

/** A payment card standing on its long edge: a dark stripe, a chip and the card number. */
export function CreditCard({ tone = 'data', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} shadowOutline={edge} height={HEIGHT}>
      <Board profile={card} thickness={THICK} tone={tone} />
      <Face tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
CreditCard.shape = { footprint: footprint, height: HEIGHT };
