import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const W = 0.8;
const D = 0.8;
const R = 0.1;
const UNIT_H = 0.28;
const GAP = 0.07;
const INSET = 0.085;
const UNITS = 3;
const HEIGHT = UNITS * UNIT_H + (UNITS - 1) * GAP;

const body = roundedRect(W, D, R);
const spacer = roundedRect(W - 2 * INSET, D - 2 * INSET, R * 0.5);

/** Front and side details of one rack unit whose top sits at height zTop. */
function UnitFaces({ tone, zTop }: { tone: ToneName; zTop: number }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="left" origin={[-W / 2, D / 2, zTop]}>
        <rect x={0.13} y={0.095} width={0.36} height={0.1} rx={0.05} {...mark.recess} />
        <circle cx={0.585} cy={0.145} r={0.03} {...mark.light} />
        <circle cx={0.67} cy={0.145} r={0.03} {...mark.glint} />
      </FacePlane>
      <FacePlane plane="right" origin={[W / 2, D / 2, zTop]}>
        <rect x={0.15} y={0.12} width={0.5} height={0.05} rx={0.025} {...mark.recess} />
      </FacePlane>
    </>
  );
}

function Lid({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
      <rect x={-0.25} y={-0.25} width={0.5} height={0.5} rx={0.07} {...mark.panel} />
    </FacePlane>
  );
}

/** A stack of three rack units: a notched tower with drive slots and status lights. */
export function Server({ tone = 'compute', ...frame }: ElementProps) {
  const levels = Array.from({ length: UNITS }, (_, i) => i * (UNIT_H + GAP));
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      {levels.map((z, i) => (
        <g key={i}>
          {i > 0 && (
            <Prism outline={spacer} z={z - GAP} h={GAP} tone={tone} variant="recess" rim={false} />
          )}
          <Prism outline={body} z={z} h={UNIT_H} tone={tone} />
          <UnitFaces tone={tone} zTop={z + UNIT_H} />
        </g>
      ))}
      <Lid tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Server.shape = { footprint: body, height: HEIGHT };
