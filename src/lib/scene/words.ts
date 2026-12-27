/**
 * What is written beside a line as things travel along it.
 *
 * A line's text belongs to what travels: it is there while the line is active,
 * from the moment something sets off until the step ends or something else
 * travels along the same line. Each sending may bring its own words, so a
 * request and its answer can say different things. One without words of its
 * own shows the link's `label`.
 *
 * A line nothing ever travels along keeps its label all the time.
 */

import { isCargo, sendings } from './sending';
import type { Scene, SceneBeat, SceneLink, Sending } from './types';

const ids = (v: unknown): string[] =>
  typeof v === 'string' ? [v] : Array.isArray(v) ? v.filter((id) => typeof id === 'string') : [];

/** Words that go with something sent along a line, and which way it goes. */
export interface LineWords {
  text: string;
  /** True when they go with something that runs from the line's end to its start. */
  back: boolean;
}

/** Whether something sent runs from its line's end to its start. A reply does so by itself. */
export const runsBack = (s: Sending): boolean =>
  typeof s.back === 'boolean' ? s.back : (isCargo(s.what) ? s.what : 'packet') === 'reply';

/** The words shown while something is sent along a link: its own, or else the link's label. */
export const wordsFor = (s: Sending, link: SceneLink): string | undefined =>
  (typeof s.label === 'string' ? s.label : link.label) || undefined;

/**
 * The words that come and go beside each line, by position in the scene's
 * `links`: each text once for each way, in the order the steps send them. A
 * line nothing is sent along has no entry.
 */
export function travellingWords(scene: Scene): Map<number, LineWords[]> {
  const found = new Map<number, LineWords[]>();
  const links = Array.isArray(scene.links) ? scene.links : [];
  const at = new Map<string, number>();
  links.forEach((l, k) => {
    if (typeof l?.id === 'string' && !at.has(l.id)) at.set(l.id, k);
  });
  for (const step of Array.isArray(scene.steps) ? scene.steps : []) {
    for (const beat of (Array.isArray(step?.beats) ? step.beats : []) as (SceneBeat | null)[]) {
      for (const s of sendings(beat?.send)) {
        for (const id of ids(s.along)) {
          const k = at.get(id);
          if (k === undefined) continue;
          const words = found.get(k) ?? [];
          found.set(k, words);
          const text = wordsFor(s, links[k]);
          const back = runsBack(s);
          if (text && !words.some((w) => w.text === text && w.back === back)) {
            words.push({ text, back });
          }
        }
      }
    }
  }
  return found;
}

/**
 * Every text a line has to have room for, by position in the scene's `links`.
 * A line keeps one place for all of them, so that nothing else in the diagram
 * moves when its text changes.
 */
export function textsBeside(scene: Scene): string[][] {
  const travelling = travellingWords(scene);
  return (Array.isArray(scene.links) ? scene.links : []).map((link, k) => {
    const words = travelling.get(k);
    if (!words) return link.label ? [link.label] : [];
    return [...new Set(words.map((w) => w.text))];
  });
}

/**
 * Where something is sent with nothing said about what it is: for each step,
 * by position, the ids of the links it sends along without words.
 */
export function sentWithoutWords(scene: Scene): { step: number; links: string[] }[] {
  const links = new Map<string, SceneLink>();
  for (const l of Array.isArray(scene.links) ? scene.links : []) {
    if (typeof l?.id === 'string' && !links.has(l.id)) links.set(l.id, l);
  }
  return (Array.isArray(scene.steps) ? scene.steps : []).flatMap((step, k) => {
    const silent = new Set<string>();
    for (const beat of (Array.isArray(step?.beats) ? step.beats : []) as (SceneBeat | null)[]) {
      for (const s of sendings(beat?.send)) {
        for (const id of ids(s.along)) {
          const link = links.get(id);
          if (link && !wordsFor(s, link)?.trim()) silent.add(id);
        }
      }
    }
    return silent.size > 0 ? [{ step: k, links: [...silent] }] : [];
  });
}
