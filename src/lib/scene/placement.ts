/**
 * Measures of a placement: how well the tiles a scene chose for its elements
 * serve the picture.
 *
 * The layout routes the lines and places the text for whatever tiles it is
 * given, and reports text that covers something. It does not say whether the
 * tiles were a good choice. These measures do: how many bends each line
 * needed, how far it goes round, which lines cross, and how the picture's
 * shape suits a frame. They are pure functions of a layout, and change
 * nothing in it.
 */

import { crossings, lengthOf, type P } from '../geometry/route';
import type { View } from '../Stage';
import { FLOOR_MARGIN, type SceneLayout } from './layout';
import type { SceneLink } from './types';

/** One line from one element to another. A link that splits or joins has one for each end. */
export interface LineMeasure {
  /** The link it belongs to, as a position in the scene's `links`. */
  link: number;
  /** The link's own id, when it has one. */
  id?: string;
  /** The elements it runs between, the way the link points. */
  from: string;
  to: string;
  /** How many corners it turns. */
  bends: number;
  /** How far it runs, in tiles. */
  length: number;
  /**
   * The shortest a line between the two elements could be, keeping to the
   * grid's directions: the tiles between them, less the half tile each stands on.
   */
  direct: number;
}

/** Two links whose lines cross. */
export interface Crossing {
  /** Positions in the scene's `links`, the lower first. */
  links: [number, number];
  /** How many times they cross. */
  times: number;
}

/** A frame a picture may have to go in: the room the diagram itself gets, in pixels. */
export interface Room {
  id: string;
  name: string;
  width: number;
  height: number;
}

/** How a picture sits in a room when it is made as large as fits. */
export interface RoomFit {
  room: Room;
  /** Pixels per half tile width at that size: how large everything is drawn. */
  unit: number;
  /** The share of the room the picture covers, from 0 to 1. */
  filled: number;
  /** Which way the room has space left over. */
  spare: 'beside' | 'above and below' | 'none';
}

export interface PlacementMeasures {
  lines: LineMeasure[];
  crossings: Crossing[];
  /** The picture's width over its height. */
  shape: number;
  /** How many tiles the floor is across, along each axis, its margin included. */
  floor: { x: number; y: number };
  /**
   * The share of the picture the floor covers, from 0 to 1. A floor as long
   * as it is wide covers about half; a single long row covers very little,
   * and leaves the rest of the frame empty.
   */
  floorShare: number;
}

/** A line with more bends than this winds. */
export const MOST_BENDS = 2;
/** A line this many times its direct length, and this many tiles longer, goes a long way round. */
export const DETOUR = { times: 1.5, tiles: 2 };
/**
 * In a room where a tile comes out narrower than this many pixels, everything
 * is drawn small. The rooms are those of a video 1080 pixels on its shorter side.
 */
export const LEAST_TILE = 64;
/** A floor that covers less of the picture than this is a strip across an empty frame. */
export const LEAST_FLOOR = 0.25;

const list = (v: string | string[]) => (Array.isArray(v) ? v : [v]);

/** How many corners a path turns. Points in a straight run count as none. */
function bendsOf(path: readonly P[]): number {
  let bends = 0;
  let before: P | undefined;
  for (let i = 1; i < path.length; i++) {
    const dx = path[i][0] - path[i - 1][0];
    const dy = path[i][1] - path[i - 1][1];
    const len = Math.hypot(dx, dy);
    if (len < 1e-9) continue;
    const dir: P = [dx / len, dy / len];
    if (before && Math.abs(before[0] * dir[1] - before[1] * dir[0]) > 1e-6) bends++;
    before = dir;
  }
  return bends;
}

interface Path {
  link: SceneLink;
  index: number;
  from: string;
  to: string;
  path: P[];
}

/** Every path of every link in a layout, each from the link's start to its end. */
function pathsIn(layout: SceneLayout): Path[] {
  const out: Path[] = [];
  const tile = new Map(layout.elements.map((e) => [e.element.id, e.at]));
  for (const laid of layout.links) {
    const { route, link } = laid;
    const from = list(link.from);
    const to = list(link.to);
    if (route.kind === 'line') {
      out.push({ link, index: route.index, from: from[0], to: to[0], path: [...route.points] });
      continue;
    }
    // A tree is routed from its single end outwards. A join runs the other way.
    const leaves = route.flow === 'join' ? from : to;
    const root = route.flow === 'join' ? to[0] : from[0];
    // The router orders its branches nearest first, not as the link lists its
    // ends, so each branch is given to the end that stands where it stops.
    const free = new Set(leaves);
    route.branches.forEach((branch) => {
      const path = [...route.trunk, ...branch];
      const end = path[path.length - 1];
      let leaf = leaves[0];
      let near = Infinity;
      for (const id of free) {
        const at = tile.get(id);
        const d = at ? Math.hypot(at[0] - end[0], at[1] - end[1]) : Infinity;
        if (d < near) [leaf, near] = [id, d];
      }
      free.delete(leaf);
      out.push(
        route.flow === 'join'
          ? { link, index: route.index, from: leaf, to: root, path: path.reverse() }
          : { link, index: route.index, from: root, to: leaf, path },
      );
    });
  }
  return out;
}

/** Measures the lines of a layout and the shape of its picture. */
export function measurePlacement(layout: SceneLayout): PlacementMeasures {
  const paths = pathsIn(layout);
  const tile = new Map(layout.elements.map((e) => [e.element.id, e.at]));
  const lines: LineMeasure[] = paths.map(({ link, index, from, to, path }) => {
    const a = tile.get(from) ?? path[0];
    const b = tile.get(to) ?? path[path.length - 1];
    return {
      link: index,
      id: link.id,
      from,
      to,
      bends: bendsOf(path),
      length: lengthOf(path),
      direct: Math.max(0, Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) - 1),
    };
  });

  const times = new Map<string, number>();
  for (let m = 0; m < paths.length; m++) {
    for (let n = m + 1; n < paths.length; n++) {
      const one = paths[m];
      const other = paths[n];
      if (one.index === other.index) continue;
      const ends = [one.path[0], one.path[one.path.length - 1]];
      const theirs = [other.path[0], other.path[other.path.length - 1]];
      const near = (p: P, q: P) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-3;
      // Two lines that leave one element from the same point meet there, and do not cross.
      const real = crossings(one.path, other.path).filter(
        (p) => !(ends.some((q) => near(p, q)) && theirs.some((q) => near(p, q))),
      );
      if (real.length === 0) continue;
      const key = `${Math.min(one.index, other.index)},${Math.max(one.index, other.index)}`;
      times.set(key, (times.get(key) ?? 0) + real.length);
    }
  }
  const crossed: Crossing[] = [...times].map(([key, count]) => ({
    links: key.split(',').map(Number) as [number, number],
    times: count,
  }));

  const { view, tiles } = layout;
  const width = view.maxX - view.minX;
  const height = view.maxY - view.minY;
  const floor = {
    x: tiles.x[1] - tiles.x[0] + 1 + 2 * FLOOR_MARGIN,
    y: tiles.y[1] - tiles.y[0] + 1 + 2 * FLOOR_MARGIN,
  };
  return {
    lines,
    crossings: crossed,
    shape: width / height,
    floor,
    // On screen a tile is two units wide and one high, and half of that box.
    floorShare: (floor.x * floor.y) / (width * height),
  };
}

/** How a picture of a given area sits in a room, made as large as fits. */
export function fitRoom(view: View, room: Room): RoomFit {
  const w = view.maxX - view.minX;
  const h = view.maxY - view.minY;
  const unit = Math.min(room.width / w, room.height / h);
  const filled = (w * unit * h * unit) / (room.width * room.height);
  const acrossLeft = room.width - w * unit;
  const downLeft = room.height - h * unit;
  return {
    room,
    unit,
    filled,
    spare: filled > 0.98 ? 'none' : acrossLeft > downLeft ? 'beside' : 'above and below',
  };
}

/** Whether a line winds: more bends than a line between two elements should need. */
export const winds = (line: LineMeasure) => line.bends > MOST_BENDS;

/** Whether a line runs straight from one element to the other. */
export const straight = (line: LineMeasure) => line.bends === 0;

/** Whether a line goes a long way round. */
export const detours = (line: LineMeasure) =>
  line.direct >= 1 &&
  line.length > line.direct * DETOUR.times &&
  line.length - line.direct >= DETOUR.tiles;
