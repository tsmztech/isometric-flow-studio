import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const LENGTH = 0.7;
const WIDTH = 0.6;
const HEIGHT = 0.46;
const TAPE = 0.11;

const box = roundedRect(LENGTH, WIDTH, 0.025, 2);

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
        <rect x={-LENGTH / 2} y={-TAPE / 2} width={LENGTH} height={TAPE} {...mark.glint} />
        <path d={`M${-LENGTH / 2 + 0.02} 0L${LENGTH / 2 - 0.02} 0`} {...mark.line} />
      </FacePlane>
      <FacePlane plane="right" origin={[LENGTH / 2, WIDTH / 2, HEIGHT]}>
        <rect x={WIDTH / 2 - TAPE / 2} y={0} width={TAPE} height={0.17} {...mark.glint} />
      </FacePlane>
      <FacePlane plane="left" origin={[-LENGTH / 2, WIDTH / 2, HEIGHT]}>
        <rect x={0.34} y={0.11} width={0.27} height={0.21} rx={0.02} {...mark.glint} />
        <rect x={0.38} y={0.16} width={0.19} height={0.032} rx={0.016} {...mark.recess} />
        <rect x={0.38} y={0.22} width={0.19} height={0.032} rx={0.016} {...mark.recess} />
        <rect x={0.38} y={0.27} width={0.11} height={0.024} rx={0.012} {...mark.recess} />
      </FacePlane>
    </>
  );
}

/** A cardboard box taped shut along the top, with an address label on its side. */
export function Parcel({ tone = 'neutral', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={box} height={HEIGHT}>
      <Prism outline={box} h={HEIGHT} tone={tone} />
      <Marks tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Parcel.shape = { footprint: box, height: HEIGHT };
