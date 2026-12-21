import { circle } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const RADIUS = 0.45;
const BODY_H = 0.2;
const BEVEL_H = 0.08;
const BEVEL = 0.87;
const HEIGHT = BODY_H + BEVEL_H;

const body = circle(RADIUS, 16);

/** One path in along the grid's x axis, fanning out into three. */
const SPLIT = -0.1;
const FAN = [-42, 0, 42].map((deg) => {
  const a = (deg * Math.PI) / 180;
  const dir = [Math.cos(a), Math.sin(a)];
  const side = [-dir[1], dir[0]];
  const length = deg === 0 ? 0.4 : 0.37;
  const head = 0.11;
  const half = 0.07;
  const tip = [SPLIT + dir[0] * length, dir[1] * length];
  const neck = [tip[0] - dir[0] * head, tip[1] - dir[1] * head];
  const f = (v: number) => v.toFixed(4);
  return {
    line: `M${SPLIT} 0L${f(neck[0])} ${f(neck[1])}`,
    head: `M${f(tip[0])} ${f(tip[1])}L${f(neck[0] + side[0] * half)} ${f(neck[1] + side[1] * half)}L${f(neck[0] - side[0] * half)} ${f(neck[1] - side[1] * half)}Z`,
  };
});
const LINES = `M-0.33 0L${SPLIT} 0${FAN.map((f) => f.line).join('')}`;
const HEADS = FAN.map((f) => f.head).join('');

function Fan({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
      <path d={LINES} {...mark.bold} />
      <path d={HEADS} {...mark.ink} />
    </FacePlane>
  );
}

/** A round puck whose top shows one path fanning out into three. */
export function LoadBalancer({ tone = 'network', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={BODY_H} tone={tone} rim={false} />
      <Prism outline={body} z={BODY_H} h={BEVEL_H} topScale={BEVEL} tone={tone} />
      <Fan tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
LoadBalancer.shape = { footprint: body, height: HEIGHT };
