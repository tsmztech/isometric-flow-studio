import { useContext } from 'react';
import { mix, type Hex } from '../color';
import type { OutlinePt } from '../geometry/outline';
import { FacePlane } from '../primitives/FacePlane';
import { DIM_STRENGTH, PaintContext, useTheme } from '../theme/context';

/**
 * The symbols a glyph can be: a star (the primary or main one), an eye
 * (read-only), a pen (takes writes) or a bolt (fast, or held in memory). Any
 * other text is written as it is, up to two characters: a letter or a number.
 */
export type GlyphKind = 'star' | 'eye' | 'pen' | 'bolt' | (string & {});

const RADIUS = 0.135;

const STAR = Array.from({ length: 10 }, (_, k) => {
  const r = k % 2 === 0 ? 0.68 : 0.29;
  const t = (k * Math.PI) / 5 - Math.PI / 2;
  return `${k === 0 ? 'M' : 'L'}${(Math.cos(t) * r).toFixed(3)} ${(Math.sin(t) * r).toFixed(3)}`;
}).join('');

/**
 * A small plate on the element's left face, carrying a symbol that marks a
 * variant. It lies in the plane of the face, so it foreshortens with it.
 */
export function Glyph({
  kind,
  footprint,
  height,
}: {
  kind: GlyphKind;
  footprint: OutlinePt[];
  height: number;
}) {
  const theme = useTheme();
  const s = useContext(PaintContext);
  const fade = (c: Hex) =>
    mix(mix(c, theme.state.failed.detail, s.fail * 0.5), theme.floor, s.dim * DIM_STRENGTH);

  // The face looking +y is furthest along y. On a round element that is one point.
  const front = Math.max(...footprint.map((p) => p.y));
  const there = footprint.filter((p) => p.y > front - 1e-6);
  const x = there.reduce((sum, p) => sum + p.x, 0) / there.length;
  const z = Math.min(Math.max(height * 0.5, RADIUS + 0.03), 0.44);
  const ink = fade(theme.text);
  const line = {
    fill: 'none',
    stroke: ink,
    strokeWidth: 0.2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  return (
    <FacePlane plane="left" origin={[x, front + 0.004, z]}>
      <circle r={RADIUS} fill={fade(theme.background)} stroke={ink} strokeWidth={0.024} />
      {/* Symbols are drawn for a plate of radius 1 and scaled to fit. */}
      <g transform={`scale(${RADIUS})`}>
        {kind === 'star' ? (
          <path d={`${STAR}Z`} fill={ink} />
        ) : kind === 'eye' ? (
          <>
            <path d="M-0.7 0Q0 -0.62 0.7 0Q0 0.62 -0.7 0Z" {...line} strokeWidth={0.16} />
            <circle r={0.2} fill={ink} />
          </>
        ) : kind === 'pen' ? (
          <>
            <path d="M-0.5 0.5L-0.38 0.1L0.28 -0.56L0.56 -0.28L-0.1 0.38Z" fill={ink} />
            <path d="M-0.56 0.6L0.5 0.6" {...line} strokeWidth={0.13} />
          </>
        ) : kind === 'bolt' ? (
          <path d="M0.16 -0.7L-0.42 0.1L-0.02 0.1L-0.18 0.7L0.42 -0.12L0.02 -0.12Z" fill={ink} />
        ) : (
          <text
            y={0.4}
            textAnchor="middle"
            fontFamily={theme.font}
            fontSize={kind.length > 1 ? 0.95 : 1.2}
            fontWeight={700}
            fill={ink}
          >
            {kind.slice(0, 2)}
          </text>
        )}
      </g>
    </FacePlane>
  );
}
