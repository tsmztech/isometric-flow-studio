import { mix, readable, type Hex } from '../color';
import { useStage } from '../Stage';
import { DIM_STRENGTH, useTheme } from '../theme/context';
import { badgeRadius } from './shape';

/** The marks a status badge can carry. A number is shown as a count. */
export type BadgeKind = 'tick' | 'cross' | 'warning' | 'lock';

/**
 * Badges are upright, like labels, and never get too small to read: their
 * radius follows the stage until it reaches a minimum size in pixels.
 */
export function useBadgeRadius(): number {
  const { unit } = useStage();
  return badgeRadius(unit);
}

interface BadgeProps {
  /** Centre of the badge, in screen units. */
  x: number;
  y: number;
  /** How far the owner is dimmed, from 0 to 1. */
  dim?: number;
  opacity?: number;
}

/** Width of a badge of radius `r`: a disc that widens into a pill when its text needs the room. */
export const plateWidth = (text: string | undefined, r: number) =>
  text ? Math.max(2 * r, text.length * r * 1.32 * 0.6 + r * 0.9) : 2 * r;

/** A disc that widens into a pill when its text needs the room. */
function Plate({
  x,
  y,
  r,
  fill,
  ink,
  text,
}: {
  x: number;
  y: number;
  r: number;
  fill: Hex;
  ink: Hex;
  text?: string;
}) {
  const theme = useTheme();
  const font = r * 1.32;
  const width = plateWidth(text, r);
  return (
    <>
      <rect
        x={x - width / 2}
        y={y - r}
        width={width}
        height={2 * r}
        rx={r}
        fill={fill}
        stroke={theme.floor}
        strokeWidth={r * 0.2}
        paintOrder="stroke"
      />
      {text && (
        <text
          x={x}
          y={y + font * 0.355}
          textAnchor="middle"
          fontFamily={theme.font}
          fontSize={font}
          fontWeight={700}
          fill={ink}
        >
          {text}
        </text>
      )}
    </>
  );
}

/** A numbered badge giving the order of events. Drawn in the theme's highlight colour. */
export function StepBadge({
  value,
  x,
  y,
  dim = 0,
  opacity = 1,
}: BadgeProps & { value: number | string }) {
  const theme = useTheme();
  const r = useBadgeRadius();
  const fade = (c: Hex) => mix(c, theme.floor, dim * DIM_STRENGTH);
  const fill = theme.state.highlight;
  const ink = readable(fill, theme.text, theme.background);
  return (
    <g opacity={opacity}>
      <Plate x={x} y={y} r={r} fill={fade(fill)} ink={fade(ink)} text={String(value)} />
    </g>
  );
}

/** A small mark above an element: tick, cross, warning, lock or a count. */
export function StatusBadge({
  kind,
  x,
  y,
  dim = 0,
  opacity = 1,
}: BadgeProps & { kind: BadgeKind | number }) {
  const theme = useTheme();
  const r = useBadgeRadius();
  const fade = (c: Hex) => mix(c, theme.floor, dim * DIM_STRENGTH);
  const on = (fill: Hex) => readable(fill, theme.text, theme.background);

  if (typeof kind === 'number') {
    const fill = theme.connector;
    return (
      <g opacity={opacity}>
        <Plate x={x} y={y} r={r} fill={fade(fill)} ink={fade(on(fill))} text={String(kind)} />
      </g>
    );
  }

  const fill =
    kind === 'tick'
      ? theme.state.okMark
      : kind === 'cross'
        ? theme.state.failedMark
        : kind === 'warning'
          ? theme.state.warnMark
          : theme.connector;
  const ink = fade(kind === 'cross' ? theme.state.failedInk : on(fill));
  const line = {
    fill: 'none',
    stroke: ink,
    strokeWidth: 0.27,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  return (
    <g opacity={opacity}>
      {kind !== 'warning' && <Plate x={x} y={y} r={r} fill={fade(fill)} ink={ink} />}
      {/* Glyphs are drawn for a badge of radius 1 and scaled to fit. */}
      <g transform={`translate(${x} ${y}) scale(${r})`}>
        {kind === 'tick' && <path d="M-0.42 0.04L-0.12 0.34L0.44 -0.3" {...line} />}
        {kind === 'cross' && <path d="M-0.36 -0.36L0.36 0.36M0.36 -0.36L-0.36 0.36" {...line} />}
        {kind === 'warning' && (
          <>
            {/* A triangle, so a warning differs from the others by shape as well as colour. */}
            <path
              d="M0 -0.84L0.92 0.7L-0.92 0.7Z"
              fill={theme.floor}
              stroke={theme.floor}
              strokeWidth={0.78}
              strokeLinejoin="round"
            />
            <path
              d="M0 -0.84L0.92 0.7L-0.92 0.7Z"
              fill={fade(fill)}
              stroke={fade(fill)}
              strokeWidth={0.4}
              strokeLinejoin="round"
            />
            <path d="M0 -0.42L0 0.14" {...line} />
            <circle cx={0} cy={0.52} r={0.15} fill={ink} />
          </>
        )}
        {kind === 'lock' && (
          <>
            <path
              d="M-0.22 -0.08L-0.22 -0.24A0.22 0.22 0 0 1 0.22 -0.24L0.22 -0.08"
              {...line}
              strokeWidth={0.16}
            />
            <rect x={-0.38} y={-0.1} width={0.76} height={0.56} rx={0.1} fill={ink} />
          </>
        )}
      </g>
    </g>
  );
}
