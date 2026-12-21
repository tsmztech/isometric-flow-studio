import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const WIDTH = 0.64;
const DEPTH = 0.32;
const HEIGHT = 0.84;
const TAB = 0.1;
const TAB_H = 0.19;
/** The book sits a little back so its tabs stay on the tile. */
const BOOK_X = -TAB / 2;

const book = roundedRect(WIDTH, DEPTH, 0.045);
const tab = roundedRect(TAB + 0.04, DEPTH - 0.1, 0.025, 3);
const footprint = roundedRect(WIDTH + TAB, DEPTH, 0.045);

/** Thumb tabs down the edge of the book, top to bottom. */
const TABS = [HEIGHT - 0.08 - TAB_H, HEIGHT - 0.14 - 2 * TAB_H, HEIGHT - 0.2 - 3 * TAB_H];

function Cover({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="left" origin={[BOOK_X - WIDTH / 2, DEPTH / 2, HEIGHT]}>
      <circle cx={0.28} cy={0.3} r={0.135} {...mark.panel} />
      <circle cx={0.28} cy={0.3} r={0.135} {...mark.bold} />
      <path
        d="M0.378 0.398L0.5 0.52"
        {...mark.bold}
        strokeWidth={(mark.bold.strokeWidth ?? 0.058) * 1.5}
      />
      <rect x={0.1} y={0.63} width={0.44} height={0.05} rx={0.025} {...mark.recess} />
      <rect x={0.1} y={0.72} width={0.28} height={0.05} rx={0.025} {...mark.recess} />
    </FacePlane>
  );
}

/** A thick book with thumb tabs down its edge and a magnifier on the cover: made for looking things up. */
export function SearchIndex({ tone = 'data', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} height={HEIGHT}>
      <Prism outline={book} x={BOOK_X} h={HEIGHT} tone={tone} />
      <Cover tone={tone} />
      {TABS.map((z) => (
        <Prism
          key={z}
          outline={tab}
          x={BOOK_X + WIDTH / 2 + TAB / 2 - 0.02}
          z={z}
          h={TAB_H}
          tone={tone}
        />
      ))}
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
SearchIndex.shape = { footprint: footprint, height: HEIGHT };
