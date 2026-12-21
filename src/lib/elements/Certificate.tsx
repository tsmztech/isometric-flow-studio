import { offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.92;
const HEIGHT = 0.62;
const THICK = 0.07;

const sheet = offsetOutline(roundedRect(WIDTH, HEIGHT, 0.03, 2), 0, HEIGHT / 2);
const footprint = roundedRect(1, 0.38, 0.1);
const edge = roundedRect(WIDTH, THICK, 0.01, 1);

/** The seal, and the two ends of ribbon that hang from it. */
const SEAL = { x: WIDTH - 0.23, y: 0.36, r: 0.1 };
const RIBBON = `M-0.07 0.05L-0.075 0.2L-0.035 0.165L0 0.2L0 0.05ZM0.07 0.05L0.075 0.2L0.035 0.165L0 0.2L0 0.05Z`;

function Writing({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[-WIDTH / 2, THICK / 2, HEIGHT]}>
      <rect x={0.05} y={0.05} width={WIDTH - 0.1} height={HEIGHT - 0.1} rx={0.02} {...mark.line} />
      <rect x={0.25} y={0.12} width={WIDTH - 0.5} height={0.055} rx={0.027} {...mark.recess} />
      <rect x={0.13} y={0.27} width={0.36} height={0.04} rx={0.02} {...mark.recess} />
      <rect x={0.13} y={0.36} width={0.36} height={0.04} rx={0.02} {...mark.recess} />
      <rect x={0.13} y={0.45} width={0.22} height={0.04} rx={0.02} {...mark.recess} />
      <g transform={`translate(${SEAL.x} ${SEAL.y})`}>
        <path d={RIBBON} {...mark.recess} />
        <circle r={SEAL.r} {...mark.light} />
        <circle r={SEAL.r - 0.045} {...mark.glint} />
      </g>
    </FacePlane>
  );
}

/** A framed sheet with a seal and ribbon: proof of who a server or a user is. */
export function Certificate({ tone = 'security', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} shadowOutline={edge} height={HEIGHT}>
      <Board profile={sheet} thickness={THICK} tone={tone} />
      <Writing tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Certificate.shape = { footprint: footprint, height: HEIGHT };
