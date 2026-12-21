import { contrast, difference, type Hex } from '../color';
import { tintedPlate } from '../render/labels';
import type { Theme, ToneName } from './types';

/** One measurement of a theme against the least it has to reach. */
export interface ThemeCheck {
  id: string;
  /** What is measured, in plain words. */
  what: string;
  /** Where in the theme the weakest case is. */
  worst: string;
  value: number;
  /** The least the value may be. */
  least: number;
  pass: boolean;
}

/** Text has to reach this contrast with what is behind it. */
const TEXT = 4.5;
/** Lines and marks that carry meaning have to reach this contrast with the floor. */
const GRAPHIC = 3;
/** No face of a solid may be closer to the floor than this, or the solid melts into it. */
const FACE = 5;
/** The step from one face to the next, which is what makes a solid read as a solid. */
const SHADING = 6;
/** How far every colour family has to stay from the failure colour. */
const FAILURE = 12;

const FACES = ['top', 'left', 'right'] as const;

/**
 * Measures a theme against the rules every theme has to meet, so that an
 * element drawn from tokens alone stays legible in it. It checks legibility,
 * not taste: a theme that passes can still be ugly.
 *
 * It does not ask that colour families differ from each other, because a
 * theme may use one hue by design; `closestFamilies` reports that separately.
 */
export function checkTheme(theme: Theme): ThemeCheck[] {
  const tones = Object.keys(theme.tones) as ToneName[];
  const weakest = <T>(items: T[], measure: (item: T) => number, name: (item: T) => string) => {
    let best = items[0];
    for (const item of items) if (measure(item) < measure(best)) best = item;
    return { value: measure(best), worst: name(best) };
  };
  const row = (
    id: string,
    what: string,
    least: number,
    found: { value: number; worst: string },
  ): ThemeCheck => ({
    id,
    what,
    least,
    worst: found.worst,
    value: Math.round(found.value * 10) / 10,
    pass: found.value >= least,
  });
  const one = (value: number, worst: string) => ({ value, worst });
  const faces = tones.flatMap((tone) => FACES.map((face) => ({ tone, face })));
  // A name is written on a plate tinted with its element's colour family, and
  // the plate turns to the failure colour with its element.
  const plates = [
    ...tones.map((tone) => ({
      name: tone as string,
      paint: tintedPlate(theme, theme.tones[tone]),
    })),
    { name: 'failed', paint: tintedPlate(theme, theme.state.failed) },
  ];
  const marks: [string, Hex][] = [
    ['failure mark', theme.state.failedMark],
    ['tick', theme.state.okMark],
  ];

  return [
    // Text in a diagram lies on the floor, which has no edge; around a diagram
    // it lies on the background. It has to be readable on both.
    row(
      'label',
      'Label text on the floor and the background',
      TEXT,
      weakest(
        ['floor', 'background'] as const,
        (under) => contrast(theme.text, theme[under]),
        (under) => `text on the ${under}`,
      ),
    ),
    row(
      'quiet-text',
      'Sub-labels and legend text on the floor and the background',
      TEXT,
      weakest(
        ['floor', 'background'] as const,
        (under) => contrast(theme.textMuted, theme[under]),
        (under) => `textMuted on the ${under}`,
      ),
    ),
    row(
      'plate',
      'A name on its plate',
      TEXT,
      weakest(
        plates,
        (p) => contrast(p.paint.ink, p.paint.fill),
        (p) => `name on the ${p.name} plate`,
      ),
    ),
    row(
      'plate-quiet',
      'A sub-label on its plate',
      TEXT,
      weakest(
        plates,
        (p) => contrast(p.paint.soft, p.paint.fill),
        (p) => `sub-label on the ${p.name} plate`,
      ),
    ),
    row(
      'plate-edge',
      'The edge of a name plate on the floor',
      GRAPHIC,
      weakest(
        plates,
        (p) => contrast(p.paint.edge, theme.floor),
        (p) => `edge of the ${p.name} plate`,
      ),
    ),
    row(
      'line',
      'Connector lines on the floor',
      GRAPHIC,
      one(contrast(theme.connector, theme.floor), 'connector'),
    ),
    row(
      'edge',
      'Edge lines of hollow elements on the floor',
      GRAPHIC,
      weakest(
        tones,
        (t) => contrast(theme.tones[t].line, theme.floor),
        (t) => `${t} line`,
      ),
    ),
    row(
      'mark',
      'Failure mark and tick on the floor',
      GRAPHIC,
      weakest(
        marks,
        (m) => contrast(m[1], theme.floor),
        (m) => m[0],
      ),
    ),
    row(
      'mark-ink',
      'The cross inside the failure mark',
      GRAPHIC,
      one(contrast(theme.state.failedInk, theme.state.failedMark), 'failedInk'),
    ),
    row(
      'face',
      'Every face of a solid stands apart from the floor',
      FACE,
      weakest(
        faces,
        (f) => difference(theme.tones[f.tone][f.face], theme.floor),
        (f) => `${f.tone} ${f.face}`,
      ),
    ),
    row(
      'shading',
      'Top, left and right faces differ from each other',
      SHADING,
      weakest(
        tones,
        (t) =>
          Math.min(
            difference(theme.tones[t].top, theme.tones[t].left),
            difference(theme.tones[t].left, theme.tones[t].right),
          ),
        (t) => t,
      ),
    ),
    row(
      'failure',
      'No colour family looks like the failure colour',
      FAILURE,
      weakest(
        tones,
        (t) => difference(theme.tones[t].top, theme.state.failed.top),
        (t) => t,
      ),
    ),
    row(
      'travel',
      'The two colours of what travels in a line differ from each other, the floor and failure',
      FAILURE,
      weakest(
        [
          ['out and back', theme.flow.out, theme.flow.back],
          ['out and floor', theme.flow.out, theme.floor],
          ['back and floor', theme.flow.back, theme.floor],
          ['out and failure', theme.flow.out, theme.state.failed.top],
          ['back and failure', theme.flow.back, theme.state.failed.top],
        ] as [string, Hex, Hex][],
        (pair) => difference(pair[1], pair[2]),
        (pair) => pair[0],
      ),
    ),
  ];
}

/** The pairs of colour families that look most alike in a theme, closest first. */
export function closestFamilies(
  theme: Theme,
  count = 3,
): { pair: [ToneName, ToneName]; value: number }[] {
  const tones = Object.keys(theme.tones) as ToneName[];
  const pairs: { pair: [ToneName, ToneName]; value: number }[] = [];
  tones.forEach((a, i) =>
    tones.slice(i + 1).forEach((b) =>
      pairs.push({
        pair: [a, b],
        value: Math.round(difference(theme.tones[a].top, theme.tones[b].top) * 10) / 10,
      }),
    ),
  );
  return pairs.sort((p, q) => p.value - q.value).slice(0, count);
}
