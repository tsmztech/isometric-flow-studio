import { circle, offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const ROLL_R = 0.08;
const ROLL_L = 0.72;
const KNOB_R = 0.04;
const KNOB_L = 0.08;
const SHEET_W = 0.62;
const SHEET_T = 0.03;
/** The sheet runs up the back of both rolls. */
const SHEET_Y = -ROLL_R + SHEET_T / 2 + 0.02;
const TOP_Z = 0.76;
const HEIGHT = TOP_Z + ROLL_R;

/** A disc seen face-on, standing on its lowest point. */
const disc = (r: number) => offsetOutline(circle(r, 8), 0, r);
const sheet = [
  { x: -SHEET_W / 2, y: 0 },
  { x: SHEET_W / 2, y: 0 },
  { x: SHEET_W / 2, y: TOP_Z - ROLL_R },
  { x: -SHEET_W / 2, y: TOP_Z - ROLL_R },
];
const footprint = roundedRect(0.92, 0.36, 0.1);
const edge = roundedRect(ROLL_L, 2 * ROLL_R, ROLL_R, 4);

/** Each line: when it was written, then what happened. `width` is the length of the second part. */
const LINES = [0.34, 0.25, 0.34, 0.19, 0.3].map((width, i) => ({ y: 0.19 + i * 0.085, width }));
/** The line that reports a fault. */
const FAULT = 3;

function Writing({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[-SHEET_W / 2, SHEET_Y + SHEET_T / 2, TOP_Z]}>
      {LINES.map((line, i) => (
        <g key={line.y}>
          <rect x={0.06} y={line.y} width={0.1} height={0.04} rx={0.02} {...mark.recess} />
          <rect
            x={0.2}
            y={line.y}
            width={line.width}
            height={0.04}
            rx={0.02}
            {...(i === FAULT ? mark.light : mark.recess)}
          />
        </g>
      ))}
    </FacePlane>
  );
}

/** One roll of the scroll, with a turned knob at each end. Drawn back to front. */
function Roll({ tone, z }: { tone: ToneName; z: number }) {
  const mark = useMarks(tone);
  const end = ROLL_L / 2 + KNOB_L / 2;
  return (
    <>
      <Board
        profile={disc(KNOB_R)}
        along="y"
        thickness={KNOB_L}
        x={-end}
        z={z - KNOB_R}
        tone={tone}
        rim={false}
      />
      <Board profile={disc(ROLL_R)} along="y" thickness={ROLL_L} z={z - ROLL_R} tone={tone} />
      <Board
        profile={disc(KNOB_R)}
        along="y"
        thickness={KNOB_L}
        x={end}
        z={z - KNOB_R}
        tone={tone}
        rim={false}
      />
      <FacePlane plane="right" origin={[end + KNOB_L / 2, KNOB_R, z + KNOB_R]}>
        <circle cx={KNOB_R} cy={KNOB_R} r={0.014} {...mark.recess} />
      </FacePlane>
    </>
  );
}

/**
 * A scroll held open between two rolls, written in dated lines with one line
 * picked out: the running record of what each part did.
 */
export function LogStore({ tone = 'neutral', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} shadowOutline={edge} height={HEIGHT}>
      <Board profile={sheet} thickness={SHEET_T} y={SHEET_Y} z={ROLL_R} tone={tone} rim={false} />
      <Writing tone={tone} />
      <Roll tone={tone} z={ROLL_R} />
      <Roll tone={tone} z={TOP_Z} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
LogStore.shape = { footprint: footprint, height: HEIGHT };
