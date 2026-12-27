/**
 * Animation: what a scene looks like at a given time.
 *
 * `animateScene` reads a scene's steps once and turns them into a timeline.
 * `at(time)` then says, for any time in seconds, how much of each element,
 * line and group is there, what state it is in, where the packets are and
 * what the view shows. It is a pure function of the scene, the drawing size
 * and the time: it holds no clock, so frames can be asked for in any order,
 * which is what rendering to video needs.
 *
 * A scene gives no durations. They come from `PACING`.
 */

import { centreline, lengthOf, type P } from '../geometry/route';
import { clamp01, inOut, lerp } from '../motion/curves';
import { PACING, paced } from '../motion/pacing';
import { legendBlock } from '../elements/Annotations';
import { project, type Pt } from '../projection';
import type { View } from '../Stage';
import { resolveState, type StateMix } from '../theme/context';
import { isKind } from './kinds';
import { applyMoves, isTile } from './moves';
import {
  BEND,
  layoutScene,
  VIEW_EDGE,
  type Gap,
  type LayoutOptions,
  type SceneLayout,
} from './layout';
import type { Routed } from './route';
import { isCargo, sendings } from './sending';
import type { Cargo, Scene, SceneBeat, SceneElement } from './types';
import { validateScene } from './validate';
import { runsBack, wordsFor } from './words';

/** When a step plays, in seconds. */
export interface StepTimes {
  title?: string;
  /** Its first beat begins. */
  start: number;
  /** Its last beat is over, and the picture rests. */
  end: number;
  /** The next step begins, or, for the last step, the animation ends. */
  next: number;
  /** How many pauses between beats the step has: the places where it can be stretched. */
  pauses: number;
}

/** What a player may ask of a timeline, to fit the diagram to something else. */
export interface Fit {
  /**
   * The pause between one beat and the next, in seconds, for each step. Unset,
   * the usual pause. A video stretches a step to the length of its narration
   * this way; the effects themselves always take the time `PACING` gives them.
   */
  between?: (number | undefined)[];
  /**
   * The shape of the frame the diagram goes in, as width over height. The
   * area in view is made wider or taller to match, with the diagram in the
   * middle, so that it fills a frame of that shape.
   */
  shape?: number;
  /**
   * Arrows follow what travels: when something is sent back along a line, its
   * arrowhead and its start dot change ends, and stay that way until
   * something is sent forwards again. This is the library's rule and it is on
   * unless this is set to false, so that nothing that makes a timeline has to
   * remember to ask for it. Set to false, an arrow always points the way the
   * scene gives it. Only single lines turn; a line that splits or joins does not.
   *
   * A link's `label` follows what travels in the same way: it is there only
   * while its line is active. Set to false, it is always there.
   */
  arrowsFollow?: boolean;
  /**
   * Set to true for a view that follows what is there. Before the first step
   * it holds only what the scene starts with. At the start of each step it
   * moves to hold everything that is there and everything the step shows, so
   * it moves once in a step. A `camera` in a beat still closes in on part of
   * that, until the next step. Left unset, the view is the whole diagram
   * until a beat moves it.
   */
  cameraFollows?: boolean;
}

export interface ElementMoment {
  /** How much of it is there, from 0 (gone) to 1. */
  presence: number;
  state: StateMix;
  /** How far through a pulse it is, from 0 to 1. Unset when it is not pulsing. */
  pulse?: number;
  /** How far through the shake of a failure it is. Unset when it is not shaking. */
  shake?: number;
}

export interface LinkMoment {
  presence: number;
  /** A line that is appearing draws itself; one that is going fades. */
  appearing: boolean;
  dim: number;
  /** How far its arrow has turned round to point at the line's start, from 0 to 1. */
  turned: number;
  /**
   * What is written beside it now, and how solid that is, from 0 to 1. Unset
   * for a line nothing is ever sent along, which keeps its label.
   */
  words?: { text?: string; opacity: number };
  /** Something is travelling along it, or has just arrived. Unset otherwise. */
  carrying?: LinkCarrying;
}

/**
 * A line while something travels along it: what a line needs to light up
 * with its cargo. Every amount runs from 0 to 1.
 */
export interface LinkCarrying {
  /** How far the cargo has got, eased as the packet itself moves. 1 once it has arrived. */
  reach: number;
  /** True when it runs from the line's end to its start. */
  back: boolean;
  /** Rises as the cargo sets off. */
  rise: number;
  /** 1 until the cargo arrives, then falls back to 0. */
  stay: number;
}

export interface PacketMoment {
  /** What is travelling. */
  what: Cargo;
  /** True when it runs from the link's end to its start. */
  back: boolean;
  /** The link it travels along, as a position in the scene's `links`. */
  link: number;
  /** Which arrangement's routes it follows. */
  arrangement: number;
  /** How far through its journey it is, from 0 to 1. */
  progress: number;
}

/** Everything about a scene at one time. */
export interface Moment {
  /** The step playing at this time, or -1 for a scene without steps. */
  step: number;
  /**
   * Where the elements stand. A move goes from one arrangement of the scene
   * to the next; `amount` is how far it has got, from 0 to 1.
   */
  arrangement: { from: number; to: number; amount: number };
  /** By element id. */
  elements: Map<string, ElementMoment>;
  /** By position in the scene's `links`. */
  links: LinkMoment[];
  /** How much of each group is there, by position in the scene's `groups`. */
  groups: number[];
  packets: PacketMoment[];
  /** The area of screen in view. */
  camera: View;
}

export interface SceneAnimation {
  /** Seconds from the start of the first step to the end of the last. */
  duration: number;
  steps: StepTimes[];
  /**
   * One layout for each arrangement of the scene: the scene as written, then
   * one more after each beat that moves elements.
   */
  layouts: SceneLayout[];
  /** The tiles the floor covers, over every arrangement. */
  tiles: SceneLayout['tiles'];
  /** The area of screen that holds everything, at every time. */
  view: View;
  at(time: number): Moment;
}

const list = (v: string | string[] | undefined) =>
  v === undefined ? [] : Array.isArray(v) ? v : [v];

/** The most the camera closes in: this many times the size of the whole diagram. */
const MOST_ZOOM = 2.4;
/** Space the camera leaves around what it shows, in screen units. Room for labels. */
const CAMERA_MARGIN = 1.15;
/**
 * Space a view that follows what is there leaves around what it shows. Less
 * than `CAMERA_MARGIN`, because it measures the text as well as the elements.
 */
const FOLLOW_MARGIN = 0.7;
/** Space a view leaves between the key and what is nearest it, at the whole picture's size. */
const KEY_GAP = 0.2;
/** How much wider a view gets at a time when the key lies on something. */
const KEY_STEP = 1.04;
/** An upright area on screen. */
type Area = { x0: number; x1: number; y0: number; y1: number };
/**
 * The least a view that follows what is there shows, in screen units: a
 * single element is not blown up to fill the picture.
 */
const CLOSEST = { width: 11, height: 6.5 };
/** Room above the diagram for a hop. */
const HEADROOM = 0.3;

/** A value that changes over time through a list of transitions. */
class Track {
  private segs: { t0: number; t1: number; from: number; to: number }[] = [];
  /** The value the track is heading for, as far as it has been written. */
  target: number;

  constructor(
    private initial: number,
    private ease: (t: number) => number = (t) => t,
  ) {
    this.target = initial;
  }

  /** Heads for `to` from time `t0`, taking `seconds`. Returns when it gets there. */
  go(to: number, t0: number, seconds: number): number {
    if (to === this.target) return t0;
    this.segs.push({ t0, t1: t0 + seconds, from: this.at(t0), to });
    this.target = to;
    return t0 + seconds;
  }

  private last(time: number) {
    for (let k = this.segs.length - 1; k >= 0; k--) {
      if (this.segs[k].t0 <= time) return this.segs[k];
    }
    return undefined;
  }

  at(time: number): number {
    const seg = this.last(time);
    if (!seg) return this.initial;
    if (time >= seg.t1) return seg.to;
    return lerp(seg.from, seg.to, this.ease((time - seg.t0) / (seg.t1 - seg.t0)));
  }

  /** Whether the value is on its way up at this time, or got where it is by going up. */
  rising(time: number): boolean {
    const seg = this.last(time);
    return seg ? seg.to > seg.from : true;
  }
}

/** Something that plays once: a pulse, a shake, a packet. */
interface Shot {
  t0: number;
  seconds: number;
}

const playing = (shots: Shot[], time: number): number | undefined => {
  for (let k = shots.length - 1; k >= 0; k--) {
    const s = shots[k];
    if (time >= s.t0 && time < s.t0 + s.seconds) return (time - s.t0) / s.seconds;
  }
  return undefined;
};

/** Every path of a routed link, from its single end outwards. */
export function pathsOf(route: Routed): P[][] {
  return route.kind === 'line' ? [route.points] : route.branches.map((b) => [...route.trunk, ...b]);
}

/** The length of the longest path of a link in a layout, in tiles. */
function reach(layout: SceneLayout, link: number): number {
  let most = 0;
  for (const laid of layout.links) {
    if (laid.route.index !== link) continue;
    for (const path of pathsOf(laid.route)) {
      most = Math.max(most, lengthOf(centreline(path, BEND)));
    }
  }
  return most;
}

type Part =
  | { part: 'element'; id: string }
  | { part: 'link'; index: number }
  | { part: 'group'; index: number };

/**
 * Reads a scene's steps and works out its timeline. A scene without steps
 * gets a timeline of no length, on which nothing changes.
 */
export function animateScene(scene: Scene, options: LayoutOptions, fit: Fit = {}): SceneAnimation {
  const steps = scene.steps ?? [];
  const links = scene.links ?? [];
  const groups = scene.groups ?? [];

  // The elements that can be drawn, the way the layout chooses them.
  const own = new Map<string, SceneElement>();
  const tilesTaken = new Set<string>();
  for (const e of scene.elements) {
    if (!isTile(e.at)) continue;
    const tile = `${e.at[0]},${e.at[1]}`;
    if (!isKind(e.kind) || own.has(e.id) || tilesTaken.has(tile)) continue;
    own.set(e.id, e);
    tilesTaken.add(tile);
  }

  const parts = new Map<string, Part>();
  for (const id of own.keys()) parts.set(id, { part: 'element', id });
  links.forEach((l, index) => {
    if (l.id !== undefined && !parts.has(l.id)) parts.set(l.id, { part: 'link', index });
  });
  groups.forEach((g, index) => {
    if (g.id !== undefined && !parts.has(g.id)) parts.set(g.id, { part: 'group', index });
  });
  const elementsIn = (ids: string | string[] | undefined) =>
    list(ids).filter((id) => parts.get(id)?.part === 'element');
  const linksIn = (ids: string | string[] | undefined) =>
    list(ids).flatMap((id) => {
      const p = parts.get(id);
      return p?.part === 'link' ? [p.index] : [];
    });
  /** Everything a beat sends: which link, what travels and which way. */
  const sent = (send: SceneBeat['send']) =>
    sendings(send).flatMap((s) => {
      const what = isCargo(s.what) ? s.what : 'packet';
      const back = runsBack(s);
      return linksIn(s.along).map((link) => ({ link, what, back, text: wordsFor(s, links[link]) }));
    });

  // --- Arrangements ----------------------------------------------------------
  // Each beat that moves elements makes a new arrangement of the scene, and
  // each arrangement gets its own layout.
  const beatsOf = (k: number): SceneBeat[] => {
    const beats = Array.isArray(steps[k].beats) ? steps[k].beats : [];
    // A step with nothing in it still ends the emphasis of the step before.
    return beats.length > 0 ? beats : [{}];
  };
  const everFailed = new Set<string>();
  let stands = new Map<string, [number, number]>([...own].map(([id, e]) => [id, e.at]));
  const arrangements: Map<string, [number, number]>[] = [stands];
  /** The arrangement each moving beat leads to, by step and beat. */
  const movesTo = new Map<string, number>();
  steps.forEach((_, s) => {
    beatsOf(s).forEach((beat, b) => {
      for (const id of elementsIn(beat.fail)) everFailed.add(id);
      const result = applyMoves(stands, beat.move ?? {});
      if (!result.moved) return;
      stands = result.stands;
      arrangements.push(stands);
      movesTo.set(`${s}.${b}`, arrangements.length - 1);
    });
  });

  // The layout keeps room for the failure mark of anything that fails later.
  const arranged = arrangements.map((tiles) => ({
    ...scene,
    elements: [...own.values()].map((e) => ({
      ...e,
      at: tiles.get(e.id) as [number, number],
      state: everFailed.has(e.id) && e.badge === undefined ? ('failed' as const) : e.state,
    })),
  }));
  // Every arrangement is given the same rows of extra tiles, so that a move
  // does not shift the whole diagram.
  let rows: Gap[] = options.added ?? [];
  let layouts: SceneLayout[] = [];
  for (let pass = 0; pass < 3; pass++) {
    layouts = arranged.map((s) => layoutScene(s, { ...options, added: rows }));
    const most = layouts.reduce((m, l) => (l.added.length > m.length ? l.added : m), rows);
    if (layouts.every((l) => l.added.length === most.length)) break;
    rows = most;
  }
  // Elements that cannot be drawn were left out above, so what is wrong with
  // them is added back to the first layout's report.
  const written = validateScene(scene);
  layouts[0] = {
    ...layouts[0],
    problems: [...written, ...layouts[0].problems.filter((p) => !written.includes(p))],
  };

  const tiles: SceneLayout['tiles'] = {
    x: [
      Math.min(...layouts.map((l) => l.tiles.x[0])),
      Math.max(...layouts.map((l) => l.tiles.x[1])),
    ],
    y: [
      Math.min(...layouts.map((l) => l.tiles.y[0])),
      Math.max(...layouts.map((l) => l.tiles.y[1])),
    ],
  };
  const moving = steps.length > 0;
  const view: View = {
    minX: Math.min(...layouts.map((l) => l.view.minX)),
    minY: Math.min(...layouts.map((l) => l.view.minY)) - (moving ? HEADROOM : 0),
    maxX: Math.max(...layouts.map((l) => l.view.maxX)),
    maxY: Math.max(...layouts.map((l) => l.view.maxY)),
  };
  if (fit.shape !== undefined && fit.shape > 0) {
    const w = view.maxX - view.minX;
    const h = view.maxY - view.minY;
    const moreW = Math.max(0, h * fit.shape - w);
    const moreH = Math.max(0, w / fit.shape - h);
    view.minX -= moreW / 2;
    view.maxX += moreW / 2;
    view.minY -= moreH / 2;
    view.maxY += moreH / 2;
  }

  /** The view that shows the named elements and groups in one arrangement. */
  const frame = (ids: string[], layout: SceneLayout): View => {
    if (ids.includes('all')) return view;
    const shown = new Set<string>();
    for (const id of ids) {
      const p = parts.get(id);
      if (p?.part === 'element') shown.add(p.id);
      if (p?.part === 'group') for (const m of groups[p.index].members) shown.add(m);
    }
    const pts = layout.elements.flatMap((l, k) =>
      shown.has(l.element.id) ? layout.trace.bodies[k] : [],
    );
    if (pts.length === 0) return view;
    const fullW = view.maxX - view.minX;
    const fullH = view.maxY - view.minY;
    let w = Math.max(...pts.map((p) => p.x)) - Math.min(...pts.map((p) => p.x)) + 2 * CAMERA_MARGIN;
    let h = Math.max(...pts.map((p) => p.y)) - Math.min(...pts.map((p) => p.y)) + 2 * CAMERA_MARGIN;
    // The picture keeps its shape and never closes in further than MOST_ZOOM.
    const scale = Math.min(1, Math.max(w / fullW, h / fullH, 1 / MOST_ZOOM));
    w = fullW * scale;
    h = fullH * scale;
    const cx = (Math.max(...pts.map((p) => p.x)) + Math.min(...pts.map((p) => p.x))) / 2;
    const cy = (Math.max(...pts.map((p) => p.y)) + Math.min(...pts.map((p) => p.y))) / 2;
    const minX = Math.min(Math.max(cx - w / 2, view.minX), view.maxX - w);
    const minY = Math.min(Math.max(cy - h / 2, view.minY), view.maxY - h);
    return { minX, minY, maxX: minX + w, maxY: minY + h };
  };

  /** The same, for a view that follows what is there: see `hold`. */
  const closeIn = (ids: string[], layout: SceneLayout): View => {
    const shown = new Set<string>();
    const areas = new Set<number>();
    for (const id of ids) {
      const p = parts.get(id);
      if (p?.part === 'element') shown.add(p.id);
      if (p?.part === 'group') {
        areas.add(p.index);
        for (const m of groups[p.index].members) shown.add(m);
      }
    }
    return hold(
      whereabouts(
        shown,
        () => false,
        (k) => areas.has(k),
        layout,
      ),
    );
  };

  /**
   * The view that holds the given points, for a view that follows what is
   * there. `solid` is what the key may not lie on: see `clearOfKey`.
   */
  const hold = (pts: Pt[], solid: Area[] = []): View => {
    if (pts.length === 0) return view;
    const fullW = view.maxX - view.minX;
    const shape = fullW / (view.maxY - view.minY);
    const x0 = Math.min(...pts.map((p) => p.x));
    const x1 = Math.max(...pts.map((p) => p.x));
    const y0 = Math.min(...pts.map((p) => p.y));
    const y1 = Math.max(...pts.map((p) => p.y));
    // The picture keeps its shape. Unlike `frame`, it may reach past the edge
    // of the whole picture, so that something in a corner sits in the middle,
    // and it holds what is on the floor, not the floor: empty floor is cut off.
    const w = Math.max(
      x1 - x0 + 2 * FOLLOW_MARGIN,
      (y1 - y0 + 2 * FOLLOW_MARGIN) * shape,
      CLOSEST.width,
      CLOSEST.height * shape,
    );
    if (w >= fullW) return view;
    const h = w / shape;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    return clearOfKey(
      { minX: cx - w / 2, minY: cy - h / 2, maxX: cx + w / 2, maxY: cy + h / 2 },
      solid,
    );
  };

  /**
   * The key keeps the lower left corner of the view (see `Diagram`), so a view
   * that has closed in can put it on a part or a name. This widens such a view
   * towards that corner, a little at a time, until the key lies on nothing.
   */
  const clearOfKey = (close: View, solid: Area[]): View => {
    const key = layouts[0].legend;
    if (!key || solid.length === 0) return close;
    const fullW = view.maxX - view.minX;
    const shape = fullW / (view.maxY - view.minY);
    const block = legendBlock(key.entries, options.unit ?? 1);
    let now = close;
    for (;;) {
      const w = now.maxX - now.minX;
      const s = w / fullW;
      const gap = KEY_GAP * s;
      const kx0 = now.minX;
      const kx1 = now.minX + s * (VIEW_EDGE + block.w) + gap;
      const ky0 = now.maxY - s * (VIEW_EDGE + block.h) - gap;
      const ky1 = now.maxY;
      if (!solid.some((a) => a.x0 < kx1 && a.x1 > kx0 && a.y0 < ky1 && a.y1 > ky0)) return now;
      const wider = w * KEY_STEP;
      if (wider >= fullW) return view;
      now = {
        minX: now.maxX - wider,
        minY: now.minY,
        maxX: now.maxX,
        maxY: now.minY + wider / shape,
      };
    }
  };

  /** The areas the given elements and their text take up on screen: what a key may not lie on. */
  const taken = (
    ids: Set<string>,
    lines: (k: number) => boolean,
    layout: SceneLayout,
  ): Area[] => [
    ...layout.elements.flatMap((l, k) => {
      const body = layout.trace.bodies[k];
      if (!ids.has(l.element.id) || body.length === 0) return [];
      return [
        {
          x0: Math.min(...body.map((p) => p.x)),
          x1: Math.max(...body.map((p) => p.x)),
          y0: Math.min(...body.map((p) => p.y)),
          y1: Math.max(...body.map((p) => p.y)),
        },
      ];
    }),
    ...layout.trace.marks.flatMap(({ box, owner }) => {
      const [kind, n] = owner.split(' ');
      return ids.has(owner) || (kind === 'link' && lines(Number(n) - 1)) ? [box] : [];
    }),
  ];

  /** Where the given elements are on screen, with their lines, their groups and all their text. */
  const whereabouts = (
    ids: Set<string>,
    lines: (k: number) => boolean,
    areas: (k: number) => boolean,
    layout: SceneLayout,
  ): Pt[] => [
    ...layout.elements.flatMap((l, k) => (ids.has(l.element.id) ? layout.trace.bodies[k] : [])),
    ...layout.trace.marks.flatMap(({ box, owner }) => {
      const [kind, n] = owner.split(' ');
      const shown =
        ids.has(owner) ||
        // The diagram's own title and legend belong to the complete picture.
        (owner === 'scene' && ids.size === own.size) ||
        (kind === 'link' && lines(Number(n) - 1)) ||
        (kind === 'group' && areas(Number(n) - 1));
      return shown
        ? [
            { x: box.x0, y: box.y0 },
            { x: box.x1, y: box.y1 },
          ]
        : [];
    }),
    ...layout.links.flatMap((l) =>
      lines(l.route.index)
        ? pathsOf(l.route).flatMap((path) => path.map(([x, y]) => project(x, y)))
        : [],
    ),
    ...layout.groups.flatMap((g) => {
      if (g.area || !areas(groups.indexOf(g.group))) return [];
      const out = 0.5 + g.pad;
      const [ax, bx] = [g.tiles.x[0] - out, g.tiles.x[1] + out];
      const [ay, by] = [g.tiles.y[0] - out, g.tiles.y[1] + out];
      return [project(ax, ay), project(bx, ay), project(bx, by), project(ax, by)];
    }),
  ];

  // --- Tracks ----------------------------------------------------------------
  const elementTracks = new Map(
    [...own].map(([id, e]) => {
      const s = resolveState(e.state);
      return [
        id,
        {
          presence: new Track(e.hidden ? 0 : 1),
          highlight: new Track(s.highlight, inOut),
          dim: new Track(s.dim, inOut),
          fail: new Track(s.fail, inOut),
          pulses: [] as Shot[],
          shakes: [] as Shot[],
        },
      ];
    }),
  );
  const hiddenElements = new Set([...own].filter(([, e]) => e.hidden).map(([id]) => id));
  const hiddenLinks = new Set(links.flatMap((l, k) => (l.hidden ? [k] : [])));
  const hiddenGroups = new Set(groups.flatMap((g, k) => (g.hidden ? [k] : [])));
  const endsOf = (k: number) =>
    [...list(links[k].from), ...list(links[k].to)].filter((id) => own.has(id));
  const linkThere = (k: number) =>
    !hiddenLinks.has(k) && endsOf(k).every((id) => !hiddenElements.has(id));
  const groupThere = (k: number) =>
    !hiddenGroups.has(k) && groups[k].members.some((id) => own.has(id) && !hiddenElements.has(id));
  const linkTracks = links.map((_, k) => ({
    presence: new Track(linkThere(k) ? 1 : 0),
    dim: new Track(0, inOut),
    turned: new Track(0, inOut),
  }));
  const groupTracks = groups.map((_, k) => new Track(groupThere(k) ? 1 : 0, inOut));
  const packets: (Shot & { link: number; arrangement: number; what: Cargo; back: boolean })[] = [];
  // What is written beside each line, from each time on. A line nothing is
  // sent along has no entry: its label, if it has one, is always there.
  const wordTracks = new Map<number, { t: number; text?: string }[]>();
  steps.forEach((_, s) => {
    for (const beat of beatsOf(s)) {
      for (const one of sendings(beat.send)) {
        const own = typeof one.label === 'string';
        for (const k of linksIn(one.along)) {
          if (own || fit.arrowsFollow !== false) wordTracks.set(k, []);
        }
      }
    }
  });
  const write = (k: number, t: number, text: string | undefined) => {
    const track = wordTracks.get(k);
    if (!track) return;
    // What is written at the same moment takes the place of what was going to be.
    if (track.length > 0 && track[track.length - 1].t >= t) track.pop();
    if (track[track.length - 1]?.text !== text) track.push({ t, text });
  };
  /** When each line was last drawn: its text cannot be read before that. */
  const drawnAt = new Map<number, number>();
  const arrangementTrack = new Track(0);
  const shots: { t0: number; seconds: number; from: View; to: View }[] = [];

  /**
   * For a view that follows what is there: the view that holds the elements
   * that are there now, and whatever the given beats show, in every
   * arrangement they pass through.
   */
  const following = (beats: SceneBeat[], step: number, standing: number): View => {
    const there = new Set([...own.keys()].filter((id) => !hiddenElements.has(id)));
    const noLine = new Set(hiddenLinks);
    const noArea = new Set(hiddenGroups);
    const passed = [standing];
    beats.forEach((beat, b) => {
      for (const id of list(beat.show)) {
        const p = parts.get(id);
        if (p?.part === 'element') there.add(p.id);
        if (p?.part === 'link') noLine.delete(p.index);
        if (p?.part === 'group') noArea.delete(p.index);
      }
      const next = movesTo.get(`${step}.${b}`);
      if (next !== undefined) passed.push(next);
    });
    const lines = (k: number) =>
      !noLine.has(k) && endsOf(k).length > 0 && endsOf(k).every((id) => there.has(id));
    const areas = (k: number) => !noArea.has(k) && groups[k].members.some((id) => there.has(id));
    return hold(
      passed.flatMap((k) => whereabouts(there, lines, areas, layouts[k])),
      passed.flatMap((k) => taken(there, lines, layouts[k])),
    );
  };
  /** What is in view before anything has moved it. */
  const opening = fit.cameraFollows ? following([], -1, 0) : view;
  let aim = opening;

  const cameraAt = (time: number): View => {
    let seg: (typeof shots)[number] | undefined;
    for (let k = shots.length - 1; k >= 0; k--) {
      if (shots[k].t0 <= time) {
        seg = shots[k];
        break;
      }
    }
    if (!seg) return opening;
    const p = inOut((time - seg.t0) / seg.seconds);
    if (p >= 1) return seg.to;
    // Zoom is evened out by size, so closing in and pulling back look alike.
    const w0 = seg.from.maxX - seg.from.minX;
    const w1 = seg.to.maxX - seg.to.minX;
    const w = w0 * Math.pow(w1 / w0, p);
    const h = (w * (view.maxY - view.minY)) / (view.maxX - view.minX);
    const cx = lerp((seg.from.minX + seg.from.maxX) / 2, (seg.to.minX + seg.to.maxX) / 2, p);
    const cy = lerp((seg.from.minY + seg.from.maxY) / 2, (seg.to.minY + seg.to.maxY) / 2, p);
    return { minX: cx - w / 2, minY: cy - h / 2, maxX: cx + w / 2, maxY: cy + h / 2 };
  };

  // --- Reading the steps -------------------------------------------------------
  const times: StepTimes[] = [];
  let clock = 0;
  let arrangement = 0;

  steps.forEach((step, s) => {
    const start = clock;
    const between = Math.max(0, fit.between?.[s] ?? PACING.between);
    let played = 0;
    // Emphasis lasts for one step: these start empty each time.
    const lit = new Set<string>();
    const kept = new Set<string>();
    const keptLinks = new Set<number>();
    let focused = false;
    // So does what is written beside the lines.
    for (const k of wordTracks.keys()) write(k, start, undefined);
    // A view that follows what is there moves once, as the step begins.
    const whole = fit.cameraFollows ? following(beatsOf(s), s, arrangement) : view;

    beatsOf(s).forEach((beat, b) => {
      // An answer waits until the words it takes the place of have been read.
      for (const { link: k, text } of sent(beat.send)) {
        const now = wordTracks.get(k)?.at(-1);
        if (now?.text === undefined || now.text === text) continue;
        clock = Math.max(clock, Math.max(now.t, drawnAt.get(k) ?? 0) + PACING.wordsAtLeast);
      }
      const t = clock;
      let end = t;
      const until = (time: number) => {
        end = Math.max(end, time);
        return time;
      };

      // What is there.
      const appearing = new Set<string>();
      const flag = (ids: string | string[] | undefined, hidden: boolean) => {
        for (const id of list(ids)) {
          const p = parts.get(id);
          if (!p) continue;
          const set =
            p.part === 'element' ? hiddenElements : p.part === 'link' ? hiddenLinks : hiddenGroups;
          const key = p.part === 'element' ? p.id : p.index;
          if (hidden) (set as Set<string | number>).add(key);
          else (set as Set<string | number>).delete(key);
        }
      };
      flag(beat.show, false);
      flag(beat.hide, true);
      for (const [id, track] of elementTracks) {
        const there = hiddenElements.has(id) ? 0 : 1;
        if (there === track.presence.target) continue;
        if (there === 1) appearing.add(id);
        until(track.presence.go(there, t, there ? PACING.appear : PACING.disappear));
      }

      // Where things stand.
      const next = movesTo.get(`${s}.${b}`);
      if (next !== undefined) {
        const from = arrangements[arrangement];
        const to = arrangements[next];
        let far = 0;
        for (const [id, at] of to) {
          const was = from.get(id) as [number, number];
          far = Math.max(far, Math.hypot(at[0] - was[0], at[1] - was[1]));
        }
        until(arrangementTrack.go(next, t, paced(PACING.move, far)));
        arrangement = next;
      }
      const layout = layouts[arrangement];

      linkTracks.forEach((track, k) => {
        const there = linkThere(k) ? 1 : 0;
        if (there === track.presence.target) return;
        if (there === 0) {
          until(track.presence.go(0, t, PACING.disappear));
          return;
        }
        // A line waits for the element it belongs to before it draws itself.
        const waits = endsOf(k).some((id) => appearing.has(id));
        const from = t + (waits ? PACING.appear * PACING.lineAfter : 0);
        drawnAt.set(k, until(track.presence.go(1, from, paced(PACING.draw, reach(layout, k)))));
      });
      groupTracks.forEach((track, k) => {
        const there = groupThere(k) ? 1 : 0;
        until(track.go(there, t, there ? PACING.change : PACING.disappear));
      });

      // What state things are in.
      for (const id of elementsIn(beat.fail)) {
        const track = elementTracks.get(id);
        if (!track || track.fail.target === 1) continue;
        until(track.fail.go(1, t, PACING.change));
        track.shakes.push({ t0: t, seconds: PACING.shake });
        until(t + PACING.shake);
      }
      for (const id of elementsIn(beat.restore)) {
        const track = elementTracks.get(id);
        if (track) until(track.fail.go(0, t, PACING.change));
      }

      // Where the eye is led.
      for (const id of elementsIn(beat.highlight)) lit.add(id);
      for (const id of [
        ...elementsIn(beat.highlight),
        ...elementsIn(beat.focus),
        ...elementsIn(beat.pulse),
        ...elementsIn(beat.fail),
        ...elementsIn(beat.restore),
        ...elementsIn(beat.show),
        ...Object.keys(beat.move ?? {}),
      ]) {
        kept.add(id);
      }
      for (const k of [
        ...linksIn(beat.focus),
        ...sent(beat.send).map((s) => s.link),
        ...linksIn(beat.show),
      ]) {
        keptLinks.add(k);
      }
      if (beat.focus !== undefined) focused = true;
      for (const [id, track] of elementTracks) {
        until(track.highlight.go(lit.has(id) ? 1 : 0, t, PACING.change));
        until(track.dim.go(focused && !kept.has(id) ? 1 : 0, t, PACING.change));
      }
      linkTracks.forEach((track, k) => {
        const ends = endsOf(k);
        const on = keptLinks.has(k) || (ends.length > 0 && ends.every((id) => kept.has(id)));
        until(track.dim.go(focused && !on ? 1 : 0, t, PACING.change));
      });

      // What plays once.
      for (const id of elementsIn(beat.pulse)) {
        elementTracks.get(id)?.pulses.push({ t0: t, seconds: PACING.pulse });
        until(t + PACING.pulse);
      }
      for (const { link: k, what, back, text } of sent(beat.send)) {
        const seconds = paced(PACING.send, reach(layout, k));
        packets.push({ t0: t, seconds, link: k, arrangement, what, back });
        write(k, t, text);
        // The arrow turns as its cargo sets off, and is round before it arrives.
        if (fit.arrowsFollow !== false) linkTracks[k].turned.go(back ? 1 : 0, t, PACING.turn);
        until(t + seconds);
      }

      // What is in view.
      if (beat.camera !== undefined || (fit.cameraFollows && b === 0)) {
        const named = list(beat.camera);
        const to = !fit.cameraFollows
          ? frame(named, layout)
          : beat.camera === undefined || named.includes('all')
            ? whole
            : closeIn(named, layout);
        const same =
          Math.abs(to.minX - aim.minX) + Math.abs(to.minY - aim.minY) < 1e-9 &&
          Math.abs(to.maxX - aim.maxX) + Math.abs(to.maxY - aim.maxY) < 1e-9;
        if (!same) {
          shots.push({ t0: t, seconds: PACING.camera, from: cameraAt(t), to });
          aim = to;
          until(t + PACING.camera);
        }
      }

      if (end > t) played++;
      clock = end > t ? end + between : t;
    });

    const end = Math.max(start, clock - (played > 0 ? between : 0));
    clock = end + Math.max(0, step.hold ?? PACING.hold);
    times.push({
      title: step.title,
      start,
      end,
      next: clock,
      pauses: Math.max(0, played - 1),
    });
  });

  const duration = clock;

  /** The latest cargo on a line, from the moment it sets off until its line has settled again. */
  const carryingAt = (k: number, time: number): LinkCarrying | undefined => {
    let found: (typeof packets)[number] | undefined;
    for (const p of packets) {
      if (p.link === k && time >= p.t0 && time < p.t0 + p.seconds + PACING.change) found = p;
    }
    if (!found) return undefined;
    const into = time - found.t0;
    return {
      reach: inOut(clamp01(into / found.seconds)),
      back: found.back,
      rise: inOut(clamp01(into / PACING.change)),
      stay: 1 - inOut(clamp01((into - found.seconds) / PACING.change)),
    };
  };

  /** What is written beside a line at a time. One text goes before the next comes. */
  const wordsAt = (k: number, time: number): LinkMoment['words'] => {
    const track = wordTracks.get(k);
    if (!track) return undefined;
    let n = -1;
    while (n + 1 < track.length && track[n + 1].t <= time) n++;
    if (n < 0) return { opacity: 0 };
    const now = track[n].text;
    const before = track[n - 1]?.text;
    const p = clamp01((time - track[n].t) / PACING.words);
    if (before === undefined) return { text: now, opacity: now ? inOut(p) : 0 };
    if (now === undefined) return { text: before, opacity: 1 - inOut(p) };
    return p < 0.5
      ? { text: before, opacity: 1 - inOut(p * 2) }
      : { text: now, opacity: inOut(p * 2 - 1) };
  };

  const at = (asked: number): Moment => {
    const time = Math.min(Math.max(0, Number.isFinite(asked) ? asked : duration), duration);
    let step = steps.length > 0 ? 0 : -1;
    times.forEach((s, k) => {
      if (time >= s.start) step = k;
    });

    const where = arrangementTrack.at(time);
    const from = Math.min(layouts.length - 1, Math.floor(where + 1e-9));
    const to = Math.min(layouts.length - 1, from + 1);
    const amount = inOut(clamp01(where - from));

    const elements = new Map<string, ElementMoment>();
    for (const [id, track] of elementTracks) {
      elements.set(id, {
        presence: track.presence.at(time),
        state: {
          highlight: track.highlight.at(time),
          dim: track.dim.at(time),
          fail: track.fail.at(time),
        },
        pulse: playing(track.pulses, time),
        shake: playing(track.shakes, time),
      });
    }
    return {
      step,
      arrangement: amount > 0 ? { from, to, amount } : { from, to: from, amount: 0 },
      elements,
      links: linkTracks.map((track, k) => ({
        presence: track.presence.at(time),
        appearing: track.presence.rising(time),
        dim: track.dim.at(time),
        turned: track.turned.at(time),
        words: wordsAt(k, time),
        carrying: carryingAt(k, time),
      })),
      groups: groupTracks.map((track) => track.at(time)),
      packets: packets.flatMap((p) =>
        time >= p.t0 && time < p.t0 + p.seconds
          ? [
              {
                what: p.what,
                back: p.back,
                link: p.link,
                arrangement: p.arrangement,
                progress: (time - p.t0) / p.seconds,
              },
            ]
          : [],
      ),
      camera: cameraAt(time),
    };
  };

  return { duration, steps: times, layouts, tiles, view, at };
}
