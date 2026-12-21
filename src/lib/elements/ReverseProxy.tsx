import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.9;
const WALL_T = 0.26;
const WALL_H = 0.84;
const COUNTER_T = 0.26;
const COUNTER_W = 0.62;
const COUNTER_H = 0.36;
/** The wall stands behind, the counter in front of it, along the x axis. */
const WALL_X = -COUNTER_T / 2;
const FACE_X = WALL_X + WALL_T / 2;
const COUNTER_X = FACE_X + COUNTER_T / 2;

const wall = roundedRect(WALL_T, WIDTH, 0.05);
const counter = roundedRect(COUNTER_T, COUNTER_W, 0.04);
const footprint = roundedRect(WALL_T + COUNTER_T, WIDTH, 0.05);

/** One arrow in towards the hatch and one back out, lying on the counter. */
const arrow = (y: number, dir: 1 | -1) => {
  const tip = dir * 0.095;
  const neck = tip - dir * 0.075;
  return {
    line: `M${-dir * 0.085} ${y}L${neck} ${y}`,
    head: `M${tip} ${y}L${neck} ${y - 0.05}L${neck} ${y + 0.05}Z`,
  };
};
const ARROWS = [arrow(-0.14, -1), arrow(0.14, 1)];

function Hatch({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="right" origin={[FACE_X, WIDTH / 2, WALL_H]}>
      <rect x={0.2} y={0.15} width={WIDTH - 0.4} height={0.28} rx={0.04} {...mark.recess} />
      <circle cx={WIDTH / 2} cy={0.075} r={0.03} {...mark.light} />
    </FacePlane>
  );
}

function CounterTop({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[COUNTER_X, 0, COUNTER_H]}>
      <path d={ARROWS.map((a) => a.line).join('')} {...mark.bold} />
      <path d={ARROWS.map((a) => a.head).join('')} {...mark.ink} />
    </FacePlane>
  );
}

/**
 * A wall with a hatch and a counter in front of it: callers hand their
 * requests over the counter and never see the servers behind.
 */
export function ReverseProxy({ tone = 'network', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} height={WALL_H}>
      <Prism outline={wall} x={WALL_X} h={WALL_H} tone={tone} />
      <Hatch tone={tone} />
      <Prism outline={counter} x={COUNTER_X} h={COUNTER_H} tone={tone} />
      <CounterTop tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
ReverseProxy.shape = { footprint: footprint, height: WALL_H };
