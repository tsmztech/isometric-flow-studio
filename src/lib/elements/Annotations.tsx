import type { Hex } from '../color';
import { labelFont } from './shape';
import { noteFont, type LineStyle } from './routeParts';
import { project, translate, type GridPoint, type Pt } from '../projection';
import { useRenderStyle } from '../render/style';
import { useStage, type StageItemProps } from '../Stage';
import { textWidth, wrapLabel } from '../text';
import { useTheme } from '../theme/context';
import type { ToneName } from '../theme/types';

// --- Callout -------------------------------------------------------------------

const CALLOUT_PAD_X = 0.16;
const CALLOUT_PAD_Y = 0.11;
const CALLOUT_LEADING = 1.25;

/** A callout's text broken into lines, and the plate it needs, in screen units. */
export function calloutPlate(text: string, unit: number) {
  const font = noteFont(unit);
  const lines = wrapLabel(text, 20);
  const w = Math.max(...lines.map((l) => textWidth(l, font))) + 2 * CALLOUT_PAD_X;
  const h = font * (1 + (lines.length - 1) * CALLOUT_LEADING) + 2 * CALLOUT_PAD_Y;
  return { font, lines, w, h };
}

export interface CalloutProps extends Pick<StageItemProps, 'layer'> {
  /** The tile of the element it points to. */
  at: GridPoint;
  text: string;
  /** Centre of the plate, in screen units from the tile centre. */
  spot: Pt;
  /** Where the pointer ends, in screen units from the tile centre. */
  tip: Pt;
  opacity?: number;
}

/** A short note on a plate, with a pointer to an element. Upright, like a label. */
export function Callout({ at, text, spot, tip, opacity = 1, layer = 'all' }: CalloutProps) {
  const theme = useTheme();
  const { unit } = useStage();
  if (opacity <= 0 || (layer !== 'all' && layer !== 'label')) return null;
  const { font, lines, w, h } = calloutPlate(text, unit);
  const line = Math.max(0.026, 1.2 / unit);
  // The pointer leaves the plate at the point of its edge nearest the tip.
  const from = {
    x: Math.max(spot.x - w / 2, Math.min(spot.x + w / 2, tip.x)),
    y: Math.max(spot.y - h / 2, Math.min(spot.y + h / 2, tip.y)),
  };
  return (
    <g transform={translate(project(at[0], at[1]))} opacity={opacity < 1 ? opacity : undefined}>
      <path
        d={`M${from.x} ${from.y}L${tip.x} ${tip.y}`}
        stroke={theme.background}
        strokeWidth={line * 2.4}
        strokeLinecap="round"
      />
      <path
        d={`M${from.x} ${from.y}L${tip.x} ${tip.y}`}
        stroke={theme.connector}
        strokeWidth={line}
        strokeLinecap="round"
      />
      <circle cx={tip.x} cy={tip.y} r={line * 2.4} fill={theme.connector} />
      <rect
        x={spot.x - w / 2}
        y={spot.y - h / 2}
        width={w}
        height={h}
        rx={0.1}
        fill={theme.background}
        stroke={theme.connector}
        strokeWidth={line}
      />
      <text
        y={spot.y - h / 2 + CALLOUT_PAD_Y + font * 0.8}
        textAnchor="middle"
        fontFamily={theme.font}
        fontSize={font}
        fontWeight={600}
        fill={theme.text}
      >
        {lines.map((l, i) => (
          <tspan key={i} x={spot.x} dy={i === 0 ? 0 : font * CALLOUT_LEADING}>
            {l}
          </tspan>
        ))}
      </text>
    </g>
  );
}

// --- Diagram title -----------------------------------------------------------------

/** Size of a diagram's title, in screen units. Never smaller than 15 pixels. */
export const headingFont = (unit: number) => Math.min(24, Math.max(15, unit * 0.5)) / unit;
const SUBTITLE_GAP = 0.4;

/** The room a diagram's title and subtitle take, in screen units. */
export function headingBlock(title: string, subtitle: string | undefined, unit: number) {
  const font = headingFont(unit);
  const sub = labelFont(unit);
  return {
    font,
    sub,
    w: Math.max(textWidth(title, font), subtitle ? textWidth(subtitle, sub) : 0),
    h: font + (subtitle ? font * SUBTITLE_GAP + sub : 0),
  };
}

export interface HeadingProps extends Pick<StageItemProps, 'layer'> {
  /** The top left corner of the block, on screen. */
  x: number;
  y: number;
  title: string;
  subtitle?: string;
}

/** A heading for the whole diagram, with an optional quieter line below it. */
export function Heading({ x, y, title, subtitle, layer = 'all' }: HeadingProps) {
  const theme = useTheme();
  const { unit } = useStage();
  if (layer !== 'all' && layer !== 'label') return null;
  const { font, sub } = headingBlock(title, subtitle, unit);
  return (
    <g fontFamily={theme.font}>
      <text x={x} y={y + font * 0.8} fontSize={font} fontWeight={700} fill={theme.text}>
        {title}
      </text>
      {subtitle && (
        <text
          x={x}
          y={y + font + font * SUBTITLE_GAP + sub * 0.8}
          fontSize={sub}
          fontWeight={500}
          fill={theme.textMuted}
        >
          {subtitle}
        </text>
      )}
    </g>
  );
}

// --- Legend --------------------------------------------------------------------

export type LegendEntry =
  | { tone: ToneName; text: string; line?: undefined }
  | { line: LineStyle; text: string; tone?: undefined };

const SAMPLE = 0.84;
const LEGEND_GAP = 0.24;
const ROW = 1.9;

/** The room a legend takes, in screen units. */
export function legendBlock(entries: LegendEntry[], unit: number) {
  const font = noteFont(unit);
  return {
    font,
    row: font * ROW,
    w: SAMPLE + LEGEND_GAP + Math.max(0, ...entries.map((e) => textWidth(e.text, font))),
    h: font * ROW * entries.length,
  };
}

/** A line style, drawn as a short flat sample. */
function LineSample({ line, colour, cross }: { line: LineStyle; colour: Hex; cross: Hex }) {
  const t = 0.075;
  const bar = (x: number, w: number, h = t) => (
    <rect key={x} x={x} y={-h / 2} width={w} height={h} rx={h / 2} fill={colour} />
  );
  if (line === 'dashed') return <>{[0, 0.31, 0.62].map((x) => bar(x, 0.22))}</>;
  if (line === 'dotted') {
    return (
      <>
        {[0.05, 0.235, 0.42, 0.605, 0.79].map((x) => (
          <circle key={x} cx={x} r={t * 0.62} fill={colour} />
        ))}
      </>
    );
  }
  if (line === 'heavy') return bar(0, SAMPLE, t * 2.2);
  if (line === 'broken') {
    return (
      <>
        {bar(0, 0.27)}
        {bar(0.57, 0.27)}
        <path
          d="M0.34 -0.08L0.5 0.08M0.5 -0.08L0.34 0.08"
          stroke={cross}
          strokeWidth={t * 0.9}
          strokeLinecap="round"
        />
      </>
    );
  }
  return bar(0, SAMPLE);
}

/** A colour family, drawn as a small tile. */
function ToneSample({ tone }: { tone: ToneName }) {
  const theme = useTheme();
  const style = useRenderStyle();
  const fam = theme.tones[tone];
  const w = 0.3;
  const d = 0.1;
  const top = `M0 ${-w / 2}L${w} 0L0 ${w / 2}L${-w} 0Z`;
  const left = `M${-w} 0L0 ${w / 2}L0 ${w / 2 + d}L${-w} ${d}Z`;
  const right = `M${w} 0L0 ${w / 2}L0 ${w / 2 + d}L${w} ${d}Z`;
  const edge =
    style === 'solid'
      ? {}
      : { stroke: fam.line, strokeWidth: 0.028, strokeLinejoin: 'round' as const };
  const fill = (c: Hex) => (style === 'solid' ? c : 'none');
  return (
    <g transform={`translate(${SAMPLE / 2} ${-d / 2})`}>
      <path d={left} fill={fill(fam.left)} {...edge} />
      <path d={right} fill={fill(fam.right)} {...edge} />
      <path d={top} fill={fill(fam.top)} {...edge} />
    </g>
  );
}

export interface LegendProps extends Pick<StageItemProps, 'layer'> {
  /** The top left corner of the block, on screen. */
  x: number;
  y: number;
  entries: LegendEntry[];
  /** Moves and scales the whole block, to keep it in its corner of a view that has moved. */
  transform?: string;
}

/** A key explaining the colours and line styles a diagram uses. */
export function Legend({ x, y, entries, transform, layer = 'all' }: LegendProps) {
  const theme = useTheme();
  const { unit } = useStage();
  if (entries.length === 0 || (layer !== 'all' && layer !== 'label')) return null;
  const { font, row } = legendBlock(entries, unit);
  return (
    <g
      transform={transform}
      fontFamily={theme.font}
      fontSize={font}
      fontWeight={600}
      fill={theme.textMuted}
    >
      {entries.map((entry, k) => (
        <g key={k} transform={`translate(${x} ${y + row * (k + 0.5)})`}>
          {entry.tone ? (
            <ToneSample tone={entry.tone} />
          ) : (
            <LineSample line={entry.line} colour={theme.connector} cross={theme.state.failedMark} />
          )}
          <text x={SAMPLE + LEGEND_GAP} y={font * 0.35}>
            {entry.text}
          </text>
        </g>
      ))}
    </g>
  );
}
