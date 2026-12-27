/**
 * The check of a scene: everything that can be said about it without looking
 * at it. What is wrong with the scene, what the layout could not keep apart,
 * and how well the tiles it chose serve the picture.
 *
 * The command `ifs check` prints this report, and the review page shows
 * it. Both get it from here, so they cannot disagree.
 */

import {
  animateScene,
  validateScene,
  type Gap,
  type Scene,
  type SceneAnimation,
} from '../lib';
import {
  detours,
  fitRoom,
  LEAST_FLOOR,
  LEAST_TILE,
  measurePlacement,
  MOST_BENDS,
  straight,
  winds,
  type Crossing,
  type LineMeasure,
  type Room,
  type RoomFit,
} from '../lib/scene/placement';
import { sentWithoutWords } from '../lib/scene/words';
import { frameLayout } from '../video/ProjectFrame';
import { FORMATS } from '../video/narrations';

/** The size the project's page draws a diagram at. The check lays it out the same way. */
export const CHECK_UNIT = 32;

/** The room a diagram gets in each size of video. */
export const ROOMS: Room[] = FORMATS.map((f) => ({
  id: f.id,
  name: f.name,
  ...frameLayout(f.width, f.height).room,
}));

export interface CheckReport {
  /** False when the data is not a scene that can be laid out at all. */
  drawable: boolean;
  counts: { elements: number; links: number; groups: number; steps: number };
  /** What is wrong with the scene itself. These have to be put right. */
  problems: string[];
  /** Text or badges that cover one another. */
  collisions: string[];
  /** Text that lies over an element other than its own. */
  covered: string[];
  /** Rows of empty tiles the layout added because the scene was crowded. */
  added: Gap[];
  lines: LineMeasure[];
  crossings: Crossing[];
  /** The picture's width over its height. */
  shape: number;
  /** How many tiles the floor is across, and the share of the picture it covers. */
  floor: { x: number; y: number };
  floorShare: number;
  fits: RoomFit[];
  /** Everything about the placement and the words beside lines that is worth a look, in plain sentences. */
  look: string[];
  /** Nothing wrong, nothing covered, nothing to look at. */
  clean: boolean;
  /** The timeline the report was worked out from, for drawing the steps. */
  animation?: SceneAnimation;
}

const drawable = (data: unknown): data is Scene =>
  typeof data === 'object' &&
  data !== null &&
  !Array.isArray(data) &&
  Array.isArray((data as Scene).elements);

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** A line's name: its id when it has one, and the elements it joins. */
export const lineName = (line: { id?: string; from: string; to: string }) =>
  `${line.id ? `"${line.id}", ` : ''}${line.from} to ${line.to}`;

/** Checks a scene. The data may be anything: what a file held. */
export function checkScene(data: unknown): CheckReport {
  const empty: CheckReport = {
    drawable: false,
    counts: { elements: 0, links: 0, groups: 0, steps: 0 },
    problems: [],
    collisions: [],
    covered: [],
    added: [],
    lines: [],
    crossings: [],
    shape: 1,
    floor: { x: 0, y: 0 },
    floorShare: 0,
    fits: [],
    look: [],
    clean: false,
  };
  const problems = validateScene(data as Scene);
  if (!drawable(data)) {
    return { ...empty, problems: problems.length ? problems : ['The file does not hold a scene.'] };
  }
  const scene = data;
  const counts = {
    elements: scene.elements.length,
    links: scene.links?.length ?? 0,
    groups: scene.groups?.length ?? 0,
    steps: scene.steps?.length ?? 0,
  };

  let animation: SceneAnimation;
  try {
    animation = animateScene(scene, { unit: CHECK_UNIT });
  } catch (error) {
    return {
      ...empty,
      counts,
      problems: [
        ...problems,
        `The scene could not be laid out: ${error instanceof Error ? error.message : String(error)}`,
      ],
    };
  }

  // A scene whose steps move elements has one layout for each arrangement.
  // What is said of a later one says which.
  const said = <T>(found: T[], k: number, text: (item: T) => string) =>
    found.map((item) => (k === 0 ? text(item) : `After move ${k}: ${text(item)}`));
  const unique = (all: string[]) => [...new Set(all)];

  const first = animation.layouts[0];
  const measures = animation.layouts.map(measurePlacement);
  const collisions = unique(animation.layouts.flatMap((l, k) => said(l.collisions, k, (t) => t)));
  const covered = unique(animation.layouts.flatMap((l, k) => said(l.covered, k, (t) => t)));
  for (const layout of animation.layouts) {
    for (const p of layout.problems) if (!problems.includes(p)) problems.push(p);
  }

  const idOf = (link: number) => {
    const line = measures[0].lines.find((l) => l.link === link);
    const id = scene.links?.[link]?.id;
    return id ? `"${id}"` : line ? `${line.from} to ${line.to}` : `link ${link + 1}`;
  };
  const look = unique([
    ...measures.flatMap((m, k) =>
      said(
        m.crossings,
        k,
        (c) =>
          `The lines ${idOf(c.links[0])} and ${idOf(c.links[1])} cross${c.times > 1 ? ` ${c.times} times` : ''}.`,
      ),
    ),
    ...measures.flatMap((m, k) =>
      said(
        m.lines.filter(winds),
        k,
        (l) => `The line ${lineName(l)} has ${l.bends} bends. More than ${MOST_BENDS} winds.`,
      ),
    ),
    ...measures.flatMap((m, k) =>
      said(
        m.lines.filter(detours),
        k,
        (l) =>
          `The line ${lineName(l)} runs ${l.length.toFixed(1)} tiles to cover ${l.direct.toFixed(0)}: it goes a long way round.`,
      ),
    ),
  ]);
  const bent = measures[0].lines.filter((l) => !straight(l));
  if (bent.length * 2 > measures[0].lines.length) {
    look.push(
      `Only ${measures[0].lines.length - bent.length} of ${count(measures[0].lines.length, 'line')} run straight. Elements that are joined should stand in one row.`,
    );
  }
  if (first.added.length > 0) {
    look.push(
      `The layout added ${count(first.added.length, 'row')} of empty tiles (${first.added
        .map((g) => `after ${g.axis} = ${g.after}`)
        .join(', ')}) because the elements stand too close. Give them more room in the scene.`,
    );
  }
  for (const { step, links } of sentWithoutWords(scene)) {
    look.push(
      `Step ${step + 1} sends something along ${links.map((id) => `"${id}"`).join(', ')} without words. Give each sending a "label" that says what travels.`,
    );
  }
  const { floor, floorShare } = measures[0];
  if (floorShare < LEAST_FLOOR) {
    look.push(
      `The floor is ${Math.round(floor.x)} tiles by ${Math.round(floor.y)} and covers ${Math.round(floorShare * 100)}% of the picture: a strip across a frame that is mostly empty. Fold the row.`,
    );
  }
  const fits = ROOMS.map((room) => fitRoom(animation.view, room));
  for (const fit of fits) {
    // An isometric picture is wide, so it never fills a tall room. What
    // matters is how large its parts come out there.
    if (fit.unit * 2 < LEAST_TILE) {
      look.push(
        `In the ${fit.room.name} video a tile is ${Math.round(fit.unit * 2)} px wide, under ${LEAST_TILE}: everything is drawn small. The picture is ${measures[0].shape.toFixed(1)} wide for 1 high.`,
      );
    }
  }

  return {
    drawable: true,
    counts,
    problems,
    collisions,
    covered,
    added: first.added,
    lines: measures[0].lines,
    crossings: measures[0].crossings,
    shape: measures[0].shape,
    floor,
    floorShare,
    fits,
    look,
    clean: problems.length + collisions.length + covered.length + look.length === 0,
    animation,
  };
}

/** The report as lines of plain text, for a terminal. */
export function reportText(name: string, report: CheckReport): string[] {
  const out: string[] = [name];
  const section = (title: string, lines: string[], none: string) => {
    out.push('', lines.length ? `${title} (${lines.length})` : `${title}: ${none}`);
    for (const line of lines) out.push(`  - ${line}`);
  };
  const { counts } = report;
  if (report.drawable) {
    out.push(
      `${count(counts.elements, 'element')}, ${count(counts.links, 'line')}, ${count(counts.groups, 'group')}, ${count(counts.steps, 'step')}`,
    );
  }
  section('Wrong in the scene', report.problems, 'nothing');
  if (!report.drawable) return out;
  section('Text over text', report.collisions, 'none');
  section('Text over another element', report.covered, 'none');

  out.push('', `Lines (${report.lines.length})`);
  const names = report.lines.map(lineName);
  const wide = Math.max(0, ...names.map((n) => n.length));
  report.lines.forEach((line, k) => {
    const marks = [winds(line) ? 'winds' : '', detours(line) ? 'long way round' : '']
      .filter(Boolean)
      .join(', ');
    out.push(
      `  ${names[k].padEnd(wide)}  ${count(line.bends, 'bend').padStart(7)}  ${line.length.toFixed(1).padStart(5)} tiles for ${line.direct.toFixed(0)}${marks ? `  <- ${marks}` : ''}`,
    );
  });

  out.push(
    '',
    `Shape: ${report.shape.toFixed(2)} wide for 1 high. The floor is ${Math.round(report.floor.x)} tiles by ${Math.round(report.floor.y)} and covers ${Math.round(report.floorShare * 100)}% of the picture.`,
  );
  for (const fit of report.fits) {
    out.push(
      `  ${fit.room.name.padEnd(11)} a tile ${String(Math.round(fit.unit * 2)).padStart(3)} px wide`,
    );
  }

  section('Worth a look', report.look, 'nothing');
  out.push(
    '',
    report.clean
      ? 'The report is clean. The pictures still have to be looked at.'
      : 'The report is not clean.',
  );
  return out;
}
