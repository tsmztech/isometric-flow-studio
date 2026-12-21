/**
 * Exploring: a scene read as a whole, not step by step.
 *
 * Two things a viewer needs for that, both worked out from the scene alone:
 * the complete diagram standing still, and what there is to say about one
 * element when it is picked.
 */

import { sendings } from './sending';
import type { Scene, SceneElement, SceneGroup } from './types';

const list = (v: unknown): string[] =>
  typeof v === 'string' ? [v] : Array.isArray(v) ? v.filter((id) => typeof id === 'string') : [];

/**
 * The complete diagram, standing still: every element, line and group the
 * scene has, where the scene first puts it, and no steps. Nothing a step does
 * is in it: no failure, no dimming, no move.
 */
export function wholeScene(scene: Scene): Scene {
  return {
    ...scene,
    elements: scene.elements.map((e) => ({ ...e, hidden: false })),
    links: Array.isArray(scene.links) ? scene.links.map((l) => ({ ...l, hidden: false })) : undefined,
    groups: Array.isArray(scene.groups)
      ? scene.groups.map((g) => ({ ...g, hidden: false }))
      : undefined,
    steps: undefined,
  };
}

/** What there is to say about one element of a scene. */
export interface ElementFacts {
  element: SceneElement;
  /** The elements whose lines arrive at it. */
  from: SceneElement[];
  /** The elements its lines run to. */
  to: SceneElement[];
  /** The elements joined to it by a line that has no direction. */
  beside: SceneElement[];
  /** The groups it is a member of. */
  groups: SceneGroup[];
  /**
   * The steps it takes part in, as positions in the scene's `steps`: those
   * that show, hide, highlight, pulse, fail, restore or move it, or send
   * something along one of its lines. A step that only keeps it lit while the
   * rest is dimmed, or only turns the view to it, does not count.
   */
  steps: number[];
}

/** Everything a viewer is told about an element when they pick it. */
export function aboutElement(scene: Scene, id: string): ElementFacts | undefined {
  const element = scene.elements.find((e) => e.id === id);
  if (!element) return undefined;
  const links = Array.isArray(scene.links) ? scene.links : [];
  const groups = Array.isArray(scene.groups) ? scene.groups : [];
  const steps = Array.isArray(scene.steps) ? scene.steps : [];

  const named = (ids: string[], seen: Set<string>): SceneElement[] =>
    ids.flatMap((other) => {
      if (other === id || seen.has(other)) return [];
      const found = scene.elements.find((e) => e.id === other);
      if (!found) return [];
      seen.add(other);
      return [found];
    });

  const from: SceneElement[] = [];
  const to: SceneElement[] = [];
  const beside: SceneElement[] = [];
  const seen = { from: new Set<string>(), to: new Set<string>(), beside: new Set<string>() };
  /** The ids of its own lines, for finding the steps that send along them. */
  const own = new Set<string>();
  for (const link of links) {
    const starts = list(link.from);
    const ends = list(link.to);
    const leaves = starts.includes(id);
    const arrives = ends.includes(id);
    if (!leaves && !arrives) continue;
    if (link.id !== undefined) own.add(link.id);
    if (link.ends === 'plain') {
      beside.push(...named([...starts, ...ends], seen.beside));
      continue;
    }
    const both = link.ends === 'two-way';
    if (arrives || (both && leaves)) from.push(...named(arrives ? starts : ends, seen.from));
    if (leaves || (both && arrives)) to.push(...named(leaves ? ends : starts, seen.to));
  }

  const takesPart = steps.flatMap((step, k) => {
    const beats = Array.isArray(step.beats) ? step.beats : [];
    const part = beats.some(
      (beat) =>
        [beat.show, beat.hide, beat.highlight, beat.pulse, beat.fail, beat.restore].some((ids) =>
          list(ids).includes(id),
        ) ||
        Object.hasOwn(beat.move ?? {}, id) ||
        sendings(beat.send).some((s) => list(s.along).some((along) => own.has(along))),
    );
    return part ? [k] : [];
  });

  return {
    element,
    from,
    to,
    beside,
    groups: groups.filter((g) => list(g.members).includes(id)),
    steps: takesPart,
  };
}
