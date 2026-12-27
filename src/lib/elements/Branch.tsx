import { along, centreline, lengthOf, longestRun, slice, type P } from '../geometry/route';
import type { GridPoint } from '../projection';
import type { StageItemProps } from '../Stage';
import { noteOpacity, type LineMotion } from './Connector';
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

export interface BranchProps extends Pick<StageItemProps, 'layer'>, LineMotion {
  /** The single line: waypoints from its free end to the point where the lines meet. */
  trunk: GridPoint[];
  /** The several lines: each one's waypoints after the meeting point, out to its free end. */
  branches: GridPoint[][];
  /** split: one line fans out to several targets. join: several lines come together into one. */
  flow?: 'split' | 'join';
  width?: number;
  bend?: number;
  arrow?: boolean;
  /** What is drawn at the ends: a dot and arrowheads, arrowheads everywhere, or nothing. */
  ends?: LineEnds;
  line?: LineStyle;
  /** Points where this line crosses another and hops over it. */
  hops?: GridPoint[];
  /** A short text beside the trunk, saying what flows along it. */
  label?: string;
  labelSide?: 'above' | 'below';
  /** A numbered badge on the trunk, giving the order of events. */
  step?: number | string;
  /**
   * Where the label and step sit along the trunk: 0 is its free end, 1 the
   * meeting point. Left unset, they sit in the middle of its longest straight run.
   */
  noteAt?: number;
  /** The length of line a label lying on the floor may take up: see `RouteNote`. */
  noteRoom?: number;
}

/**
 * One line that splits to several targets, or several that join into one.
 * Each branch leaves the trunk through a rounded bend, like points on a
 * railway, so the lines read as one connector and not as lines that cross.
 */
export function Branch({
  trunk,
  branches,
  flow = 'split',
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
  layer = 'all',
}: BranchProps) {
  const colour = useLineColour(dim);
  if (trunk.length < 2 || branches.length === 0 || drawn <= 0 || opacity <= 0) return null;
  const show = (l: typeof layer) => layer === 'all' || layer === l;
  const noted = Boolean(label) || step !== undefined;
  if (!show('ground') && !(show('label') && noted)) return null;

  const split = flow === 'split';
  const arrow = pointed && ends !== 'plain';
  const twoWay = arrow && ends === 'two-way';
  const tipWidth = headWidth(width, lineStyle);
  const head = arrow ? headLength(tipWidth) : 0;
  const tail = twoWay ? head : 0;
  // Only the shared line carries the gap of a broken line.
  const armStyle = lineStyle === 'broken' ? 'solid' : lineStyle;

  // Every branch shares the trunk up to where the first bend begins.
  const stem = centreline(trunk, bend);
  /** How far along a route its last waypoint's bend begins. */
  const forkOf = (route: readonly GridPoint[]) => {
    const a = route[route.length - 2];
    const b = route[route.length - 1];
    const lastRun = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return lengthOf(centreline(route, bend)) - Math.min(bend, lastRun / 2);
  };
  const fork = forkOf(trunk);

  const routes = branches.map((branch) => [...trunk, ...branch]);
  const same = (p: GridPoint, q: GridPoint) =>
    Math.abs(p[0] - q[0]) < 1e-6 && Math.abs(p[1] - q[1]) < 1e-6;
  const arms = routes.map((route, i) => {
    // Branches may keep company beyond the trunk. Each is drawn from where it
    // leaves the ones before it, so no piece of line is drawn twice.
    let shares = trunk.length;
    for (let j = 0; j < i; j++) {
      let n = 0;
      while (n < route.length - 1 && n < routes[j].length && same(route[n], routes[j][n])) n++;
      shares = Math.max(shares, n);
    }
    const whole = centreline(route, bend);
    const total = lengthOf(whole);
    const from = shares > trunk.length ? forkOf(route.slice(0, shares)) : fork;
    return { whole, total, from, end: along(whole, total) };
  });

  // A branching line draws itself the way it flows. Distances are measured
  // from the trunk's free end. When it splits, everything nearer than `front`
  // is drawn; when lines join, everything further than `front`, so the lines
  // set out from their far ends and arrive at the meeting point together.
  const longest = Math.max(...arms.map((arm) => arm.total));
  const done = drawn >= 1;
  const front = split ? longest * Math.min(1, drawn) : longest * (1 - Math.min(1, drawn));

  const start = along(stem, 0);
  const back: P = [-start.dir[0], -start.dir[1]];
  const headProps = { stroke: colour, strokeWidth: 0.03, strokeLinejoin: 'round' as const };
  const pointing = (at: P, dir: P, key?: number) => (
    <path key={key} d={headPath(at, dir, tipWidth)} {...headProps} />
  );
  /** An arrowhead on its way along a route, pointing the way the line flows. */
  const leading = (route: readonly P[], key?: number) => {
    const tip = along(route, front);
    return pointing(tip.at, split ? tip.dir : [-tip.dir[0], -tip.dir[1]], key);
  };

  const sharedFrom = split ? tail : head;
  const shared = slice(stem, sharedFrom, fork);
  const gapAt = fork / 2 - sharedFrom;
  const pieces = split
    ? {
        trunk: strokePath(shared, width, lineStyle, {
          endGap: true,
          to: done ? undefined : front - head - sharedFrom,
          hops,
          gapAt,
        }),
        arms: arms.map((arm) => {
          const tip = Math.min(front, arm.total);
          return strokePath(slice(arm.whole, arm.from, arm.total - head), width, armStyle, {
            to: tip - head - arm.from,
            hops,
          });
        }),
      }
    : {
        trunk: strokePath(shared, width, lineStyle, {
          from: done ? undefined : front - sharedFrom,
          hops,
          gapAt,
        }),
        arms: arms.map((arm) =>
          strokePath(slice(arm.whole, arm.from, arm.total - tail), width, armStyle, {
            startGap: true,
            from: front > arm.from ? front + head - arm.from : undefined,
            hops,
          }),
        ),
      };

  const note = noteAt === undefined ? longestRun(trunk) : along(stem, noteAt * lengthOf(stem));
  // The trunk is listed towards the meeting point; when lines join, flow runs the other way.
  const flowDir: P = split ? note.dir : [-note.dir[0], -note.dir[1]];

  return (
    <g opacity={opacity < 1 ? opacity : undefined}>
      {show('ground') && (
        <g fill={colour}>
          <path d={pieces.trunk} />
          {arms.map((arm, i) => (
            <g key={i}>
              <path d={pieces.arms[i]} />
              {split
                ? arrow &&
                  (front >= arm.total
                    ? pointing(arm.end.at, arm.end.dir)
                    : front > arm.from && front >= head && leading(arm.whole))
                : front < arm.total &&
                  (twoWay
                    ? pointing(arm.end.at, arm.end.dir)
                    : ends === 'arrow' && <StartDot at={arm.end.at} width={tipWidth} />)}
              {!split && arrow && front > arm.from && front < arm.total && leading(arm.whole)}
            </g>
          ))}
          {split ? (
            <>
              {twoWay
                ? pointing(start.at, back)
                : ends === 'arrow' && <StartDot at={start.at} width={tipWidth} />}
              {arrow && !done && front >= head && front <= fork && leading(stem)}
            </>
          ) : (
            arrow && (done ? pointing(start.at, back) : front <= fork && leading(stem))
          )}
          {lineStyle === 'broken' && (split ? front >= fork / 2 : front <= fork / 2) && (
            <BreakCross {...along(stem, fork / 2)} width={width} dim={dim} />
          )}
        </g>
      )}
      {noted && (
        <RouteNote
          layer={layer}
          at={note.at}
          dir={flowDir}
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
