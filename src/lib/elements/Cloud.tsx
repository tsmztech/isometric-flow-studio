import { roundedRect } from '../geometry/outline';
import { depthKey } from '../projection';
import { AboveDeck } from '../primitives/AboveDeck';
import { Prism } from '../primitives/Prism';
import { Sphere } from '../primitives/Sphere';
import { ElementFrame, type ElementProps } from './ElementFrame';

const UNDERSIDE = 0.46;
const BASE_H = 0.2;
const DECK = UNDERSIDE + BASE_H;
const HALF_DEPTH = 0.35;

/** The flat-bottomed body. Its rounded ends match the puffs that rise from it. */
const base = roundedRect(1.3, HALF_DEPTH * 2, HALF_DEPTH, 10);

/** Puffs, in grid units: centre and radius. The cloud runs along the x axis. */
const PUFFS = [
  { x: -0.3, y: 0, z: DECK, r: HALF_DEPTH },
  { x: 0.08, y: -0.03, z: DECK + 0.12, r: 0.43 },
  { x: 0.33, y: 0, z: DECK, r: 0.32 },
].sort((a, b) => depthKey(a.x, a.y, a.z) - depthKey(b.x, b.y, b.z));

const HEIGHT = DECK + 0.55;
const footprint = roundedRect(1.34, 0.78, 0.38);

/** A hovering cloud: a flat-bottomed body with puffs rising from it, and its shadow on the floor. */
export function Cloud({ tone = 'cloud', ...frame }: ElementProps) {
  return (
    <ElementFrame
      {...frame}
      tone={tone}
      footprint={footprint}
      shadowOutline={base}
      height={HEIGHT}
      floating={UNDERSIDE}
    >
      <Prism outline={base} z={UNDERSIDE} h={BASE_H} tone={tone} parts="top" />
      <AboveDeck outline={base} z={DECK}>
        {PUFFS.map((p, i) => (
          <Sphere key={i} {...p} tone={tone} soft />
        ))}
      </AboveDeck>
      <Prism outline={base} z={UNDERSIDE} h={BASE_H} tone={tone} parts="wall" />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Cloud.shape = { footprint: footprint, height: HEIGHT };
