import { circle, roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const SIZE = 0.8;
const BODY_H = 0.34;
const HUB_R = 0.11;
const HUB_H = 0.12;
const HEIGHT = BODY_H + HUB_H;

const body = roundedRect(SIZE, SIZE, 0.1);
const hub = circle(HUB_R, 10);

/** A flat cog: `teeth` blunt teeth between the root and outer radius. */
function cog(teeth: number, outer: number, root: number): string {
  const turn = (2 * Math.PI) / teeth;
  const pts: string[] = [];
  for (let k = 0; k < teeth; k++) {
    const a = k * turn;
    for (const [r, at] of [
      [root, a - 0.3 * turn],
      [outer, a - 0.17 * turn],
      [outer, a + 0.17 * turn],
      [root, a + 0.3 * turn],
    ]) {
      pts.push(`${(r * Math.cos(at)).toFixed(4)} ${(r * Math.sin(at)).toFixed(4)}`);
    }
  }
  return `M${pts.join('L')}Z`;
}

const gear = cog(8, 0.31, 0.235);

function Gear({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, BODY_H]}>
      <path d={gear} {...mark.recess} />
    </FacePlane>
  );
}

/** A low block with a cog set into its top and a hub rising from it: something that works through jobs. */
export function Worker({ tone = 'compute', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={BODY_H} tone={tone} />
      <Gear tone={tone} />
      <Prism outline={hub} z={BODY_H} h={HUB_H} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Worker.shape = { footprint: body, height: HEIGHT };
