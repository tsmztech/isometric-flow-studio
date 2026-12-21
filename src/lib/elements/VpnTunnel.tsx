import { roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const LENGTH = 0.92;
const HALF = 0.3;
const LEG = 0.16;
const RIB = 0.04;
const RIB_T = 0.075;
const HEIGHT = LEG + HALF + RIB;
const MOUTH = 0.2;

/** An arch seen face-on: two short legs and a half circle over them. */
function archProfile(half: number, leg: number, steps = 14) {
  const pts = [
    { x: -half, y: 0 },
    { x: half, y: 0 },
  ];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI;
    pts.push({ x: half * Math.cos(a), y: leg + half * Math.sin(a) });
  }
  return pts;
}

const vault = archProfile(HALF, LEG);
const rib = archProfile(HALF + RIB, LEG);
const footprint = roundedRect(LENGTH, 2 * (HALF + RIB), 0.06);

/** Ribs at both ends and two between, with lengths of vault from one to the next. Back to front. */
const RIBS = [-1, -1 / 3, 1 / 3, 1].map((k) => (k * (LENGTH - RIB_T)) / 2);
const PARTS = RIBS.flatMap((x, i) => {
  const parts = [{ x, t: RIB_T, profile: rib }];
  if (i < RIBS.length - 1) {
    const next = RIBS[i + 1];
    parts.push({ x: (x + next) / 2, t: next - x - RIB_T, profile: vault });
  }
  return parts;
});

function Mouth({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  const c = HALF + RIB;
  const top = HEIGHT - LEG;
  return (
    <FacePlane plane="right" origin={[LENGTH / 2, HALF + RIB, HEIGHT]}>
      <path
        d={`M${c - MOUTH} ${HEIGHT}L${c - MOUTH} ${top}A${MOUTH} ${MOUTH} 0 0 1 ${c + MOUTH} ${top}L${c + MOUTH} ${HEIGHT}Z`}
        {...mark.recess}
      />
      <circle cx={c} cy={top + 0.01} r={0.04} {...mark.light} />
    </FacePlane>
  );
}

/** A length of ribbed tunnel with a light inside: a private way through, closed to everything outside it. */
export function VpnTunnel({ tone = 'network', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} height={HEIGHT}>
      {PARTS.map((p) => (
        <Board key={p.x} profile={p.profile} along="y" thickness={p.t} x={p.x} tone={tone} />
      ))}
      <Mouth tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
VpnTunnel.shape = { footprint: footprint, height: HEIGHT };
