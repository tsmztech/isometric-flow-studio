import { createContext, useContext, type ReactNode } from 'react';
import { mix, readable, type Hex } from '../color';
import { textWidth } from '../text';
import type { Theme } from '../theme/types';

/**
 * How text is set apart by what it belongs to. A name belongs to an element.
 * A note belongs to a line.
 *
 * The library's look is `DEFAULT_LABELS`: a tinted plate for a name, approved
 * 2026-11-30, and for a note plain fixed-width text lying on the floor beside
 * its line, approved 2026-12-06. A scene cannot choose another. The other
 * styles are kept so the review page can still show what was compared.
 *
 * plain: upright text with a halo, the look before 2026-11-30.
 * plate: the name on a rounded plate in the background colour.
 * keyed: the same plate, with a dot in the element's colour family.
 * tinted: the plate itself in the element's colour family.
 * ink: the plate in the text colour, with the name cut out of it.
 */
export type NameStyle = 'plain' | 'plate' | 'keyed' | 'tinted' | 'ink';

/**
 * plain: text beside the line, in the line's colour.
 * tag: the same text in a small square-cornered frame in the line's colour.
 * floor: text with no frame, lying on the floor beside its line and running
 *   along it, the way the line and its arrowhead lie there.
 * inline: the same floor text, written on the line itself.
 *
 * `floor` is the library's look. `tag` was the look from 2026-11-30 until
 * 2026-12-06; it and `inline` are kept for the review page's comparisons.
 */
export type NoteStyle = 'plain' | 'tag' | 'floor' | 'inline';

/**
 * The typeface a line's note is written in. `name` is the one names use.
 * `mono` and `serif` set a note apart from a name by its letters. Both are
 * fonts a system already has: the library bundles none.
 */
export type NoteFace = 'name' | 'mono' | 'serif';

export interface LabelLook {
  names: NameStyle;
  notes: NoteStyle;
  /** Left unset, notes are written in the typeface of names. */
  noteFace?: NoteFace;
  /** How large notes are, against their usual size. Left unset, 1. */
  noteScale?: number;
}

/** How each note typeface is asked for. `family` unset means the theme's own font. */
export const NOTE_FACES: Record<
  NoteFace,
  { family?: string; weight: number; italic: boolean; spacing: number }
> = {
  name: { weight: 600, italic: false, spacing: 0 },
  mono: {
    family: 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
    weight: 600,
    italic: false,
    spacing: 0,
  },
  serif: {
    family: 'Georgia, "Iowan Old Style", "Times New Roman", serif',
    weight: 600,
    italic: true,
    spacing: 0.02,
  },
};

/**
 * Estimated width of a note in a typeface, in the units of `font`. Every
 * letter of a fixed-width font is as wide as the next, so that estimate is
 * close; the others are on the generous side, like `textWidth`.
 */
export function noteWidth(text: string, font: number, face: NoteFace = 'name'): number {
  if (face === 'mono') return text.length * font * 0.615;
  return textWidth(text, font, NOTE_FACES[face].spacing * font);
}

/** Whether a note style lies on the floor. */
export const onFloor = (style: NoteStyle) => style === 'floor' || style === 'inline';

/** The library's look: every diagram is drawn this way unless it is handed another. */
export const DEFAULT_LABELS: LabelLook = { names: 'tinted', notes: 'floor', noteFace: 'mono' };

/**
 * The look in a video, which is watched from further away than a page is
 * read: the same, with the text beside lines a quarter larger.
 */
export const VIDEO_LABELS: LabelLook = { ...DEFAULT_LABELS, noteScale: 1.25 };

/** The look from 2026-11-30 until 2026-12-06, for the review page's comparison. */
export const TAG_LABELS: LabelLook = { names: 'tinted', notes: 'tag' };

/** The look before 2026-11-30, for the review page's comparison. */
export const PLAIN_LABELS: LabelLook = { names: 'plain', notes: 'plain' };

/** Room between a name and the edge of its plate, in label font sizes. */
const NAME_PAD = { x: 0.7, y: 0.42 };
/** Width of the colour dot of a keyed plate, and the gap after it, in label font sizes. */
const KEY_DOT = 0.62;
const KEY_GAP = 0.42;
/** Room between a note and the edge of its tag, in note font sizes. */
const NOTE_PAD = { x: 0.5, y: 0.32 };

export interface PlatePad {
  x: number;
  y: number;
  /** Extra room at the left of the plate, for the colour dot. */
  lead: number;
  /** Diameter of the colour dot, or 0. */
  dot: number;
}

const NONE: PlatePad = { x: 0, y: 0, lead: 0, dot: 0 };

/** The room a name's plate adds around its text, for a label font of `font`. */
export function namePad(style: NameStyle, font: number): PlatePad {
  if (style === 'plain') return NONE;
  const keyed = style === 'keyed';
  return {
    x: NAME_PAD.x * font,
    y: NAME_PAD.y * font,
    lead: keyed ? (KEY_DOT + KEY_GAP) * font : 0,
    dot: keyed ? KEY_DOT * font : 0,
  };
}

/** The room a note's tag adds around its text, for a note font of `font`. */
export function notePad(style: NoteStyle, font: number): { x: number; y: number } {
  return style === 'tag' ? { x: NOTE_PAD.x * font, y: NOTE_PAD.y * font } : { x: 0, y: 0 };
}

/**
 * What a tinted name plate is painted with, for an element drawn in the given
 * colour family. Every colour is a theme token or a mix of two. The theme
 * check measures the same paint: see `theme/check.ts`.
 */
export function tintedPlate(theme: Theme, family: { top: Hex; line: Hex }) {
  const fill = mix(theme.background, family.top, theme.dark ? 0.3 : 0.42);
  const ink = readable(fill, theme.text, theme.background);
  return { fill, edge: family.line, ink, soft: mix(ink, fill, 0.15) };
}

const LabelLookContext = createContext<LabelLook>(DEFAULT_LABELS);

export function LabelLookProvider({ look, children }: { look: LabelLook; children: ReactNode }) {
  return <LabelLookContext.Provider value={look}>{children}</LabelLookContext.Provider>;
}

export const useLabelLook = () => useContext(LabelLookContext);
