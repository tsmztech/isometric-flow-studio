import { offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.82;
const HEIGHT = 0.54;
const THICK = 0.1;

const envelope = offsetOutline(roundedRect(WIDTH, HEIGHT, 0.045, 3), 0, HEIGHT / 2);
const footprint = roundedRect(0.92, 0.4, 0.1);
const edge = roundedRect(WIDTH, THICK, 0.02, 2);

/** The flap, and the two folds that run up to meet it. */
const FLAP = `M0.04 0.045L${WIDTH / 2} 0.3L${WIDTH - 0.04} 0.045`;
const FOLDS = `M0.04 ${HEIGHT - 0.045}L0.3 0.255M${WIDTH - 0.04} ${HEIGHT - 0.045}L${WIDTH - 0.3} 0.255`;

function Flap({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[-WIDTH / 2, THICK / 2, HEIGHT]}>
      <path d={FOLDS} {...mark.line} />
      <path d={FLAP} {...mark.bold} />
    </FacePlane>
  );
}

/** A sealed envelope standing on its long edge. */
export function Message({ tone = 'messaging', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} shadowOutline={edge} height={HEIGHT}>
      <Board profile={envelope} thickness={THICK} tone={tone} />
      <Flap tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Message.shape = { footprint: footprint, height: HEIGHT };
