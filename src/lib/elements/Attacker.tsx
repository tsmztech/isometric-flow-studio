import { circle } from '../geometry/outline';
import { pathFrom, project } from '../projection';
import { Prism } from '../primitives/Prism';
import { spherePoint } from '../primitives/Sphere';
import { useMarks } from '../render/pen';
import type { ToneName } from '../theme/types';
import { ElementFrame, type ElementProps } from './ElementFrame';
import { BODY_R, HEAD_R, HEAD_Z, Peg } from './Person';

const BRIM_Z = HEAD_Z + 0.145;
const BRIM_H = 0.035;
const CROWN_H = 0.14;
const HEIGHT = BRIM_Z + BRIM_H + CROWN_H;

const body = circle(BODY_R, 14);
const footprint = circle(BODY_R + 0.06, 14);
const brim = circle(0.25, 14);
const crown = circle(0.17, 12);

/** A point on the head, by latitude and longitude; longitude 45 faces the viewer. */
const onHead = (lat: number, lon: number) => {
  const n = spherePoint(lat, lon);
  return project(n[0] * HEAD_R, n[1] * HEAD_R, HEAD_Z + n[2] * HEAD_R);
};

const LONS = Array.from({ length: 19 }, (_, i) => -45 + i * 10);
const MASK = pathFrom([
  ...LONS.map((lon) => onHead(6, lon)),
  ...[...LONS].reverse().map((lon) => onHead(-26, lon)),
]);
const EYES = [22, 68].map((lon) => onHead(-10, lon));

function Mask({ tone }: { tone: ToneName }) {
  const mark = useMarks(tone);
  return (
    <>
      <path d={MASK} strokeLinejoin="round" {...mark.recess} />
      {EYES.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={0.036} {...mark.light} />
      ))}
    </>
  );
}

/** A peg figure in a brimmed hat and a mask across the eyes: someone who should not be here. */
export function Attacker({ tone = 'people', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={footprint} shadowOutline={body} height={HEIGHT}>
      <Peg tone={tone} />
      <Mask tone={tone} />
      <Prism outline={brim} z={BRIM_Z} h={BRIM_H} tone={tone} />
      <Prism outline={crown} z={BRIM_Z + BRIM_H} h={CROWN_H} topScale={0.86} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Attacker.shape = { footprint: footprint, height: HEIGHT };
