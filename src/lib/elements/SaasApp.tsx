import { roundedRect } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { Prism } from '../primitives/Prism';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';

const SIZE = 0.8;
const BODY_H = 0.3;
const TILE = 0.25;
const TILE_H = 0.13;
const AT = 0.16;
const HEIGHT = BODY_H + TILE_H;

const body = roundedRect(SIZE, SIZE, 0.17);
const tile = roundedRect(TILE, TILE, 0.065, 5);
/** Four app tiles, drawn back to front. */
const TILES: [number, number][] = [
  [-AT, -AT],
  [AT, -AT],
  [-AT, AT],
  [AT, AT],
];

function Marks({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <FacePlane plane="top" origin={[AT, AT, HEIGHT]}>
      <rect x={-0.065} y={-0.065} width={0.13} height={0.13} rx={0.035} {...mark.light} />
    </FacePlane>
  );
}

/** A rounded module with four app tiles on top: an application someone else runs, and you subscribe to. */
export function SaasApp({ tone = 'cloud', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={BODY_H} tone={tone} />
      {TILES.map(([x, y]) => (
        <Prism key={`${x},${y}`} outline={tile} x={x} y={y} z={BODY_H} h={TILE_H} tone={tone} />
      ))}
      <Marks tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
SaasApp.shape = { footprint: body, height: HEIGHT };
