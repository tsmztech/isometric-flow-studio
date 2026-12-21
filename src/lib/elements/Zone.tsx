import { offsetOutline, roundedRect } from '../geometry/outline';
import { Prism } from '../primitives/Prism';
import { pathFrom, project, Z_SCALE } from '../projection';
import { useStage, type StageItemProps } from '../Stage';
import { mix } from '../color';
import { useTheme } from '../theme/context';
import type { ToneName } from '../theme/types';

export interface ZoneProps extends Pick<StageItemProps, 'layer'> {
  /** Inclusive ranges of the tiles its elements stand on, like the Stage's. */
  tiles: { x: readonly [number, number]; y: readonly [number, number] };
  title?: string;
  /**
   * The corner the title sits at. The default is below the front corner, the
   * way an element's label sits below its own. Choose another corner when an
   * element's label is in the way.
   */
  titleAt?: TitleCorner;
  /** Colour family the area takes its tint or line from. */
  tone?: ToneName;
  /** Floor added around the outer tiles, in grid units. */
  pad?: number;
  /** How much of it is there, from 0 to 1. */
  opacity?: number;
}

const CORNER = 0.3;
/** How thick a platform is, in grid height units. */
export const PLATFORM_HEIGHT = 0.13;
/** How far a platform's wall reaches down the screen below its top. */
export const PLATFORM_DROP = PLATFORM_HEIGHT * Z_SCALE;
const TITLE_GAP = 0.13;

export type TitleCorner = 'front' | 'back' | 'left' | 'right';

/** Size of zone titles, in screen units. Never smaller than 9 pixels. */
export const titleFont = (unit: number) => Math.min(13, Math.max(9, unit * 0.26)) / unit;
/** Extra space between the letters of a title, in font sizes. */
export const TITLE_SPACING = 0.07;

/** The floor a zone covers, in grid units. */
export function zoneArea(tiles: ZoneProps['tiles'], pad = 0.25) {
  return {
    x0: tiles.x[0] - 0.5 - pad,
    x1: tiles.x[1] + 0.5 + pad,
    y0: tiles.y[0] - 0.5 - pad,
    y1: tiles.y[1] + 0.5 + pad,
  };
}

/** Where a zone's title is written: its anchor point and baseline, on screen. */
export function titleSpot(
  tiles: ZoneProps['tiles'],
  pad: number,
  corner: TitleCorner,
  unit: number,
  /** Room for a wall below the area's front edges, in screen units. */
  drop = 0,
): { x: number; y: number; anchor: 'start' | 'middle' | 'end'; font: number } {
  const { x0, x1, y0, y1 } = zoneArea(tiles, pad);
  const font = titleFont(unit);
  // A rounded corner stops a little short of the square one.
  const short = CORNER * (1 - Math.SQRT1_2);
  const front = project(x1, y1);
  const back = project(x0, y0);
  const left = project(x0, y1);
  const right = project(x1, y0);
  const place = {
    front: {
      x: front.x,
      y: front.y - short + TITLE_GAP + font * 0.8 + drop,
      anchor: 'middle' as const,
    },
    back: {
      x: back.x,
      y: back.y + short - TITLE_GAP - font * 0.1,
      anchor: 'middle' as const,
    },
    left: {
      x: left.x + 2 * short - TITLE_GAP,
      y: left.y + font * 0.35 + drop / 2,
      anchor: 'end' as const,
    },
    right: {
      x: right.x - 2 * short + TITLE_GAP,
      y: right.y + font * 0.35 + drop / 2,
      anchor: 'start' as const,
    },
  }[corner];
  return { ...place, font };
}

function Area({
  tiles,
  title,
  titleAt = 'front',
  tone,
  pad = 0.25,
  opacity = 1,
  layer = 'all',
  kind,
}: ZoneProps & { tone: ToneName; kind: 'zone' | 'boundary' | 'platform' }) {
  const theme = useTheme();
  const { unit } = useStage();
  const show = (l: typeof layer) => layer === 'all' || layer === l;
  if (opacity <= 0 || (!show('zone') && !(show('label') && title))) return null;

  const fam = theme.tones[tone];
  const { x0, x1, y0, y1 } = zoneArea(tiles, pad);
  const outline = offsetOutline(
    roundedRect(x1 - x0, y1 - y0, CORNER, 6),
    (x0 + x1) / 2,
    (y0 + y1) / 2,
  );
  const shape = pathFrom(outline.map((p) => project(p.x, p.y)));
  const line = Math.max(0.032, 1.3 / unit);
  const place = titleSpot(tiles, pad, titleAt, unit, kind === 'platform' ? PLATFORM_DROP : 0);
  const font = place.font;

  return (
    <g opacity={opacity < 1 ? opacity : undefined}>
      {show('zone') &&
        (kind === 'platform' ? (
          // The slab's top is the floor everything stands on; its wall reaches below.
          <Prism
            outline={roundedRect(x1 - x0, y1 - y0, CORNER, 6)}
            x={(x0 + x1) / 2}
            y={(y0 + y1) / 2}
            z={-PLATFORM_HEIGHT}
            h={PLATFORM_HEIGHT}
            tone={tone}
          />
        ) : kind === 'zone' ? (
          <path
            d={shape}
            fill={mix(fam.top, fam.line, 0.3)}
            fillOpacity={0.2}
            stroke={fam.line}
            strokeOpacity={0.4}
            strokeWidth={line}
            strokeLinejoin="round"
          />
        ) : (
          <path
            d={shape}
            fill="none"
            stroke={fam.line}
            strokeWidth={line * 1.35}
            strokeDasharray="0.2 0.15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      {show('label') && title && (
        <text
          x={place.x}
          y={place.y}
          textAnchor={place.anchor}
          fontFamily={theme.font}
          fontSize={font}
          fontWeight={700}
          letterSpacing={font * TITLE_SPACING}
          fill={fam.line}
          stroke={theme.background}
          strokeWidth={font * 0.28}
          strokeLinejoin="round"
          paintOrder="stroke"
        >
          {title.toUpperCase()}
        </text>
      )}
    </g>
  );
}

/**
 * A tinted area of floor with a title: a region, a network, a team or a tier.
 * Elements stand on it and connectors cross it. It is a floor mark, so it
 * looks the same in every render style.
 */
export function Zone({ tone = 'neutral', ...area }: ZoneProps) {
  return <Area {...area} tone={tone} kind="zone" />;
}

/** A dashed outline with no fill: a trust or network boundary. */
export function Boundary({ tone = 'security', ...area }: ZoneProps) {
  return <Area {...area} tone={tone} kind="boundary" />;
}

/**
 * A low raised slab that makes several elements read as one unit, such as a
 * cluster. Its top is level with the floor, so elements, shadows and lines
 * lie on it as they do on the floor; only its wall shows that it is raised.
 * It is a solid, so it follows the render style.
 */
export function Platform({ tone = 'neutral', ...area }: ZoneProps) {
  return <Area {...area} tone={tone} kind="platform" />;
}

export interface LaneProps extends Pick<StageItemProps, 'layer'> {
  /** The floor the band covers, in grid units. */
  area: { x0: number; x1: number; y0: number; y1: number };
  /** The axis the band runs along. */
  along: 'x' | 'y';
  title?: string;
  tone?: ToneName;
  opacity?: number;
}

/** Where a lane's title is written: beside the end the band starts at. */
export function laneTitleSpot(
  area: LaneProps['area'],
  along: 'x' | 'y',
  unit: number,
): { x: number; y: number; anchor: 'start' | 'end'; font: number } {
  const font = titleFont(unit);
  const mid =
    along === 'x'
      ? project(area.x0, (area.y0 + area.y1) / 2)
      : project((area.x0 + area.x1) / 2, area.y0);
  return along === 'x'
    ? { x: mid.x - 0.16, y: mid.y - 0.06, anchor: 'end', font }
    : { x: mid.x + 0.16, y: mid.y - 0.06, anchor: 'start', font };
}

/**
 * A long band across the floor, for process flows split by actor or stage.
 * Lanes lie side by side, each with its title at the end it starts from.
 */
export function Lane({
  area,
  along,
  title,
  tone = 'neutral',
  opacity = 1,
  layer = 'all',
}: LaneProps) {
  const theme = useTheme();
  const { unit } = useStage();
  const show = (l: typeof layer) => layer === 'all' || layer === l;
  if (opacity <= 0 || (!show('zone') && !(show('label') && title))) return null;
  const fam = theme.tones[tone];
  const { x0, x1, y0, y1 } = area;
  const line = Math.max(0.032, 1.3 / unit);
  const band = pathFrom([project(x0, y0), project(x1, y0), project(x1, y1), project(x0, y1)]);
  // Only the long edges are drawn, so neighbouring lanes share one line.
  const edges =
    along === 'x'
      ? pathFrom([project(x0, y0), project(x1, y0)], false) +
        pathFrom([project(x0, y1), project(x1, y1)], false)
      : pathFrom([project(x0, y0), project(x0, y1)], false) +
        pathFrom([project(x1, y0), project(x1, y1)], false);
  const place = laneTitleSpot(area, along, unit);

  return (
    <g opacity={opacity < 1 ? opacity : undefined}>
      {show('zone') && (
        <>
          <path d={band} fill={mix(fam.top, fam.line, 0.3)} fillOpacity={0.16} />
          <path
            d={edges}
            fill="none"
            stroke={fam.line}
            strokeOpacity={0.45}
            strokeWidth={line}
            strokeLinecap="round"
          />
        </>
      )}
      {show('label') && title && (
        <text
          x={place.x}
          y={place.y}
          textAnchor={place.anchor}
          fontFamily={theme.font}
          fontSize={place.font}
          fontWeight={700}
          letterSpacing={place.font * TITLE_SPACING}
          fill={fam.line}
          stroke={theme.background}
          strokeWidth={place.font * 0.28}
          strokeLinejoin="round"
          paintOrder="stroke"
        >
          {title.toUpperCase()}
        </text>
      )}
    </g>
  );
}
