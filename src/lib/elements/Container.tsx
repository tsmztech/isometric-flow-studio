import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const LENGTH = 0.94;
const WIDTH = 0.5;
const HEIGHT = 0.5;

const body = roundedRect(LENGTH, WIDTH, 0.03, 3);

/** Upright grooves pressed into the long side. */
const GROOVES = Array.from({ length: 10 }, (_, i) => 0.085 + i * 0.082);

function Faces({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <FacePlane plane="left" origin={[-LENGTH / 2, WIDTH / 2, HEIGHT]}>
        {GROOVES.map((x) => (
          <rect
            key={x}
            x={x}
            y={0.07}
            width={0.032}
            height={HEIGHT - 0.14}
            rx={0.016}
            {...mark.recess}
          />
        ))}
      </FacePlane>
      <FacePlane plane="right" origin={[LENGTH / 2, WIDTH / 2, HEIGHT]}>
        <path d={`M${WIDTH / 2} 0.05L${WIDTH / 2} ${HEIGHT - 0.04}`} {...mark.line} />
        <path
          d={`M0.14 0.07L0.14 ${HEIGHT - 0.06}M${WIDTH - 0.14} 0.07L${WIDTH - 0.14} ${HEIGHT - 0.06}`}
          {...mark.bold}
        />
        <rect x={0.105} y={0.27} width={0.07} height={0.05} rx={0.02} {...mark.light} />
        <rect x={WIDTH - 0.175} y={0.27} width={0.07} height={0.05} rx={0.02} {...mark.light} />
      </FacePlane>
      <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
        <rect
          x={-LENGTH / 2 + 0.07}
          y={-WIDTH / 2 + 0.07}
          width={LENGTH - 0.14}
          height={WIDTH - 0.14}
          rx={0.03}
          {...mark.panel}
        />
      </FacePlane>
    </>
  );
}

/** A shipping container: a long box with grooved sides and double doors at one end. */
export function Container({ tone = 'compute', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={HEIGHT} tone={tone} />
      <Faces tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Container.shape = { footprint: body, height: HEIGHT };
