import { roundedRect } from '../geometry/outline';
import { Prism } from '../primitives/Prism';
import { ElementFrame, type ElementProps } from './ElementFrame';

const SIZE = 0.8;
const HEIGHT = 0.6;

const body = roundedRect(SIZE, SIZE, 0.11);

/** A plain block with nothing on it. With a label it can stand for any named part. */
export function Block({ tone = 'neutral', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={body} height={HEIGHT}>
      <Prism outline={body} h={HEIGHT} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
Block.shape = { footprint: body, height: HEIGHT };
