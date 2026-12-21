import { circle, scaleOutline } from '../geometry/outline';
import { AboveDeck } from '../primitives/AboveDeck';
import { Prism } from '../primitives/Prism';
import { Sphere } from '../primitives/Sphere';
import { ElementFrame, type ElementProps } from './ElementFrame';

const LIP_R = 0.41;
const LIP_H = 0.075;
const BODY_R = 0.345;
const BODY_H = 0.36;
const TAPER = 0.6;
const CROWN_R = BODY_R * TAPER;
const CROWN_Z = LIP_H + BODY_H;
const STEM_Z = CROWN_Z + CROWN_R - 0.015;
const STEM_H = 0.05;
const KNOB_R = 0.065;
const HEIGHT = STEM_Z + STEM_H + KNOB_R * 1.6;

const lip = circle(LIP_R, 16);
const body = circle(BODY_R, 14);
const crown = scaleOutline(body, TAPER);
const stem = circle(0.04, 5);

/** A bell standing on its rim: a flared lip, a rounded crown and a knob on top. It calls for attention. */
export function NotificationService({ tone = 'messaging', ...frame }: ElementProps) {
  return (
    <ElementFrame {...frame} tone={tone} footprint={lip} height={HEIGHT}>
      <Prism outline={lip} h={LIP_H} topScale={0.87} tone={tone} />
      <Prism outline={body} z={LIP_H} h={BODY_H} topScale={TAPER} tone={tone} rim={false} />
      <AboveDeck outline={crown} z={CROWN_Z}>
        <Sphere z={CROWN_Z} r={CROWN_R} tone={tone} />
      </AboveDeck>
      <Prism outline={stem} z={STEM_Z} h={STEM_H} tone={tone} rim={false} />
      <Sphere z={STEM_Z + STEM_H + KNOB_R * 0.6} r={KNOB_R} tone={tone} />
    </ElementFrame>
  );
}

/** What the scene layer needs to lay this element out. */
NotificationService.shape = { footprint: lip, height: HEIGHT };
