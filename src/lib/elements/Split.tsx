import { offsetOutline, polygon } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const RADIUS = 0.5;
const HEIGHT = 0.3;
/** How far the lines spread to each side. */
const SPREAD = 0.24;

/** The point is at the back and the wide edge at the front, where the paths leave. */
const wedge = offsetOutline(polygon(3, RADIUS, 0.07, 120), RADIUS / 4, 0);
/** The same shape turned round: the paths arrive at the wide edge and leave from the point. */
const funnel = offsetOutline(polygon(3, RADIUS, 0.07, 180), -RADIUS / 4, 0);

const head = (x: number, y: number) => `M${x} ${y - 0.055}L${x + 0.1} ${y}L${x} ${y + 0.055}Z`;

const FAN = `M-0.24 0L0.19 0M-0.06 0L0.04 ${-SPREAD}L0.19 ${-SPREAD}M-0.06 0L0.04 ${SPREAD}L0.19 ${SPREAD}`;
const FAN_HEADS = [-SPREAD, 0, SPREAD].map((y) => head(0.19, y)).join('');
const GATHER = `M-0.28 0L0.1 0M-0.28 ${-SPREAD}L-0.15 ${-SPREAD}L-0.05 0M-0.28 ${SPREAD}L-0.15 ${SPREAD}L-0.05 0`;
const GATHER_HEAD = head(0.1, 0);

function Lines({ tone, lines, heads }: { tone: ToneName; lines: string; heads: string }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
      <path d={lines} {...mark.bold} />
      <path d={heads} {...mark.ink} />
    </FacePlane>
  );
}

/** A three-sided slab that widens the way the flow goes. One line on top becomes three. */
export function Split({ tone = 'logic', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={wedge} height={HEIGHT}>
      <Prism outline={wedge} h={HEIGHT} tone={tone} />
      <Lines tone={tone} lines={FAN} heads={FAN_HEADS} />
    </ElementFrame>
  );
}

/** A three-sided slab that narrows the way the flow goes. Three lines on top become one. */
export function Merge({ tone = 'logic', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={funnel} height={HEIGHT}>
      <Prism outline={funnel} h={HEIGHT} tone={tone} />
      <Lines tone={tone} lines={GATHER} heads={GATHER_HEAD} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay these elements out. */
Split.shape = { footprint: wedge, height: HEIGHT };
Merge.shape = { footprint: funnel, height: HEIGHT };
