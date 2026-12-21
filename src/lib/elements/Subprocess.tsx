import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const LENGTH = 0.94;
const WIDTH = 0.64;
const BODY_H = 0.3;
const END_W = 0.13;
const END_H = 0.39;
const MIDDLE = LENGTH - 2 * END_W + 0.04;
const INSET = 0.09;

const footprint = roundedRect(LENGTH, WIDTH, 0.07);
const end = roundedRect(END_W, WIDTH, 0.05, 4);
const middle = roundedRect(MIDDLE, WIDTH - 0.05, 0.02, 2);
const END_X = LENGTH / 2 - END_W / 2;

function Top({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  const w = MIDDLE - 0.04 - 2 * INSET;
  const d = WIDTH - 0.05 - 2 * INSET;
  return (
    <FacePlane plane="top" origin={[0, 0, BODY_H]}>
      <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={0.04} {...mark.panel} />
    </FacePlane>
  );
}

/**
 * The flowchart rectangle with a bar down each end, as a solid: a low slab
 * held between two raised ends. A step that has a flow of its own inside.
 */
export function Subprocess({ tone = 'logic', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} height={END_H}>
      <Prism outline={end} x={-END_X} h={END_H} tone={tone} />
      <Prism outline={middle} h={BODY_H} tone={tone} />
      <Top tone={tone} />
      <Prism outline={end} x={END_X} h={END_H} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Subprocess.shape = { footprint: footprint, height: END_H };
