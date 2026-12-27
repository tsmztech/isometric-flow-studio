/**
 * Layout: everything about a diagram that the scene does not say.
 *
 * `layoutScene` is a pure function of the scene and the drawing size. It
 * routes the lines, orders the elements back to front, and finds a place for
 * every label, step number, line note and zone title where it covers nothing
 * else. It draws nothing and measures nothing in the browser, so a web page
 * and a video frame get the same diagram.
 */

import { calloutPlate, headingBlock, legendBlock, type LegendEntry } from '../elements/Annotations';
import { plateWidth } from '../elements/Badge';
import { noteLayout, type LineStyle } from '../elements/routeParts';
import {
  anatomy,
  LABEL_LEADING,
  labelHeight,
  labelPlate,
  sized,
  SUB_GAP,
  SUB_SCALE,
  wrapSub,
  type ElementShape,
  type LabelSpot,
} from '../elements/shape';
import {
  laneTitleSpot,
  PLATFORM_DROP,
  TITLE_SPACING,
  titleSpot,
  zoneArea,
  type TitleCorner,
} from '../elements/Zone';
import {
  around,
  convexMeet,
  grow,
  hull,
  hullMeetsBox,
  overlap,
  segmentMeetsBox,
  shift,
  textBox,
  union,
  type Box,
} from '../geometry/box';
import { along, centreline, crossings, lengthOf, nearest, type P } from '../geometry/route';
import { project, type Pt } from '../projection';
import { DEFAULT_LABELS, namePad, onFloor, type LabelLook } from '../render/labels';
import type { View } from '../Stage';
import { wrapLabel } from '../text';
import type { ToneName } from '../theme/types';
import { drawOrder, type Slab } from './depth';
import { isKind, KINDS } from './kinds';
import { isTile } from './moves';
import { routeScene, type Body, type Routed, type Wire } from './route';
import { KIND_TONES } from './tones';
import type { Scene, SceneElement, SceneGroup, SceneLink, SceneNote } from './types';
import { validateScene } from './validate';
import { textsBeside } from './words';

/** Corner radius of line bends. The layout and the connectors must agree on it. */
export const BEND = 0.3;
/** Floor kept free around the outer tiles, so zones and rings have room. */
export const FLOOR_MARGIN = 0.5;

export interface LaidElement {
  element: SceneElement;
  /** The tile it is drawn on. Not the scene's own when the scene was spread out. */
  at: [number, number];
  /** Draw-order key: larger is nearer the viewer. */
  depth: number;
  labelAt?: LabelSpot;
}

export interface LaidLink {
  link: SceneLink;
  route: Routed;
  /** Where the label and step sit, when this piece of the link carries them. */
  note?: {
    at: number;
    side: 'above' | 'below';
    /** The length of line a label lying on the floor may take up, in grid units. */
    room?: number;
  };
  /** Where this line crosses one drawn before it, and hops over it. */
  hops?: [number, number][];
}

export interface LaidNote {
  note: SceneNote;
  /** Centre of its plate, in screen units from the centre of its element's tile. */
  spot: Pt;
  /** Where its pointer ends, measured the same way. */
  tip: Pt;
}

export interface LaidGroup {
  group: SceneGroup;
  tiles: { x: [number, number]; y: [number, number] };
  pad: number;
  titleAt: TitleCorner;
  /** For a lane: the floor it covers, and the axis it runs along. */
  area?: { x0: number; x1: number; y0: number; y1: number };
  along?: 'x' | 'y';
}

/** What the layout takes into account, for showing its working. */
export interface LayoutTrace {
  /**
   * Text and badges: nothing may cover these. `owner` says whose each one is:
   * an element's id, `link 3` or `group 2` by position counted from 1, or
   * `scene` for the title and the legend.
   */
  marks: { box: Box; what: string; owner: string }[];
  /** The outline of each element on screen. */
  bodies: Pt[][];
}

export interface SceneLayout {
  /** The tiles the floor covers. */
  tiles: { x: [number, number]; y: [number, number] };
  /** The area of screen that holds everything. */
  view: View;
  elements: LaidElement[];
  links: LaidLink[];
  groups: LaidGroup[];
  notes: LaidNote[];
  /** The top left corner of the diagram's title, on screen, when it is written. */
  heading?: Pt;
  /** The legend's top left corner and what it lists, when there is one. */
  legend?: { x: number; y: number; entries: LegendEntry[] };
  /** What is wrong with the scene itself. */
  problems: string[];
  /** Text or badges that still cover one another, when no free place was found. */
  collisions: string[];
  /** Text that lies over an element other than its own. Readable, but better avoided. */
  covered: string[];
  /**
   * Rows of empty tiles added because the scene was crowded, in the order they
   * were added. Each moves everything beyond tile `after` one tile further
   * along `axis`. `after` is a position in the scene as written.
   */
  added: Gap[];
  trace: LayoutTrace;
}

/** One row of empty tiles, across the x axis or across the y axis. */
export interface Gap {
  axis: 'x' | 'y';
  after: number;
}

export interface LayoutOptions {
  /** Pixels per half tile width. Text has a smallest size in pixels, so it matters. */
  unit: number;
  /**
   * Set to false to leave every label, note and title in its usual place,
   * whatever it covers. Lines are still routed.
   */
  avoid?: boolean;
  /**
   * How names and line notes are drawn: see `render/labels.tsx`. Left unset,
   * the library's look. Plates and tags take more room than plain text, and
   * the layout allows for it.
   */
  labels?: LabelLook;
  /**
   * Set to false to keep every element on the tile the scene gives it, however
   * crowded that is. Otherwise a crowded scene is spread out: see `layoutScene`.
   */
  spread?: boolean;
  /**
   * Rows of empty tiles to begin with, as an earlier layout reported them in
   * `added`. Several arrangements of one scene are kept in step this way.
   */
  added?: Gap[];
}

/** Elements that need more room among them, and how much it matters. */
interface Tight {
  ids: string[];
  weight: number;
}

/** One layout of a scene as it stands, with what is still too tight in it. */
type Attempt = Omit<SceneLayout, 'added'> & { tight: Tight[] };

/** No room for a line, or two elements on the same floor. */
const NO_ROOM = 4;
/** Text over other text or over a badge. */
const OVERLAP = 3;
/** Text over a neighbouring element. */
const COVERED = 1;
/** The most rows of tiles a scene is given. */
const MOST_ADDED = 8;
/** How many places for a new row are tried each time. */
const MOST_TRIED = 8;
/** How many times a scene is laid out again at most, so a large scene stays quick. */
const MOST_LAYOUTS = 48;

interface Mark {
  box: Box;
  /** The element, link or group the mark belongs to. */
  owner: string;
  what: string;
}

interface Candidate {
  /** What the place means to whoever draws it: a label spot, a note position, a corner. */
  value: unknown;
  boxes: Box[];
  /** How much this place is disliked, before anything is in the way. */
  base: number;
}

/** Something that needs a place: a label, a note on a line or a zone title. */
interface Item {
  kind: 'label' | 'note' | 'title' | 'callout';
  key: string;
  /** The element, link or group it belongs to. Its own marks are never in its way. */
  owner: string;
  what: string;
  /** The line a note belongs to, which it may sit against. */
  route: number;
  /** How much it minds lying over a line. */
  lineWeight: number;
  cands: Candidate[];
  pick: number;
}

/** The share of a straight run a label lying on the floor may take up, and the least it is given. */
const FLOOR_SHARE = 0.5;
const FLOOR_LEAST_ROOM = 0.7;

const HARD = 100;
const OVER_BODY = 30;
const OVER_LINE = 5;
/** Line numbers below this stand for the edges of groups. */
const FENCE = -100;
/** Floor a lane keeps beyond the outer tiles, in grid units. */
const LANE_RIM = 0.35;
/** Free space kept around text and badges. */
const AIR = 0.05;

const list = (v: string | string[]) => (Array.isArray(v) ? v : [v]);

/**
 * The rectangle of floor an element claims when it stands at `at`, in grid
 * units. Left unset, `at` is the element's own tile.
 */
export function floorOf(e: SceneElement, at: readonly [number, number] = e.at): Slab {
  const outline = sized(KINDS[e.kind].shape, e.size).footprint;
  const xs = outline.map((p) => p.x);
  const ys = outline.map((p) => p.y);
  return {
    x0: at[0] + Math.min(...xs),
    x1: at[0] + Math.max(...xs),
    y0: at[1] + Math.min(...ys),
    y1: at[1] + Math.max(...ys),
  };
}

/**
 * Lays a scene out. When the result is crowded (text over other text or over a
 * neighbour, or no room for a line) it adds a row of empty tiles where that
 * helps most and lays the scene out again, until nothing is crowded, more
 * rows no longer help, or the scene has been given `MOST_ADDED` rows.
 */
export function layoutScene(
  scene: Scene,
  { unit, avoid = true, spread = true, added: given = [], labels = DEFAULT_LABELS }: LayoutOptions,
): SceneLayout {
  const added: Gap[] = [...given];
  const moved = (at: [number, number], gaps: Gap[]): [number, number] => [
    at[0] + gaps.filter((g) => g.axis === 'x' && g.after < at[0]).length,
    at[1] + gaps.filter((g) => g.axis === 'y' && g.after < at[1]).length,
  ];
  const attempt = (gaps: Gap[]) =>
    layoutOnce(
      gaps.length === 0
        ? scene
        : {
            ...scene,
            elements: scene.elements.map((e) => ({ ...e, at: moved(e.at, gaps) })),
          },
      unit,
      avoid,
      labels,
    );
  const score = (a: Attempt) => a.tight.reduce((n, t) => n + t.weight, 0);
  const area = (a: Attempt) => (a.view.maxX - a.view.minX) * (a.view.maxY - a.view.minY);

  let best = attempt(added);
  if (avoid && spread) {
    const home = new Map<string, [number, number]>();
    for (const e of scene.elements) if (!home.has(e.id)) home.set(e.id, e.at);
    const ends = ([0, 1] as const).map((k) => {
      const all = [...home.values()].map((at) => at[k]);
      return [Math.min(...all), Math.max(...all)];
    });
    let left = MOST_LAYOUTS;

    /** The best single row to add to a layout, wherever it helps or not. */
    const step = (gaps: Gap[], from: Attempt) => {
      // A row can only help between the elements that are too close, or right
      // next to them, where it frees a place for the text that is in the way.
      const votes = new Map<string, { gap: Gap; weight: number }>();
      for (const t of from.tight) {
        const tiles = t.ids.map((id) => home.get(id)).filter((at) => at !== undefined);
        (['x', 'y'] as const).forEach((axis, k) => {
          const lo = Math.min(...tiles.map((at) => at[k]));
          const hi = Math.max(...tiles.map((at) => at[k]));
          for (let after = lo - 1; after <= hi; after++) {
            // A row with nothing on one side of it moves nothing apart.
            if (after < ends[k][0] || after >= ends[k][1]) continue;
            const key = `${axis}${after}`;
            const vote = votes.get(key) ?? { gap: { axis, after }, weight: 0 };
            vote.weight += after >= lo && after < hi ? t.weight : t.weight / 2;
            votes.set(key, vote);
          }
        });
      }
      const tries = [...votes.values()].sort((a, b) => b.weight - a.weight).slice(0, MOST_TRIED);
      let found: { gap: Gap; result: Attempt } | null = null;
      for (const { gap } of tries) {
        if (left-- <= 0) break;
        const result = attempt([...gaps, gap]);
        const gain = found ? score(found.result) - score(result) : 1;
        if (gain > 0 || (found && gain === 0 && area(result) < area(found.result) - 1e-9)) {
          found = { gap, result };
        }
      }
      return found;
    };

    while (score(best) > 0 && added.length < MOST_ADDED) {
      const one = step(added, best);
      if (!one) break;
      if (score(one.result) < score(best)) {
        added.push(one.gap);
        best = one.result;
        continue;
      }
      // No single row helps. Two together may: a long note needs more than one tile.
      if (score(one.result) > score(best) || added.length + 2 > MOST_ADDED) break;
      const two = step([...added, one.gap], one.result);
      if (!two || score(two.result) >= score(best)) break;
      added.push(one.gap, two.gap);
      best = two.result;
    }
  }

  const { tight: _tight, ...layout } = best;
  // Hand back the scene's own elements, not the moved copies.
  const own = new Map<string, SceneElement>();
  for (const e of scene.elements) if (!own.has(e.id)) own.set(e.id, e);
  return {
    ...layout,
    elements: layout.elements.map((l) => ({ ...l, element: own.get(l.element.id) ?? l.element })),
    added,
  };
}

function layoutOnce(scene: Scene, unit: number, avoid: boolean, labels: LabelLook): Attempt {
  const problems = validateScene(scene);
  const tight: Tight[] = [];
  const squeezed = (ids: string[], weight: number) => {
    const sorted = [...new Set(ids)].sort();
    if (!tight.some((t) => t.weight === weight && t.ids.join('|') === sorted.join('|'))) {
      tight.push({ ids: sorted, weight });
    }
  };

  // Leave out what cannot be drawn: unknown kinds, repeated ids, taken tiles, no tile at all.
  const seen = new Set<string>();
  const taken = new Set<string>();
  const elements = scene.elements.filter((e) => {
    if (!isTile(e.at)) return false;
    const tile = `${e.at[0]},${e.at[1]}`;
    if (!isKind(e.kind) || seen.has(e.id) || taken.has(tile)) return false;
    seen.add(e.id);
    taken.add(tile);
    return true;
  });
  const byId = new Map(elements.map((e) => [e.id, e]));
  const shapeOf = (e: SceneElement): ElementShape => sized(KINDS[e.kind].shape, e.size);

  // --- Floor areas -----------------------------------------------------------
  const bodies: Body[] = elements.map((e) => ({ id: e.id, at: e.at, ...floorOf(e) }));

  // Two elements may not share floor.
  const floors = elements.map((e) =>
    shapeOf(e).footprint.map((p) => ({ x: p.x + e.at[0], y: p.y + e.at[1] })),
  );
  for (let a = 0; a < elements.length; a++) {
    for (let b = a + 1; b < elements.length; b++) {
      if (convexMeet(floors[a], floors[b])) {
        squeezed([elements[a].id, elements[b].id], NO_ROOM);
        problems.push(
          `"${elements[a].id}" and "${elements[b].id}" overlap on the floor. Move them apart.`,
        );
      }
    }
  }

  // --- Groups ----------------------------------------------------------------
  const groupList = (scene.groups ?? [])
    .map((group) => ({ group, members: group.members.filter((id) => byId.has(id)) }))
    .filter((g) => g.members.length > 0);
  // A group that holds another keeps its edge clear of the inner one's.
  const holds = (a: number, b: number) => {
    const inner = groupList[b].members;
    const outer = groupList[a].members;
    if (groupList[a].group.kind === 'lane' || groupList[b].group.kind === 'lane') return false;
    if (a === b || !inner.every((id) => outer.includes(id))) return false;
    return outer.length > inner.length || a < b;
  };
  const level = (a: number, guard = 0): number =>
    guard > groupList.length
      ? 0
      : groupList.reduce((m, _, b) => (holds(a, b) ? Math.max(m, 1 + level(b, guard + 1)) : m), 0);
  const span = (k: 0 | 1): [number, number] => {
    const all = elements.map((e) => e.at[k]);
    return all.length ? [Math.min(...all), Math.max(...all)] : [0, 0];
  };
  const whole = { x: span(0), y: span(1) };
  const groups: Omit<LaidGroup, 'titleAt'>[] = groupList.map(({ group, members }, k) => {
    const xs = members.map((id) => (byId.get(id) as SceneElement).at[0]);
    const ys = members.map((id) => (byId.get(id) as SceneElement).at[1]);
    const tiles = {
      x: [Math.min(...xs), Math.max(...xs)] as [number, number],
      y: [Math.min(...ys), Math.max(...ys)] as [number, number],
    };
    if (group.kind !== 'lane') return { group, tiles, pad: 0.25 + 0.2 * level(k) };
    // A lane runs right across the floor, along the axis its members are spread along.
    const along = group.along ?? (tiles.x[1] - tiles.x[0] >= tiles.y[1] - tiles.y[0] ? 'x' : 'y');
    return {
      group,
      tiles: { ...tiles, [along]: whole[along] },
      pad: 0,
      along,
    };
  });
  // Lanes that lie side by side meet half way between their tiles.
  for (const axis of ['x', 'y'] as const) {
    const across = axis === 'x' ? 'y' : 'x';
    const lanes = groups
      .filter((g) => g.along === axis)
      .sort((p, q) => p.tiles[across][0] - q.tiles[across][0]);
    lanes.forEach((g, k) => {
      const [lo, hi] = g.tiles[across];
      const before = lanes[k - 1]?.tiles[across][1];
      const after = lanes[k + 1]?.tiles[across][0];
      const from = before !== undefined && before < lo ? (before + lo) / 2 : lo - 0.5 - LANE_RIM;
      const to = after !== undefined && after > hi ? (hi + after) / 2 : hi + 0.5 + LANE_RIM;
      const run = [whole[axis][0] - 0.5 - LANE_RIM, whole[axis][1] + 0.5 + LANE_RIM];
      g.area =
        axis === 'x'
          ? { x0: run[0], x1: run[1], y0: from, y1: to }
          : { x0: from, x1: to, y0: run[0], y1: run[1] };
    });
  }
  const fences = groups.map((g) => g.area ?? zoneArea(g.tiles, g.pad));
  groups.forEach((g, k) => {
    for (const e of elements) {
      const inX = e.at[0] >= g.tiles.x[0] && e.at[0] <= g.tiles.x[1];
      const inY = e.at[1] >= g.tiles.y[0] && e.at[1] <= g.tiles.y[1];
      if (inX && inY && !groupList[k].members.includes(e.id)) {
        const name = g.group.title ? `the group "${g.group.title}"` : `group ${k + 1}`;
        problems.push(`"${e.id}" stands inside ${name} but is not one of its members.`);
      }
    }
  });

  // --- Lines -----------------------------------------------------------------
  const links = scene.links ?? [];
  // Text that comes and goes keeps its place while it is away.
  const texts = textsBeside(scene);
  const wires: Wire[] = [];
  links.forEach((link, index) => {
    const from = list(link.from).filter((id) => byId.has(id));
    const to = list(link.to).filter((id) => byId.has(id) && !from.includes(id));
    if (from.length === 0 || to.length === 0) return;
    if (from.length > 1 && to.length > 1) return;
    for (const a of from) {
      for (const b of to) {
        const p = (byId.get(a) as SceneElement).at;
        const q = (byId.get(b) as SceneElement).at;
        if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 1) {
          squeezed([a, b], NO_ROOM);
          problems.push(
            `"${a}" and "${b}" are linked but stand side by side, which leaves no room for the line. Move them a tile apart.`,
          );
        }
      }
    }
    if (from.length > 1) wires.push({ index, root: to[0], leaves: from, flow: 'join' });
    else if (to.length > 1) wires.push({ index, root: from[0], leaves: to, flow: 'split' });
    else wires.push({ index, root: from[0], leaves: to, flow: 'single' });
  });
  const routing = routeScene(bodies, wires, fences);
  problems.push(...routing.problems);
  for (const ends of routing.stuck) squeezed(ends, NO_ROOM);

  // Where a line crosses one drawn before it, it hops over: a small bridge.
  const curves = routing.routes.map((r) =>
    (r.kind === 'line' ? [r.points] : r.branches.map((b) => [...r.trunk, ...b])).map((path) =>
      centreline(path, BEND),
    ),
  );
  const hops = routing.routes.map((r, m) => {
    const out: [number, number][] = [];
    routing.routes.forEach((under, n) => {
      if (under.index >= r.index) return;
      for (const mine of curves[m]) {
        const total = lengthOf(mine);
        for (const theirs of curves[n]) {
          for (const p of crossings(mine, theirs)) {
            const d = nearest(mine, p);
            // No room for a bridge right at the line's own end.
            if (d < 0.5 || d > total - 0.5) continue;
            if (!out.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-3)) {
              out.push([p[0], p[1]]);
            }
          }
        }
      }
    });
    return out;
  });

  // Which elements each label, note and title belongs to, for spreading a scene out.
  const anchors = new Map<string, string[]>(elements.map((e) => [e.id, [e.id]]));
  links.forEach((link, k) =>
    anchors.set(
      `link ${k + 1}`,
      [...list(link.from), ...list(link.to)].filter((id) => byId.has(id)),
    ),
  );
  groupList.forEach((g, k) => anchors.set(`group ${k + 1}`, g.members));
  const anchorsOf = (owner: string) => anchors.get(owner) ?? [];

  // --- Draw order ------------------------------------------------------------
  const rank = drawOrder(bodies);

  // --- What is on screen -----------------------------------------------------
  const centre = (e: SceneElement) => project(e.at[0], e.at[1]);
  const parts = new Map(elements.map((e) => [e.id, anatomy(shapeOf(e), { unit, step: e.step })]));
  const outlines = new Map(
    elements.map((e) => {
      const shape = shapeOf(e);
      const c = centre(e);
      const floor = shape.footprint;
      const pts = [
        ...floor.map((p) => project(p.x, p.y)),
        ...floor.map((p) => project(p.x, p.y, shape.height)),
      ].map((p) => ({ x: p.x + c.x, y: p.y + c.y }));
      return [e.id, hull(pts)];
    }),
  );

  const marks: Mark[] = [];
  for (const e of elements) {
    const a = parts.get(e.id) as ReturnType<typeof anatomy>;
    const c = centre(e);
    if (e.step !== undefined) {
      marks.push({
        box: around(
          { x: c.x, y: c.y + a.stepY },
          plateWidth(String(e.step), a.badgeR) / 2,
          a.badgeR,
        ),
        owner: e.id,
        what: `the step number of "${e.id}"`,
      });
    }
    if (e.badge !== undefined || e.state === 'failed') {
      const text =
        typeof e.badge === 'number' && e.state !== 'failed' ? String(e.badge) : undefined;
      marks.push({
        box: around(
          { x: c.x + a.badge.x, y: c.y + a.badge.y },
          plateWidth(text, a.badgeR) / 2,
          a.badgeR,
        ),
        owner: e.id,
        what: `the badge of "${e.id}"`,
      });
    }
  }

  const lines: { a: Pt; b: Pt; route: number }[] = [];
  routing.routes.forEach((r, n) => {
    const paths = r.kind === 'line' ? [r.points] : r.branches.map((b) => [...r.trunk, ...b]);
    for (const path of paths) {
      for (let k = 0; k + 1 < path.length; k++) {
        lines.push({
          a: project(path[k][0], path[k][1]),
          b: project(path[k + 1][0], path[k + 1][1]),
          route: n,
        });
      }
    }
  });

  // The edges of zones and boundaries count as lines too: text should not sit on them.
  fences.forEach((f, k) => {
    const corners = [
      project(f.x0, f.y0),
      project(f.x1, f.y0),
      project(f.x1, f.y1),
      project(f.x0, f.y1),
    ];
    corners.forEach((a, c) => lines.push({ a, b: corners[(c + 1) % 4], route: FENCE - k }));
  });

  // --- Everything that needs a place -------------------------------------------
  // Labels, line notes and zone titles each come with a list of places they
  // could go, best first. Fixed marks (badges and step numbers) never move.
  const items: Item[] = [];

  for (const e of elements) {
    if (!e.label) continue;
    const a = parts.get(e.id) as ReturnType<typeof anatomy>;
    const c = centre(e);
    const font = a.font;
    const wide = wrapLabel(e.label);
    const narrow = wrapLabel(e.label, 10);
    const sub = wrapSub(e.sublabel);
    const height = (lines: string[]) => labelHeight({ lines, sub }, font);
    const left = a.ring.reduce((m, p) => (p.x < m.x ? p : m), a.ring[0]);
    const right = a.ring.reduce((m, p) => (p.x > m.x ? p : m), a.ring[0]);
    const outline = outlines.get(e.id) as Pt[];
    const top = Math.min(...outline.map((p) => p.y)) - c.y;
    const above = e.badge !== undefined || e.state === 'failed' ? a.badge.y - a.badgeR : top;

    // A name on a plate stands further from its element, by the plate's own
    // edge, in the direction `push` gives.
    const pad = namePad(labels.names, font);
    const plated = labels.names !== 'plain';
    const make = (at: LabelSpot, base: number, push: readonly [number, number] = [0, 1]) => {
      const plain = plated ? { ...at, x: at.x + push[0] * pad.x, y: at.y + push[1] * pad.y } : at;
      const spot = sub ? { ...plain, sub } : plain;
      if (plated) {
        const { box } = labelPlate(spot, font, pad);
        return { value: spot, base, boxes: [shift(box, c.x, c.y)] } as Candidate;
      }
      const boxes = [textBox(spot.lines, spot.x, spot.y, spot.anchor, font, LABEL_LEADING)];
      if (sub) {
        const top = spot.y + labelHeight({ lines: spot.lines }, font) + font * SUB_GAP;
        boxes.push(textBox(sub, spot.x, top, spot.anchor, font * SUB_SCALE, LABEL_LEADING));
      }
      return { value: spot, base, boxes: boxes.map((box) => shift(box, c.x, c.y)) } as Candidate;
    };
    const cands = [make({ x: 0, y: a.labelTop, anchor: 'middle', lines: wide }, 0)];
    if (narrow.length !== wide.length) {
      cands.push(make({ x: 0, y: a.labelTop, anchor: 'middle', lines: narrow }, 1));
    }
    cands.push(
      // Below, but starting or ending at the corner instead of centred on it.
      make({ x: 0.3, y: a.labelTop, anchor: 'start', lines: wide }, 2),
      make({ x: -0.3, y: a.labelTop, anchor: 'end', lines: wide }, 2),
      ...(narrow.length !== wide.length
        ? [
            make({ x: 0.3, y: a.labelTop, anchor: 'start', lines: narrow }, 3),
            make({ x: -0.3, y: a.labelTop, anchor: 'end', lines: narrow }, 3),
          ]
        : []),
      // On the floor beside the element.
      make(
        { x: right.x + 0.1, y: right.y - font * 0.3, anchor: 'start', lines: narrow },
        4,
        [1, 0],
      ),
      make({ x: left.x - 0.1, y: left.y - font * 0.3, anchor: 'end', lines: narrow }, 4, [-1, 0]),
      // Over its head.
      make({ x: 0, y: above - 0.12 - height(wide), anchor: 'middle', lines: wide }, 6, [0, -1]),
      // Further down.
      make({ x: 0, y: a.labelTop + font * 1.3, anchor: 'middle', lines: wide }, 7),
    );
    // A scene can ask for the label to stay below: only those places are tried.
    const allowed = e.labelBelow
      ? cands.filter((cand) => (cand.value as LabelSpot).y >= a.labelTop - 1e-9)
      : cands;
    items.push({
      kind: 'label',
      key: e.id,
      owner: e.id,
      what: `the label of "${e.id}"`,
      route: -1,
      lineWeight: OVER_LINE,
      cands: allowed,
      pick: -1,
    });
  }

  // Callouts: a plate beside or above the element, clear of everything else.
  const notes = (scene.notes ?? []).filter((note) => byId.has(note.on));
  const tips: Pt[] = [];
  notes.forEach((note, k) => {
    const e = byId.get(note.on) as SceneElement;
    const a = parts.get(e.id) as ReturnType<typeof anatomy>;
    const c = centre(e);
    const { w, h } = calloutPlate(note.text, unit);
    const outline = outlines.get(e.id) as Pt[];
    const top = Math.min(...outline.map((p) => p.y)) - c.y;
    const above = e.badge !== undefined || e.state === 'failed' ? a.badge.y - a.badgeR : top;
    const left = Math.min(...outline.map((p) => p.x)) - c.x;
    const right = Math.max(...outline.map((p) => p.x)) - c.x;
    tips.push({ x: 0, y: project(0, 0, shapeOf(e).height).y });
    const spots: Pt[] = [
      { x: 0.3 + w / 2, y: top - 0.4 - h / 2 },
      { x: -0.3 - w / 2, y: top - 0.4 - h / 2 },
      { x: 0, y: above - 0.4 - h / 2 },
      { x: right + 0.4 + w / 2, y: top + 0.1 },
      { x: left - 0.4 - w / 2, y: top + 0.1 },
      { x: 0.7 + w / 2, y: top - 1 - h / 2 },
      { x: -0.7 - w / 2, y: top - 1 - h / 2 },
      { x: 0, y: above - 1.1 - h / 2 },
    ];
    items.push({
      kind: 'callout',
      key: String(k),
      owner: e.id,
      what: `the note on "${e.id}"`,
      route: -1,
      lineWeight: OVER_LINE,
      cands: spots.map((spot, order) => {
        // The pointer counts too: a few points along it, so it crosses no text.
        const tip = tips[k];
        const from = {
          x: Math.max(spot.x - w / 2, Math.min(spot.x + w / 2, tip.x)),
          y: Math.max(spot.y - h / 2, Math.min(spot.y + h / 2, tip.y)),
        };
        const pointer = [0.2, 0.4, 0.6, 0.8].map((t) =>
          around(
            { x: c.x + from.x + (tip.x - from.x) * t, y: c.y + from.y + (tip.y - from.y) * t },
            0.05,
            0.05,
          ),
        );
        return {
          value: spot,
          base: order,
          boxes: [around({ x: c.x + spot.x, y: c.y + spot.y }, w / 2, h / 2), ...pointer],
        };
      }),
      pick: -1,
    });
  });

  const noted = new Set<number>();
  routing.routes.forEach((route, n) => {
    const link = links[route.index];
    const written = texts[route.index] ?? [];
    if (!(written.length > 0 || link.step !== undefined) || noted.has(route.index)) return;
    noted.add(route.index);
    const stem = route.kind === 'line' ? route.points : route.trunk;
    const line = centreline(stem, BEND);
    const total = lengthOf(line);
    const runs = stem
      .slice(0, -1)
      .map((a, k) => ({
        a,
        b: stem[k + 1],
        length: Math.hypot(stem[k + 1][0] - a[0], stem[k + 1][1] - a[1]),
      }))
      .sort((p, q) => q.length - p.length);
    const cands: Candidate[] = [];
    // A note that lies on the floor runs along its line, so it wants a run
    // long enough to hold it, and must keep off the rest of its own line.
    const lying = onFloor(labels.notes) && written.length > 0;
    const face = labels.noteFace;
    const own = lines.filter((l) => l.route === n);
    const sides =
      labels.notes === 'inline' && link.step === undefined
        ? (['above'] as const)
        : (['above', 'below'] as const);
    runs.forEach((run, order) => {
      if (order > 0 && run.length < 0.45) return;
      let stops = run.length >= 1.4 ? [0.5, 0.35, 0.65, 0.2, 0.8] : [0.5];
      // A label lying on the floor takes up a share of its run and no more,
      // so that line shows on both sides of it and the picture stays open.
      const room = lying ? Math.max(FLOOR_LEAST_ROOM, run.length * FLOOR_SHARE) : undefined;
      const reach = lying
        ? Math.max(
            ...written.map(
              (label) =>
                noteLayout(
                  { at: [0, 0], dir: [1, 0], label, side: 'above', room },
                  unit,
                  labels.notes,
                  face,
                  labels.noteScale,
                ).floor?.width ?? 0,
            ),
          )
        : 0;
      if (lying) {
        const least = Math.min(0.5, (reach / 2 + 0.3) / run.length);
        stops = [...new Set(stops.map((t) => Math.min(1 - least, Math.max(least, t))))];
      }
      const a = project(run.a[0], run.a[1]);
      const b = project(run.b[0], run.b[1]);
      const onRun = (l: { a: Pt; b: Pt }) =>
        Math.abs((l.b.x - l.a.x) * (b.y - a.y) - (l.b.y - l.a.y) * (b.x - a.x)) < 1e-6 &&
        Math.abs((l.a.x - a.x) * (b.y - a.y) - (l.a.y - a.y) * (b.x - a.x)) < 1e-6;
      stops.forEach((t, away) => {
        const target: P = [
          run.a[0] + (run.b[0] - run.a[0]) * t,
          run.a[1] + (run.b[1] - run.a[1]) * t,
        ];
        const at = total > 0 ? nearest(line, target) / total : 0;
        const spot = along(line, at * total);
        for (const side of sides) {
          // Room for every text the line will carry, one at a time.
          const boxes = (written.length > 0 ? written : [undefined]).flatMap(
            (label) =>
              noteLayout(
                { at: spot.at, dir: spot.dir, label, step: link.step, side, room },
                unit,
                labels.notes,
                face,
                labels.noteScale,
              ).boxes,
          );
          let base = order + Math.ceil(away / 2) * 0.4 + (side === 'above' ? 0 : 1);
          if (lying) {
            // Text that fills its run, or sticks out of it, crowds the line.
            base += Math.max(0, reach - (room ?? 0)) * 4;
            // Text across another stretch of its own line is as bad as across any line.
            const crossed = own.some(
              (l) => !onRun(l) && boxes.some((box) => segmentMeetsBox(l.a, l.b, 0.06, box)),
            );
            if (crossed) base += OVER_LINE * 2;
          }
          cands.push({ value: { at, side, room }, boxes, base });
        }
      });
    });
    items.push({
      kind: 'note',
      key: String(n),
      owner: `link ${route.index + 1}`,
      what: `the note on link ${route.index + 1}`,
      route: n,
      lineWeight: OVER_LINE,
      cands,
      pick: -1,
    });
  });

  groups.forEach((g, k) => {
    if (!g.group.title) return;
    const title = g.group.title.toUpperCase();
    if (g.area && g.along) {
      // A lane's title has one place: beside the end the lane starts from.
      const spot = laneTitleSpot(g.area, g.along, unit);
      marks.push({
        box: textBox(
          [title],
          spot.x,
          spot.y - spot.font * 0.8,
          spot.anchor,
          spot.font,
          LABEL_LEADING,
          spot.font * TITLE_SPACING,
        ),
        owner: `group ${k + 1}`,
        what: `the title "${g.group.title}"`,
      });
      return;
    }
    const drop = g.group.kind === 'platform' ? PLATFORM_DROP : 0;
    const cands = (['front', 'left', 'right', 'back'] as const).map((corner, order) => {
      const spot = titleSpot(g.tiles, g.pad, corner, unit, drop);
      const box = textBox(
        [title],
        spot.x,
        spot.y - spot.font * 0.8,
        spot.anchor,
        spot.font,
        LABEL_LEADING,
        spot.font * TITLE_SPACING,
      );
      return { value: corner, base: [0, 1, 1, 2][order], boxes: [box] };
    });
    items.push({
      kind: 'title',
      key: String(k),
      owner: `group ${k + 1}`,
      what: `the title "${g.group.title}"`,
      route: FENCE - k,
      lineWeight: 2,
      cands,
      pick: -1,
    });
  });

  /** How bad a place is for an item, and what it covers. */
  const judge = (item: Item, cand: Candidate, ignore?: Item) => {
    let cost = cand.base;
    const hitMarks: string[] = [];
    const hitOwners: string[] = [];
    const hitItems: Item[] = [];
    for (const raw of cand.boxes) {
      const box = grow(raw, AIR);
      for (const m of marks) {
        if (m.owner === item.owner) continue;
        const shared = overlap(box, m.box);
        if (shared > 0) {
          cost += HARD + shared * 50;
          hitMarks.push(m.what);
          hitOwners.push(m.owner);
        }
      }
      for (const other of items) {
        if (other === item || other === ignore || other.pick < 0) continue;
        for (const taken of other.cands[other.pick].boxes) {
          const shared = overlap(box, taken);
          if (shared > 0) {
            cost += HARD + shared * 50;
            if (!hitItems.includes(other)) hitItems.push(other);
          }
        }
      }
      for (const [id, shape] of outlines) {
        if (id !== item.owner && hullMeetsBox(shape, raw)) cost += OVER_BODY;
      }
      for (const l of lines) {
        if (l.route !== item.route && segmentMeetsBox(l.a, l.b, 0.06, raw)) cost += item.lineWeight;
      }
    }
    return { cost, hitMarks, hitOwners, hitItems };
  };
  const bestFor = (item: Item) => {
    let best = 0;
    let bestCost = Infinity;
    item.cands.forEach((cand, k) => {
      const { cost } = judge(item, cand);
      if (cost < bestCost - 1e-9) {
        best = k;
        bestCost = cost;
      }
    });
    return { pick: best, cost: bestCost };
  };

  if (!avoid) {
    for (const item of items) item.pick = 0;
  } else {
    // Labels first, then notes, then titles: each takes the best place left.
    for (const item of items) item.pick = bestFor(item).pick;
    // Then everything looks again, now that it can see what came after it.
    for (let round = 0; round < 2; round++) {
      for (const item of items) item.pick = bestFor(item).pick;
    }
    // Making room: something still badly placed may have a good place that one
    // other thing is sitting in. If that other thing can move at little cost,
    // both move.
    for (let pass = 0; pass < 2; pass++) {
      for (const item of items) {
        const now = judge(item, item.cands[item.pick]);
        if (now.cost - item.cands[item.pick].base < OVER_BODY - 1e-9) continue;
        let gain = 0.5;
        let move: { pick: number; other: Item; otherPick: number } | null = null;
        item.cands.forEach((cand, k) => {
          if (k === item.pick) return;
          const there = judge(item, cand);
          if (there.hitItems.length !== 1 || there.hitMarks.length > 0) return;
          const other = there.hitItems[0];
          const before = now.cost + judge(other, other.cands[other.pick]).cost;
          const held = item.pick;
          item.pick = k;
          const moved = bestFor(other);
          item.pick = held;
          const after = judge(item, cand, other).cost + moved.cost;
          if (before - after > gain) {
            gain = before - after;
            move = { pick: k, other, otherPick: moved.pick };
          }
        });
        if (move) {
          const m = move as { pick: number; other: Item; otherPick: number };
          item.pick = m.pick;
          m.other.pick = m.otherPick;
        }
      }
    }
  }

  const collisions = new Set<string>();
  const covered: string[] = [];
  for (const item of items) {
    const { hitMarks, hitOwners, hitItems } = judge(item, item.cands[item.pick]);
    for (const hit of hitMarks) collisions.add(pair(item.what, hit));
    for (const hit of hitItems) collisions.add(pair(item.what, hit.what));
    for (const owner of [...hitOwners, ...hitItems.map((hit) => hit.owner)]) {
      squeezed([...anchorsOf(item.owner), ...anchorsOf(owner)], OVERLAP);
    }
    for (const [id, shape] of outlines) {
      if (id === item.owner) continue;
      if (item.cands[item.pick].boxes.some((box) => hullMeetsBox(shape, box))) {
        covered.push(`${item.what[0].toUpperCase()}${item.what.slice(1)} lies over "${id}".`);
        squeezed([...anchorsOf(item.owner), id], COVERED);
      }
    }
  }
  for (const item of items) {
    for (const box of item.cands[item.pick].boxes) {
      marks.push({ box, owner: item.owner, what: item.what });
    }
  }
  const picked = (kind: Item['kind'], key: string) => {
    const item = items.find((i) => i.kind === kind && i.key === key);
    return item ? item.cands[item.pick].value : undefined;
  };

  const laidLinks: LaidLink[] = routing.routes.map((route, n) => ({
    link: links[route.index],
    route,
    note: picked('note', String(n)) as LaidLink['note'],
    hops: hops[n].length ? hops[n] : undefined,
  }));
  const laidNotes: LaidNote[] = notes.map((note, k) => ({
    note,
    spot: picked('callout', String(k)) as Pt,
    tip: tips[k],
  }));
  const laidGroups: LaidGroup[] = groups.map((g, k) => ({
    ...g,
    titleAt: (picked('title', String(k)) as TitleCorner | undefined) ?? 'front',
  }));

  // --- Extents ---------------------------------------------------------------
  const xs: number[] = elements.map((e) => e.at[0]);
  const ys: number[] = elements.map((e) => e.at[1]);
  for (const r of routing.routes) {
    const pts = r.kind === 'line' ? r.points : [...r.trunk, ...r.branches.flat()];
    for (const p of pts) {
      xs.push(Math.round(p[0]));
      ys.push(Math.round(p[1]));
    }
  }
  for (const f of fences) {
    // The floor's margin holds a zone's padding; a deeper nest needs more tiles.
    xs.push(Math.ceil(f.x0 + FLOOR_MARGIN - 1e-9), Math.floor(f.x1 - FLOOR_MARGIN + 1e-9));
    ys.push(Math.ceil(f.y0 + FLOOR_MARGIN - 1e-9), Math.floor(f.y1 - FLOOR_MARGIN + 1e-9));
  }
  const tiles = {
    x: [xs.length ? Math.min(...xs) : 0, xs.length ? Math.max(...xs) : 0] as [number, number],
    y: [ys.length ? Math.min(...ys) : 0, ys.length ? Math.max(...ys) : 0] as [number, number],
  };
  const fx0 = tiles.x[0] - 0.5 - FLOOR_MARGIN;
  const fx1 = tiles.x[1] + 0.5 + FLOOR_MARGIN;
  const fy0 = tiles.y[0] - 0.5 - FLOOR_MARGIN;
  const fy1 = tiles.y[1] + 0.5 + FLOOR_MARGIN;
  const corners = [project(fx0, fy0), project(fx1, fy0), project(fx1, fy1), project(fx0, fy1)];
  const everything = union([
    ...marks.map((m) => m.box),
    ...[...outlines.values(), corners].map((pts) => ({
      x0: Math.min(...pts.map((p) => p.x)),
      x1: Math.max(...pts.map((p) => p.x)),
      y0: Math.min(...pts.map((p) => p.y)),
      y1: Math.max(...pts.map((p) => p.y)),
    })),
  ]);
  // The title goes in the top left corner and the legend in the bottom left,
  // where a floor seen from above leaves the page empty. Each moves outwards
  // until it covers nothing.
  const free = (box: Box) => {
    const wide = grow(box, 0.18);
    return (
      !marks.some((m) => overlap(wide, m.box) > 0) &&
      ![...outlines.values(), corners].some((shape) => hullMeetsBox(shape, wide))
    );
  };
  let heading: Pt | undefined;
  if (scene.showTitle && scene.title) {
    const block = headingBlock(scene.title, scene.subtitle, unit);
    const x = everything.x0;
    let y = everything.y0;
    const box = () => ({ x0: x, y0: y, x1: x + block.w, y1: y + block.h });
    while (!free(box()) && y > everything.y0 - block.h - 0.3) y -= 0.15;
    heading = { x, y };
    marks.push({ box: box(), owner: 'scene', what: 'the title' });
  }
  let legend: SceneLayout['legend'];
  const entries = scene.legend ? legendEntries(scene, elements) : [];
  if (entries.length > 0) {
    const block = legendBlock(entries, unit);
    const x = everything.x0;
    let y = everything.y1 - block.h;
    const box = () => ({ x0: x, y0: y, x1: x + block.w, y1: y + block.h });
    while (!free(box()) && y < everything.y1 + 0.3) y += 0.15;
    legend = { x, y, entries };
    marks.push({ box: box(), owner: 'scene', what: 'the legend' });
  }
  const all = union([everything, ...marks.filter((m) => m.owner === 'scene').map((m) => m.box)]);
  const edge = VIEW_EDGE;
  const view: View = {
    minX: all.x0 - edge,
    minY: all.y0 - edge,
    maxX: all.x1 + edge,
    maxY: all.y1 + edge,
  };

  return {
    tiles,
    view,
    elements: elements.map((e, k) => ({
      element: e,
      at: e.at,
      depth: rank[k],
      labelAt: picked('label', e.id) as LabelSpot | undefined,
    })),
    links: laidLinks,
    groups: laidGroups,
    notes: laidNotes,
    heading,
    legend,
    problems,
    collisions: [...collisions],
    covered,
    tight,
    trace: {
      marks: marks.map(({ box, what, owner }) => ({ box, what, owner })),
      bodies: [...outlines.values()],
    },
  };
}

const TONE_TEXT: [ToneName, string][] = [
  ['people', 'People'],
  ['compute', 'Compute'],
  ['data', 'Data'],
  ['network', 'Network'],
  ['messaging', 'Messaging'],
  ['security', 'Security'],
  ['cloud', 'Outside services'],
  ['logic', 'Flow steps'],
];
const LINE_TEXT: [LineStyle, string][] = [
  ['solid', 'Call or request'],
  ['dashed', 'Message, not waited for'],
  ['dotted', 'Optional or planned'],
  ['heavy', 'High volume'],
  ['broken', 'Failed or blocked'],
];

/** The empty band round everything a layout holds, in screen units. A view keeps its key this far from its edge. */
export const VIEW_EDGE = 0.3;

/** What a scene's legend lists: the colour families first, then the line styles. */
function legendEntries(scene: Scene, elements: SceneElement[]): LegendEntry[] {
  const spec = typeof scene.legend === 'object' ? scene.legend : {};
  const usedTones = new Set(elements.map((e) => e.tone ?? KIND_TONES[e.kind]));
  const usedLines = new Set((scene.links ?? []).map((l) => l.line ?? 'solid'));
  const tones = spec.tones
    ? (Object.entries(spec.tones) as [ToneName, string][])
    : TONE_TEXT.filter(([tone]) => usedTones.has(tone));
  const lines = spec.lines
    ? (Object.entries(spec.lines) as [LineStyle, string][])
    : usedLines.size > 1
      ? LINE_TEXT.filter(([line]) => usedLines.has(line))
      : [];
  return [
    ...tones.map(([tone, text]) => ({ tone, text })),
    ...lines.map(([line, text]) => ({ line, text })),
  ];
}

/** One sentence for a pair of things that cover each other, the same whichever is named first. */
function pair(a: string, b: string): string {
  const [first, second] = [a, b].sort();
  return `${first[0].toUpperCase()}${first.slice(1)} and ${second} overlap.`;
}
