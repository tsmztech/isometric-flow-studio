import { useMemo } from 'react';
import {
  animateScene,
  Diagram,
  RENDER_STYLES,
  themes,
  toldLines,
  wholeScene,
  type RenderStyle,
  type Scene,
} from '../lib';
import { CHECK_UNIT } from './report';

/** The size of a check picture, in pixels. */
export const PICTURE = { width: 1280, height: 800 };
const HEAD = 64;

// A type, not an interface: Remotion asks for props that are a plain record.
export type CheckPictureProps = {
  /** The scene itself, so that any file can be drawn, not only a project. */
  scene: Scene;
  /** The step whose finished state to draw, from 0. -1 draws the whole diagram. */
  step: number;
  /** What to call the scene in the picture's heading. */
  name: string;
  /** A theme id. */
  theme: string;
  style: RenderStyle;
};

/**
 * One picture for the check: a step of a scene as it rests when the step is
 * over, drawn the way the project's page draws it, or the whole diagram with
 * every part there. A heading says which, so that a picture can be read
 * without its file name.
 */
export function CheckPicture({ scene, step, name, theme, style }: CheckPictureProps) {
  const t = themes.find((x) => x.id === theme) ?? themes[0];
  const steps = scene.steps ?? [];
  const shape = PICTURE.width / (PICTURE.height - HEAD);
  const drawn = useMemo(() => {
    if (step < 0 || step >= steps.length) {
      const whole = wholeScene(scene);
      return {
        scene: whole,
        animation: animateScene(whole, { unit: CHECK_UNIT }, { cameraFollows: true, shape }),
        time: 0,
        told: toldLines(scene),
      };
    }
    const animation = animateScene(scene, { unit: CHECK_UNIT }, { cameraFollows: true, shape });
    return { scene, animation, time: animation.steps[step].end, told: undefined };
    // The scene is data handed in once: its identity does not change between frames.
  }, [scene, step, steps.length, shape]);

  const at = step >= 0 && step < steps.length ? steps[step] : undefined;
  const heading = at
    ? `Step ${step + 1} of ${steps.length}${at.name ? ` · ${at.name}` : ''}${at.title ? ` · ${at.title}` : ''}`
    : 'The whole diagram, every part there';
  return (
    <div
      style={{
        width: PICTURE.width,
        height: PICTURE.height,
        background: t.page,
        color: t.text,
        fontFamily: t.font,
      }}
    >
      <div
        style={{
          height: HEAD,
          boxSizing: 'border-box',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 24,
          fontSize: 22,
          fontWeight: 700,
        }}
      >
        <span>{heading}</span>
        <span style={{ color: t.textMuted, fontWeight: 600, fontSize: 18 }}>{name}</span>
      </div>
      <div style={{ width: PICTURE.width, height: PICTURE.height - HEAD }}>
        <Diagram
          scene={drawn.scene}
          unit={CHECK_UNIT}
          time={drawn.time}
          animation={drawn.animation}
          told={drawn.told}
          theme={t}
          renderStyle={RENDER_STYLES.find((s) => s.id === style)?.id ?? 'solid'}
          fill
        />
      </div>
    </div>
  );
}
