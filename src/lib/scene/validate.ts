import type { ToneName } from '../theme/types';
import { isKind } from './kinds';
import { applyMoves, isTile, type Tile } from './moves';
import { CARGOES, isCargo, sendings } from './sending';
import type {
  Scene,
  SceneBeat,
  SceneElement,
  SceneGroup,
  SceneLink,
  SceneNote,
  SceneStep,
  Sending,
} from './types';

const LINES = ['solid', 'dashed', 'dotted', 'heavy', 'broken'];
const TONES = Object.keys({
  compute: true,
  data: true,
  network: true,
  messaging: true,
  people: true,
  cloud: true,
  logic: true,
  security: true,
  neutral: true,
} satisfies Record<ToneName, true>);
const STATES = ['normal', 'highlighted', 'dimmed', 'failed'];
const BADGES = ['tick', 'cross', 'warning', 'lock'];

/** The most a step's name may be, so that ten of them fit side by side. */
const NAME_WORDS = 2;
const NAME_LETTERS = 14;

/**
 * Every field each part of a scene may have. A scene can come from a file
 * that nothing has type-checked, where a misspelt field would otherwise be
 * ignored without a word. Each list is checked against the scene types, so a
 * field added there has to be added here.
 */
const SCENE_FIELDS: Record<keyof Scene, true> = {
  title: true,
  subtitle: true,
  intro: true,
  showTitle: true,
  elements: true,
  links: true,
  groups: true,
  notes: true,
  legend: true,
  steps: true,
};
const ELEMENT_FIELDS: Record<keyof SceneElement, true> = {
  id: true,
  kind: true,
  at: true,
  label: true,
  labelBelow: true,
  sublabel: true,
  description: true,
  glyph: true,
  size: true,
  tone: true,
  step: true,
  badge: true,
  state: true,
  renderStyle: true,
  hidden: true,
};
const LINK_FIELDS: Record<keyof SceneLink, true> = {
  id: true,
  from: true,
  to: true,
  line: true,
  arrow: true,
  ends: true,
  label: true,
  step: true,
  hidden: true,
};
const GROUP_FIELDS: Record<keyof SceneGroup, true> = {
  id: true,
  kind: true,
  along: true,
  title: true,
  members: true,
  tone: true,
  hidden: true,
};
const SENDING_FIELDS: Record<keyof Sending, true> = {
  along: true,
  what: true,
  back: true,
  label: true,
};
const NOTE_FIELDS: Record<keyof SceneNote, true> = { on: true, text: true };
const STEP_FIELDS: Record<keyof SceneStep, true> = {
  name: true,
  title: true,
  text: true,
  keyPoint: true,
  beats: true,
  hold: true,
};

const list = (v: string | string[]) => (Array.isArray(v) ? v : [v]);

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** An id, or a list of ids. */
const isIds = (v: unknown): v is string | string[] =>
  typeof v === 'string' || (Array.isArray(v) && v.every((id) => typeof id === 'string'));

type Part = 'element' | 'link' | 'group';

/** What each effect may name. */
const EFFECTS: Record<Exclude<keyof SceneBeat, 'move' | 'send'>, Part[]> = {
  show: ['element', 'link', 'group'],
  hide: ['element', 'link', 'group'],
  highlight: ['element'],
  focus: ['element', 'link'],
  pulse: ['element'],
  fail: ['element'],
  restore: ['element'],
  camera: ['element', 'group'],
};

const A: Record<Part, string> = { element: 'an element', link: 'a link', group: 'a group' };
const oneOf = (parts: Part[]) => {
  const names = parts.map((p) => A[p]);
  return names.length === 1
    ? names[0]
    : `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`;
};

/**
 * What is wrong with a scene, in plain sentences. An empty list means it can
 * be drawn as written. A scene with problems is still drawn where it can be:
 * the parts that make no sense are left out.
 *
 * The scene may have been read from a file, so nothing about its shape is
 * taken on trust.
 */
export function validateScene(scene: Scene): string[] {
  const problems: string[] = [];
  if (!isRecord(scene)) return ['The scene is not an object.'];
  if (!Array.isArray(scene.elements)) return ['The scene has no list of elements.'];

  /** Fields the part should not have, and fields that should be text and are not. */
  const fields = (name: string, part: object, known: Record<string, true>, texts: string[]) => {
    for (const field of Object.keys(part)) {
      if (!Object.hasOwn(known, field)) problems.push(`${name} has the unknown field "${field}".`);
    }
    for (const field of texts) {
      const value = (part as Record<string, unknown>)[field];
      if (value !== undefined && typeof value !== 'string') {
        problems.push(`${name} has a "${field}" that is not text.`);
      }
    }
  };
  /** A list the scene may leave out. Anything else in its place is reported once. */
  const listOf = (field: 'links' | 'groups' | 'notes' | 'steps'): unknown[] => {
    const value: unknown = scene[field];
    if (value === undefined) return [];
    if (Array.isArray(value)) return value;
    problems.push(`The scene's "${field}" is not a list.`);
    return [];
  };

  fields('The scene', scene, SCENE_FIELDS, ['title', 'subtitle', 'intro']);

  const ids = new Set<string>();
  const tiles = new Map<string, string>();
  // Where each element stands as the steps go by, to catch a move onto a taken tile.
  let stands = new Map<string, Tile>();

  (scene.elements as unknown[]).forEach((e, i) => {
    if (!isRecord(e) || typeof e.id !== 'string' || e.id === '') {
      problems.push(`Element ${i + 1} has no id.`);
      return;
    }
    const name = `Element "${e.id}"`;
    fields(name, e, ELEMENT_FIELDS, ['label', 'sublabel', 'description', 'glyph']);
    if (ids.has(e.id)) problems.push(`${name} appears twice. Ids must be unique.`);
    ids.add(e.id);
    if (typeof e.kind !== 'string') problems.push(`${name} has no kind.`);
    else if (!isKind(e.kind)) problems.push(`${name} has the unknown kind "${e.kind}".`);
    if (e.size !== undefined && !['small', 'standard', 'large'].includes(e.size as string)) {
      problems.push(`${name} has the unknown size "${String(e.size)}".`);
    }
    if (e.tone !== undefined && !TONES.includes(e.tone as string)) {
      problems.push(`${name} has the unknown tone "${String(e.tone)}".`);
    }
    if (e.state !== undefined && !STATES.includes(e.state as string)) {
      problems.push(`${name} has the unknown state "${String(e.state)}".`);
    }
    if (e.renderStyle !== undefined && !['solid', 'hollow'].includes(e.renderStyle as string)) {
      problems.push(`${name} has the unknown render style "${String(e.renderStyle)}".`);
    }
    if (
      e.badge !== undefined &&
      typeof e.badge !== 'number' &&
      !BADGES.includes(e.badge as string)
    ) {
      problems.push(`${name} has the unknown badge "${String(e.badge)}".`);
    }
    if (typeof e.description === 'string' && /[\r\n]/.test(e.description)) {
      problems.push(`${name} has a description of more than one line.`);
    }
    if (!isTile(e.at)) {
      problems.push(`${name} has no tile to stand on. "at" needs two numbers, such as [3, 0].`);
      return;
    }
    if (!Number.isInteger(e.at[0]) || !Number.isInteger(e.at[1])) {
      problems.push(`${name} is not on a whole tile: ${e.at[0]}, ${e.at[1]}.`);
    }
    const tile = `${e.at[0]},${e.at[1]}`;
    const taken = tiles.get(tile);
    if (taken !== undefined) {
      problems.push(`${name} stands on the same tile as "${taken}" (${e.at[0]}, ${e.at[1]}).`);
    } else {
      tiles.set(tile, e.id);
    }
    if (!stands.has(e.id)) stands.set(e.id, [e.at[0], e.at[1]]);
  });

  // Steps refer to links and groups by id, so those share the elements' names.
  const parts = new Map<string, Part>([...ids].map((id) => [id, 'element']));
  const named = (id: unknown, part: Part, name: string) => {
    if (id === undefined) return;
    if (typeof id !== 'string') problems.push(`${name} has an id that is not text.`);
    else if (parts.has(id)) problems.push(`${name} has the id "${id}", which is already taken.`);
    else parts.set(id, part);
  };

  listOf('links').forEach((link, i) => {
    const name = `Link ${i + 1}`;
    if (!isRecord(link)) {
      problems.push(`${name} is not an object.`);
      return;
    }
    fields(name, link, LINK_FIELDS, ['label']);
    named(link.id, 'link', name);
    if (link.line !== undefined && !LINES.includes(link.line as string)) {
      problems.push(`${name} has the unknown line style "${String(link.line)}".`);
    }
    if (link.ends !== undefined && !['arrow', 'two-way', 'plain'].includes(link.ends as string)) {
      problems.push(`${name} has the unknown ends "${String(link.ends)}".`);
    }
    if (!isIds(link.from) || !isIds(link.to)) {
      problems.push(`${name} needs a "from" and a "to", each an element id or a list of them.`);
      return;
    }
    const from = list(link.from);
    const to = list(link.to);
    if (from.length === 0 || to.length === 0) problems.push(`${name} has an empty end.`);
    if (from.length > 1 && to.length > 1) {
      problems.push(`${name} has several elements at both ends. Only one end may be a list.`);
    }
    for (const id of [...from, ...to]) {
      if (!ids.has(id)) problems.push(`${name} refers to "${id}", which is not an element.`);
    }
    for (const id of from) {
      if (to.includes(id)) problems.push(`${name} joins "${id}" to itself.`);
    }
  });

  listOf('groups').forEach((group, i) => {
    if (!isRecord(group)) {
      problems.push(`Group ${i + 1} is not an object.`);
      return;
    }
    const name =
      typeof group.title === 'string' && group.title ? `Group "${group.title}"` : `Group ${i + 1}`;
    fields(name, group, GROUP_FIELDS, ['title']);
    named(group.id, 'group', name);
    if (
      group.kind !== undefined &&
      !['zone', 'boundary', 'platform', 'lane'].includes(group.kind as string)
    ) {
      problems.push(`${name} has the unknown kind "${String(group.kind)}".`);
    }
    if (group.along !== undefined && group.along !== 'x' && group.along !== 'y') {
      problems.push(`${name} runs along "${String(group.along)}". It needs x or y.`);
    }
    if (group.tone !== undefined && !TONES.includes(group.tone as string)) {
      problems.push(`${name} has the unknown tone "${String(group.tone)}".`);
    }
    if (!Array.isArray(group.members)) {
      problems.push(`${name} has no list of members.`);
      return;
    }
    if (group.members.length === 0) problems.push(`${name} has no members.`);
    for (const id of group.members) {
      if (!ids.has(id)) problems.push(`${name} refers to "${id}", which is not an element.`);
    }
  });

  listOf('notes').forEach((note, i) => {
    const name = `Note ${i + 1}`;
    if (!isRecord(note)) {
      problems.push(`${name} is not an object.`);
      return;
    }
    fields(name, note, NOTE_FIELDS, ['text']);
    if (typeof note.on !== 'string' || !ids.has(note.on)) {
      problems.push(`${name} points to "${String(note.on)}", which is not an element.`);
    }
  });

  listOf('steps').forEach((step, i) => {
    if (!isRecord(step)) {
      problems.push(`Step ${i + 1} is not an object.`);
      return;
    }
    const name =
      typeof step.title === 'string' && step.title
        ? `Step ${i + 1} ("${step.title}")`
        : `Step ${i + 1}`;
    fields(name, step, STEP_FIELDS, ['name', 'title', 'text', 'keyPoint']);
    if (typeof step.name === 'string') {
      const words = step.name.trim().split(/\s+/).filter(Boolean).length;
      if (words === 0) {
        problems.push(`${name} has an empty name.`);
      } else if (words > NAME_WORDS || step.name.trim().length > NAME_LETTERS) {
        problems.push(
          `${name} has the name "${step.name}", which is too long for a list of steps. It needs one word, two at most, and no more than ${NAME_LETTERS} letters.`,
        );
      }
    }
    if (step.hold !== undefined && (typeof step.hold !== 'number' || !(step.hold >= 0))) {
      problems.push(`${name} has a hold that is not a number of seconds.`);
    }
    if (!Array.isArray(step.beats)) {
      problems.push(`${name} has no list of beats.`);
      return;
    }
    for (const beat of step.beats as unknown[]) {
      if (!isRecord(beat)) {
        problems.push(`${name} has a beat that is not an object.`);
        continue;
      }
      for (const [effect, value] of Object.entries(beat)) {
        if (effect === 'move') {
          if (!isRecord(value)) {
            problems.push(`${name} has a "move" that does not say which element goes where.`);
            continue;
          }
          const result = applyMoves(stands, value);
          for (const r of result.refused) {
            if (r.why === 'not an element') {
              problems.push(`${name} moves "${r.id}", which is not an element.`);
            } else if (r.why === 'not a whole tile') {
              problems.push(`${name} moves "${r.id}" to a place that is not a whole tile.`);
            } else {
              problems.push(
                `${name} moves "${r.id}" onto the tile of "${r.by}" (${r.to?.[0]}, ${r.to?.[1]}).`,
              );
            }
          }
          stands = result.stands;
          continue;
        }
        if (effect === 'send') {
          const items: unknown[] = Array.isArray(value) ? value : [value];
          const odd = items.filter(
            (item) => typeof item !== 'string' && !sendings(item as SceneBeat['send']).length,
          );
          if (odd.length > 0) {
            problems.push(
              `${name} has a "send" that is neither a link id nor { along, what, back, label }.`,
            );
          }
          for (const sending of sendings(value as SceneBeat['send'])) {
            fields(`${name}, in a "send",`, sending, SENDING_FIELDS, ['label']);
            if (sending.what !== undefined && !isCargo(sending.what)) {
              problems.push(
                `${name} sends "${String(sending.what)}", which cannot travel. It needs one of: ${CARGOES.join(', ')}.`,
              );
            }
            for (const id of list(sending.along)) {
              const part = parts.get(id);
              if (part === undefined) {
                problems.push(`${name} refers to "${id}", which is not in the scene.`);
              } else if (part !== 'link') {
                problems.push(
                  `${name} uses "send" on "${id}", which is ${A[part]}. It needs a link.`,
                );
              }
            }
          }
          continue;
        }
        if (!Object.hasOwn(EFFECTS, effect)) {
          problems.push(`${name} has the unknown effect "${effect}".`);
          continue;
        }
        if (!isIds(value)) {
          problems.push(`${name} has a "${effect}" that is neither an id nor a list of ids.`);
          continue;
        }
        const allowed = EFFECTS[effect as keyof typeof EFFECTS];
        for (const id of list(value)) {
          if (effect === 'camera' && id === 'all') continue;
          const part = parts.get(id);
          if (part === undefined) {
            problems.push(`${name} refers to "${id}", which is not in the scene.`);
          } else if (!allowed.includes(part)) {
            problems.push(
              `${name} uses "${effect}" on "${id}", which is ${A[part]}. It needs ${oneOf(allowed)}.`,
            );
          }
        }
      }
    }
  });

  return problems;
}
