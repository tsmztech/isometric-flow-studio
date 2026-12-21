import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 1;
const DEPTH = 0.26;
const HEIGHT = 0.75;
const COURSES = 5;
const COURSE = HEIGHT / COURSES;
/** The gate: the one way through. */
const GATE_W = 0.2;
const GATE_H = 0.3;

const wall = roundedRect(WIDTH, DEPTH, 0.025, 2);

/** Rows of bricks: the bed joints, then upright joints that step from row to row. */
function bricks(width: number, every: number): string {
  let d = '';
  for (let k = 1; k < COURSES; k++) d += `M0.03 ${k * COURSE}H${width - 0.03}`;
  for (let k = 0; k < COURSES; k++) {
    for (let x = k % 2 === 0 ? every : every / 2; x < width - 0.02; x += every) {
      d += `M${x.toFixed(3)} ${k * COURSE}V${(k + 1) * COURSE}`;
    }
  }
  return d;
}

const LONG = bricks(WIDTH, 0.25);
const SHORT = bricks(DEPTH, 0.26);
const GATE = `M${-GATE_W / 2} ${HEIGHT}V${HEIGHT - GATE_H + GATE_W / 2}A${GATE_W / 2} ${GATE_W / 2} 0 0 1 ${GATE_W / 2} ${HEIGHT - GATE_H + GATE_W / 2}V${HEIGHT}Z`;

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="left" origin={[-WIDTH / 2, DEPTH / 2, HEIGHT]}>
        <path d={LONG} {...mark.line} />
        <g transform={`translate(${WIDTH / 2} 0)`}>
          <path d={GATE} {...mark.recess} />
          <circle cx={0} cy={HEIGHT - GATE_H - 0.085} r={0.04} {...mark.light} />
        </g>
      </FacePlane>
      <FacePlane plane="right" origin={[WIDTH / 2, DEPTH / 2, HEIGHT]}>
        <path d={SHORT} {...mark.line} />
      </FacePlane>
    </>
  );
}

/** A brick wall with one small gate in it: permitted traffic goes through, the rest stops here. */
export function Firewall({ tone = 'security', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={wall} height={HEIGHT}>
      <Prism outline={wall} h={HEIGHT} tone={tone} />
      <Marks tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Firewall.shape = { footprint: wall, height: HEIGHT };
