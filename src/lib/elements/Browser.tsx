import { offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_H = 0.07;
const WIDTH = 0.88;
const TALL = 0.66;
const THICK = 0.08;
const HEIGHT = BASE_H + TALL;

const base = roundedRect(0.92, 0.4, 0.08);
const pane = offsetOutline(roundedRect(WIDTH, TALL, 0.05, 4), 0, TALL / 2);

function Page({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[-WIDTH / 2, THICK / 2, HEIGHT]}>
      <circle cx={0.085} cy={0.078} r={0.024} {...mark.light} />
      <circle cx={0.155} cy={0.078} r={0.024} {...mark.glint} />
      <circle cx={0.225} cy={0.078} r={0.024} {...mark.glint} />
      <rect x={0.31} y={0.05} width={0.51} height={0.056} rx={0.028} {...mark.recess} />
      <rect x={0.05} y={0.15} width={0.78} height={0.46} rx={0.03} {...mark.recess} />
      <rect x={0.1} y={0.2} width={0.27} height={0.2} rx={0.025} {...mark.glint} />
      <rect x={0.43} y={0.2} width={0.34} height={0.045} rx={0.0225} {...mark.glint} />
      <rect x={0.43} y={0.28} width={0.24} height={0.045} rx={0.0225} {...mark.glint} />
      <rect x={0.43} y={0.355} width={0.15} height={0.045} rx={0.0225} {...mark.light} />
      <rect x={0.1} y={0.47} width={0.67} height={0.04} rx={0.02} {...mark.glint} />
    </FacePlane>
  );
}

/** A browser window standing upright: a title bar with three buttons and an address bar, over a page. */
export function Browser({ tone = 'people', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={base} height={HEIGHT}>
      <Prism outline={base} h={BASE_H} tone={tone} />
      <Board profile={pane} thickness={THICK} z={BASE_H} tone={tone} />
      <Page tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Browser.shape = { footprint: base, height: HEIGHT };
