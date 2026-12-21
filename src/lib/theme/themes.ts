import { oklch, type Hex } from '../color';
import type { Theme, ToneFamily } from './types';

/**
 * The theme set: Playroom, Night Shift and Drafting. A theme is finished when
 * `checkTheme` (`./check.ts`) finds nothing wrong with it.
 *
 * How a theme derives a full family from one base colour. Sides get darker and
 * drift towards the theme's shadow hue, which keeps shading rich instead of
 * simply grey.
 */
export interface Recipe {
  left: number;
  right: number;
  rim: number;
  detail: number;
  shadowHue: number;
  hueShift: number;
  sideChroma: number;
  /** Edge lines: lightness change from the base colour, then the range it is held to. */
  line: number;
  lineRange: readonly [number, number];
  lineChroma: number;
}

const towards = (h: number, target: number, f: number) =>
  h + (((target - h + 540) % 360) - 180) * f;

export function family(l: number, c: number, h: number, accent: Hex, r: Recipe): ToneFamily {
  return {
    top: oklch(l, c, h),
    left: oklch(l + r.left, c * r.sideChroma, towards(h, r.shadowHue, r.hueShift * 0.5)),
    right: oklch(l + r.right, c * r.sideChroma, towards(h, r.shadowHue, r.hueShift)),
    rim: oklch(Math.min(0.985, l + r.rim), c * 0.5, h),
    detail: oklch(Math.max(0.14, l + r.detail), c * 0.8, towards(h, r.shadowHue, r.hueShift)),
    accent,
    line: oklch(
      Math.min(r.lineRange[1], Math.max(r.lineRange[0], l + r.line)),
      c * r.lineChroma,
      towards(h, r.shadowHue, r.hueShift * 0.5),
    ),
  };
}

const FONT =
  'ui-rounded, "SF Pro Rounded", "Nunito", "Avenir Next", "Segoe UI", system-ui, sans-serif';

// ---------------------------------------------------------------------------
// Playroom: bright painted-wood toy colours on a cool white floor.
// ---------------------------------------------------------------------------
export const playroomRecipe: Recipe = {
  left: -0.085,
  right: -0.19,
  rim: 0.09,
  detail: -0.36,
  shadowHue: 280,
  hueShift: 0.2,
  sideChroma: 1.08,
  line: -0.3,
  lineRange: [0.42, 0.56],
  lineChroma: 1.2,
};

export const playroom: Theme = {
  id: 'playroom',
  name: 'Playroom',
  mood: 'Bright painted-toy colours on a cool white floor. Friendly and energetic.',
  dark: false,
  background: oklch(0.955, 0.014, 255),
  floor: oklch(0.985, 0.006, 255),
  grid: oklch(0.905, 0.02, 258),
  shadow: oklch(0.42, 0.09, 275),
  shadowOpacity: 0.2,
  text: oklch(0.3, 0.05, 268),
  textMuted: oklch(0.52, 0.04, 265),
  connector: oklch(0.44, 0.08, 268),
  flow: { out: oklch(0.82, 0.15, 135), back: oklch(0.8, 0.15, 58) },
  tones: {
    compute: family(0.74, 0.125, 252, oklch(0.9, 0.2, 150), playroomRecipe),
    data: family(0.86, 0.15, 82, oklch(0.99, 0.02, 90), playroomRecipe),
    network: family(0.82, 0.15, 135, oklch(0.98, 0.05, 125), playroomRecipe),
    messaging: family(0.79, 0.115, 357, oklch(0.98, 0.03, 357), playroomRecipe),
    people: family(0.8, 0.12, 172, oklch(0.97, 0.05, 172), playroomRecipe),
    cloud: family(0.9, 0.045, 232, oklch(0.99, 0.01, 232), playroomRecipe),
    logic: family(0.74, 0.14, 312, oklch(0.97, 0.04, 312), playroomRecipe),
    security: family(0.56, 0.1, 268, oklch(0.9, 0.15, 90), playroomRecipe),
    neutral: family(0.9, 0.018, 262, oklch(0.6, 0.05, 262), playroomRecipe),
  },
  state: {
    highlight: oklch(0.52, 0.22, 272),
    failed: family(0.69, 0.19, 27, oklch(0.97, 0.04, 60), playroomRecipe),
    failedMark: oklch(0.56, 0.22, 27),
    failedInk: oklch(0.99, 0.01, 60),
    okMark: oklch(0.58, 0.17, 152),
    warnMark: oklch(0.82, 0.16, 88),
  },
  font: FONT,
  page: oklch(0.925, 0.018, 255),
  border: oklch(0.88, 0.022, 258),
};

// ---------------------------------------------------------------------------
// Night Shift: luminous elements on deep indigo.
// ---------------------------------------------------------------------------
export const nightRecipe: Recipe = {
  left: -0.15,
  right: -0.29,
  rim: 0.13,
  detail: -0.46,
  shadowHue: 288,
  hueShift: 0.3,
  sideChroma: 1.0,
  line: 0.05,
  lineRange: [0.78, 0.93],
  lineChroma: 1.0,
};

export const nightShift: Theme = {
  id: 'night-shift',
  name: 'Night Shift',
  mood: 'Luminous elements on deep indigo. Focused, cinematic, strong on video.',
  dark: true,
  background: oklch(0.2, 0.04, 278),
  floor: oklch(0.235, 0.045, 278),
  grid: oklch(0.31, 0.055, 278),
  shadow: oklch(0.1, 0.03, 280),
  shadowOpacity: 0.55,
  text: oklch(0.94, 0.02, 270),
  textMuted: oklch(0.72, 0.04, 272),
  connector: oklch(0.8, 0.07, 255),
  flow: { out: oklch(0.82, 0.12, 182), back: oklch(0.83, 0.14, 62) },
  tones: {
    compute: family(0.78, 0.13, 232, oklch(0.9, 0.2, 150), nightRecipe),
    data: family(0.84, 0.155, 80, oklch(0.98, 0.05, 95), nightRecipe),
    network: family(0.82, 0.12, 182, oklch(0.97, 0.05, 182), nightRecipe),
    messaging: family(0.84, 0.17, 132, oklch(0.97, 0.07, 125), nightRecipe),
    people: family(0.78, 0.15, 348, oklch(0.96, 0.05, 348), nightRecipe),
    cloud: family(0.93, 0.04, 225, oklch(0.99, 0.01, 225), nightRecipe),
    logic: family(0.76, 0.15, 295, oklch(0.96, 0.05, 295), nightRecipe),
    security: family(0.64, 0.17, 264, oklch(0.9, 0.15, 90), nightRecipe),
    neutral: family(0.68, 0.04, 275, oklch(0.93, 0.05, 262), nightRecipe),
  },
  state: {
    highlight: oklch(0.9, 0.13, 195),
    failed: family(0.68, 0.21, 30, oklch(0.97, 0.05, 80), nightRecipe),
    failedMark: oklch(0.7, 0.21, 30),
    failedInk: oklch(0.16, 0.04, 30),
    okMark: oklch(0.8, 0.19, 152),
    warnMark: oklch(0.87, 0.16, 92),
  },
  font: FONT,
  page: oklch(0.16, 0.035, 278),
  border: oklch(0.3, 0.05, 278),
};

// ---------------------------------------------------------------------------
// Drafting: one ink hue on warm paper, with a single amber accent.
// ---------------------------------------------------------------------------
export const draftingRecipe: Recipe = {
  left: -0.1,
  right: -0.21,
  rim: 0.085,
  detail: -0.3,
  shadowHue: 250,
  hueShift: 0,
  sideChroma: 1.0,
  line: -0.26,
  lineRange: [0.34, 0.5],
  lineChroma: 1.1,
};
const amber = oklch(0.82, 0.16, 72);

export const drafting: Theme = {
  id: 'drafting',
  name: 'Drafting',
  mood: 'One ink hue on warm paper with a single amber accent. Calm and technical.',
  dark: false,
  background: oklch(0.945, 0.01, 92),
  floor: oklch(0.972, 0.008, 92),
  grid: oklch(0.885, 0.014, 95),
  shadow: oklch(0.36, 0.03, 250),
  shadowOpacity: 0.2,
  text: oklch(0.29, 0.03, 252),
  textMuted: oklch(0.52, 0.025, 250),
  connector: oklch(0.38, 0.045, 252),
  flow: { out: oklch(0.7, 0.05, 250), back: amber },
  tones: {
    compute: family(0.64, 0.055, 250, amber, draftingRecipe),
    data: family(0.75, 0.045, 250, amber, draftingRecipe),
    network: family(0.7, 0.05, 250, amber, draftingRecipe),
    messaging: family(0.79, 0.04, 250, amber, draftingRecipe),
    people: family(0.56, 0.06, 252, amber, draftingRecipe),
    cloud: family(0.92, 0.014, 245, amber, draftingRecipe),
    logic: family(0.83, 0.03, 248, amber, draftingRecipe),
    security: family(0.47, 0.06, 252, amber, draftingRecipe),
    neutral: family(0.89, 0.012, 95, oklch(0.6, 0.03, 250), draftingRecipe),
  },
  state: {
    highlight: amber,
    failed: family(0.66, 0.17, 30, oklch(0.97, 0.03, 80), draftingRecipe),
    failedMark: oklch(0.55, 0.2, 30),
    failedInk: oklch(0.98, 0.01, 80),
    okMark: oklch(0.56, 0.1, 160),
    warnMark: amber,
  },
  font: FONT,
  page: oklch(0.915, 0.012, 92),
  border: oklch(0.87, 0.015, 95),
};

export const themes: Theme[] = [playroom, nightShift, drafting];
