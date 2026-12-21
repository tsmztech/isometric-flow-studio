import { roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_H = 0.08;
const HALF = 0.33;
const TALL = 0.76;
const THICK = 0.13;
const SHIELD_Z = BASE_H - 0.02;
const HEIGHT = SHIELD_Z + TALL;

/** Flat across the top, straight shoulders, then in to a point. */
const outline = (half: number, tall: number, drop: number) => [
  { x: 0, y: drop },
  { x: half * 0.62, y: drop + (tall - drop) * 0.2 },
  { x: half, y: drop + (tall - drop) * 0.5 },
  { x: half, y: tall },
  { x: -half, y: tall },
  { x: -half, y: drop + (tall - drop) * 0.5 },
  { x: -half * 0.62, y: drop + (tall - drop) * 0.2 },
];

const shield = outline(HALF, TALL, 0);
const base = roundedRect(0.6, 0.36, 0.09);
const edge = roundedRect(2 * HALF, THICK, 0.02, 2);
/** The same shape, smaller, as a field on the face. */
const FIELD =
  outline(HALF - 0.07, TALL - 0.07, 0.09)
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${(p.x + HALF).toFixed(3)} ${(TALL - p.y).toFixed(3)}`)
    .join('') + 'Z';
const TICK = `M${HALF - 0.13} 0.33L${HALF - 0.03} 0.44L${HALF + 0.14} 0.22`;

function Face({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[-HALF, THICK / 2, SHIELD_Z + TALL]}>
      <path d={FIELD} {...mark.panel} />
      <path d={TICK} {...mark.bold} />
    </FacePlane>
  );
}

/** A shield standing on its point, with a tick on its face: this part is defended, or has been checked. */
export function Shield({ tone = 'security', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={base} shadowOutline={edge} height={HEIGHT}>
      <Prism outline={base} h={BASE_H} tone="neutral" />
      <Board profile={shield} thickness={THICK} z={SHIELD_Z} tone={tone} />
      <Face tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Shield.shape = { footprint: base, height: HEIGHT };
