import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.72;
const DEPTH = 0.74;
const PLINTH_H = 0.06;
const BODY_H = 1.24;
const HEIGHT = PLINTH_H + BODY_H;

const body = roundedRect(WIDTH, DEPTH, 0.05);
const plinth = roundedRect(WIDTH - 0.12, DEPTH - 0.12, 0.03);

/** The machines behind the door, top to bottom. */
const UNITS = Array.from({ length: 8 }, (_, i) => 0.13 + i * 0.132);
/** Which of them show a bright light. */
const BUSY = [0, 2, 3, 6];

function Faces({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="left" origin={[-WIDTH / 2, DEPTH / 2, HEIGHT]}>
        <rect
          x={0.07}
          y={0.07}
          width={WIDTH - 0.14}
          height={BODY_H - 0.14}
          rx={0.04}
          {...mark.recess}
        />
        {UNITS.map((y, i) => (
          <g key={y}>
            <rect x={0.115} y={y} width={0.36} height={0.076} rx={0.022} {...mark.panel} />
            <circle
              cx={0.555}
              cy={y + 0.038}
              r={0.026}
              {...(BUSY.includes(i) ? mark.light : mark.glint)}
            />
          </g>
        ))}
      </FacePlane>
      <FacePlane plane="right" origin={[WIDTH / 2, DEPTH / 2, HEIGHT]}>
        {[0.12, 0.2, 0.28, 0.98, 1.06].map((y) => (
          <rect
            key={y}
            x={0.16}
            y={y}
            width={DEPTH - 0.32}
            height={0.036}
            rx={0.018}
            {...mark.recess}
          />
        ))}
      </FacePlane>
      <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
        <rect x={-0.24} y={-0.25} width={0.48} height={0.5} rx={0.06} {...mark.panel} />
      </FacePlane>
    </>
  );
}

/** A tall cabinet on a plinth, its door showing a column of machines with their lights. */
export function ServerRack({ tone = 'compute', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={plinth} h={PLINTH_H} tone={tone} variant="recess" rim={false} />
      <Prism outline={body} z={PLINTH_H} h={BODY_H} tone={tone} />
      <Faces tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
ServerRack.shape = { footprint: body, height: HEIGHT };
