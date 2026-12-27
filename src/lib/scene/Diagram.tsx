import { useMemo } from 'react';
import { Callout, Heading, Legend, legendBlock } from '../elements/Annotations';
import { Branch } from '../elements/Branch';
import { Connector, type CarryLook, type LineMotion } from '../elements/Connector';
import type { ElementMotion } from '../elements/ElementFrame';
import { CometTail, LineMarker } from '../elements/LineMarker';
import type { LabelSpot } from '../elements/shape';
import { Boundary, Lane, Platform, Zone } from '../elements/Zone';
import { along, centreline, lengthOf, type P } from '../geometry/route';
import { clamp01, inOut, lerp } from '../motion/curves';
import { pathFrom } from '../projection';
import { LabelLookProvider, useLabelLook, type LabelLook } from '../render/labels';
import type { RenderStyle } from '../render/style';
import { Stage, type StageItemProps, type View } from '../Stage';
import { useTheme } from '../theme/context';
import type { Theme } from '../theme/types';
import { animateScene, pathsOf, type SceneAnimation } from './animate';
import { drawOrder } from './depth';
import { KINDS } from './kinds';
import {
  BEND,
  FLOOR_MARGIN,
  floorOf,
  type LaidGroup,
  type LaidLink,
  type LayoutTrace,
  type SceneLayout,
  VIEW_EDGE,
} from './layout';
import type { Scene, SceneElement } from './types';

export interface DiagramProps {
  scene: Scene;
  /** Pixels per half tile width: the size of everything in the diagram. */
  unit: number;
  /**
   * Seconds into the scene's steps. The picture is a pure function of the
   * scene and this number: the diagram runs no clock of its own. Left unset,
   * the scene is drawn as it stands before its first step.
   */
  time?: number;
  theme?: Theme;
  renderStyle?: RenderStyle;
  /**
   * How names and line notes are drawn: see `render/labels.tsx`. Left unset,
   * the surrounding setting is used, which is the library's look. A layout or
   * timeline handed in must have been worked out with the same look.
   */
  labels?: LabelLook;
  /** Draw the floor and its grid. */
  floor?: boolean;
  /** Set to true to fill the box the diagram is put in: see `Stage`. */
  fill?: boolean;
  /** Set to false to leave labels where they usually go, whatever they cover. */
  avoid?: boolean;
  /** Set to false to keep elements on the tiles the scene gives them, however crowded. */
  spread?: boolean;
  /** Outline what the layout takes into account: text, badges and element outlines. */
  trace?: boolean;
  /** A layout worked out earlier with `layoutScene`, to save working it out again. */
  layout?: SceneLayout;
  /** A timeline worked out earlier with `animateScene`, to save working it out again. */
  animation?: SceneAnimation;
  /**
   * The area of screen in view, when a viewer has moved or zoomed the picture
   * by hand. It replaces the view the timeline gives at this time.
   */
  camera?: View;
  /**
   * The area the key keeps its corner of, when that is not all of `camera`: a
   * frame that lets the floor run on under its own panels draws more than the
   * area the diagram is fitted to.
   */
  keyIn?: View;
  /**
   * How a line shows what travels along it: see `CarryLook`. Left unset, the
   * library's look, a tail behind the packet. The others are for comparison.
   */
  carry?: CarryLook;
  /** The id of the element a viewer has picked: it gets a ring on the floor. */
  picked?: string;
  /**
   * Given, every element that is fully there can be picked, by pointer or
   * from the keyboard, and this is called with its id.
   */
  onPick?: (id: string) => void;
  /**
   * Given, only these lines have their text written, by position in the
   * scene's `links`: see `toldLines`. Every line keeps the room for its text.
   */
  told?: ReadonlySet<number>;
}

/** The layout's working, drawn over the diagram. */
function Trace({ trace, layer }: { trace: LayoutTrace } & Pick<StageItemProps, 'layer'>) {
  const theme = useTheme();
  if (layer !== 'label' && layer !== 'all') return null;
  return (
    <g fill="none" strokeWidth={0.02}>
      {trace.bodies.map((shape, k) => (
        <path key={k} d={pathFrom(shape)} stroke={theme.connector} strokeDasharray="0.08 0.06" />
      ))}
      {trace.marks.map((m, k) => (
        <rect
          key={k}
          x={m.box.x0}
          y={m.box.y0}
          width={m.box.x1 - m.box.x0}
          height={m.box.y1 - m.box.y0}
          stroke={theme.state.failedMark}
        />
      ))}
    </g>
  );
}

/** What a viewer can pick: one element, as the area of screen it and its text take up. */
interface Target {
  id: string;
  /** What a screen reader calls it. */
  name: string;
  body: { x: number; y: number }[];
  boxes: LayoutTrace['marks'][number]['box'][];
}

/**
 * An unseen shape over each element and its text, drawn over everything else,
 * nearest last, so that the one in front is the one picked.
 */
function Targets({
  targets,
  picked,
  onPick,
  layer,
}: {
  targets: Target[];
  picked?: string;
  onPick: (id: string) => void;
} & Pick<StageItemProps, 'layer'>) {
  if (layer !== 'label' && layer !== 'all') return null;
  return (
    <g fill="none" pointerEvents="all">
      {targets.map(({ id, name, body, boxes }) => (
        <g
          key={id}
          data-pick={id}
          role="button"
          tabIndex={0}
          aria-label={name}
          aria-pressed={id === picked}
          style={{ cursor: 'pointer' }}
          onClick={() => onPick(id)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            e.stopPropagation();
            onPick(id);
          }}
        >
          <path d={pathFrom(body)} />
          {boxes.map((box, k) => (
            <rect key={k} x={box.x0} y={box.y0} width={box.x1 - box.x0} height={box.y1 - box.y0} />
          ))}
        </g>
      ))}
    </g>
  );
}

/** How far from each end of its line a packet grows and shrinks, in grid units. */
const PACKET_EASE = 0.32;

/** One laid link, drawn. */
function line(
  laid: LaidLink,
  key: string,
  motion: LineMotion,
  text: string | undefined = laid.link.label,
) {
  const { link, route, note } = laid;
  const shared = {
    line: link.line,
    arrow: link.arrow,
    ends: link.ends,
    hops: laid.hops,
    bend: BEND,
    label: note ? text : undefined,
    step: note ? link.step : undefined,
    labelSide: note?.side,
    noteAt: note?.at,
    noteRoom: note?.room,
    ...motion,
  };
  return route.kind === 'line' ? (
    <Connector key={key} points={route.points} {...shared} />
  ) : (
    <Branch key={key} trunk={route.trunk} branches={route.branches} flow={route.flow} {...shared} />
  );
}

/** Where a label is written part of the way through a move, and how solid it is. */
function between(
  a: LabelSpot | undefined,
  b: LabelSpot | undefined,
  amount: number,
): { spot: LabelSpot | undefined; opacity: number } {
  if (amount <= 0 || !a || !b) return { spot: amount < 0.5 ? a : b, opacity: 1 };
  if (a.anchor === b.anchor && a.lines.join('\n') === b.lines.join('\n')) {
    return { spot: { ...a, x: lerp(a.x, b.x, amount), y: lerp(a.y, b.y, amount) }, opacity: 1 };
  }
  // A label that is written differently afterwards fades out and comes back.
  return { spot: amount < 0.5 ? a : b, opacity: Math.abs(1 - 2 * amount) };
}

/**
 * A complete diagram drawn from a scene. The scene says what is in it and
 * what changes; this works out the rest, and draws the scene as it is at
 * the given time.
 */
export function Diagram({
  scene,
  unit,
  time = 0,
  theme,
  renderStyle,
  floor = true,
  fill = false,
  avoid = true,
  spread = true,
  trace = false,
  layout: given,
  animation,
  camera,
  keyIn,
  picked,
  onPick,
  told,
  labels: ownLabels,
  carry = 'comet',
}: DiagramProps) {
  const surrounding = useLabelLook();
  const labels = ownLabels ?? surrounding;
  const film = useMemo(
    () =>
      animation ??
      // A layout handed in is used as it is, for a scene that does not move.
      (given && !scene.steps?.length
        ? stillScene(given)
        : animateScene(scene, { unit, avoid, spread, labels })),
    [animation, given, scene, unit, avoid, spread, labels],
  );
  const moment = film.at(time);
  const { from, to, amount } = moment.arrangement;
  const here = film.layouts[from];
  const there = film.layouts[to];

  // The scene's own elements: a layout may hold moved copies of them.
  const own = new Map<string, SceneElement>();
  for (const e of scene.elements) if (!own.has(e.id)) own.set(e.id, e);
  const after = new Map(there.elements.map((l) => [l.element.id, l]));

  // --- Lines -------------------------------------------------------------------
  const linksOf = (layout: SceneLayout) => {
    const byLink = new Map<number, LaidLink[]>();
    for (const laid of layout.links) {
      byLink.set(laid.route.index, [...(byLink.get(laid.route.index) ?? []), laid]);
    }
    return byLink;
  };
  const linesHere = linksOf(here);
  const linesThere = amount > 0 ? linksOf(there) : linesHere;
  const lines = [...new Set([...linesHere.keys(), ...linesThere.keys()])]
    .sort((a, b) => a - b)
    .flatMap((index) => {
      const m = moment.links[index] ?? { presence: 1, appearing: true, dim: 0, turned: 0 };
      if (m.presence <= 0) return [];
      const carried = { carrying: m.carrying, carryLook: carry };
      // Text that comes and goes with what travels, or the line's own label.
      const text = told && !told.has(index) ? '' : m.words ? (m.words.text ?? '') : undefined;
      const labelOpacity = m.words?.opacity ?? 1;
      const motion: LineMotion = m.appearing
        ? { drawn: inOut(m.presence), dim: m.dim, turned: m.turned, labelOpacity, ...carried }
        : { opacity: m.presence, dim: m.dim, turned: m.turned, labelOpacity, ...carried };
      const a = linesHere.get(index) ?? [];
      const b = linesThere.get(index) ?? [];
      const shape = (list: LaidLink[]) =>
        JSON.stringify(list.map((l) => [l.route, l.note, l.hops]));
      if (amount <= 0 || shape(a) === shape(b)) {
        return a.map((laid, k) => line(laid, `link${index}.${k}`, motion, text));
      }
      // A line that runs differently after a move fades out, and the new one fades in.
      const fade = (motion.opacity ?? 1) * (m.appearing ? clamp01(m.presence * 2) : 1);
      const going = fade * (1 - inOut(amount / 0.45));
      const coming = fade * inOut((amount - 0.55) / 0.45);
      return [
        ...a.map((laid, k) =>
          line(
            laid,
            `link${index}.${k}`,
            { dim: m.dim, opacity: going, turned: m.turned, labelOpacity },
            text,
          ),
        ),
        ...b.map((laid, k) =>
          line(
            laid,
            `link${index}.${k}b`,
            { dim: m.dim, opacity: coming, turned: m.turned, labelOpacity },
            text,
          ),
        ),
      ];
    });

  // --- Packets -----------------------------------------------------------------
  // Whatever travels runs inside its line, as a flat tile coloured by the way
  // it goes: it lies on the floor, so it takes no place in the draw order.
  const markers: {
    at: P;
    dir: P;
    presence: number;
    key: string;
    back: boolean;
    hops?: readonly P[];
    /** For its tail: the path it runs along and where it is on it. */
    tail: {
      path: readonly P[];
      at: number;
      inward: boolean;
      progress: number;
      line: LaidLink['link']['line'];
      gapAt?: number;
    };
  }[] = [];
  moment.packets.forEach((packet, n) => {
    const routes = film.layouts[packet.arrangement].links.filter(
      (l) => l.route.index === packet.link,
    );
    const paths = routes.flatMap(({ route, hops, link }) =>
      pathsOf(route).map((path) => {
        const whole = centreline(path, BEND);
        // Paths run out from a link's single end. Lines that join flow the other way.
        const branching = route.kind === 'tree';
        return {
          whole,
          hops,
          // Only the shared line of a branching line carries a broken line's gap.
          line: branching && link.line === 'broken' ? ('solid' as const) : link.line,
          gapAt: branching ? undefined : lengthOf(whole) / 2,
          total: lengthOf(whole),
          // Whatever travels back runs against the line.
          inward: (route.kind === 'tree' && route.flow === 'join') !== packet.back,
        };
      }),
    );
    const longest = Math.max(0, ...paths.map((p) => p.total));
    const gone = inOut(packet.progress) * longest;
    paths.forEach((path, k) => {
      // Packets on a branching line keep together while they share line.
      const d = path.inward ? longest - gone : gone;
      if (d > path.total || d < 0) return;
      const left = path.inward ? d : path.total - d;
      const done = path.inward ? path.total - d : d;
      const presence = Math.min(clamp01(done / PACKET_EASE), clamp01(left / PACKET_EASE));
      if (presence <= 0) return;
      const { at: spot, dir } = along(path.whole, d);
      const twin = markers.some(
        (p) => Math.abs(p.at[0] - spot[0]) < 1e-4 && Math.abs(p.at[1] - spot[1]) < 1e-4,
      );
      if (twin) return;
      markers.push({
        at: spot,
        dir,
        presence,
        key: `marker${n}.${k}`,
        back: packet.back,
        hops: path.hops,
        tail: {
          path: path.whole,
          at: d,
          inward: path.inward,
          progress: packet.progress,
          line: path.line,
          gapAt: path.gapAt,
        },
      });
    });
  });

  // --- Elements ------------------------------------------------------------------
  const standing = here.elements.map((laid) => {
    const next = after.get(laid.element.id) ?? laid;
    const at: [number, number] =
      amount > 0
        ? [lerp(laid.at[0], next.at[0], amount), lerp(laid.at[1], next.at[1], amount)]
        : laid.at;
    return { laid, next, at, element: own.get(laid.element.id) ?? laid.element };
  });
  // Draw order comes from where things stand. It is worked out again while
  // anything is on the move.
  const depths =
    amount > 0
      ? drawOrder(standing.map((s) => floorOf(s.element, s.at)))
      : standing.map((s) => s.laid.depth);

  // What can be picked: whatever stands still and is fully there.
  const targets: Target[] = !onPick
    ? []
    : standing
        .map((s, k) => ({ s, k }))
        .filter(({ s }) => amount <= 0 && (moment.elements.get(s.element.id)?.presence ?? 1) >= 1)
        .sort((a, b) => depths[a.k] - depths[b.k])
        .map(({ s, k }) => ({
          id: s.element.id,
          name: [s.element.label ?? s.element.id, s.element.kind.replace(/-/g, ' ')].join(', '),
          body: here.trace.bodies[k] ?? [],
          boxes: here.trace.marks.filter((m) => m.owner === s.element.id).map((m) => m.box),
        }));

  // --- Groups ------------------------------------------------------------------
  const groupAt = (laid: LaidGroup, k: number): LaidGroup => {
    const next = there.groups[k];
    if (amount <= 0 || !next || next.group !== laid.group || laid.area) return laid;
    const span = (a: [number, number], b: [number, number]): [number, number] => [
      lerp(a[0], b[0], amount),
      lerp(a[1], b[1], amount),
    ];
    return {
      group: laid.group,
      tiles: { x: span(laid.tiles.x, next.tiles.x), y: span(laid.tiles.y, next.tiles.y) },
      pad: lerp(laid.pad, next.pad, amount),
      titleAt: amount < 0.5 ? laid.titleAt : next.titleAt,
    };
  };

  const zoomed =
    Math.abs(moment.camera.minX - film.view.minX) + Math.abs(moment.camera.maxX - film.view.maxX) >
    1e-9;

  // The key belongs to the view, not to the floor: it keeps the lower left
  // corner and its size on screen whatever the camera shows, so that a view
  // that has closed in on a few parts never cuts it off. Seen whole, it is
  // where the layout put it.
  const seen = camera ?? (zoomed ? moment.camera : undefined);
  const pinned = (() => {
    if (!here.legend) return undefined;
    const within = keyIn ?? seen ?? film.view;
    const s = (within.maxX - within.minX) / (film.view.maxX - film.view.minX);
    const { h } = legendBlock(here.legend.entries, unit);
    const dx = within.minX + s * (VIEW_EDGE - here.legend.x);
    const dy = within.maxY - s * (VIEW_EDGE + here.legend.y + h);
    return `translate(${dx} ${dy}) scale(${s})`;
  })();

  return (
    <LabelLookProvider look={labels}>
      <Stage
        tiles={film.tiles}
        margin={FLOOR_MARGIN}
        view={film.view}
        camera={seen}
        unit={unit}
        theme={theme}
        renderStyle={renderStyle}
        floor={floor}
        fill={fill}
      >
        {here.groups
          .map((laid, k) => ({ ...groupAt(laid, k), k }))
          // Lanes lie under everything; a group that holds another is drawn before it.
          .sort((p, q) => Number(Boolean(q.area)) - Number(Boolean(p.area)) || q.pad - p.pad)
          .map(({ group, tiles, pad, titleAt, area, along: axis, k }) => {
            const opacity = moment.groups[(scene.groups ?? []).indexOf(group)] ?? 1;
            if (area && axis) {
              return (
                <Lane
                  key={`group${k}`}
                  area={area}
                  along={axis}
                  title={group.title}
                  tone={group.tone}
                  opacity={opacity}
                />
              );
            }
            const Area =
              group.kind === 'boundary' ? Boundary : group.kind === 'platform' ? Platform : Zone;
            return (
              <Area
                key={`group${k}`}
                tiles={tiles}
                pad={pad}
                title={group.title}
                titleAt={titleAt}
                tone={group.tone}
                opacity={opacity}
              />
            );
          })}
        {lines}
        {carry === 'comet' &&
          markers.map((m) => (
            <CometTail
              key={`${m.key}tail`}
              {...m.tail}
              way={m.back ? 'back' : 'out'}
              presence={m.presence}
              hops={m.hops}
            />
          ))}
        {markers.map((m) => (
          <LineMarker
            key={m.key}
            at={m.at}
            dir={m.dir}
            way={m.back ? 'back' : 'out'}
            presence={m.presence}
            hops={m.hops}
          />
        ))}
        {standing.map(({ laid, next, at, element }, k) => {
          const Kind = KINDS[element.kind];
          const m = moment.elements.get(element.id);
          const label = between(laid.labelAt, next.labelAt, amount);
          const still = !m || (m.presence >= 1 && m.pulse === undefined && m.shake === undefined);
          const motion: ElementMotion | undefined =
            still && label.opacity >= 1
              ? undefined
              : {
                  presence: m?.presence,
                  pulse: m?.pulse,
                  shake: m?.shake,
                  label: label.opacity,
                };
          return (
            <Kind
              key={element.id}
              at={at}
              depth={depths[k]}
              label={element.label}
              sublabel={element.sublabel}
              glyph={element.glyph}
              size={element.size}
              labelAt={label.spot}
              tone={element.tone}
              step={element.step}
              badge={element.badge}
              state={m ? m.state : element.state}
              renderStyle={element.renderStyle}
              motion={motion}
              picked={picked === element.id}
            />
          );
        })}
        {here.notes.map((laid, k) => {
          const on = standing.find((s) => s.element.id === laid.note.on);
          if (!on || !laid.spot) return null;
          const presence = moment.elements.get(laid.note.on)?.presence ?? 1;
          return (
            <Callout
              key={`note${k}`}
              at={on.at}
              text={laid.note.text}
              spot={laid.spot}
              tip={laid.tip}
              opacity={clamp01((presence - 0.55) / 0.45)}
            />
          );
        })}
        {here.heading && scene.title && (
          <Heading
            key="heading"
            x={here.heading.x}
            y={here.heading.y}
            title={scene.title}
            subtitle={scene.subtitle}
          />
        )}
        {here.legend && <Legend key="legend" {...here.legend} transform={pinned} />}
        {trace && <Trace trace={here.trace} />}
        {onPick && <Targets key="targets" targets={targets} picked={picked} onPick={onPick} />}
      </Stage>
    </LabelLookProvider>
  );
}

/** A timeline on which nothing happens, around a layout that is already worked out. */
function stillScene(layout: SceneLayout): SceneAnimation {
  return {
    duration: 0,
    steps: [],
    layouts: [layout],
    tiles: layout.tiles,
    view: layout.view,
    at: () => ({
      step: -1,
      arrangement: { from: 0, to: 0, amount: 0 },
      elements: new Map(),
      links: [],
      groups: [],
      packets: [],
      camera: layout.view,
    }),
  };
}
