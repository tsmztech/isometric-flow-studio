import { Composition } from 'remotion';
import { CheckPicture, PICTURE, type CheckPictureProps } from '../check/Picture';
import type { Scene } from '../lib';
import { ProjectVideo, type ProjectVideoProps } from './ProjectVideo';
import { MARK } from './Mark';
import { FORMATS, FPS, planFor } from './narrations';

/**
 * What a composition holds until a scene is handed in. Every command hands
 * one in, so this is never the picture or the video that is made.
 */
const PLACEHOLDER: Scene = {
  elements: [{ id: 'server', kind: 'server', at: [0, 0], label: 'Server' }],
};

/**
 * One composition for each frame size. The scene, its narration, the theme
 * and the render style are handed in as props when rendering: `ifs video
 * <project>` does that.
 *
 * The last composition, `check`, is one still picture of a scene handed in
 * as data. `ifs check` draws a scene's steps with it.
 */
export function Root() {
  const defaults: ProjectVideoProps = {
    project: 'placeholder',
    scene: PLACEHOLDER,
    theme: 'playroom',
    style: 'solid',
  };
  const picture: CheckPictureProps = {
    scene: PLACEHOLDER,
    step: -1,
    name: 'placeholder',
    theme: 'playroom',
    style: 'solid',
  };
  return (
    <>
      {FORMATS.map((f) => (
        <Composition
          key={f.id}
          id={`project-${f.id}`}
          component={ProjectVideo}
          width={f.width}
          height={f.height}
          fps={FPS}
          durationInFrames={1}
          defaultProps={defaults}
          // The video is as long as its narration makes it, and the closing card follows.
          calculateMetadata={({ props }) => ({
            durationInFrames: Math.max(
              1,
              Math.ceil(
                (planFor(props, f.width, f.height).seconds +
                  (props.mark === false ? 0 : MARK.card)) *
                  FPS,
              ),
            ),
          })}
        />
      ))}
      <Composition
        id="check"
        component={CheckPicture}
        width={PICTURE.width}
        height={PICTURE.height}
        fps={FPS}
        durationInFrames={1}
        defaultProps={picture}
      />
    </>
  );
}
