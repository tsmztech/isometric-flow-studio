import { offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.88;
const HEIGHT = 0.64;
const THICK = 0.07;
const BAND = 0.115;

const frame = offsetOutline(roundedRect(WIDTH, HEIGHT, 0.04, 3), 0, HEIGHT / 2);
const footprint = roundedRect(0.98, 0.36, 0.1);
const edge = roundedRect(WIDTH, THICK, 0.02, 2);

/** Sprocket holes along the top and bottom of the film. */
const HOLES = Array.from({ length: 6 }, (_, i) => 0.065 + i * 0.137);

function Picture({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  const cy = HEIGHT / 2;
  return (
    <FacePlane plane="left" origin={[-WIDTH / 2, THICK / 2, HEIGHT]}>
      <rect
        x={0.05}
        y={BAND + 0.02}
        width={WIDTH - 0.1}
        height={HEIGHT - 2 * BAND - 0.04}
        rx={0.03}
        {...mark.recess}
      />
      {[0.035, HEIGHT - 0.035 - 0.06].flatMap((y) =>
        HOLES.map((x) => (
          <rect
            key={`${x} ${y}`}
            x={x}
            y={y}
            width={0.068}
            height={0.06}
            rx={0.015}
            {...mark.recess}
          />
        )),
      )}
      <path
        d={`M${WIDTH / 2 - 0.075} ${cy - 0.125}L${WIDTH / 2 + 0.13} ${cy}L${WIDTH / 2 - 0.085} ${cy + 0.125}Z`}
        strokeLinejoin="round"
        {...mark.glint}
      />
    </FacePlane>
  );
}

/** One frame of film standing on its edge: sprocket holes along the top and bottom, and a play arrow in the picture. */
export function Media({ tone = 'neutral', ...rest }: ElementProps) {
  return (
    <ElementFrame {...rest} tone={tone} footprint={footprint} shadowOutline={edge} height={HEIGHT}>
      <Board profile={frame} thickness={THICK} tone={tone} />
      <Picture tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Media.shape = { footprint: footprint, height: HEIGHT };
