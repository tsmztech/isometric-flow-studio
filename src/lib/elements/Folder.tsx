import { offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.82;
const BACK_H = 0.54;
const TAB_H = 0.08;
const FRONT_H = 0.42;
const SHEET_H = 0.5;
const COVER = 0.045;
const GAP = 0.05;
const HEIGHT = BACK_H + TAB_H;

const back = offsetOutline(roundedRect(WIDTH, BACK_H, 0.03, 2), 0, BACK_H / 2);
/** The tab at one end of the back cover. */
const tab = [
  { x: -WIDTH / 2, y: BACK_H - 0.06 },
  { x: -0.06, y: BACK_H - 0.06 },
  { x: -0.11, y: HEIGHT },
  { x: -WIDTH / 2 + 0.03, y: HEIGHT },
];
const sheet = offsetOutline(roundedRect(WIDTH - 0.1, SHEET_H, 0.01, 1), 0.01, SHEET_H / 2);
const front = offsetOutline(roundedRect(WIDTH, FRONT_H, 0.03, 2), 0, FRONT_H / 2);
const footprint = roundedRect(0.92, 0.4, 0.1);
const shadow = roundedRect(WIDTH, 2 * GAP + COVER, 0.02, 2);

function Label({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[-WIDTH / 2, GAP + COVER / 2, FRONT_H]}>
      <rect x={0.08} y={0.08} width={0.3} height={0.11} rx={0.02} {...mark.glint} />
      <rect x={0.11} y={0.12} width={0.18} height={0.032} rx={0.016} {...mark.recess} />
    </FacePlane>
  );
}

/** A card folder standing open a little, with a tab on its back cover and papers inside. */
export function Folder({ tone = 'data', ...frame }: ElementProps) {
  return (
    <ElementFrame
      {...frame}
      tone={tone}
      footprint={footprint}
      shadowOutline={shadow}
      height={HEIGHT}
    >
      <Board profile={tab} thickness={COVER} y={-GAP} tone={tone} rim={false} />
      <Board profile={back} thickness={COVER} y={-GAP} tone={tone} />
      <Board profile={sheet} thickness={0.04} tone="neutral" rim={false} />
      <Board profile={front} thickness={COVER} y={GAP} tone={tone} />
      <Label tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Folder.shape = { footprint: footprint, height: HEIGHT };
