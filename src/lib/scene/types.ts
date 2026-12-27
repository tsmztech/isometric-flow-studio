/**
 * The scene specification: a diagram as plain data.
 *
 * A scene says what is in the diagram and how the parts relate, and, in its
 * steps, what changes and in what order. It does not say where lines run,
 * where text goes, what is drawn in front of what or how long anything takes:
 * the scene layer works those out. A scene holds no functions and no
 * components, so it can be stored as JSON, and written by a person or by a
 * program.
 */

import type { BadgeKind } from '../elements/Badge';
import type { GlyphKind } from '../elements/Glyph';
import type { LineEnds, LineStyle } from '../elements/routeParts';
import type { ElementSize } from '../elements/shape';
import type { RenderStyle } from '../render/style';
import type { ElementState } from '../theme/context';
import type { ToneName } from '../theme/types';
import type { ElementKind } from './kinds';

export interface SceneElement {
  /** A name unique in the scene. Links and groups refer to the element by it. */
  id: string;
  /** Which element to draw: a catalogue id, such as `database`. */
  kind: ElementKind;
  /** The tile it stands on: whole numbers, x towards the lower right, y towards the lower left. */
  at: [number, number];
  label?: string;
  /**
   * Keeps the label below the element. Left unset, the layout may write it
   * beside the element or over its head when the place below is taken.
   */
  labelBelow?: boolean;
  /** A second, quieter line under the label: a technology, a size or a role. */
  sublabel?: string;
  /**
   * What the element is and does, in one line of plain words. It is not drawn
   * in the diagram: a viewer reads it when they pick the element.
   */
  description?: string;
  /**
   * A small symbol on the element's face, marking a variant: `star` for the
   * primary one, `eye` for read-only, `pen` for the one that takes writes,
   * `bolt` for fast. Any other text of one or two characters is written as it is.
   */
  glyph?: GlyphKind;
  /** Small, standard or large, to show importance or capacity. Left unset, standard. */
  size?: ElementSize;
  /** Colour family, when the element's own default is not wanted. */
  tone?: ToneName;
  /** A step number at the element's foot. */
  step?: number | string;
  /** A mark above the element: tick, cross, warning or lock, or a number shown as a count. */
  badge?: BadgeKind | number;
  state?: ElementState;
  /** Draws this one element in another render style than the rest. */
  renderStyle?: RenderStyle;
  /** Not there until a step shows it. */
  hidden?: boolean;
}

export interface SceneLink {
  /** A name unique in the scene. Only needed when a step refers to the link. */
  id?: string;
  /**
   * Where the line starts and ends, as element ids. A list on one side makes
   * one line that splits to several targets, or several that join into one.
   */
  from: string | string[];
  to: string | string[];
  /**
   * Solid for a direct call; dashed for a message sent without waiting for an
   * answer; dotted for an optional, planned or fallback path; heavy for a
   * high-volume flow; broken for a failed or blocked path.
   */
  line?: LineStyle;
  /** Set to false for a line with no arrowhead. Its start dot stays. */
  arrow?: boolean;
  /**
   * What is drawn at the ends. `two-way` puts an arrowhead at each end;
   * `plain` draws neither arrowhead nor dot, for two things that are related
   * with no direction. Left unset, a dot at the start and an arrowhead at the end.
   */
  ends?: LineEnds;
  /**
   * A short text beside the line, saying what flows along it. On a line that
   * steps send things along, it is there only while the line is active, and a
   * sending's own `label` takes its place. On any other line it is always there.
   */
  label?: string;
  /** A step number beside the line. */
  step?: number | string;
  /**
   * Not there until a step shows it. A link is also not drawn while any
   * element it joins is not there, so it rarely needs this.
   */
  hidden?: boolean;
}

export interface SceneGroup {
  /** A name unique in the scene. Only needed when a step refers to the group. */
  id?: string;
  /**
   * A zone is a tinted area of floor; a boundary is a dashed outline; a
   * platform is a low raised slab that makes its members read as one unit; a
   * lane is a band right across the floor. Defaults to zone. A group whose
   * members all belong to another is drawn inside it.
   */
  kind?: 'zone' | 'boundary' | 'platform' | 'lane';
  /** The axis a lane runs along. Left unset, the one its members are spread along. */
  along?: 'x' | 'y';
  title?: string;
  /** Ids of the elements it holds. The area is fitted around their tiles. */
  members: string[];
  tone?: ToneName;
  /**
   * Not there until a step shows it. A group is also not drawn while none of
   * its members is there.
   */
  hidden?: boolean;
}

/** A short note with a pointer to an element. */
export interface SceneNote {
  /** The id of the element it points to. It is there while the element is. */
  on: string;
  text: string;
}

/**
 * What a legend lists. Left unset, a part is worked out from the scene: the
 * colour families its elements use, and its line styles when there is more
 * than one. Given, only what is listed is shown, in the order written, with
 * the text written.
 */
export interface SceneLegend {
  tones?: Partial<Record<ToneName, string>>;
  lines?: Partial<Record<LineStyle, string>>;
}

/** One id, or several. */
export type Ids = string | string[];

/**
 * What can travel along a line: a packet (a request or a piece of data), a
 * reply (the answer on its way back), an event (a signal for everyone
 * listening), a token (a credential carried with a request) or an error (a
 * request that was rejected or lost). All of them are drawn alike, as a flat
 * tile inside the line, coloured by the way it goes.
 */
export type Cargo = 'packet' | 'reply' | 'event' | 'token' | 'error';

/** Something sent along one or more links, when it is not a plain packet. */
export interface Sending {
  /** The links it travels along. */
  along: Ids;
  /** What travels. Left unset, a packet. */
  what?: Cargo;
  /**
   * Set to true to travel from the link's end to its start. A reply does so
   * by itself; set it to false for a reply that should run forwards.
   */
  back?: boolean;
  /**
   * One to three words saying what travels, written beside the line from the
   * moment it sets off until the step ends or something else travels along the
   * same line. Left unset, the link's `label`.
   */
  label?: string;
}

/**
 * One beat of a step: everything named in it happens at the same moment.
 * Effects that describe the system (show, hide, fail, restore, move, camera)
 * last until a later beat changes them. Effects that only direct the eye
 * (highlight, focus) last until the step ends. Pulse and send are over when
 * they have played.
 */
export interface SceneBeat {
  /** Elements, links or groups that appear. */
  show?: Ids;
  /** Elements, links or groups that disappear. */
  hide?: Ids;
  /** Elements that are highlighted for the rest of the step. */
  highlight?: Ids;
  /**
   * Elements and links that stay lit while everything else is dimmed, for the
   * rest of the step. Whatever else the step names stays lit too.
   */
  focus?: Ids;
  /** Elements that hop once, to draw the eye. */
  pulse?: Ids;
  /** Elements that fail, and stay failed until restored. */
  fail?: Ids;
  /** Failed elements that work again. */
  restore?: Ids;
  /**
   * Links something travels along. A link id, or a list of them, sends a
   * packet from the link's start to its end. To send something else, or to
   * send it the other way, give `{ along, what, back, label }`, or a
   * list of those.
   */
  send?: Ids | Sending | Sending[];
  /** Elements that move to another tile, by id. Their lines follow. */
  move?: Record<string, [number, number]>;
  /**
   * What the view closes in on: elements or groups. `'all'` shows the whole
   * diagram again.
   */
  camera?: Ids;
}

export interface SceneStep {
  /**
   * One word, two at most, that names the step in a list of all the steps:
   * `Buy`, `Outage`, `Still open`. Left unset, a viewer shows the number alone.
   */
  name?: string;
  /** A few words saying what the step shows. */
  title?: string;
  /**
   * The explanation a viewer reads while the step plays: a few sentences in
   * plain words. A blank line starts a new paragraph. It changes nothing in
   * the picture.
   */
  text?: string;
  /**
   * The one thing to remember from the step, in a sentence. A viewer sets it
   * apart from the explanation. Most steps need none.
   */
  keyPoint?: string;
  /** Beats play one after another, in the order written. */
  beats: SceneBeat[];
  /** Seconds the finished picture rests before the next step. Left unset, the usual pause. */
  hold?: number;
}

export interface Scene {
  title?: string;
  /** A quieter line under the title. */
  subtitle?: string;
  /**
   * What the scene is about, read before its first step: a few sentences in
   * plain words. A blank line starts a new paragraph.
   */
  intro?: string;
  /** Set to true to write the title, and the subtitle, in the diagram itself. */
  showTitle?: boolean;
  elements: SceneElement[];
  links?: SceneLink[];
  groups?: SceneGroup[];
  /** Callouts: short notes that point to an element. */
  notes?: SceneNote[];
  /** A key to the colours and line styles in use. `true` works it out from the scene. */
  legend?: boolean | SceneLegend;
  /** What changes, in order. A scene without steps is a still diagram. */
  steps?: SceneStep[];
}
