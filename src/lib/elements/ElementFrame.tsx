import type { ReactNode } from 'react';
import { expand, offsetOutline, scaleOutline, sweep, type OutlinePt } from '../geometry/outline';
import { clamp01, hop, out, overshoot, swing } from '../motion/curves';
import { pathFrom, project, translate } from '../projection';
import { namePad, useLabelLook } from '../render/labels';
import { RenderStyleProvider, useRenderStyle, type RenderStyle } from '../render/style';
import { SHADOW_VECTOR } from '../shading';
import { useStage, type StageItemProps } from '../Stage';
import {
  PaintContext,
  resolveState,
  useTheme,
  type ElementState,
  type StateMix,
} from '../theme/context';
import type { ToneName } from '../theme/types';
import { StatusBadge, StepBadge, type BadgeKind } from './Badge';
import { Glyph, type GlyphKind } from './Glyph';
import { NameLabel } from './NameLabel';
import {
  anatomy,
  BADGE_RISE,
  defaultLabel,
  LIFT,
  sizeScale,
  type ElementSize,
  type LabelSpot,
} from './shape';

/**
 * What an element can do over time. Each value is how far through that
 * motion the element is, from 0 to 1, so an element is a pure function of
 * its inputs and never runs a clock of its own.
 */
export interface ElementMotion {
  /** How much of the element is there: 0 is gone, 1 is fully there. It pops up from the floor. */
  presence?: number;
  /** How far through a pulse it is: a hop, and a ring that spreads on the floor. */
  pulse?: number;
  /** How far through the shake of a failure it is. */
  shake?: number;
  /** Opacity of the label alone, for when the label changes place. */
  label?: number;
}

/** How high a pulse lifts an element, in grid height units. */
const HOP = 0.2;
/** How far a failing element swings to each side, in grid units. */
const SWING = 0.07;

/** Props every element accepts. */
export interface ElementProps extends StageItemProps {
  /** A named state, or state amounts from 0 to 1 for blending. */
  state?: ElementState | Partial<StateMix>;
  label?: string;
  /** A second, quieter line under the label: a technology, a size or a role. */
  sublabel?: string;
  /** A small symbol on the element's face, marking a variant such as primary or read-only. */
  glyph?: GlyphKind;
  /** Small, standard or large, to show importance or capacity. */
  size?: ElementSize;
  /**
   * Colour family. Each element has a sensible default, and hands the one it
   * is drawn in to its frame, which paints the name plate with it.
   */
  tone?: ToneName;
  /** Overrides the stage's render style for this element only. */
  renderStyle?: RenderStyle;
  /** A numbered badge on the floor beside the element, giving the order of events. */
  step?: number | string;
  /** A small mark above the element: a tick, cross, warning or lock, or a number shown as a count. */
  badge?: BadgeKind | number;
  /**
   * Where the label is written. Left unset, it sits below the front corner.
   * The scene layer sets it when something else is in the way.
   */
  labelAt?: LabelSpot;
  /** Appearing, pulsing and shaking. Left unset, the element stands still. */
  motion?: ElementMotion;
  /**
   * Set to true for the element a viewer has picked: a ring on the floor
   * around it. It is a mark, not a state: the element does not rise or change
   * colour, and nothing in the layout moves.
   */
  picked?: boolean;
}

interface FrameProps extends ElementProps {
  /** Floor area the element claims: used for its ring, shadow and label position. */
  footprint: OutlinePt[];
  /** Outline that casts the shadow, if different from the footprint. */
  shadowOutline?: OutlinePt[];
  /** Height of the top of the element above the floor. */
  height: number;
  /** For elements that hover: how high their underside is. */
  floating?: number;
  children: ReactNode;
}

/** Lighter styles cast lighter shadows. */
const SHADOW_WEIGHT: Record<RenderStyle, number> = { solid: 1, hollow: 0.7 };

/**
 * Shared behaviour for every element: placement on the grid, the four states,
 * the cast shadow and the label. Elements only describe their own solids.
 */
export function ElementFrame({
  at = [0, 0],
  state,
  label,
  sublabel,
  glyph,
  size,
  layer = 'all',
  renderStyle,
  step,
  badge: status,
  labelAt,
  tone,
  motion,
  picked = false,
  footprint: ownFootprint,
  shadowOutline: ownShadow,
  height: ownHeight,
  floating: ownFloating = 0,
  children,
}: FrameProps) {
  // An element drawn smaller or larger claims that much less or more floor.
  const scale = sizeScale(size);
  const footprint = scale === 1 ? ownFootprint : scaleOutline(ownFootprint, scale);
  const shadowOutline = ownShadow && scale !== 1 ? scaleOutline(ownShadow, scale) : ownShadow;
  const height = ownHeight * scale;
  const floating = ownFloating * scale;
  const theme = useTheme();
  const { unit } = useStage();
  const inherited = useRenderStyle();
  const style = renderStyle ?? inherited;
  const s = resolveState(state);
  const show = (l: typeof layer) => layer === 'all' || layer === l;

  // The step number sits at the element's foot, on its front corner, where no
  // connector arrives; the label moves down to make room. The status badge
  // floats above, with the failure cross.
  const presence = clamp01(motion?.presence ?? 1);
  // A pulse lifts the element and what floats above it; a shake swings them
  // along the grid.
  const lift = LIFT * s.highlight + (motion?.pulse !== undefined ? HOP * hop(motion.pulse) : 0);
  const sway = project(motion?.shake !== undefined ? SWING * swing(motion.shake) : 0, 0);

  const parts = anatomy({ footprint, height }, { unit, step, lift });
  const ring = pathFrom(parts.ring);
  const { font, stepY } = parts;
  const raised = parts.badge;

  const caster = shadowOutline ?? footprint;
  const drop = offsetOutline(
    expand(caster, 0.03),
    SHADOW_VECTOR[0] * floating,
    SHADOW_VECTOR[1] * floating,
  );
  const cast = Math.min(height - floating, 1.2);
  const shadow = pathFrom(
    sweep(drop, SHADOW_VECTOR[0] * cast, SHADOW_VECTOR[1] * cast).map((p) => project(p.x, p.y)),
  );

  const look = useLabelLook();
  const spot = label
    ? (labelAt ?? defaultLabel(label, parts, sublabel, namePad(look.names, font)))
    : undefined;
  const badge = project(0, 0, height + BADGE_RISE);

  if (presence <= 0) return null;
  // An element that is appearing grows out of its tile and settles; its label
  // and badges follow once it is nearly there.
  const growing = presence < 1;
  const written = (growing ? clamp01((presence - 0.55) / 0.45) : 1) * clamp01(motion?.label ?? 1);

  return (
    <g transform={translate(project(at[0], at[1]))}>
      <g
        transform={growing ? `scale(${overshoot(presence).toFixed(4)})` : undefined}
        opacity={growing ? clamp01(presence / 0.35) : undefined}
      >
        {show('ground') && (
          <>
            {motion?.pulse !== undefined && (
              <path
                d={ring}
                transform={`scale(${(1 + 0.55 * out(motion.pulse)).toFixed(4)})`}
                fill="none"
                stroke={theme.state.highlight}
                strokeOpacity={Math.pow(1 - clamp01(motion.pulse), 1.5)}
                strokeWidth={0.06}
                strokeLinejoin="round"
              />
            )}
            {picked && (
              <path
                d={ring}
                fill={theme.state.highlight}
                fillOpacity={0.16}
                stroke={theme.state.highlight}
                strokeWidth={0.085}
                strokeLinejoin="round"
              />
            )}
            {s.highlight > 0 && (
              <path
                d={ring}
                fill={theme.state.highlight}
                fillOpacity={0.13 * s.highlight}
                stroke={theme.state.highlight}
                strokeOpacity={s.highlight}
                strokeWidth={0.065}
                strokeLinejoin="round"
              />
            )}
            {s.fail > 0 && (
              <path
                d={ring}
                fill="none"
                stroke={theme.state.failedMark}
                strokeOpacity={s.fail}
                strokeWidth={0.055}
                strokeDasharray="0.16 0.12"
                strokeLinecap="round"
              />
            )}
          </>
        )}

        {show('shadow') && (
          <path
            d={shadow}
            fill={theme.shadow}
            opacity={
              (1 - s.dim) * SHADOW_WEIGHT[style] * (layer === 'all' ? theme.shadowOpacity : 1)
            }
          />
        )}

        {show('body') && (
          <PaintContext.Provider value={s}>
            <g transform={translate({ x: sway.x, y: sway.y + project(0, 0, lift).y })}>
              <RenderStyleProvider style={style}>
                <g transform={scale !== 1 ? `scale(${scale})` : undefined}>
                  {children}
                  {glyph && <Glyph kind={glyph} footprint={ownFootprint} height={ownHeight} />}
                </g>
              </RenderStyleProvider>
              {s.fail > 0 && (
                <g transform={translate(badge)} opacity={s.fail}>
                  <circle r={0.2} fill={theme.state.failedMark} />
                  <path
                    d="M-0.075 -0.075L0.075 0.075M0.075 -0.075L-0.075 0.075"
                    stroke={theme.state.failedInk}
                    strokeWidth={0.055}
                    strokeLinecap="round"
                  />
                </g>
              )}
            </g>
          </PaintContext.Provider>
        )}
      </g>

      <g opacity={written < 1 ? written : undefined}>
        {show('label') && step !== undefined && (
          <StepBadge value={step} x={0} y={stepY} dim={s.dim} />
        )}
        {show('label') && status !== undefined && s.fail < 1 && (
          <StatusBadge
            kind={status}
            x={raised.x + sway.x}
            y={raised.y + sway.y}
            dim={s.dim}
            opacity={1 - s.fail}
          />
        )}

        {show('label') && spot && (
          <PaintContext.Provider value={s}>
            <NameLabel spot={spot} font={font} tone={tone} />
          </PaintContext.Provider>
        )}
      </g>
    </g>
  );
}
