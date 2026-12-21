import { offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const SIZE = 0.76;
const BODY_H = 0.3;
const CARD_W = 0.42;
const CARD_H = 0.56;
const CARD_T = 0.07;
const STAND_H = 0.05;
const CARD_Z = BODY_H + STAND_H;
const HEIGHT = CARD_Z + CARD_H;

const body = roundedRect(SIZE, SIZE, 0.16);
const stand = roundedRect(CARD_W + 0.1, 0.2, 0.06);
const card = offsetOutline(roundedRect(CARD_W, CARD_H, 0.06, 3), 0, CARD_H / 2);

/** Head and shoulders. */
const SHOULDERS = 'M-0.1 0.35A0.1 0.11 0 0 1 0.1 0.35Z';

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="top" origin={[0, 0, BODY_H]}>
        <rect x={-0.27} y={-0.27} width={0.54} height={0.54} rx={0.12} {...mark.panel} />
      </FacePlane>
    </>
  );
}

function Photo({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[0, CARD_T / 2, HEIGHT]}>
      <rect x={-0.055} y={0.04} width={0.11} height={0.035} rx={0.017} {...mark.recess} />
      <rect x={-0.15} y={0.12} width={0.3} height={0.26} rx={0.04} {...mark.recess} />
      <circle cx={0} cy={0.21} r={0.055} {...mark.light} />
      <path d={SHOULDERS} {...mark.light} />
      <rect x={-0.13} y={0.43} width={0.26} height={0.04} rx={0.02} {...mark.glint} />
    </FacePlane>
  );
}

/** A rounded module holding up an identity card with a face on it: someone else confirms who the user is. */
export function IdentityProvider({ tone = 'cloud', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={BODY_H} tone={tone} />
      <Marks tone={tone} />
      <Prism outline={stand} z={BODY_H} h={STAND_H} tone={tone} rim={false} />
      <Board profile={card} thickness={CARD_T} z={CARD_Z} tone={tone} />
      <Photo tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
IdentityProvider.shape = { footprint: body, height: HEIGHT };
