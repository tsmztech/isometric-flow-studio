import { offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.84;
const DEPTH = 0.7;
const BODY_H = 0.36;
const CARD_W = 0.58;
const CARD_H = 0.3;
const CARD_T = 0.06;
const HEIGHT = BODY_H + CARD_H;

const body = roundedRect(WIDTH, DEPTH, 0.16);
const card = offsetOutline(roundedRect(CARD_W, CARD_H + 0.04, 0.05, 3), 0, CARD_H / 2 - 0.02);

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="left" origin={[-CARD_W / 2, CARD_T / 2, HEIGHT]}>
        <rect x={0} y={0.055} width={CARD_W} height={0.07} {...mark.recess} />
        <rect x={0.06} y={0.175} width={0.11} height={0.08} rx={0.02} {...mark.light} />
        <rect x={0.25} y={0.2} width={0.26} height={0.035} rx={0.017} {...mark.glint} />
      </FacePlane>
      <FacePlane plane="left" origin={[-WIDTH / 2, DEPTH / 2, BODY_H]}>
        <circle cx={0.21} cy={0.2} r={0.035} {...mark.light} />
        <rect x={0.32} y={0.175} width={0.34} height={0.05} rx={0.025} {...mark.recess} />
      </FacePlane>
    </>
  );
}

function Slot({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, BODY_H]}>
      <rect
        x={-CARD_W / 2 - 0.05}
        y={-0.075}
        width={CARD_W + 0.1}
        height={0.15}
        rx={0.075}
        {...mark.recess}
      />
    </FacePlane>
  );
}

/** A rounded module with a payment card pushed into a slot on top: someone else takes the payment. */
export function PaymentProvider({ tone = 'cloud', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={BODY_H} tone={tone} />
      <Slot tone={tone} />
      <Board profile={card} thickness={CARD_T} z={BODY_H} tone={tone} />
      <Marks tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
PaymentProvider.shape = { footprint: body, height: HEIGHT };
