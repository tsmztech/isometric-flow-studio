import { circle, roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const LENGTH = 0.72;
const WIDTH = 0.62;
const BODY_H = 0.44;
const NECK_R = 0.12;
const FLARE = 2.5;
const FUNNEL_H = 0.27;
const MOUTH_R = NECK_R * FLARE;
const HEIGHT = BODY_H + FUNNEL_H;

const body = roundedRect(LENGTH, WIDTH, 0.07);
const neck = circle(NECK_R, 14);

/** The result, as a chart on the front: `x`, then how tall. */
const BARS = [
  [0.13, 0.09],
  [0.255, 0.15],
  [0.38, 0.21],
  [0.505, 0.28],
];
const BASELINE = 0.37;
/** Pieces of data lying in the mouth of the funnel. */
const PIECES = [
  [-0.1, -0.06],
  [0.07, -0.09],
  [0.01, 0.07],
];

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="left" origin={[-LENGTH / 2, WIDTH / 2, BODY_H]}>
        {BARS.map(([x, h], i) => (
          <rect
            key={x}
            x={x}
            y={BASELINE - h}
            width={0.085}
            height={h}
            rx={0.018}
            {...(i === BARS.length - 1 ? mark.light : mark.recess)}
          />
        ))}
      </FacePlane>
      <FacePlane plane="right" origin={[LENGTH / 2, WIDTH / 2, BODY_H]}>
        <rect x={0.13} y={0.25} width={WIDTH - 0.26} height={0.05} rx={0.025} {...mark.recess} />
      </FacePlane>
    </>
  );
}

function Mouth({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
      <circle r={MOUTH_R - 0.05} {...mark.recess} />
      {PIECES.map(([x, y]) => (
        <rect
          key={`${x},${y}`}
          x={x - 0.04}
          y={y - 0.04}
          width={0.08}
          height={0.08}
          rx={0.016}
          {...mark.glint}
        />
      ))}
    </FacePlane>
  );
}

/** A machine with a funnel on top and a rising chart on its front: data poured in, answers worked out. */
export function AnalyticsEngine({ tone = 'compute', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={BODY_H} tone={tone} />
      <Marks tone={tone} />
      <Prism outline={neck} z={BODY_H} h={FUNNEL_H} topScale={FLARE} tone={tone} />
      <Mouth tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
AnalyticsEngine.shape = { footprint: body, height: HEIGHT };
