import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.78;
const DEPTH = 0.66;
const FOOT_H = 0.06;
const BODY_H = 0.7;
const HEIGHT = FOOT_H + BODY_H;
/** The wheel that opens the door. */
const WHEEL_R = 0.15;

const body = roundedRect(WIDTH, DEPTH, 0.05);
const plinth = roundedRect(WIDTH - 0.1, DEPTH - 0.1, 0.04);

function Door({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  const cx = WIDTH / 2 - 0.03;
  const cy = BODY_H / 2 + 0.01;
  return (
    <>
      <FacePlane plane="left" origin={[-WIDTH / 2, DEPTH / 2, HEIGHT]}>
        <rect
          x={0.07}
          y={0.07}
          width={WIDTH - 0.14}
          height={BODY_H - 0.14}
          rx={0.04}
          {...mark.line}
        />
        <rect x={WIDTH - 0.125} y={0.15} width={0.045} height={0.11} rx={0.02} {...mark.recess} />
        <rect
          x={WIDTH - 0.125}
          y={BODY_H - 0.26}
          width={0.045}
          height={0.11}
          rx={0.02}
          {...mark.recess}
        />
        <circle cx={cx} cy={cy} r={WHEEL_R} {...mark.recess} />
        <g transform={`translate(${cx} ${cy})`}>
          {[0, 60, 120].map((deg) => (
            <rect
              key={deg}
              x={-WHEEL_R + 0.025}
              y={-0.019}
              width={2 * WHEEL_R - 0.05}
              height={0.038}
              rx={0.019}
              transform={`rotate(${deg})`}
              {...mark.glint}
            />
          ))}
          <circle r={0.05} {...mark.light} />
        </g>
        <circle cx={0.15} cy={0.15} r={0.026} {...mark.light} />
      </FacePlane>
      <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
        <rect
          x={-WIDTH / 2 + 0.07}
          y={-DEPTH / 2 + 0.07}
          width={WIDTH - 0.14}
          height={DEPTH - 0.14}
          rx={0.04}
          {...mark.panel}
        />
      </FacePlane>
    </>
  );
}

/** A safe: a heavy box with a door on its front and a wheel to open it. */
export function SecretsVault({ tone = 'security', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={plinth} h={FOOT_H} tone={tone} variant="recess" rim={false} />
      <Prism outline={body} z={FOOT_H} h={BODY_H} tone={tone} />
      <Door tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
SecretsVault.shape = { footprint: body, height: HEIGHT };
