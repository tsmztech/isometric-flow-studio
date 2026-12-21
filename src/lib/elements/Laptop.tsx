import { offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.88;
const DEPTH = 0.64;
const DECK_H = 0.065;
const LID_TALL = 0.58;
const LID_THICK = 0.05;
const HEIGHT = DECK_H + LID_TALL;
/** The lid stands along the back edge of the deck. */
const LID_Y = -DEPTH / 2 + LID_THICK / 2;

const deck = roundedRect(WIDTH, DEPTH, 0.06);
const lid = offsetOutline(roundedRect(WIDTH, LID_TALL, 0.05, 4), 0, LID_TALL / 2);

function Keys({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, DECK_H]}>
      <rect x={-0.37} y={-0.2} width={0.74} height={0.26} rx={0.03} {...mark.panel} />
      {[-0.155, -0.07, 0.015].map((y) => (
        <rect key={y} x={-0.33} y={y} width={0.66} height={0.022} rx={0.011} {...mark.recess} />
      ))}
      <rect x={-0.12} y={0.115} width={0.24} height={0.13} rx={0.025} {...mark.panel} />
    </FacePlane>
  );
}

function Screen({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[-WIDTH / 2, LID_Y + LID_THICK / 2, HEIGHT]}>
      <rect x={0.045} y={0.045} width={0.79} height={0.47} rx={0.03} {...mark.recess} />
      <rect x={0.11} y={0.11} width={0.2} height={0.2} rx={0.025} {...mark.light} />
      <rect x={0.37} y={0.115} width={0.4} height={0.045} rx={0.0225} {...mark.glint} />
      <rect x={0.37} y={0.19} width={0.3} height={0.045} rx={0.0225} {...mark.glint} />
      <rect x={0.37} y={0.265} width={0.36} height={0.045} rx={0.0225} {...mark.glint} />
      <rect x={0.11} y={0.39} width={0.5} height={0.04} rx={0.02} {...mark.glint} />
    </FacePlane>
  );
}

/** An open laptop: a keyboard deck with its screen standing along the back edge. */
export function Laptop({ tone = 'people', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={deck} height={HEIGHT}>
      <Prism outline={deck} h={DECK_H} tone={tone} />
      <Keys tone={tone} />
      <Board profile={lid} thickness={LID_THICK} y={LID_Y} z={DECK_H} tone={tone} />
      <Screen tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Laptop.shape = { footprint: deck, height: HEIGHT };
