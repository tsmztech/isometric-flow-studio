import { circle, roundedRect } from '../geometry/outline';
import { Board } from '../primitives/Board';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const STAND_H = 0.07;
const WHEEL_R = 0.3;
const TIP_R = 0.39;
const THICK = 0.13;
const TEETH = 8;
const CENTRE_Z = STAND_H - 0.02 + TIP_R;
const HEIGHT = CENTRE_Z + TIP_R;

const stand = roundedRect(0.52, 0.32, 0.08);
const wheel = circle(WHEEL_R, 12);
const footprint = roundedRect(0.84, 0.36, 0.12);

/**
 * One tooth: wider at its root than at its tip. Seen from here the back of
 * the wheel shows up and to the right, so a tooth on that side stands in
 * front of the wheel's edge and a tooth on the other side goes behind its face.
 */
const TOOTH = Array.from({ length: TEETH }, (_, k) => {
  const a = (k * 2 * Math.PI) / TEETH;
  const out = [Math.cos(a), Math.sin(a)];
  const across = [-out[1], out[0]];
  const inFront = out[0] + 0.82 * out[1] > 0;
  const at = (r: number, w: number) => ({
    x: out[0] * r + across[0] * w,
    y: out[1] * r + across[1] * w,
  });
  const root = inFront ? WHEEL_R - 0.015 : WHEEL_R - 0.06;
  return {
    inFront,
    profile: [at(root, -0.085), at(root, 0.085), at(TIP_R, 0.055), at(TIP_R, -0.055)],
  };
});

function Hub({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[0, THICK / 2, CENTRE_Z]}>
      <circle r={0.19} {...mark.line} />
      <circle r={0.09} {...mark.recess} />
    </FacePlane>
  );
}

/** A toothed wheel standing upright on a small stand. */
export function Gear({ tone = 'neutral', ...frame }: ElementProps) {
  const teeth = (inFront: boolean) =>
    TOOTH.filter((t) => t.inFront === inFront).map((t, i) => (
      <Board key={i} profile={t.profile} thickness={THICK} z={CENTRE_Z} tone={tone} rim={false} />
    ));
  return (
    <ElementFrame
      {...frame}
      tone={tone}
      footprint={footprint}
      shadowOutline={stand}
      height={HEIGHT}
    >
      <Prism outline={stand} h={STAND_H} tone={tone} />
      {teeth(false)}
      <Board profile={wheel} thickness={THICK} z={CENTRE_Z} tone={tone} rim={false} />
      {teeth(true)}
      <Hub tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Gear.shape = { footprint: footprint, height: HEIGHT };
