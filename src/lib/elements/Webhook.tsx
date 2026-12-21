import { offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { Sphere } from '../primitives/Sphere';
import { Tube } from '../primitives/Tube';
import type { Vec3 } from '../projection';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_H = 0.07;
const PLATE_X = -0.3;
const PLATE_T = 0.07;
const PLATE_W = 0.36;
const PLATE_H = 0.64;
const HEIGHT = BASE_H + PLATE_H;
/** Height at which the hook leaves the plate. */
const ARM_Z = BASE_H + 0.5;
const BAR = 0.058;
const BEND = 0.1;
const CURL = 0.14;
const CURL_Z = BASE_H + 0.25;
const TIP_X = 0.04 + 2 * CURL;
const TIP_Z = CURL_Z + 0.15;

const base = roundedRect(0.86, 0.46, 0.09);
const plate = offsetOutline(roundedRect(PLATE_W, PLATE_H, 0.06, 4), 0, PLATE_H / 2);

const rad = (deg: number) => (deg * Math.PI) / 180;
/** The hook, seen from the side: out of the plate, down, and round and up again to its point. */
const hook: Vec3[] = [
  [PLATE_X + PLATE_T / 2 - 0.01, 0, ARM_Z],
  ...Array.from({ length: 7 }, (_, i): Vec3 => {
    const a = rad(90 - i * 15);
    return [0.04 - BEND + BEND * Math.cos(a), 0, ARM_Z - BEND + BEND * Math.sin(a)];
  }),
  ...Array.from({ length: 13 }, (_, i): Vec3 => {
    const a = rad(180 + i * 15);
    return [0.04 + CURL + CURL * Math.cos(a), 0, CURL_Z + CURL * Math.sin(a)];
  }),
  [TIP_X, 0, TIP_Z],
];

function Fixings({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="right" origin={[PLATE_X + PLATE_T / 2, PLATE_W / 2, HEIGHT]}>
      <circle cx={PLATE_W / 2} cy={HEIGHT - ARM_Z} r={0.085} {...mark.panel} />
      <circle cx={0.08} cy={0.47} r={0.026} {...mark.recess} />
      <circle cx={PLATE_W - 0.08} cy={0.47} r={0.026} {...mark.recess} />
    </FacePlane>
  );
}

/** A hook on a wall plate: one system hooks onto another, to be called when something happens. */
export function Webhook({ tone = 'messaging', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={base} height={HEIGHT}>
      <Prism outline={base} h={BASE_H} tone={tone} />
      <Board profile={plate} along="y" thickness={PLATE_T} x={PLATE_X} z={BASE_H} tone={tone} />
      <Fixings tone={tone} />
      <Tube path={hook} r={BAR} tone={tone} />
      <Sphere x={TIP_X} z={TIP_Z} r={BAR * 1.3} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Webhook.shape = { footprint: base, height: HEIGHT };
