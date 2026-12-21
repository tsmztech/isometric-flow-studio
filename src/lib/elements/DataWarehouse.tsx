import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const SIZE = 0.81;
const CELL = SIZE / 3;
const INSET = 0.04;

const body = roundedRect(SIZE, SIZE, 0.05);

/** The lines that cut one face into nine cells, for a face drawn from its top-left corner. */
const GRID = [1, 2]
  .map((k) => {
    const at = (k * CELL).toFixed(4);
    return `M${at} 0.03L${at} ${SIZE - 0.03}M0.03 ${at}L${SIZE - 0.03} ${at}`;
  })
  .join('');

function Cells({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  const cell = { width: CELL - 2 * INSET, height: CELL - 2 * INSET, rx: 0.03 };
  return (
    <>
      <FacePlane plane="left" origin={[-SIZE / 2, SIZE / 2, SIZE]}>
        <path d={GRID} {...mark.line} />
        <rect x={2 * CELL + INSET} y={INSET} {...cell} {...mark.light} />
      </FacePlane>
      <FacePlane plane="right" origin={[SIZE / 2, SIZE / 2, SIZE]}>
        <path d={GRID} {...mark.line} />
        <rect x={INSET} y={INSET} {...cell} {...mark.light} />
      </FacePlane>
      <FacePlane plane="top" origin={[-SIZE / 2, -SIZE / 2, SIZE]}>
        <path d={GRID} {...mark.line} />
        <rect x={2 * CELL + INSET} y={2 * CELL + INSET} {...cell} {...mark.light} />
      </FacePlane>
    </>
  );
}

/**
 * A cube cut into rows, columns and layers, with one cell picked out: data
 * arranged so that any slice of it can be asked for.
 */
export function DataWarehouse({ tone = 'data', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={SIZE}>
      <Prism outline={body} h={SIZE} tone={tone} />
      <Cells tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
DataWarehouse.shape = { footprint: body, height: SIZE };
