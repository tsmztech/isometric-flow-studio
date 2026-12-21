import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.62;
const DEPTH = 0.6;
const HEIGHT = 0.92;
const DRAWER_W = 0.5;
const DRAWER_H = 0.26;
/** How far the top drawer is pulled out. */
const PULL = 0.26;
/** The cabinet stands back on its tile to leave room for the open drawer. */
const BODY_Y = -PULL / 2;
const FRONT = BODY_Y + DEPTH / 2;
const DRAWER_TOP = HEIGHT - 0.04;

const body = roundedRect(WIDTH, DEPTH, 0.05);
const drawer = roundedRect(DRAWER_W, PULL, 0.02, 2);
const file = roundedRect(DRAWER_W - 0.1, 0.036, 0.01, 2);
const footprint = roundedRect(WIDTH, DEPTH + PULL, 0.05);

/** Files standing in the open drawer, back to front. The back ones stand taller. */
const FILES = [
  { y: -0.07, h: 0.085 },
  { y: 0, h: 0.065 },
  { y: 0.07, h: 0.045 },
];

/** The pull and the label holder on a drawer front whose top-left corner is at (x, y). */
function Pull({ tone, x, y }: { tone: ToneName; x: number; y: number }) {
  const mark = useMarks(tone);
  return (
    <>
      <rect
        x={x + DRAWER_W / 2 - 0.07}
        y={y + 0.05}
        width={0.14}
        height={0.055}
        rx={0.015}
        {...mark.glint}
      />
      <rect
        x={x + DRAWER_W / 2 - 0.1}
        y={y + 0.15}
        width={0.2}
        height={0.045}
        rx={0.0225}
        {...mark.recess}
      />
    </>
  );
}

function Fronts({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  const x = (WIDTH - DRAWER_W) / 2;
  return (
    <>
      <FacePlane plane="top" origin={[0, BODY_Y, HEIGHT]}>
        <rect x={-0.2} y={-0.19} width={0.4} height={0.38} rx={0.05} {...mark.panel} />
      </FacePlane>
      <FacePlane plane="left" origin={[-WIDTH / 2, FRONT, HEIGHT]}>
        <rect x={x} y={0.04} width={DRAWER_W} height={DRAWER_H} rx={0.03} {...mark.recess} />
        {[1, 2].map((k) => {
          const y = 0.04 + k * (DRAWER_H + 0.03);
          return (
            <g key={k}>
              <rect x={x} y={y} width={DRAWER_W} height={DRAWER_H} rx={0.03} {...mark.panel} />
              <Pull tone={tone} x={x} y={y} />
            </g>
          );
        })}
      </FacePlane>
    </>
  );
}

function OpenDrawer({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  const y = FRONT + PULL / 2;
  return (
    <>
      <Prism outline={drawer} y={y} z={DRAWER_TOP - DRAWER_H} h={DRAWER_H} tone={tone} />
      <FacePlane plane="top" origin={[0, y, DRAWER_TOP]}>
        <rect
          x={-DRAWER_W / 2 + 0.035}
          y={-PULL / 2 + 0.02}
          width={DRAWER_W - 0.07}
          height={PULL - 0.055}
          rx={0.02}
          {...mark.recess}
        />
      </FacePlane>
      {FILES.map((f) => (
        <Prism
          key={f.y}
          outline={file}
          y={y + f.y}
          z={DRAWER_TOP - 0.01}
          h={f.h}
          tone={tone}
          rim={false}
        />
      ))}
      <FacePlane plane="left" origin={[-DRAWER_W / 2, FRONT + PULL, DRAWER_TOP]}>
        <Pull tone={tone} x={0} y={0} />
      </FacePlane>
    </>
  );
}

/** A filing cabinet with its top drawer pulled open, showing the files inside. */
export function FileStorage({ tone = 'data', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} height={HEIGHT}>
      <Prism outline={body} y={BODY_Y} h={HEIGHT} tone={tone} />
      <Fronts tone={tone} />
      <OpenDrawer tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
FileStorage.shape = { footprint: footprint, height: HEIGHT };
