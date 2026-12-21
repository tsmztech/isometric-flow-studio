import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const SIZE = 0.74;
const BODY_H = 1;
const ROOF_H = 0.09;
const HEIGHT = BODY_H + ROOF_H;
const WINDOW = 0.13;
const PITCH = 0.2;
const MARGIN = (SIZE - 2 * PITCH - WINDOW) / 2;

const body = roundedRect(SIZE, SIZE, 0.04, 3);
const roofBox = roundedRect(0.3, 0.3, 0.03, 3);

const COLUMNS = [0, 1, 2].map((i) => MARGIN + i * PITCH);
const FLOORS = [0, 1, 2, 3].map((j) => 0.1 + j * 0.215);
/** Windows with the lights on, as [column, floor], so the two faces differ. */
const LIT_LEFT = ['0,1', '2,0', '1,2'];
const LIT_RIGHT = ['1,0', '0,2', '2,3'];

function Windows({ tone, lit, door }: { tone: ToneName; lit: string[]; door: boolean }) {
  const mark = useMarks(tone);
  return (
    <>
      {FLOORS.map((y, j) =>
        COLUMNS.map((x, i) => {
          if (door && j === FLOORS.length - 1 && i === 1) return null;
          const paint = lit.includes(`${i},${j}`) ? mark.glint : mark.recess;
          return (
            <rect
              key={`${i},${j}`}
              x={x}
              y={y}
              width={WINDOW}
              height={WINDOW}
              rx={0.02}
              {...paint}
            />
          );
        }),
      )}
      {door && (
        <rect
          x={COLUMNS[1] - 0.015}
          y={FLOORS[3] - 0.02}
          width={WINDOW + 0.03}
          height={BODY_H - FLOORS[3] + 0.02}
          rx={0.02}
          {...mark.recess}
        />
      )}
    </>
  );
}

function Roof({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, BODY_H]}>
      <rect x={-0.3} y={-0.3} width={0.6} height={0.6} rx={0.03} {...mark.panel} />
    </FacePlane>
  );
}

/** A tall block with rows of windows, a door at street level and a plant room on the roof. */
export function OfficeBuilding({ tone = 'neutral', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={BODY_H} tone={tone} />
      <FacePlane plane="left" origin={[-SIZE / 2, SIZE / 2, BODY_H]}>
        <Windows tone={tone} lit={LIT_LEFT} door />
      </FacePlane>
      <FacePlane plane="right" origin={[SIZE / 2, SIZE / 2, BODY_H]}>
        <Windows tone={tone} lit={LIT_RIGHT} door={false} />
      </FacePlane>
      <Roof tone={tone} />
      <Prism outline={roofBox} x={-0.1} y={-0.1} z={BODY_H} h={ROOF_H} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
OfficeBuilding.shape = { footprint: body, height: HEIGHT };
