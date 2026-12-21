import { circle, roundedRect, scaleOutline } from '../geometry/outline';
import { AboveDeck } from '../primitives/AboveDeck';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { Sphere } from '../primitives/Sphere';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const BASE_R = 0.3;
const FLARE = 1.36;
const HEIGHT = 0.6;
const MOUTH_R = BASE_R * FLARE - 0.065;

const base = circle(BASE_R, 16);
const mouth = circle(MOUTH_R, 16);
const footprint = scaleOutline(base, FLARE);
const box = roundedRect(0.2, 0.2, 0.03);

function Mouth({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
      <circle r={MOUTH_R} {...mark.recess} />
    </FacePlane>
  );
}

/** An open bucket, wider at the top, with a couple of objects showing over its rim. */
export function ObjectStorage({ tone = 'data', ...frame }: ElementProps) {
  return (
    <ElementFrame
      {...frame}
      tone={tone}
      footprint={footprint}
      shadowOutline={scaleOutline(base, 1.15)}
      height={HEIGHT + 0.16}
    >
      <Prism outline={base} h={HEIGHT} topScale={FLARE} tone={tone} />
      <Mouth tone={tone} />
      <AboveDeck outline={mouth} z={HEIGHT}>
        <Prism outline={box} x={-0.02} y={-0.12} z={HEIGHT - 0.14} h={0.24} tone={tone} />
        <Sphere x={0.03} y={0.12} z={HEIGHT + 0.01} r={0.135} tone={tone} />
      </AboveDeck>
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
ObjectStorage.shape = { footprint: footprint, height: HEIGHT + 0.16 };
