import { circle, offsetOutline, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_H = 0.08;
const THICK = 0.1;
const SHAFT_W = 0.11;
const SHAFT_H = 0.44;
const BOW_R = 0.21;
const BOW_Z = BASE_H + SHAFT_H - 0.04;
const HEIGHT = BOW_Z + 2 * BOW_R;

const base = roundedRect(0.56, 0.34, 0.09);
const shaft = offsetOutline(roundedRect(SHAFT_W, SHAFT_H, 0.01, 1), 0, SHAFT_H / 2);
const bow = offsetOutline(circle(BOW_R, 14), 0, BOW_R);
/** The teeth, cut to two lengths. */
const toothLong = offsetOutline(roundedRect(0.17, 0.085, 0.01, 1), SHAFT_W / 2 + 0.08, 0.1);
const toothShort = offsetOutline(roundedRect(0.12, 0.075, 0.01, 1), SHAFT_W / 2 + 0.055, 0.24);
const edge = roundedRect(2 * BOW_R, THICK, 0.02, 2);

function Hole({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[0, THICK / 2, BOW_Z + BOW_R]}>
      <circle r={0.095} {...mark.recess} />
    </FacePlane>
  );
}

/** A key standing on its tip: a round bow with a hole, a shaft and two teeth. */
export function Key({ tone = 'security', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={base} shadowOutline={edge} height={HEIGHT}>
      <Prism outline={base} h={BASE_H} tone="neutral" />
      <Board profile={toothLong} thickness={THICK} z={BASE_H} tone={tone} rim={false} />
      <Board profile={toothShort} thickness={THICK} z={BASE_H} tone={tone} rim={false} />
      <Board profile={shaft} thickness={THICK} z={BASE_H} tone={tone} rim={false} />
      <Board profile={bow} thickness={THICK} z={BOW_Z} tone={tone} />
      <Hole tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Key.shape = { footprint: base, height: HEIGHT };
