import type { Scene } from '../lib';
import { frameLayout, type FrameStyle } from './ProjectFrame';
import { planVideo, type Narration, type VideoPlan } from './plan';

/** The sizes a video can be rendered at. */
export const FORMATS = [
  { id: '16x9', name: 'Wide 16:9', width: 1920, height: 1080 },
  { id: '1x1', name: 'Square 1:1', width: 1080, height: 1080 },
  { id: '9x16', name: 'Tall 9:16', width: 1080, height: 1920 },
] as const;

export const FPS = 30;

/** What a video is made of: a scene and its narration, both handed in as data. */
export interface VideoSource {
  /** The name of the project the scene belongs to. */
  project: string;
  scene: Scene;
  /** Without a narration the video is silent, and each step keeps its own pace. */
  narration?: Narration;
  /** How the frame around the diagram is laid out. */
  frame?: FrameStyle;
}

/**
 * How a video's frame is laid out, unless one is asked for: the diagram fills
 * the frame, with the step and caption over it.
 */
export function frameOf(source: Pick<VideoSource, 'frame'>): FrameStyle {
  return source.frame ?? 'overlay';
}

/** The plan of a video at a frame size. The scene plays as on the project page. */
export function planFor(source: VideoSource, width: number, height: number): VideoPlan {
  const narration = source.narration ?? { project: source.project, voice: 'none', parts: [] };
  const room = frameLayout(width, height, frameOf(source)).room;
  return planVideo(source.scene, narration, room, true);
}
