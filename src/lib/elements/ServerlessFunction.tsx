import { circle, roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const PAD_R = 0.41;
const PAD_H = 0.06;
const SIZE = 0.56;
const CUBE_H = 0.5;
const HEIGHT = PAD_H + CUBE_H;

const pad = circle(PAD_R, 16);
const cube = roundedRect(SIZE, SIZE, 0.07);

/** An opening code brace, drawn around x = 0. Mirrored, it closes. */
const brace = (cx: number, dir: 1 | -1) => {
  const x = (v: number) => (cx + dir * v).toFixed(3);
  return `M${x(-0.07)} 0.1Q${x(0)} 0.1 ${x(0)} 0.16L${x(0)} 0.2Q${x(0)} 0.25 ${x(0.055)} 0.25Q${x(0)} 0.25 ${x(0)} 0.3L${x(0)} 0.34Q${x(0)} 0.4 ${x(-0.07)} 0.4`;
};
const BRACES = brace(0.15, -1) + brace(SIZE - 0.15, 1);

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="top" origin={[0, 0, PAD_H]}>
        <circle r={PAD_R - 0.065} {...mark.line} strokeDasharray="0.075 0.07" />
      </FacePlane>
      <FacePlane plane="left" origin={[-SIZE / 2, SIZE / 2, HEIGHT]}>
        <path d={BRACES} {...mark.bold} />
        <circle cx={SIZE / 2} cy={0.25} r={0.034} {...mark.light} />
      </FacePlane>
      <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
        <rect x={-0.16} y={-0.16} width={0.32} height={0.32} rx={0.05} {...mark.panel} />
      </FacePlane>
    </>
  );
}

/**
 * A small cube marked with code braces, on a pad ringed with a broken line:
 * a piece of code that is only there while it runs.
 */
export function ServerlessFunction({ tone = 'compute', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={pad} height={HEIGHT}>
      <Prism outline={pad} h={PAD_H} tone={tone} />
      <Prism outline={cube} z={PAD_H} h={CUBE_H} tone={tone} />
      <Marks tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
ServerlessFunction.shape = { footprint: pad, height: HEIGHT };
