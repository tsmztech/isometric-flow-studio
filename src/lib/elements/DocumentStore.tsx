import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const TRAY_W = 0.84;
const TRAY_D = 0.66;
const TRAY_H = 0.13;
const CARD_W = 0.64;
const CARD_D = 0.075;

const tray = roundedRect(TRAY_W, TRAY_D, 0.08);
const card = roundedRect(CARD_W, CARD_D, 0.02, 2);

/** Record cards standing in the tray, back to front. The back ones are taller, so each shows. */
const CARDS = [
  { y: -0.19, h: 0.62 },
  { y: 0, h: 0.5 },
  { y: 0.19, h: 0.38 },
];
const HEIGHT = TRAY_H + CARDS[0].h;

function FrontCard({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  const front = CARDS[CARDS.length - 1];
  return (
    <FacePlane plane="left" origin={[-CARD_W / 2, front.y + CARD_D / 2, TRAY_H + front.h]}>
      <rect x={0.08} y={0.085} width={0.3} height={0.05} rx={0.025} {...mark.recess} />
      <rect x={0.08} y={0.19} width={0.48} height={0.05} rx={0.025} {...mark.recess} />
      <circle cx={0.52} cy={0.11} r={0.032} {...mark.light} />
    </FacePlane>
  );
}

/** A tray of record cards: separate documents kept side by side, not rows in a table. */
export function DocumentStore({ tone = 'data', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={tray} height={HEIGHT}>
      <Prism outline={tray} h={TRAY_H} tone={tone} />
      {CARDS.map((c) => (
        <Prism key={c.y} outline={card} y={c.y} z={TRAY_H} h={c.h} tone={tone} />
      ))}
      <FrontCard tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
DocumentStore.shape = { footprint: tray, height: HEIGHT };
