import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { Tube } from '../primitives/Tube';
import type { Vec3 } from '../projection';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.74;
const DEPTH = 0.36;
const HEIGHT = 0.72;
const RING = 0.075;

const body = roundedRect(WIDTH, DEPTH, 0.05);

/** A binding ring: out of the top, over the front edge and into the front face. */
const ring: Vec3[] = Array.from({ length: 13 }, (_, i) => {
  const a = Math.PI - (i / 12) * 1.5 * Math.PI;
  return [0, DEPTH / 2 + RING * Math.cos(a), HEIGHT + RING * Math.sin(a)];
});

const COLUMNS = [0, 1, 2, 3].map((i) => 0.1 + i * 0.148);
const ROWS = [0, 1, 2].map((j) => 0.27 + j * 0.14);
/** The day something is due, as "column,row". */
const DUE = '2,1';

function Page({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[-WIDTH / 2, DEPTH / 2, HEIGHT]}>
      <rect x={0.07} y={0.1} width={WIDTH - 0.14} height={0.11} rx={0.035} {...mark.recess} />
      {ROWS.map((y, j) =>
        COLUMNS.map((x, i) => (
          <rect
            key={`${i},${j}`}
            x={x}
            y={y}
            width={0.098}
            height={0.092}
            rx={0.022}
            {...(`${i},${j}` === DUE ? mark.light : mark.glint)}
          />
        )),
      )}
    </FacePlane>
  );
}

/** A desk calendar with two binding rings and one day marked: work that starts on a set day. */
export function Scheduler({ tone = 'compute', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT + RING}>
      <Prism outline={body} h={HEIGHT} tone={tone} />
      <Page tone={tone} />
      <Tube path={ring} r={0.024} x={-0.19} tone="neutral" />
      <Tube path={ring} r={0.024} x={0.19} tone="neutral" />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Scheduler.shape = { footprint: body, height: HEIGHT + RING };
