import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const TREAD = 0.3;
const WIDTH = 0.6;
const RISE = 0.17;
const HEIGHT = 3 * RISE;
const TOKEN = 0.16;

const tread = roundedRect(TREAD, WIDTH, 0.02, 2);
const token = roundedRect(TOKEN, TOKEN, 0.03, 3);
const footprint = roundedRect(3 * TREAD, WIDTH, 0.02, 2);

/** Three steps, back to front: the highest is drawn first. `n` is the step's number. */
const STEPS = [
  { n: 3, x: -TREAD },
  { n: 2, x: 0 },
  { n: 1, x: TREAD },
];
/** The step the work has reached. */
const NOW = 2;
/** A tick, lying on a step that is done. */
const TICK = 'M-0.07 -0.02L-0.02 0.06L0.07 -0.1';

function StepMarks({ tone, n, x }: { tone: ToneName; n: number; x: number }) {
  const mark = useMarks(tone);
  const first = TREAD / 2 - ((n - 1) * 0.07) / 2;
  return (
    <>
      {n < NOW && (
        <FacePlane plane="top" origin={[x, 0, n * RISE]}>
          <path d={TICK} {...mark.bold} />
        </FacePlane>
      )}
      <FacePlane plane="left" origin={[x - TREAD / 2, WIDTH / 2, n * RISE]}>
        {Array.from({ length: n }, (_, i) => (
          <circle
            key={i}
            cx={first + i * 0.07}
            cy={0.085}
            r={0.024}
            {...(n === NOW ? mark.light : mark.glint)}
          />
        ))}
      </FacePlane>
    </>
  );
}

/** A flight of three numbered steps, the first ticked and a job standing on the second: work taken through its steps in order. */
export function WorkflowEngine({ tone = 'messaging', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} height={HEIGHT}>
      {STEPS.map((s) => (
        <g key={s.n}>
          <Prism outline={tread} x={s.x} h={s.n * RISE} tone={tone} />
          <StepMarks tone={tone} n={s.n} x={s.x} />
          {s.n === NOW && <Prism outline={token} x={s.x} z={s.n * RISE} h={TOKEN} tone={tone} />}
        </g>
      ))}
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
WorkflowEngine.shape = { footprint: footprint, height: HEIGHT };
