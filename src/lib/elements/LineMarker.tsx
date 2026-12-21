import { roundedRect } from '../geometry/outline';
import { lengthOf, type P } from '../geometry/route';
import { clamp01, out } from '../motion/curves';
import { pathFrom, project } from '../projection';
import type { StageItemProps } from '../Stage';
import { useTheme } from '../theme/context';
import { LINE_WIDTH, rise, strokePath, type LineStyle } from './routeParts';

/** The side of the tile, in grid units: about three times the width of a line. */
const SIDE = 0.27;
const tile = roundedRect(SIDE, SIDE, 0.06, 4);

export interface LineMarkerProps extends Pick<StageItemProps, 'layer'> {
  /** Where on the line it is, in grid coordinates. */
  at: P;
  /** The direction the line runs there. */
  dir: P;
  /** Which way it travels: out from the line's start, or back from its end. */
  way?: 'out' | 'back';
  /** How much of it is there, from 0 to 1. It grows out of the line and shrinks back into it. */
  presence?: number;
  /** Where its line hops over another: the marker climbs the bridge with it. */
  hops?: readonly P[];
}

/**
 * What travels along a line, drawn as part of the line: a flat square tile
 * lying on the floor, threaded on the line and turning with it. Its colour
 * says which way it is going.
 */
export function LineMarker({
  at,
  dir,
  way = 'out',
  presence = 1,
  hops,
  layer = 'all',
}: LineMarkerProps) {
  const theme = useTheme();
  if (layer !== 'all' && layer !== 'ground') return null;
  const size = out(clamp01(presence));
  if (size <= 0) return null;
  const z = hops?.length ? rise(at, hops) : 0;
  const shape = pathFrom(
    tile.map((p) =>
      project(
        at[0] + (p.x * dir[0] - p.y * dir[1]) * size,
        at[1] + (p.x * dir[1] + p.y * dir[0]) * size,
        z,
      ),
    ),
  );
  return (
    <path
      d={shape}
      fill={theme.flow[way]}
      stroke={theme.connector}
      strokeWidth={0.035}
      strokeLinejoin="round"
    />
  );
}

/** The comet's tail: its longest, in grid units, the most of its line it may take, and its pieces. */
const COMET = { length: 2.4, share: 0.7, pieces: 12 };
/** How much wider than its line the tail is, so that it reads as light on the line. */
const SWELL = 1.6;

export interface CometTailProps extends Pick<StageItemProps, 'layer'> {
  /** The centreline the cargo runs along, in grid coordinates. */
  path: readonly P[];
  /** Where the cargo is, as a distance along `path` from its first point. */
  at: number;
  /** True when it runs towards the path's first point. */
  inward: boolean;
  /** How far through its journey it is, from 0 to 1. */
  progress: number;
  /** Which way it travels on its link: it sets the colour, as for the marker. */
  way?: 'out' | 'back';
  /** The line's style, so the tail is dashed where its line is. */
  line?: LineStyle;
  /** Where a broken line's gap is, as a distance along `path`. */
  gapAt?: number;
  hops?: readonly P[];
  /** How much of it is there, from 0 to 1, as for the marker. */
  presence?: number;
}

/**
 * The light that runs behind whatever travels along a line: a short tail of
 * its colour, brightest at the marker and fading towards its end, drawn on
 * the line under the marker. It grows as the marker gathers speed and shrinks
 * as it slows to arrive, so the line is as it was once the marker is there.
 */
export function CometTail({
  path,
  at,
  inward,
  progress,
  way = 'out',
  line = 'solid',
  gapAt,
  hops,
  presence = 1,
  layer = 'all',
}: CometTailProps) {
  const theme = useTheme();
  if (layer !== 'all' && layer !== 'ground') return null;
  const total = lengthOf(path);
  const u = clamp01(progress);
  // The speed of a slow-start, slow-stop journey, from 0 to 1 at its fastest.
  const speed = Math.min(1, 1.4 * 4 * u * (1 - u));
  const length = Math.min(COMET.length, total * COMET.share) * speed;
  if (length < 0.02 || presence <= 0) return null;
  const behind = inward ? 1 : -1;
  const pieces = Array.from({ length: COMET.pieces }, (_, n) => {
    const p = at + behind * length * (n / COMET.pieces);
    const q = at + behind * length * ((n + 1) / COMET.pieces);
    const from = Math.max(0, Math.min(p, q));
    const to = Math.min(total, Math.max(p, q));
    return {
      d: strokePath(path, LINE_WIDTH * SWELL, line, { from, to, hops: hops as P[], gapAt }),
      opacity: (1 - (n / COMET.pieces) ** 2) * clamp01(presence),
    };
  });
  return (
    <g fill={theme.flow[way]}>
      {pieces.map((piece, n) =>
        piece.d ? <path key={n} d={piece.d} opacity={piece.opacity} /> : null,
      )}
    </g>
  );
}
