import { circle, roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const LENGTH = 0.86;
const WIDTH = 0.58;
const BODY_H = 0.2;
const AERIAL_H = 0.54;
const HEIGHT = BODY_H + AERIAL_H;
const AERIAL_X = 0.31;
const AERIAL_Y = -0.19;

const body = roundedRect(LENGTH, WIDTH, 0.09);
const foot = circle(0.055, 6);
const aerial = circle(0.03, 4);

/** Four arrows from one centre: traffic passed on in every direction. */
const CENTRE = [0, 0.06];
const ARMS = [
  [1, 0, 0.23],
  [-1, 0, 0.23],
  [0, 1, 0.15],
  [0, -1, 0.15],
].map(([dx, dy, length]) => {
  const f = (v: number) => v.toFixed(4);
  const tip = [CENTRE[0] + dx * length, CENTRE[1] + dy * length];
  const neck = [tip[0] - dx * 0.085, tip[1] - dy * 0.085];
  const half = 0.052;
  return {
    line: `M${f(CENTRE[0] + dx * 0.045)} ${f(CENTRE[1] + dy * 0.045)}L${f(neck[0])} ${f(neck[1])}`,
    head: `M${f(tip[0])} ${f(tip[1])}L${f(neck[0] - dy * half)} ${f(neck[1] + dx * half)}L${f(neck[0] + dy * half)} ${f(neck[1] - dx * half)}Z`,
  };
});
const LINES = ARMS.map((a) => a.line).join('');
const HEADS = ARMS.map((a) => a.head).join('');

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="top" origin={[0, 0, BODY_H]}>
        <path d={LINES} {...mark.bold} />
        <path d={HEADS} {...mark.ink} />
      </FacePlane>
      <FacePlane plane="left" origin={[-LENGTH / 2, WIDTH / 2, BODY_H]}>
        <circle cx={0.15} cy={0.1} r={0.028} {...mark.light} />
        <circle cx={0.235} cy={0.1} r={0.028} {...mark.glint} />
        <circle cx={0.32} cy={0.1} r={0.028} {...mark.glint} />
        <rect x={0.44} y={0.075} width={0.28} height={0.05} rx={0.025} {...mark.recess} />
      </FacePlane>
    </>
  );
}

/** A low box with two aerials at the back and four arrows on top: it passes traffic from one network to another. */
export function Router({ tone = 'network', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={BODY_H} tone={tone} />
      <Marks tone={tone} />
      {[-AERIAL_X, AERIAL_X].map((x) => (
        <g key={x}>
          <Prism outline={foot} x={x} y={AERIAL_Y} z={BODY_H} h={0.045} tone={tone} rim={false} />
          <Prism
            outline={aerial}
            x={x}
            y={AERIAL_Y}
            z={BODY_H + 0.045}
            h={AERIAL_H - 0.045}
            topScale={0.7}
            tone={tone}
            rim={false}
          />
        </g>
      ))}
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Router.shape = { footprint: body, height: HEIGHT };
