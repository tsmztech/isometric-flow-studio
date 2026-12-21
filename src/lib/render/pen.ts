import { mix, type Hex } from '../color';
import { useStage } from '../Stage';
import { DIM_STRENGTH, PaintContext, usePaint, useTheme } from '../theme/context';
import type { ToneFamily, ToneName } from '../theme/types';
import { useContext } from 'react';
import { useRenderStyle, type RenderStyle } from './style';

/** How much of a face's own colour survives in the hollow style. */
const HOLLOW_TINT = 0.16;
/** Edge thickness in grid units, and the thinnest it may get in pixels. */
const LINE = 0.03;
const MIN_LINE_PX = 1.15;

/** Presentation attributes that can be spread onto any SVG shape. */
export interface Stroke {
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  strokeOpacity?: number;
  strokeLinejoin?: 'round';
  strokeLinecap?: 'round';
}

export interface Pen {
  style: RenderStyle;
  /** The colour family, with the element's state already applied. */
  fam: ToneFamily;
  /** The fill for a face whose solid colour would be `colour`. */
  face: (colour: Hex) => string;
  /** Edge thickness, in grid units. */
  width: number;
  /** Attributes for an unfilled edge line. */
  edge: Stroke;
}

/**
 * Everything a primitive needs to draw itself in the current render style.
 * Primitives ask the pen how to paint; they never branch on the theme.
 */
export function usePen(tone: ToneName): Pen {
  const style = useRenderStyle();
  const fam = usePaint(tone);
  const theme = useTheme();
  const state = useContext(PaintContext);
  const { unit } = useStage();

  const width = Math.max(LINE, MIN_LINE_PX / unit);
  const edge: Stroke = {
    fill: 'none',
    stroke: fam.line,
    strokeWidth: width,
    strokeLinejoin: 'round',
    strokeLinecap: 'round',
  };
  const tint = HOLLOW_TINT * (1 - state.dim * DIM_STRENGTH * 0.5);

  return {
    style,
    fam,
    face: (colour) => (style === 'solid' ? colour : mix(theme.floor, colour, tint)),
    width,
    edge,
  };
}

/** Paint for the flat details elements put on their faces. */
export interface Marks {
  /** Slots, grooves and other sunken shapes. */
  recess: Stroke;
  /** Indicator lights and glyphs. */
  light: Stroke;
  /** A second, quieter light. */
  glint: Stroke;
  /** An inset panel on a top face. */
  panel: Stroke;
  /** A line drawn on a surface: a ring, a ruled line, a quiet glyph. */
  line: Stroke;
  /** A heavier line, for glyphs that must still read when the element is small. */
  bold: Stroke;
  /** Small filled shapes that belong to a line glyph: arrowheads, junction dots. */
  ink: Stroke;
  /** A line drawn in the air instead of on a face, so it must stand out against the floor. */
  signal: Stroke;
}

export function useMarks(tone: ToneName): Marks {
  const pen = usePen(tone);
  const { fam, style, width } = pen;
  if (style === 'solid') {
    const ink: Stroke = {
      fill: 'none',
      stroke: fam.detail,
      strokeLinejoin: 'round',
      strokeLinecap: 'round',
    };
    return {
      recess: { fill: fam.detail },
      light: { fill: fam.accent },
      glint: { fill: fam.rim },
      panel: { fill: mix(fam.top, fam.left, 0.45) },
      line: { ...ink, strokeWidth: 0.032 },
      bold: { ...ink, strokeWidth: 0.058 },
      ink: { fill: fam.detail },
      signal: { ...ink, stroke: fam.line, strokeWidth: 0.05 },
    };
  }
  const thin = { ...pen.edge, strokeWidth: width * 0.8 };
  return {
    recess: { ...thin, fill: pen.face(fam.line) },
    light: { fill: fam.line },
    glint: thin,
    panel: { ...thin, strokeOpacity: 0.55 },
    line: thin,
    bold: { ...pen.edge, strokeWidth: width * 1.15 },
    ink: { fill: fam.line },
    signal: { ...pen.edge, strokeWidth: width * 1.15 },
  };
}
