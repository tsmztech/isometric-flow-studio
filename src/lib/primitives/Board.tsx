import { pathFrom, project, type Pt, type Vec3 } from '../projection';
import { usePen } from '../render/pen';
import { isFacing, toneColor, tonePosition } from '../shading';
import type { ToneName } from '../theme/types';

export interface BoardProps {
  /**
   * The board seen face-on: x runs along the board to the right, y is height
   * above its base. Must be convex. Outlines from `geometry/outline` fit.
   */
  profile: { x: number; y: number }[];
  /**
   * The grid axis the board runs along. Along x it faces the viewer's left
   * (the +y direction); along y it faces the viewer's right (+x).
   */
  along?: 'x' | 'y';
  thickness: number;
  /** Centre of the board's thickness, and the height of its base. */
  x?: number;
  y?: number;
  z?: number;
  tone: ToneName;
  /** Highlight along the front of the top edge. */
  rim?: boolean;
}

/** An edge turns sharply enough here to show as a line. */
const CREASE = Math.cos((35 * Math.PI) / 180);
/** Only edges that look upwards catch the highlight. */
const RIM_SLOPE = 0.35;

/**
 * A flat upright shape with thickness: a screen, a page, a clock face. It is
 * the prism's sibling turned on its side. The profile is pushed through the
 * board's thickness instead of straight up, so corners can be rounded in the
 * plane that faces the viewer.
 *
 * Drawn back to front: the visible part of the edge, then the front face.
 */
export function Board({
  profile,
  along = 'x',
  thickness,
  x = 0,
  y = 0,
  z = 0,
  tone,
  rim = true,
}: BoardProps) {
  const pen = usePen(tone);
  const { fam, style } = pen;
  const half = thickness / 2;

  // Corner points that sit on top of each other carry no edge of their own.
  const pts = profile.filter((p, i) => {
    const q = profile[(i + profile.length - 1) % profile.length];
    return Math.hypot(p.x - q.x, p.y - q.y) > 1e-9;
  });
  const count = pts.length;
  const next = (i: number) => (i + 1) % count;

  const area = pts.reduce((sum, p, i) => sum + p.x * pts[next(i)].y - pts[next(i)].x * p.y, 0);
  const turn = area > 0 ? 1 : -1;

  const at = (p: { x: number; y: number }, side: number): Pt =>
    along === 'x' ? project(x + p.x, y + side, z + p.y) : project(x + side, y - p.x, z + p.y);
  const space = (u: number, v: number): Vec3 => (along === 'x' ? [u, 0, v] : [0, -u, v]);
  const front = pts.map((p) => at(p, half));
  const back = pts.map((p) => at(p, -half));

  // One edge strip per side of the profile, with its outward direction.
  const strips = pts.map((p, i) => {
    const q = pts[next(i)];
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const normal = space((turn * (q.y - p.y)) / len, (-turn * (q.x - p.x)) / len);
    return { normal, visible: isFacing(normal) };
  });

  // The visible strips of a convex profile are one unbroken run.
  const start = strips.findIndex((s, i) => s.visible && !strips[(i + count - 1) % count].visible);
  const run: number[] = [];
  if (start >= 0) {
    for (let k = 0; k < count; k++) {
      const i = (start + k) % count;
      if (!strips[i].visible) break;
      run.push(i);
    }
  }
  const end = run.length ? next(run[run.length - 1]) : -1;

  const faceNormal: Vec3 = along === 'x' ? [0, 1, 0] : [1, 0, 0];
  const faceFill = pen.face(toneColor(fam, tonePosition(faceNormal)));
  const face = pathFrom(front);
  const lined = style !== 'solid';

  const quads = run.map((i) => ({
    d: pathFrom([front[i], front[next(i)], back[next(i)], back[i]]),
    fill: pen.face(toneColor(fam, tonePosition(strips[i].normal))),
  }));

  // Where the edge turns a sharp corner inside the visible run.
  const creases = run
    .slice(1)
    .filter((i) => {
      const a = strips[(i + count - 1) % count].normal;
      const b = strips[i].normal;
      return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < CREASE;
    })
    .map((i) => pathFrom([front[i], back[i]], false));

  const band = run.length
    ? pathFrom([front[run[0]], ...run.map((i) => back[i]), back[end], front[end]], false)
    : '';

  const lit = run.filter((i) => strips[i].normal[2] > RIM_SLOPE);
  const highlight = lit.length
    ? pathFrom([...lit.map((i) => front[i]), front[next(lit[lit.length - 1])]], false)
    : '';

  return (
    <g strokeLinejoin="round">
      {quads.map((q, i) => (
        <path key={i} d={q.d} fill={q.fill} stroke={q.fill} strokeWidth={0.012} />
      ))}
      {lined && band && <path d={band} {...pen.edge} />}
      {lined && creases.map((d, i) => <path key={i} d={d} {...pen.edge} />)}
      <path d={face} {...(lined ? pen.edge : {})} fill={faceFill} />
      {rim && !lined && highlight && (
        <path
          d={highlight}
          fill="none"
          stroke={fam.rim}
          strokeWidth={0.022}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}
