import { mix } from '../color';
import { along, centreline, lengthOf, longestRun, slice } from '../geometry/route';
import type { GridPoint } from '../projection';
import { clamp01 } from '../motion/curves';
import type { LinkCarrying } from '../scene/animate';
import type { StageItemProps } from '../Stage';
import { useTheme } from '../theme/context';
import {
  BreakCross,
  headLength,
  headPath,
  headWidth,
  LINE_WIDTH,
  RouteNote,
  StartDot,
  strokePath,
  useLineColour,
  type LineEnds,
  type LineStyle,
} from './routeParts';

/** What a line can do over time. Every amount runs from 0 to 1. */
export interface LineMotion {
  /** How much of the line is drawn, from its start. Its arrowhead leads the way. */
  drawn?: number;
  opacity?: number;
  /** How far the line fades into the floor. */
  dim?: number;
  /**
   * How far the arrow has turned round: at 0 the dot is at the line's start
   * and the arrowhead at its end, as written; at 1 they have changed ends. In
   * between, each shrinks into the line while the other grows out of it. Only
   * a single line with a dot and an arrowhead turns.
   */
  turned?: number;
  /** How solid the line's label is, for text that comes and goes. Its step number stays. */
  labelOpacity?: number;
  /** Something travelling along the line, or just arrived: see `CarryLook`. */
  carrying?: LinkCarrying;
  /** How the line shows what travels along it. */
  carryLook?: CarryLook;
}

/**
 * How a line shows what travels along it. The library's look is `comet`,
 * approved 2026-12-11; the others are kept for comparison on the review page.
 * - comet: a short tail of the cargo's colour runs behind it, fading towards
 *   its end. It is drawn with the packet (see `CometTail`), not by the line.
 * - none: the line stays as it is; only the packet moves.
 * - lit: the whole line takes the cargo's colour as it sets off, and gives it back after.
 * - trail: the line fills with the cargo's colour behind it, like a bar filling up.
 * - halo: a soft band of the cargo's colour lies on the floor under the whole line.
 * Only `comet` is drawn on lines that split or join.
 */
export type CarryLook = 'comet' | 'none' | 'lit' | 'trail' | 'halo';

export const CARRY_LOOKS: CarryLook[] = ['comet', 'none', 'lit', 'trail', 'halo'];

/** How much wider than the line the light on it is, so that it reads as lit and not recoloured. */
const SWELL = 1.6;
/** How wide the halo is, as times the line's width, and how strong. */
const HALO = { width: 3.4, strength: 0.42 };

/** A line's note appears once most of the line is drawn. */
export const noteOpacity = (drawn: number) => (drawn >= 1 ? 1 : clamp01((drawn - 0.6) / 0.4));

export interface ConnectorProps extends Pick<StageItemProps, 'layer'>, LineMotion {
  /** Waypoints on the floor, in grid coordinates. Segments should follow the grid axes. */
  points: GridPoint[];
  /** Line thickness, in grid units. */
  width?: number;
  /** Corner radius at each bend, in grid units. */
  bend?: number;
  /** Set to false for a line with no arrowhead. Its start dot stays. */
  arrow?: boolean;
  /** What is drawn at the two ends: a dot and an arrowhead, two arrowheads, or nothing. */
  ends?: LineEnds;
  /** Solid, dashed, dotted, heavy or broken: see `LineStyle`. */
  line?: LineStyle;
  /** Points where this line crosses another and hops over it. */
  hops?: GridPoint[];
  /** A short text beside the connector, saying what flows along it. */
  label?: string;
  /** Which side of the line the label sits on, as seen on screen. */
  labelSide?: 'above' | 'below';
  /** A numbered badge on the line, giving the order of events. */
  step?: number | string;
  /**
   * Where the label and step sit along the line: 0 is its start, 1 its end.
   * Left unset, they sit in the middle of the longest straight run.
   */
  noteAt?: number;
  /** The length of line a label lying on the floor may take up: see `RouteNote`. */
  noteRoom?: number;
}

/**
 * A link between elements, lying flat on the floor. It is built as a ribbon in
 * grid space and then projected, so its thickness and arrowhead foreshorten
 * with the floor instead of looking pasted on. Its label and step number are
 * upright and drawn above everything, like element labels.
 */
export function Connector({
  points,
  width = LINE_WIDTH,
  bend = 0.3,
  arrow: pointed = true,
  ends = 'arrow',
  line: lineStyle = 'solid',
  hops,
  label,
  labelSide = 'above',
  step,
  noteAt,
  noteRoom,
  labelOpacity = 1,
  drawn = 1,
  opacity = 1,
  dim = 0,
  turned = 0,
  carrying,
  carryLook = 'comet',
  layer = 'all',
}: ConnectorProps) {
  const theme = useTheme();
  const plain = useLineColour(dim);
  const look = carrying ? carryLook : 'none';
  const cargo = carrying ? theme.flow[carrying.back ? 'back' : 'out'] : plain;
  const glow = carrying ? carrying.rise * carrying.stay : 0;
  const colour = plain;
  if (points.length < 2 || drawn <= 0 || opacity <= 0) return null;
  const show = (l: typeof layer) => layer === 'all' || layer === l;
  const noted = Boolean(label) || step !== undefined;
  if (!show('ground') && !(show('label') && noted)) return null;

  const line = centreline(points, bend);
  const total = lengthOf(line);
  const arrow = pointed && ends !== 'plain';
  const twoWay = arrow && ends === 'two-way';
  const tipWidth = headWidth(width, lineStyle);
  const head = arrow ? headLength(tipWidth) : 0;
  // A line that is drawing itself has got this far. Its arrowhead is at the tip.
  const tip = total * Math.min(1, drawn);
  // How much of an arrowhead each end has. A line that has turned round has
  // its head at the start; one that is still drawing itself does not turn.
  const back = arrow && !twoWay && drawn >= 1 ? clamp01(turned) : 0;
  const atStart = twoWay ? 1 : back;
  const atEnd = 1 - back;
  const tail = head * atStart;
  const lead = head * atEnd;
  const end = along(line, tip);
  const start = along(line, 0);
  const shaft = slice(line, tail, total - lead);
  /** Anything smaller than this is left out: it would be a speck. */
  const seen = (amount: number) => amount > 0.03;
  const note = noteAt === undefined ? longestRun(points) : along(line, noteAt * total);
  const headProps = { stroke: colour, strokeWidth: 0.03, strokeLinejoin: 'round' as const };

  // --- What travels, shown on the line ---------------------------------------
  // Distances along the line from its start; the shaft starts `tail` in.
  const onShaft = (from: number, to: number) =>
    strokePath(shaft, width * SWELL, lineStyle, {
      from: from - tail,
      to: to - tail,
      hops,
      gapAt: total / 2 - tail,
    });
  // Where the cargo is, measured from the line's start.
  const reached = carrying ? total * carrying.reach : 0;
  const cargoAt = carrying?.back ? total - reached : reached;
  // How lit each end's arrowhead or dot is: the end it leaves lights at once,
  // the end it arrives at once it is there.
  const left = glow;
  const arrived = carrying
    ? clamp01((reached - (total - head - 0.05)) / (head + 0.05)) * carrying.stay
    : 0;
  const endLit = (atLineEnd: boolean) => {
    if (!carrying || (look !== 'lit' && look !== 'trail')) return 0;
    if (look === 'lit') return glow;
    return atLineEnd === carrying.back ? left : arrived;
  };
  const endColour = (atLineEnd: boolean) => mix(colour, cargo, endLit(atLineEnd));
  const startProps = { ...headProps, fill: endColour(false), stroke: endColour(false) };
  const endProps = { ...headProps, fill: endColour(true), stroke: endColour(true) };
  let overlay: { d: string; opacity: number }[] = [];
  if (carrying && look === 'lit') {
    overlay = [{ d: onShaft(0, tip), opacity: glow }];
  } else if (carrying && look === 'trail') {
    const [a, b] = carrying.back ? [cargoAt, total] : [0, cargoAt];
    overlay = [{ d: onShaft(a, b), opacity: carrying.stay }];
  }

  return (
    <g opacity={opacity < 1 ? opacity : undefined}>
      {show('ground') && look === 'halo' && glow > 0.01 && (
        <path
          d={strokePath(line, width * HALO.width, 'solid', { to: tip, hops })}
          fill={cargo}
          opacity={HALO.strength * glow}
        />
      )}
      {show('ground') && (
        <g fill={colour}>
          <path
            d={strokePath(shaft, width, lineStyle, {
              to: tip - lead - tail,
              hops,
              gapAt: total / 2 - tail,
            })}
          />
          {overlay.map((o, n) => (
            <path key={n} d={o.d} fill={cargo} opacity={o.opacity < 1 ? o.opacity : undefined} />
          ))}
          {arrow && tip >= head && seen(atEnd) && (
            <path d={headPath(end.at, end.dir, tipWidth * atEnd)} {...endProps} />
          )}
          {arrow && seen(atStart) && (
            <path
              d={headPath(start.at, [-start.dir[0], -start.dir[1]], tipWidth * atStart)}
              {...startProps}
            />
          )}
          {ends === 'arrow' && seen(1 - back) && (
            <g fill={startProps.fill}>
              <StartDot at={line[0]} width={tipWidth * (1 - back)} />
            </g>
          )}
          {seen(back) && (
            <g fill={endProps.fill}>
              <StartDot at={line[line.length - 1]} width={tipWidth * back} />
            </g>
          )}
          {lineStyle === 'broken' && tip >= total / 2 && (
            <BreakCross {...along(line, total / 2)} width={width} dim={dim} />
          )}
        </g>
      )}
      {noted && (
        <RouteNote
          layer={layer}
          at={note.at}
          dir={note.dir}
          label={label}
          labelOpacity={labelOpacity}
          side={labelSide}
          room={noteRoom}
          step={step}
          dim={dim}
          opacity={noteOpacity(drawn)}
        />
      )}
    </g>
  );
}
