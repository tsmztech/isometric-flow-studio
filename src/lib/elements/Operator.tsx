import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { Sphere } from '../primitives/Sphere';
import { arch, Tube } from '../primitives/Tube';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';
import { HEAD_R, HEAD_Z, Peg, PEG_HEIGHT } from './Person';

/** The figure stands behind the desk. */
const PEG_Y = -0.15;
const DESK_W = 0.74;
const DESK_D = 0.26;
const DESK_Y = 0.22;
const DESK_H = 0.34;
const CUP_R = 0.065;
const BAND = HEAD_R + 0.025;

const footprint = roundedRect(0.8, 0.84, 0.16);
const caster = roundedRect(0.72, 0.7, 0.2);
const desk = roundedRect(DESK_W, DESK_D, 0.05, 3);
const band = arch(BAND, 0, 14).slice(1, -1);

function DeskMarks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="top" origin={[0, DESK_Y, DESK_H]}>
        <rect x={-0.27} y={-0.07} width={0.54} height={0.14} rx={0.03} {...mark.panel} />
      </FacePlane>
      <FacePlane plane="left" origin={[-DESK_W / 2, DESK_Y + DESK_D / 2, DESK_H]}>
        <circle cx={0.13} cy={0.13} r={0.035} {...mark.light} />
        <circle cx={0.25} cy={0.13} r={0.035} {...mark.glint} />
        <rect x={0.36} y={0.105} width={0.26} height={0.05} rx={0.025} {...mark.recess} />
      </FacePlane>
    </>
  );
}

/** A peg figure wearing a headset, standing at a control desk: someone who runs the system. */
export function Operator({ tone = 'people', ...frame }: ElementProps) {
  return (
    <ElementFrame
      {...frame}
      tone={tone}
      footprint={footprint}
      shadowOutline={caster}
      height={PEG_HEIGHT}
    >
      <Sphere x={-BAND} y={PEG_Y} z={HEAD_Z} r={CUP_R} tone="neutral" />
      <Peg y={PEG_Y} tone={tone} />
      <Tube path={band} r={0.03} y={PEG_Y} z={HEAD_Z} tone="neutral" />
      <Sphere x={BAND} y={PEG_Y} z={HEAD_Z} r={CUP_R} tone="neutral" />
      <Prism outline={desk} y={DESK_Y} h={DESK_H} tone="neutral" />
      <DeskMarks tone="neutral" />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Operator.shape = { footprint: footprint, height: PEG_HEIGHT };
