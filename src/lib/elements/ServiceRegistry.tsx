import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const STAND_H = 0.36;
const COVER_H = 0.03;
const PAGE_H = 0.055;
const PAGE_W = 0.43;
const PAGE_D = 0.6;
const PAGE_X = PAGE_W / 2 + 0.012;
const PAGE_Z = STAND_H + COVER_H;
const HEIGHT = PAGE_Z + PAGE_H;

const stand = roundedRect(0.48, 0.36, 0.07);
const cover = roundedRect(0.96, 0.68, 0.045, 4);
const page = roundedRect(PAGE_W, PAGE_D, 0.03, 3);
const caster = roundedRect(0.74, 0.5, 0.07);

/** The entries on one page: a name, then where it lives. */
const ROWS = [-0.2, -0.085, 0.03, 0.145];
/** The entry being looked up, as "page,row". */
const FOUND = '1,1';

function Entries({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[0, 0, HEIGHT]}>
      {[-PAGE_X, PAGE_X].map((x, p) =>
        ROWS.map((y, r) => {
          const found = `${p},${r}` === FOUND;
          return (
            <g key={`${p},${r}`}>
              <circle
                cx={x - 0.14}
                cy={y + 0.02}
                r={0.024}
                {...(found ? mark.light : mark.recess)}
              />
              <rect
                x={x - 0.085}
                y={y}
                width={r % 2 ? 0.2 : 0.24}
                height={0.04}
                rx={0.02}
                {...(found ? mark.light : mark.recess)}
              />
            </g>
          );
        }),
      )}
    </FacePlane>
  );
}

/** An open register on a stand, with a list of entries on each page: look a name up, and read where it lives. */
export function ServiceRegistry({ tone = 'neutral', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={cover} shadowOutline={caster} height={HEIGHT}>
      <Prism outline={stand} h={STAND_H} tone={tone} rim={false} />
      <Prism outline={cover} z={STAND_H} h={COVER_H} tone={tone} rim={false} />
      <Prism outline={page} x={-PAGE_X} z={PAGE_Z} h={PAGE_H} tone={tone} />
      <Prism outline={page} x={PAGE_X} z={PAGE_Z} h={PAGE_H} tone={tone} />
      <Entries tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
ServiceRegistry.shape = { footprint: cover, height: HEIGHT };
