import { mix, type Hex } from '../color';
import { namePad, tintedPlate, useLabelLook } from '../render/labels';
import { useStage } from '../Stage';
import { DIM_STRENGTH, PaintContext, usePaint, useTheme } from '../theme/context';
import type { ToneName } from '../theme/types';
import { useContext } from 'react';
import { LABEL_LEADING, labelHeight, labelPlate, SUB_SCALE, type LabelSpot } from './shape';

interface NameLabelProps {
  spot: LabelSpot;
  /** Size of the label's text, in screen units. */
  font: number;
  /** The element's colour family, for the plates that show it. */
  tone?: ToneName;
}

/**
 * An element's name, with its sub-label. Written as plain text, or on a plate
 * that sets it apart from the text beside a line: see `render/labels.tsx`.
 */
export function NameLabel({ spot, font, tone = 'neutral' }: NameLabelProps) {
  const theme = useTheme();
  const { unit } = useStage();
  const { names } = useLabelLook();
  const s = useContext(PaintContext);
  const fam = usePaint(tone);
  const fade = s.dim * DIM_STRENGTH * 0.7;
  const quiet = (c: Hex) => mix(c, theme.floor, fade);

  const pad = namePad(names, font);
  const plated = names !== 'plain';
  const plate = plated ? labelPlate(spot, font, pad) : undefined;
  const x = spot.x + (plate?.dx ?? 0);

  // What the plate is painted with. Every colour is a theme token or a mix of two.
  let fill: Hex = theme.background;
  let edge: Hex | undefined = mix(theme.background, theme.text, 0.26);
  let ink: Hex = theme.text;
  let soft: Hex = theme.textMuted;
  if (names === 'tinted') {
    ({ fill, edge, ink, soft } = tintedPlate(theme, fam));
  } else if (names === 'ink') {
    fill = theme.text;
    edge = undefined;
    ink = theme.background;
    soft = mix(theme.background, theme.text, 0.28);
  }

  // Plain text keeps its halo, so it can be read over the grid and over lines.
  const halo = plated
    ? {}
    : {
        stroke: theme.background,
        strokeLinejoin: 'round' as const,
        paintOrder: 'stroke' as const,
      };
  const hair = Math.max(0.026, 1.2 / unit);

  return (
    <>
      {plate && (
        <rect
          x={plate.box.x0}
          y={plate.box.y0}
          width={plate.box.x1 - plate.box.x0}
          height={plate.box.y1 - plate.box.y0}
          rx={Math.min((plate.box.y1 - plate.box.y0) / 2, font * 0.95)}
          fill={quiet(fill)}
          stroke={edge ? quiet(edge) : undefined}
          strokeWidth={edge ? hair : undefined}
        />
      )}
      {plate && pad.dot > 0 && (
        <circle
          cx={plate.box.x0 + pad.x + pad.dot / 2}
          cy={spot.y + labelHeight({ lines: spot.lines }, font) / 2 + font * 0.04}
          r={pad.dot / 2}
          fill={fam.top}
          stroke={fam.line}
          strokeWidth={hair}
        />
      )}
      {spot.lines.length > 0 && (
        <text
          x={x}
          y={spot.y + font * 0.82}
          textAnchor={spot.anchor}
          fontFamily={theme.font}
          fontSize={font}
          fontWeight={plated ? 700 : 600}
          fill={quiet(ink)}
          strokeWidth={plated ? undefined : font * 0.28}
          {...halo}
        >
          {spot.lines.map((line, i) => (
            <tspan key={i} x={x} dy={i === 0 ? 0 : font * LABEL_LEADING}>
              {line}
            </tspan>
          ))}
        </text>
      )}
      {spot.sub && spot.sub.length > 0 && (
        <text
          x={x}
          y={
            spot.y + labelHeight({ lines: spot.lines }, font) + font * 0.3 + font * SUB_SCALE * 0.8
          }
          textAnchor={spot.anchor}
          fontFamily={theme.font}
          fontSize={font * SUB_SCALE}
          fontWeight={500}
          fill={quiet(soft)}
          strokeWidth={plated ? undefined : font * 0.26}
          {...halo}
        >
          {spot.sub.map((line, i) => (
            <tspan key={i} x={x} dy={i === 0 ? 0 : font * SUB_SCALE * LABEL_LEADING}>
              {line}
            </tspan>
          ))}
        </text>
      )}
    </>
  );
}
