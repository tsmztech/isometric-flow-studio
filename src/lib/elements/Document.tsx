import { roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.58;
const HEIGHT = 0.78;
const THICK = 0.07;
const FOLD = 0.18;

/** A page with its top right corner cut off, where the corner is folded over. */
const page = [
  { x: -WIDTH / 2, y: 0 },
  { x: WIDTH / 2, y: 0 },
  { x: WIDTH / 2, y: HEIGHT - FOLD },
  { x: WIDTH / 2 - FOLD, y: HEIGHT },
  { x: -WIDTH / 2, y: HEIGHT },
];
const footprint = roundedRect(0.72, 0.38, 0.1);
const edge = roundedRect(WIDTH, THICK, 0.01, 1);

function Writing({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  const corner = WIDTH - FOLD;
  return (
    <FacePlane plane="left" origin={[-WIDTH / 2, THICK / 2, HEIGHT]}>
      <path d={`M${corner} 0L${corner} ${FOLD}L${WIDTH} ${FOLD}Z`} {...mark.panel} />
      <rect x={0.08} y={0.12} width={0.2} height={0.05} rx={0.025} {...mark.recess} />
      <rect x={0.08} y={0.27} width={0.42} height={0.042} rx={0.021} {...mark.recess} />
      <rect x={0.08} y={0.37} width={0.42} height={0.042} rx={0.021} {...mark.recess} />
      <rect x={0.08} y={0.47} width={0.42} height={0.042} rx={0.021} {...mark.recess} />
      <rect x={0.08} y={0.57} width={0.27} height={0.042} rx={0.021} {...mark.recess} />
    </FacePlane>
  );
}

/** A sheet of paper standing upright, one corner folded over, with lines of writing. */
export function Document({ tone = 'neutral', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} shadowOutline={edge} height={HEIGHT}>
      <Board profile={page} thickness={THICK} tone={tone} />
      <Writing tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Document.shape = { footprint: footprint, height: HEIGHT };
