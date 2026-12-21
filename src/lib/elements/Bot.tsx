import { circle, roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { Sphere } from '../primitives/Sphere';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BODY_W = 0.46;
const BODY_D = 0.4;
const BODY_H = 0.3;
const NECK_H = 0.06;
const HEAD_W = 0.62;
const HEAD_D = 0.5;
const HEAD_H = 0.38;
const HEAD_Z = BODY_H + NECK_H;
const HEAD_TOP = HEAD_Z + HEAD_H;
const AERIAL_H = 0.13;
const KNOB_R = 0.055;
const HEIGHT = HEAD_TOP + AERIAL_H + 2 * KNOB_R - 0.02;

const body = roundedRect(BODY_W, BODY_D, 0.1);
const neck = circle(0.11, 8);
const head = roundedRect(HEAD_W, HEAD_D, 0.12);
const aerial = circle(0.022, 4);

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="left" origin={[-HEAD_W / 2, HEAD_D / 2, HEAD_TOP]}>
        <rect x={0.1} y={0.09} width={0.42} height={0.18} rx={0.09} {...mark.recess} />
        <circle cx={0.21} cy={0.18} r={0.052} {...mark.light} />
        <circle cx={0.41} cy={0.18} r={0.052} {...mark.light} />
      </FacePlane>
      <FacePlane plane="right" origin={[HEAD_W / 2, HEAD_D / 2, HEAD_TOP]}>
        <circle cx={0.25} cy={0.19} r={0.075} {...mark.recess} />
        <circle cx={0.25} cy={0.19} r={0.03} {...mark.glint} />
      </FacePlane>
    </>
  );
}

function Chest({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[-BODY_W / 2, BODY_D / 2, BODY_H]}>
      <rect x={0.11} y={0.13} width={0.24} height={0.05} rx={0.025} {...mark.recess} />
    </FacePlane>
  );
}

/** A small robot: a wide square head with two round eyes and an aerial, on a short body. */
export function Bot({ tone = 'people', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={head} shadowOutline={body} height={HEIGHT}>
      <Prism outline={body} h={BODY_H} tone={tone} />
      <Chest tone={tone} />
      <Prism outline={neck} z={BODY_H} h={NECK_H} tone={tone} variant="recess" />
      <Prism outline={head} z={HEAD_Z} h={HEAD_H} tone={tone} />
      <Marks tone={tone} />
      <Prism outline={aerial} z={HEAD_TOP} h={AERIAL_H} tone={tone} rim={false} />
      <Sphere z={HEAD_TOP + AERIAL_H + KNOB_R - 0.02} r={KNOB_R} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Bot.shape = { footprint: head, height: HEIGHT };
