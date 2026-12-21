import { circle, roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { plate, Solid } from '../primitives/Solid';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_R = 0.24;
const BASE_H = 0.07;
const POLE = 0.09;
const HEIGHT = 1;
const BOARD_H = 0.2;
const BOARD_T = 0.06;
const TAIL = 0.07;
const REACH = 0.33;
const POINT = 0.13;
/** Boards sit just in front of the pole. */
const OFFSET = POLE / 2 + BOARD_T / 2;
const UPPER_Z = 0.64;
const LOWER_Z = 0.33;

const base = circle(BASE_R, 12);
const pole = roundedRect(POLE, POLE, 0.025, 2);
const footprint = circle(0.36, 14);

/** A sign with a pointed end, reaching along the x axis. */
const arrow: [number, number][] = [
  [-TAIL, 0],
  [REACH, 0],
  [REACH + POINT, BOARD_H / 2],
  [REACH, BOARD_H],
  [-TAIL, BOARD_H],
];
/** The two signs are parallel and point opposite ways. */
const upper = plate(arrow, 'x', BOARD_T);
const lower = plate(
  arrow.map(([u, z]) => [-u, z]),
  'x',
  BOARD_T,
);

function Lettering({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  const face = OFFSET + BOARD_T / 2;
  return (
    <>
      <FacePlane plane="left" origin={[-TAIL, face, UPPER_Z + BOARD_H]}>
        <rect x={0.13} y={0.075} width={0.24} height={0.05} rx={0.025} {...mark.recess} />
      </FacePlane>
      <FacePlane plane="left" origin={[-REACH, face, LOWER_Z + BOARD_H]}>
        <rect x={0.03} y={0.075} width={0.24} height={0.05} rx={0.025} {...mark.recess} />
      </FacePlane>
    </>
  );
}

/** A signpost: given a name, it points to where that name lives. */
export function Dns({ tone = 'network', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} shadowOutline={base} height={HEIGHT}>
      <Prism outline={base} h={BASE_H} tone={tone} />
      <Prism outline={pole} z={BASE_H} h={HEIGHT - BASE_H} tone={tone} rim={false} />
      <Solid faces={lower} y={OFFSET} z={LOWER_Z} tone={tone} soften={0.012} />
      <Solid faces={upper} y={OFFSET} z={UPPER_Z} tone={tone} soften={0.012} />
      <Lettering tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Dns.shape = { footprint: footprint, height: HEIGHT };
