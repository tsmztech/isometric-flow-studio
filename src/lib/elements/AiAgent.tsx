import { circle } from '../geometry/outline';
import { Prism } from '../primitives/Prism';
import { Solid } from '../primitives/Solid';
import { sparkle } from './AiModel';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BODY_R = 0.27;
const BODY_H = 0.5;
const TAPER = 0.68;
const RISE = 0.28;
const HEAD_Z = BODY_H + RISE - 0.03;
const HEIGHT = HEAD_Z + RISE;

const body = circle(BODY_R, 14);
const footprint = circle(BODY_R + 0.06, 14);
const head = sparkle(RISE, 0.26, 0.065, 0.08);

/** A peg figure with the AI star for a head: a model that acts for itself, as a person would. */
export function AiAgent({ tone = 'compute', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} shadowOutline={body} height={HEIGHT}>
      <Prism outline={body} h={BODY_H} topScale={TAPER} tone={tone} />
      <Solid faces={head} z={HEAD_Z} tone={tone} soften={0.014} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
AiAgent.shape = { footprint: footprint, height: HEIGHT };
