import type { CSSProperties, ReactNode } from 'react';
import { Diagram, type RenderStyle, type Theme, type View } from '../lib';
import { MARK, MarkCard, MarkLine } from './Mark';
import type { VideoPlan } from './plan';

/**
 * How the frame around the diagram is laid out.
 *
 * - `classic`: a tall title band above the card and a caption band below it.
 * - `slim`: the same bands, cut to one line of title and a short caption band.
 * - `overlay`: the diagram fills the whole frame; the step and the caption sit
 *   on it in small panels.
 * - `footer`: no title band; the step is named in one small line above the
 *   caption, at the bottom.
 */
export type FrameStyle = 'classic' | 'slim' | 'overlay' | 'footer';

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where things go in a frame of a given size, in pixels. */
export function frameLayout(width: number, height: number, style: FrameStyle = 'classic') {
  // Everything is sized from the shorter side, so 16:9, 1:1 and 9:16 share one design.
  const s = Math.min(width, height) / 1080;
  const tall = height > width;
  // Only a wide frame has room for the project's title beside the step's.
  const stacked = width / height < 1.4;

  let pad: number, head: number, strip: number, caption: number, gap: number;
  if (style === 'classic') {
    pad = 44 * s;
    head = (stacked ? 230 : 132) * s;
    strip = 10 * s;
    caption = (tall ? 330 : 150) * s;
    gap = 18 * s;
  } else if (style === 'slim') {
    pad = 24 * s;
    head = 64 * s;
    strip = 6 * s;
    caption = (tall ? 180 : stacked ? 112 : 96) * s;
    gap = 12 * s;
  } else if (style === 'footer') {
    pad = 24 * s;
    head = 0;
    strip = 6 * s;
    caption = (tall ? 220 : stacked ? 140 : 124) * s;
    gap = 12 * s;
  } else {
    pad = 0;
    head = 0;
    strip = 6 * s;
    caption = 0;
    gap = 0;
  }

  const overlay = style === 'overlay';
  const stage: Box = overlay
    ? { x: 0, y: 0, width, height }
    : {
        x: pad,
        y: pad + head + strip + gap,
        width: width - 2 * pad,
        height: height - 2 * pad - head - strip - caption - 2 * gap,
      };
  // Over the diagram, the panels keep a little of the frame for themselves:
  // the diagram is fitted between them, and only its floor runs underneath.
  const inset = 24 * s;
  const top = 76 * s;
  const bottom = (tall ? 210 : stacked ? 140 : 120) * s;
  const room: Box = overlay
    ? { x: inset, y: top, width: width - 2 * inset, height: height - top - bottom }
    : stage;
  return { s, tall, stacked, style, pad, head, strip, caption, gap, stage, inset, room };
}

export interface ProjectFrameProps {
  plan: VideoPlan;
  /** Seconds into the video. The frame is a pure function of the plan and this number. */
  time: number;
  theme: Theme;
  renderStyle?: RenderStyle;
  width: number;
  height: number;
  frame?: FrameStyle;
  /** The corner line and the closing card. Left out only when asked. */
  mark?: boolean;
}

/**
 * One frame of a project's video: the diagram at that moment, the step it
 * belongs to, and the words being spoken. It runs no clock and uses no CSS
 * animation, so frames can be drawn in any order.
 */
export function ProjectFrame({
  plan,
  time,
  theme,
  renderStyle,
  width,
  height,
  frame = 'classic',
  mark = true,
}: ProjectFrameProps) {
  const L = frameLayout(width, height, frame);
  const { s } = L;
  const { scene, film } = plan;
  const at = plan.partAt(time);
  const part = plan.parts[at];
  const steps = scene.steps ?? [];
  const step = part.step >= 0 ? steps[part.step] : undefined;
  const caption = plan.captions.find((c) => time >= c.from && time < c.to);
  const stepTitle = step ? (step.title ?? `Step ${part.step + 1}`) : (scene.title ?? 'Untitled');
  const stepCount = step ? `Step ${part.step + 1} of ${steps.length}` : `${steps.length} steps`;
  const shortCount = step ? `${part.step + 1}/${steps.length}` : `${steps.length} steps`;

  // The diagram is drawn at the size that fills its room; if text made it a
  // little larger than was allowed for, it is scaled to fit.
  const w = (film.view.maxX - film.view.minX) * plan.unit;
  const h = (film.view.maxY - film.view.minY) * plan.unit;
  const fit = Math.min(1, L.room.width / w, L.room.height / h);

  const text: CSSProperties = { margin: 0, fontFamily: theme.font, color: theme.text };
  const muted: CSSProperties = { ...text, color: theme.textMuted, fontWeight: 700 };
  const label: CSSProperties = { ...muted, letterSpacing: '0.09em', textTransform: 'uppercase' };
  // A panel over the diagram: the page colour, a little see-through.
  const panel: CSSProperties = {
    background: `color-mix(in srgb, ${theme.page} 88%, transparent)`,
    border: `${1.5 * s}px solid ${theme.border}`,
    boxSizing: 'border-box',
  };
  const at_ = (b: Box): CSSProperties => ({
    position: 'absolute',
    left: b.x,
    top: b.y,
    width: b.width,
    height: b.height,
  });

  /** Every step: the ones done, and how far the one playing has got. */
  const progress = (b: Box, gap: number) => (
    <div style={{ ...at_(b), display: 'flex', gap }}>
      {steps.map((_, k) => {
        const p = plan.parts[k + 1];
        const done = Math.min(1, Math.max(0, (time - p.from) / (p.to - p.from)));
        return (
          <div
            key={k}
            style={{
              flex: 1,
              borderRadius: b.height,
              background: theme.border,
              overflow: 'hidden',
            }}
          >
            <div
              style={{ width: `${done * 100}%`, height: '100%', background: theme.state.highlight }}
            />
          </div>
        );
      })}
    </div>
  );

  const captionText = (size: number, maxWidth: string, extra?: CSSProperties) =>
    caption && (
      <p
        style={{
          ...text,
          maxWidth,
          fontSize: size * s,
          lineHeight: 1.28,
          fontWeight: 600,
          textAlign: 'center',
          textWrap: 'balance',
          ...extra,
        }}
      >
        {caption.text}
      </p>
    );

  // Over the diagram, a wide frame has room for the corner line beside the
  // caption; a narrower one has it under the caption, in the frame's margin.
  const beside = mark && frame === 'overlay' && !L.stacked;
  const below = mark && frame === 'overlay' && L.stacked;

  const full = width - 2 * L.pad;
  let chrome: ReactNode;
  if (frame === 'classic') {
    chrome = (
      <>
        <div
          style={{
            ...at_({ x: L.pad, y: L.pad, width: full, height: L.head }),
            display: 'flex',
            flexDirection: L.stacked ? 'column' : 'row',
            alignItems: L.stacked ? 'flex-start' : 'flex-end',
            justifyContent: L.stacked ? 'flex-end' : 'space-between',
            gap: 12 * s,
            paddingBottom: 14 * s,
            boxSizing: 'border-box',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <p style={{ ...label, fontSize: 23 * s }}>
              {step ? stepCount : `A diagram in ${steps.length} steps`}
            </p>
            <h1
              style={{
                ...text,
                fontSize: 54 * s,
                lineHeight: 1.12,
                fontWeight: 700,
                letterSpacing: '-0.012em',
              }}
            >
              {stepTitle}
            </h1>
          </div>
          {step && scene.title && (
            <p
              style={{
                ...muted,
                fontSize: 24 * s,
                fontWeight: 600,
                textAlign: L.stacked ? 'left' : 'right',
                maxWidth: L.stacked ? undefined : '38%',
                order: L.stacked ? -1 : 0,
              }}
            >
              {scene.title}
            </p>
          )}
        </div>
        {progress({ x: L.pad, y: L.pad + L.head, width: full, height: L.strip }, 8 * s)}
        <div
          style={{
            ...at_({ x: L.pad, y: height - L.pad - L.caption, width: full, height: L.caption }),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {captionText(L.tall ? 46 : 42, L.tall ? '100%' : '82%', { lineHeight: 1.3 })}
        </div>
      </>
    );
  } else if (frame === 'slim') {
    chrome = (
      <>
        <div
          style={{
            ...at_({ x: L.pad, y: L.pad, width: full, height: L.head }),
            display: 'flex',
            alignItems: 'center',
            gap: 16 * s,
            whiteSpace: 'nowrap',
          }}
        >
          <p style={{ ...label, fontSize: 20 * s }}>{shortCount}</p>
          <h1 style={{ ...text, fontSize: 32 * s, fontWeight: 700, letterSpacing: '-0.01em' }}>
            {stepTitle}
          </h1>
          {step && scene.title && !L.stacked && (
            <p style={{ ...muted, fontSize: 20 * s, fontWeight: 600, marginLeft: 'auto' }}>
              {scene.title}
            </p>
          )}
        </div>
        {progress({ x: L.pad, y: L.pad + L.head, width: full, height: L.strip }, 6 * s)}
        <div
          style={{
            ...at_({ x: L.pad, y: height - L.pad - L.caption, width: full, height: L.caption }),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {captionText(L.tall ? 38 : 32, L.tall ? '100%' : '84%')}
        </div>
      </>
    );
  } else if (frame === 'footer') {
    chrome = (
      <>
        {progress({ x: L.pad, y: L.pad, width: full, height: L.strip }, 6 * s)}
        <div
          style={{
            ...at_({ x: L.pad, y: height - L.pad - L.caption, width: full, height: L.caption }),
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6 * s,
          }}
        >
          <p style={{ ...label, fontSize: 19 * s, whiteSpace: 'nowrap' }}>
            {shortCount} · {stepTitle}
          </p>
          {captionText(L.tall ? 38 : 32, L.tall ? '100%' : '84%')}
        </div>
      </>
    );
  } else {
    chrome = (
      <>
        {progress({ x: 0, y: 0, width, height: L.strip }, 4 * s)}
        <div
          style={{
            ...panel,
            position: 'absolute',
            left: L.inset,
            top: L.strip + 16 * s,
            maxWidth: width - 2 * L.inset,
            display: 'flex',
            alignItems: 'center',
            gap: 14 * s,
            padding: `${10 * s}px ${20 * s}px`,
            borderRadius: 999,
            whiteSpace: 'nowrap',
          }}
        >
          <p style={{ ...label, fontSize: 19 * s }}>{shortCount}</p>
          <h1 style={{ ...text, fontSize: 28 * s, fontWeight: 700, letterSpacing: '-0.01em' }}>
            {stepTitle}
          </h1>
        </div>
        {caption && (
          <div
            style={{
              position: 'absolute',
              left: L.inset,
              right: L.inset,
              bottom: L.inset + (below ? 8 * s : 0),
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                ...panel,
                maxWidth: beside ? width - 2 * (L.inset + MARK.room * s) : L.tall ? '100%' : '80%',
                padding: `${14 * s}px ${26 * s}px`,
                borderRadius: 22 * s,
              }}
            >
              {captionText(L.tall ? 38 : 32, '100%')}
            </div>
          </div>
        )}
      </>
    );
  }

  const overlay = frame === 'overlay';
  // Over the whole frame, the diagram fills it: the area in view is widened
  // so that it lands in the room the panels leave, and the floor runs on
  // under them to the frame's edges.
  let bleed: { camera: View; keyIn: View } | undefined;
  if (overlay) {
    const cam = film.at(plan.sceneTime(time)).camera;
    const k = Math.min(L.room.width / (cam.maxX - cam.minX), L.room.height / (cam.maxY - cam.minY));
    const cx = (cam.minX + cam.maxX) / 2 - (L.room.x + L.room.width / 2) / k;
    const cy = (cam.minY + cam.maxY) / 2 - (L.room.y + L.room.height / 2) / k;
    bleed = {
      camera: { minX: cx, minY: cy, maxX: cx + width / k, maxY: cy + height / k },
      // The key stays in the corner of the room between the panels, not under them.
      keyIn: {
        minX: cx + L.room.x / k,
        minY: cy + L.room.y / k,
        maxX: cx + (L.room.x + L.room.width) / k,
        maxY: cy + (L.room.y + L.room.height) / k,
      },
    };
  }
  const radius = overlay ? 0 : (frame === 'classic' ? 30 : 22) * s;
  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        overflow: 'hidden',
        background: theme.page,
        fontFamily: theme.font,
      }}
    >
      <div
        style={{
          ...at_(L.stage),
          boxSizing: 'border-box',
          borderRadius: radius,
          background: theme.background,
          overflow: 'hidden',
        }}
      >
        {bleed ? (
          <div style={{ position: 'absolute', inset: 0 }}>
            <Diagram
              scene={scene}
              unit={plan.unit}
              time={plan.sceneTime(time)}
              animation={film}
              labels={plan.labels}
              theme={theme}
              renderStyle={renderStyle}
              fill
              camera={bleed.camera}
              keyIn={bleed.keyIn}
            />
          </div>
        ) : (
        <div
          style={{
            ...at_({
              x: L.room.x - L.stage.x,
              y: L.room.y - L.stage.y,
              width: L.room.width,
              height: L.room.height,
            }),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              flex: 'none',
              lineHeight: 0,
              transform: fit < 1 ? `scale(${fit})` : undefined,
            }}
          >
            <Diagram
              scene={scene}
              unit={plan.unit}
              time={plan.sceneTime(time)}
              animation={film}
              labels={plan.labels}
              theme={theme}
              renderStyle={renderStyle}
            />
          </div>
        </div>
        )}
      </div>

      {/* The card's edge, drawn over the diagram so the floor does not cover it. */}
      {!overlay && (
        <div
          style={{
            ...at_(L.stage),
            boxSizing: 'border-box',
            border: `${2 * s}px solid ${theme.border}`,
            borderRadius: radius,
          }}
        />
      )}

      {chrome}

      {mark && (
        <MarkLine
          theme={theme}
          size={(below ? 15 : 19) * s}
          style={
            frame === 'overlay'
              ? { right: L.inset + 4 * s, bottom: below ? 6 * s : L.inset + 6 * s }
              : { right: L.stage.x + 20 * s, bottom: height - L.stage.y - L.stage.height + 16 * s }
          }
        />
      )}
      {mark && time > plan.seconds && <MarkCard theme={theme} s={s} since={time - plan.seconds} />}
    </div>
  );
}
