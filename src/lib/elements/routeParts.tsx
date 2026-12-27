import { mix } from '../color';
import {
  along,
  dashes,
  lengthOf,
  nearest,
  refine,
  ribbon,
  slice,
  type DashOptions,
  type P,
} from '../geometry/route';
import { around, textBox, type Box } from '../geometry/box';
import { pathFrom, project, type Pt } from '../projection';
import {
  NOTE_FACES,
  notePad,
  noteWidth,
  onFloor,
  useLabelLook,
  type NoteFace,
  type NoteStyle,
} from '../render/labels';
import { useStage, type Layer } from '../Stage';
import { DIM_STRENGTH, useTheme } from '../theme/context';
import { plateWidth, StepBadge } from './Badge';
import { badgeRadius } from './shape';

/**
 * solid: a direct call or request.
 * dashed: a message sent without waiting for an answer.
 * dotted: an optional, planned or fallback path.
 * heavy: a high-volume flow, such as a data stream or a bulk transfer.
 * broken: a failed or blocked path, with a gap and a cross.
 */
export type LineStyle = 'solid' | 'dashed' | 'dotted' | 'heavy' | 'broken';

/**
 * arrow: a dot where the line starts and an arrowhead where it ends.
 * two-way: an arrowhead at each end.
 * plain: neither, for two things that are related with no direction.
 */
export type LineEnds = 'arrow' | 'two-way' | 'plain';

/** How thick the line itself is drawn, for a line of the given width. */
/** How wide a line is, in grid units, unless it is given another width. */
export const LINE_WIDTH = 0.085;

export const shaftWidth = (width: number, style: LineStyle) =>
  style === 'heavy' ? width * 2.3 : width;
/** The width its arrowhead and start dot are sized for. */
export const headWidth = (width: number, style: LineStyle) =>
  style === 'heavy' ? width * 1.55 : width;

/** Arrowhead size for a line of the given width. */
export const headLength = (width: number) => width * 3.6;
const headHalf = (width: number) => width * 2;

/** Half the length of the gap in a broken line. */
export const breakHalf = (width: number) => width * 3.3;

/** Half the length of floor a bridge spans, and how high it rises, in grid units. */
export const HOP_HALF = 0.23;
const HOP_RISE = 0.2;

/** How far above the floor a point of a line is, given where the line hops. */
export function rise(p: P, hops: readonly P[]): number {
  let z = 0;
  for (const h of hops) {
    const d = Math.hypot(p[0] - h[0], p[1] - h[1]);
    // Half an ellipse: it leaves the floor steeply and is flat on top, like an arch.
    if (d < HOP_HALF) z = Math.max(z, HOP_RISE * Math.sqrt(1 - (d / HOP_HALF) ** 2));
  }
  return z;
}

const flat = (pts: readonly P[], hops: readonly P[] = []) =>
  pathFrom(pts.map((p) => project(p[0], p[1], hops.length ? rise(p, hops) : 0)));

export interface StrokeOptions extends Pick<DashOptions, 'startGap' | 'endGap' | 'from' | 'to'> {
  /** Points where the line hops over another, as a small bridge. */
  hops?: readonly P[];
  /** Where the gap of a broken line is, as a distance from the start. Left unset, the middle. */
  gapAt?: number;
}

/**
 * A piece of route as a floor ribbon, in the given line style. It is built in
 * grid space and then projected, so dashes foreshorten with the floor.
 *
 * `from` and `to` keep only part of it, as distances from its start: a line
 * that is drawing itself shows more of the same line each time.
 */
export function strokePath(
  route: readonly P[],
  width: number,
  style: LineStyle,
  opts: StrokeOptions = {},
): string {
  if (route.length < 2) return '';
  const hops = opts.hops ?? [];
  const line = hops.length
    ? refine(
        route,
        hops.map((h) => nearest(route, h)),
        HOP_HALF,
      )
    : route;
  const total = lengthOf(line);
  const from = Math.max(0, opts.from ?? 0);
  const to = Math.min(total, opts.to ?? total);
  if (to <= from + 1e-6) return '';
  const w = shaftWidth(width, style);
  const piece = (a: number, b: number) =>
    b <= a + 1e-6
      ? ''
      : flat(ribbon(a <= 1e-6 && b >= total - 1e-6 ? line : slice(line, a, b), w), hops);

  if (style === 'solid' || style === 'heavy') return piece(from, to);
  // A bridge is always drawn whole: an arch cut into dashes would not read as one.
  const spans = hops.map((h) => {
    const d = nearest(line, h);
    return [d - HOP_HALF, d + HOP_HALF] as const;
  });
  const bridged = (d: number) => spans.some(([lo, hi]) => d > lo && d < hi);
  const arches = spans.map(([lo, hi]) => piece(Math.max(from, lo), Math.min(to, hi))).join('');
  if (style === 'broken') {
    const mid = opts.gapAt ?? total / 2;
    const half = breakHalf(width);
    return piece(from, Math.min(to, mid - half)) + piece(Math.max(from, mid + half), to);
  }
  const midOf = (p: readonly P[]) => (nearest(line, p[0]) + nearest(line, p[p.length - 1])) / 2;
  if (style === 'dotted') {
    const count = Math.max(1, Math.round(total / (width * 2.9)));
    const r = width * 0.66;
    let d = '';
    for (let i = 0; i < count; i++) {
      const at = ((i + 0.5) * total) / count;
      if (at < from - 1e-6 || at > to + 1e-6 || bridged(at)) continue;
      const c = along(line, at).at;
      const ring: P[] = [];
      for (let k = 0; k < 12; k++) {
        const t = (k / 12) * Math.PI * 2;
        ring.push([c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]);
      }
      d += flat(ring, hops);
    }
    return d + arches;
  }
  return (
    dashes(line, {
      dash: width * 2.5,
      gap: width * 1.7,
      startGap: opts.startGap,
      endGap: opts.endGap,
      from,
      to,
    })
      .filter((p) => !bridged(midOf(p)))
      .map((p) => flat(ribbon(p, w), hops))
      .join('') + arches
  );
}

/** The cross in the gap of a broken line, lying on the floor. */
export function BreakCross({
  at,
  dir,
  width,
  dim = 0,
}: {
  at: P;
  dir: P;
  width: number;
  dim?: number;
}) {
  const theme = useTheme();
  const reach = width * 2.1;
  const arm = (sx: number): P[] => {
    const d: P = [(dir[0] - sx * dir[1]) * Math.SQRT1_2, (dir[1] + sx * dir[0]) * Math.SQRT1_2];
    return ribbon(
      [
        [at[0] - d[0] * reach, at[1] - d[1] * reach],
        [at[0] + d[0] * reach, at[1] + d[1] * reach],
      ],
      width * 1.05,
    );
  };
  return (
    <path
      d={flat(arm(1)) + flat(arm(-1))}
      fill={mix(theme.state.failedMark, theme.floor, dim * DIM_STRENGTH)}
    />
  );
}

/** The colour of a line that is dimmed by `dim`, from 0 to 1. */
export function useLineColour(dim = 0) {
  const theme = useTheme();
  return mix(theme.connector, theme.floor, dim * DIM_STRENGTH);
}

/** An arrowhead lying on the floor, with its point at `tip`. */
export function headPath(tip: P, dir: P, width: number): string {
  const neck: P = [tip[0] - dir[0] * headLength(width), tip[1] - dir[1] * headLength(width)];
  const side: P = [-dir[1] * headHalf(width), dir[0] * headHalf(width)];
  return flat([
    tip,
    [neck[0] + side[0], neck[1] + side[1]],
    [neck[0] - side[0], neck[1] - side[1]],
  ]);
}

/** The dot that marks where a line begins. */
export function StartDot({ at, width }: { at: P; width: number }) {
  const p = project(at[0], at[1]);
  const r = width * 1.35 * Math.SQRT2;
  return <ellipse cx={p.x} cy={p.y} rx={r} ry={r / 2} />;
}

export interface RouteNoteProps {
  /** The point on the line the note belongs to, and the way the line runs there. */
  at: P;
  dir: P;
  label?: string;
  side: 'above' | 'below';
  /**
   * The length of line a label lying on the floor may take up, in grid
   * units. A longer label is broken in two or written smaller. Left unset,
   * the label is written on one line at its full size.
   */
  room?: number;
  step?: number | string;
  /** How far the line is dimmed, from 0 to 1. */
  dim?: number;
  opacity?: number;
  /** How solid the label is, for text that comes and goes. The step number stays. */
  labelOpacity?: number;
}

/** Size of connector labels, in screen units. Never smaller than 9.5 pixels. */
export const noteFont = (unit: number) => Math.min(13.5, Math.max(9.5, unit * 0.27)) / unit;

export interface NoteLayout {
  /** Centre of the step number, when there is one. */
  bead?: Pt;
  r: number;
  /** Where the label is written: its anchor point and baseline. */
  text: { x: number; y: number; anchor: 'start' | 'middle' | 'end' };
  font: number;
  /** What the note covers on screen. */
  boxes: Box[];
  /** The frame around the label, when notes are drawn as tags. */
  tag?: Box;
  /** How the label is written when it lies on the floor. */
  floor?: FloorText;
}

/** A line of text lying on the floor. */
export interface FloorText {
  /**
   * The SVG matrix that lays text written flat on the page onto the floor:
   * along the page's x the text runs along its line, and down the page it
   * runs across the floor.
   */
  matrix: string;
  /**
   * The text, one entry for each line it is written on, each with its
   * baseline as a distance across the floor from the middle of the line.
   */
  lines: { text: string; y: number }[];
  /** Letter size and estimated width, in grid units. */
  font: number;
  width: number;
}

/** Letters lying on the floor are seen at a slant, so they are written larger. */
const FLOOR_SCALE = 1.1;
/** A label too long for its room shrinks, but never below this share of its size. */
const FLOOR_LEAST = 0.84;
/** Baseline to baseline of a floor label on two lines, in font sizes. */
const FLOOR_LEADING = 1.02;

/**
 * A label on one line or, when that is too long for its room and it has more
 * than one word, on two lines of about the same length.
 */
function floorLines(label: string, size: number, face: NoteFace, room?: number): string[] {
  if (room === undefined || noteWidth(label, size, face) <= room) return [label];
  const words = label.split(/\s+/);
  let best = [label];
  let least = Infinity;
  for (let k = 1; k < words.length; k++) {
    const pair = [words.slice(0, k).join(' '), words.slice(k).join(' ')];
    const longest = Math.max(pair[0].length, pair[1].length);
    if (longest < least) [best, least] = [pair, longest];
  }
  return best;
}
/** Floor kept between the middle of a line and the text beside it, in grid units. */
const FLOOR_GAP = 0.17;
/** How far letters rise above their baseline and hang below it, in font sizes. */
const RISE = 0.74;
const HANG = 0.2;

/**
 * The floor's own frame at a point of a line, taken from `project()`: where
 * the point is on screen, and where one grid unit along the line and one
 * across it end up. Of the two ways along a line it takes the one that runs
 * to the right on screen, and "across" is then always down the screen, so
 * text set in this frame is never upside down and never mirrored.
 */
export function floorFrame(at: P, dir: P) {
  const len = Math.hypot(dir[0], dir[1]) || 1;
  let d: P = [dir[0] / len, dir[1] / len];
  if (project(d[0], d[1]).x < -1e-9) d = [-d[0], -d[1]];
  // A quarter turn from the reading direction, the way that keeps letters unmirrored.
  const down: P = [-d[1], d[0]];
  const o = project(at[0], at[1]);
  const ex = project(at[0] + d[0], at[1] + d[1]);
  const ey = project(at[0] + down[0], at[1] + down[1]);
  return {
    o,
    ex: { x: ex.x - o.x, y: ex.y - o.y },
    ey: { x: ey.x - o.x, y: ey.y - o.y },
    /** A place in the frame, as a point on screen. */
    point: (x: number, y: number): Pt =>
      project(at[0] + d[0] * x + down[0] * y, at[1] + d[1] * x + down[1] * y),
  };
}

const m = (v: number) => (Math.abs(v) < 5e-5 ? '0' : v.toFixed(4).replace(/\.?0+$/, ''));

/**
 * Where a note beside a line sits. A line on the floor runs diagonally on
 * screen, so the note starts at the line and reads away from it: it never
 * crosses it.
 */
export function noteLayout(
  { at, dir, label, side, step, room }: RouteNoteProps,
  unit: number,
  look: NoteStyle = 'plain',
  face: NoteFace = 'name',
  scale = 1,
): NoteLayout {
  const r = badgeRadius(unit);
  const p = project(at[0], at[1]);
  const run = project(dir[0], dir[1]);
  const len = Math.hypot(run.x, run.y) || 1;

  // The direction, on screen, from the line towards the label.
  let nx = run.y / len;
  let ny = -run.x / len;
  if (ny > 0 !== (side === 'below')) {
    nx = -nx;
    ny = -ny;
  }
  const font = noteFont(unit) * scale;
  const numbered = step !== undefined;
  // The badge stands clear of the line; the label follows it, or stands there itself.
  const bead = { x: p.x + nx * (r + 0.1), y: p.y + ny * (r + 0.1) };
  const sideways = nx > 0 ? 1 : -1;
  const anchor: NoteLayout['text']['anchor'] =
    !numbered && Math.abs(nx) < 0.2 ? 'middle' : nx > 0 ? 'start' : 'end';
  // A tag stands off the line by its own edge, so the line stays clear of it.
  const pad = notePad(look, font);
  const out = anchor === 'middle' ? 0 : sideways * pad.x;
  const text = numbered
    ? { x: bead.x + sideways * (r + 0.09) + out, y: bead.y + font * 0.34, anchor }
    : {
        x: p.x + nx * 0.12 + out,
        y: p.y + ny * 0.12 + (side === 'below' ? font * 0.76 + pad.y : -font * 0.1 - pad.y),
        anchor,
      };

  const boxes: Box[] = [];
  if (numbered) {
    boxes.push(around(bead, plateWidth(String(step), r) / 2, r));
  }
  if (label && onFloor(look)) {
    const frame = floorFrame(at, dir);
    const full = font * FLOOR_SCALE;
    const written = look === 'inline' ? [label] : floorLines(label, full, face, room);
    const widest = (at: number) => Math.max(...written.map((l) => noteWidth(l, at, face)));
    // What is still too long is written smaller, as far as it stays readable.
    const size =
      room === undefined ? full : full * Math.min(1, Math.max(FLOOR_LEAST, room / widest(full)));
    const width = widest(size);
    const more = (written.length - 1) * size * FLOOR_LEADING;
    // Beside the line the text keeps to the side asked for; a step number
    // stands on that side, so the text then takes the other.
    const up = (side === 'above') !== numbered;
    // The baseline of the first line of text.
    const first =
      look === 'inline'
        ? size * 0.3
        : up
          ? -(FLOOR_GAP + size * HANG) - more
          : FLOOR_GAP + size * RISE;
    const lines = written.map((text, k) => ({ text, y: first + k * size * FLOOR_LEADING }));
    const top = first - size * RISE;
    const bottom = first + more + size * HANG;
    // What it covers on screen is a slanted strip. A row of small boxes
    // follows it closely, where one box around it would be mostly empty floor.
    const count = Math.max(1, Math.ceil(width / 0.2));
    for (let k = 0; k < count; k++) {
      const x0 = -width / 2 + (width * k) / count;
      const x1 = -width / 2 + (width * (k + 1)) / count;
      const corners = [
        frame.point(x0, top),
        frame.point(x1, top),
        frame.point(x1, bottom),
        frame.point(x0, bottom),
      ];
      boxes.push({
        x0: Math.min(...corners.map((c) => c.x)),
        y0: Math.min(...corners.map((c) => c.y)),
        x1: Math.max(...corners.map((c) => c.x)),
        y1: Math.max(...corners.map((c) => c.y)),
      });
    }
    const { o, ex, ey } = frame;
    const matrix = `matrix(${[ex.x, ex.y, ey.x, ey.y, o.x, o.y].map(m).join(' ')})`;
    return {
      bead: numbered ? bead : undefined,
      r,
      text,
      font,
      boxes,
      floor: { matrix, lines, font: size, width },
    };
  }
  let tag: Box | undefined;
  if (label) {
    const top = text.y - font * 0.78;
    const w = noteWidth(label, font, face);
    const left = anchor === 'start' ? text.x : anchor === 'end' ? text.x - w : text.x - w / 2;
    const written =
      face === 'name'
        ? textBox([label], text.x, top, anchor, font)
        : { x0: left, y0: top, x1: left + w, y1: top + font };
    if (look === 'plain') boxes.push(written);
    else {
      tag = {
        x0: written.x0 - pad.x,
        y0: written.y0 - pad.y,
        x1: written.x1 + pad.x,
        y1: written.y1 + pad.y,
      };
      boxes.push(tag);
    }
  }
  return { bead: numbered ? bead : undefined, r, text, font, boxes, tag };
}

/**
 * What is written beside a line: a step number, then a short label. Both are
 * upright, like element labels, unless the label look lays the label on the
 * floor: then it is drawn with the floor marks, under the elements, and only
 * the step number stays upright.
 */
export function RouteNote(props: RouteNoteProps & { layer?: Layer }) {
  const theme = useTheme();
  const { unit } = useStage();
  const { label, step, dim = 0, opacity = 1, labelOpacity = 1, layer = 'all' } = props;
  const { notes: look, noteFace = 'name', noteScale } = useLabelLook();
  const { bead, text, font, tag, floor } = noteLayout(props, unit, look, noteFace, noteScale);
  const ink = useLineColour(dim);
  if (opacity <= 0) return null;
  const face = NOTE_FACES[noteFace];
  const lettering = {
    fontFamily: face.family ?? theme.font,
    fontWeight: face.weight,
    fontStyle: face.italic ? ('italic' as const) : undefined,
    fill: ink,
    stroke: theme.floor,
    strokeLinejoin: 'round' as const,
    paintOrder: 'stroke',
    opacity: labelOpacity < 1 ? labelOpacity : undefined,
  };
  const ground = layer === 'ground' || layer === 'all';
  const upright = layer === 'label' || layer === 'all';
  const lying = floor && label && ground;
  const standing = upright && ((label && !floor) || bead);
  if (!lying && !standing) return null;

  return (
    <g opacity={opacity < 1 ? opacity : undefined}>
      {lying && look === 'inline' && (
        // The line is parted where the text is written on it. Letters alone
        // would leave it showing through the space between two words.
        <rect
          transform={floor.matrix}
          x={-floor.width / 2 - floor.font * 0.25}
          y={-0.12}
          width={floor.width + floor.font * 0.5}
          height={0.24}
          fill={theme.floor}
        />
      )}
      {lying &&
        floor.lines.map((l, k) => (
          <text
            key={k}
            transform={floor.matrix}
            x={0}
            y={l.y}
            textAnchor="middle"
            fontSize={floor.font}
            letterSpacing={face.spacing ? face.spacing * floor.font : undefined}
            {...lettering}
            // On its line the text needs a wider clearing, to part the line under it.
            strokeWidth={floor.font * (look === 'inline' ? 0.5 : 0.24)}
          >
            {l.text}
          </text>
        ))}
      {upright && tag && (
        <rect
          x={tag.x0}
          y={tag.y0}
          width={tag.x1 - tag.x0}
          height={tag.y1 - tag.y0}
          rx={font * 0.3}
          fill={theme.floor}
          stroke={ink}
          strokeWidth={Math.max(0.026, 1.2 / unit)}
          opacity={labelOpacity < 1 ? labelOpacity : undefined}
        />
      )}
      {upright && label && !floor && (
        <text
          x={text.x}
          y={text.y}
          textAnchor={text.anchor}
          fontSize={font}
          letterSpacing={face.spacing ? face.spacing * font : undefined}
          {...lettering}
          stroke={tag ? undefined : theme.floor}
          strokeWidth={tag ? undefined : font * 0.3}
        >
          {label}
        </text>
      )}
      {upright && bead && step !== undefined && (
        <StepBadge value={step} x={bead.x} y={bead.y} dim={dim} />
      )}
    </g>
  );
}
