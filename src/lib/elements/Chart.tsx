import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_H = 0.07;
const BAR = 0.16;
/** Four bars from back to front along the base: where each stands and how tall it is. */
const BARS = [
  { x: -0.3, h: 0.2 },
  { x: -0.1, h: 0.36 },
  { x: 0.1, h: 0.29 },
  { x: 0.3, h: 0.56 },
];
const TALLEST = BARS[BARS.length - 1];
const HEIGHT = BASE_H + TALLEST.h;

const base = roundedRect(0.92, 0.46, 0.09);
const bar = roundedRect(BAR, BAR, 0.03, 3);

function Peak({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  const s = BAR - 0.07;
  return (
    <FacePlane plane="top" origin={[TALLEST.x, 0, HEIGHT]}>
      <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={0.02} {...mark.light} />
    </FacePlane>
  );
}

/** A bar chart you could pick up: four bars of different heights standing in a row, the last one the tallest. */
export function Chart({ tone = 'data', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={base} height={HEIGHT}>
      <Prism outline={base} h={BASE_H} tone="neutral" />
      {BARS.map((b) => (
        <Prism key={b.x} outline={bar} x={b.x} z={BASE_H} h={b.h} tone={tone} />
      ))}
      <Peak tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Chart.shape = { footprint: base, height: HEIGHT };
