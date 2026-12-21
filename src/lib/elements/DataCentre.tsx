import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 1;
const DEPTH = 0.76;
const BODY_H = 0.46;
const UNIT_H = 0.1;
const HEIGHT = BODY_H + UNIT_H;

const body = roundedRect(WIDTH, DEPTH, 0.04, 3);
const cooler = roundedRect(0.3, 0.3, 0.05, 3);
/** Cooling units on the roof, back to front. */
const COOLERS = [
  [-0.23, -0.12],
  [0.2, 0.08],
];
const BAYS = [0.085, 0.385, 0.685];

function Walls({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="left" origin={[-WIDTH / 2, DEPTH / 2, BODY_H]}>
        {BAYS.map((x, i) => (
          <g key={x}>
            <rect x={x} y={0.08} width={0.23} height={0.31} rx={0.025} {...mark.recess} />
            {[0, 1, 2, 3].map((row) => (
              <rect
                key={row}
                x={x + 0.035}
                y={0.115 + row * 0.066}
                width={0.11}
                height={0.026}
                rx={0.013}
                {...mark.glint}
              />
            ))}
            <circle cx={x + 0.185} cy={0.128 + ((i * 2) % 4) * 0.066} r={0.022} {...mark.light} />
          </g>
        ))}
      </FacePlane>
      <FacePlane plane="right" origin={[WIDTH / 2, DEPTH / 2, BODY_H]}>
        <rect x={0.1} y={0.2} width={0.15} height={0.26} rx={0.02} {...mark.recess} />
        {[0, 1, 2].map((row) => (
          <rect
            key={row}
            x={0.36}
            y={0.1 + row * 0.06}
            width={0.3}
            height={0.026}
            rx={0.013}
            {...mark.recess}
          />
        ))}
      </FacePlane>
    </>
  );
}

function Fan({ tone, at }: { tone: ToneName; at: number[] }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[at[0], at[1], HEIGHT]}>
      <circle r={0.105} {...mark.recess} />
      <circle r={0.035} {...mark.glint} />
    </FacePlane>
  );
}

/** A long, low, windowless hall with rows of racks behind its doors and cooling fans on the roof. */
export function DataCentre({ tone = 'neutral', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={BODY_H} tone={tone} />
      <Walls tone={tone} />
      {COOLERS.map((at) => (
        <g key={at.join()}>
          <Prism outline={cooler} x={at[0]} y={at[1]} z={BODY_H} h={UNIT_H} tone={tone} />
          <Fan tone={tone} at={at} />
        </g>
      ))}
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
DataCentre.shape = { footprint: body, height: HEIGHT };
