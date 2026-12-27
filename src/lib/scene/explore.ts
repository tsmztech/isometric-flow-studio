/**
 * Exploring: a scene read as a whole, not step by step.
 *
 * Two things a viewer needs for that, both worked out from the scene alone:
 * the complete diagram standing still, and what there is to say about one
 * element when it is picked.
 */

import { sendings } from './sending';
import type { Scene, SceneElement, SceneGroup } from './types';
import { travellingWords } from './words';

const list = (v: unknown): string[] =>
  typeof v === 'string' ? [v] : Array.isArray(v) ? v.filter((id) => typeof id === 'string') : [];

/**
 * The complete diagram, standing still: every element, line and group the
 * scene has, where the scene first puts it, and no steps. Nothing a step does
 * is in it: no failure, no dimming, no move.
 *
 * A line things travel along is labelled with its own `label` or, without one,
 * with the first words that travel the way it is written. Those labels are not
 * all meant to be read at once: see `toldLines`.
 */
export function wholeScene(scene: Scene): Scene {
  const words = travellingWords(scene);
  const summary = (k: number) => {
    const own = words.get(k) ?? [];
    return (own.find((w) => !w.back) ?? own[0])?.text;
  };
  return {
    ...scene,
    elements: scene.elements.map((e) => ({ ...e, hidden: false })),
    links: Array.isArray(scene.links)
      ? scene.links.map((l, k) => ({ ...l, hidden: false, label: l.label ?? summary(k) }))
      : undefined,
    groups: Array.isArray(scene.groups)
      ? scene.groups.map((g) => ({ ...g, hidden: false }))
      : undefined,
    steps: undefined,
  };
}

/**
 * The lines whose text is written on the complete diagram, by position in the
 * scene's `links`: those joined to the picked element, and those nothing ever
 * travels along, whose text is always there. `scene` is the scene with its
 * steps, not what `wholeScene` makes of it.
 */
export function toldLines(scene: Scene, picked?: string): Set<number> {
  const words = travellingWords(scene);
  return new Set(
    (Array.isArray(scene.links) ? scene.links : []).flatMap((l, k) =>
      !words.has(k) ||
      (picked !== undefined && [...list(l.from), ...list(l.to)].includes(picked))
        ? [k]
        : [],
    ),
  );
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
  /** What travels between it and the elements it is joined to, in the order the steps send it. */
  travels: { text: string; way: 'to' | 'from'; others: SceneElement[] }[];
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
  const words = travellingWords(scene);
  const travels: ElementFacts['travels'] = [];
  links.forEach((link, k) => {
    const starts = list(link.from);
    const ends = list(link.to);
    const leaves = starts.includes(id);
    const arrives = ends.includes(id);
    if (!leaves && !arrives) return;
    if (link.id !== undefined) own.add(link.id);
    for (const { text, back } of words.get(k) ?? []) {
      const others = named(leaves ? ends : starts, new Set());
      travels.push({ text, way: leaves !== back ? 'to' : 'from', others });
    }
    if (link.ends === 'plain') {
      beside.push(...named([...starts, ...ends], seen.beside));
      return;
    }
    const both = link.ends === 'two-way';
    if (arrives || (both && leaves)) from.push(...named(arrives ? starts : ends, seen.from));
    if (leaves || (both && arrives)) to.push(...named(leaves ? ends : starts, seen.to));
  });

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
    travels,
    groups: groups.filter((g) => list(g.members).includes(id)),
    steps: takesPart,
  };
}
