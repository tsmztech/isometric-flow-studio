import { useMemo } from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { RENDER_STYLES, themes, type RenderStyle, type Scene } from '../lib';
import { ProjectFrame, type FrameStyle } from './ProjectFrame';
import { frameOf, planFor } from './narrations';
import type { Narration } from './plan';

// A type, not an interface: Remotion asks for props that are a plain record.
export type ProjectVideoProps = {
  /** The name of the project whose scene is handed in. */
  project: string;
  /** The scene as data. `ifs video <project>` hands a project's scene in here. */
  scene: Scene;
  /** The narration as data, from the same command. */
  narration?: Narration;
  /** A theme id. */
  theme: string;
  style: RenderStyle;
  /** How the frame around the diagram is laid out. */
  frame?: FrameStyle;
  /** The corner line and the closing card: on unless this is false. */
  mark?: boolean;
};

/**
 * The Remotion composition. Its whole job is to turn the frame number into
 * seconds for `ProjectFrame`, and to place the recordings on the sound track.
 */
export function ProjectVideo({
  project,
  scene,
  narration,
  theme,
  style,
  frame: layout,
  mark,
}: ProjectVideoProps) {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const plan = useMemo(
    () => planFor({ project, scene, narration, frame: layout }, width, height),
    [project, scene, narration, layout, width, height],
  );
  return (
    <AbsoluteFill>
      <ProjectFrame
        plan={plan}
        time={frame / fps}
        theme={themes.find((t) => t.id === theme) ?? themes[0]}
        renderStyle={RENDER_STYLES.find((s) => s.id === style)?.id ?? 'solid'}
        width={width}
        height={height}
        frame={frameOf({ frame: layout })}
        mark={mark !== false}
      />
      {plan.clips.map((clip) => (
        <Sequence
          key={clip.file}
          from={Math.round(clip.from * fps)}
          durationInFrames={Math.ceil(clip.seconds * fps) + 2}
        >
          <Audio src={staticFile(clip.file)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
