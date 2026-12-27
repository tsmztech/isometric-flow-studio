/**
 * The plan of a project's video: when everything happens.
 *
 * It is worked out once from the scene and the lengths of the narration's
 * recordings. Every step lasts as long as its narration; the step's beats are
 * spread over that time by stretching the pauses between them, and the
 * finished picture rests until the voice has stopped. The effects themselves
 * keep the approved pace.
 *
 * The plan holds no clock. `ProjectFrame` draws the video at any time from it.
 */

import {
  animateScene,
  PACING,
  VIDEO_LABELS,
  type LabelLook,
  type Scene,
  type SceneAnimation,
  type StepTimes,
} from '../lib';

/** One recorded sentence. */
export interface Spoken {
  text: string;
  /** Which paragraph of its text it belongs to, from 0. */
  paragraph: number;
  /** The recording, as a path under `public/`. */
  file: string;
  seconds: number;
}

/** The narration of one project: its intro, then one part for each step. */
export interface Narration {
  project: string;
  voice: string;
  parts: Spoken[][];
}

/** How the voice is placed. Seconds. */
export const VOICE = {
  /** Silence before the voice begins in the intro and in each step. */
  lead: 0.4,
  /** Between two sentences of a paragraph. */
  sentence: 0.3,
  /** Between two paragraphs. */
  paragraph: 0.65,
  /** Silence after the voice, before the next step. */
  tail: 0.7,
  /** The last beat of a step is over by this share of its narration. */
  spread: 0.8,
  /** The finished picture at the very end. */
  end: 1.6,
  /** The most a caption holds, in characters. */
  caption: 84,
} as const;

/** How many times the pauses of a step are stretched, at most, to fit its narration. */
const STRETCHES = 5;

/** A recording placed in the video. */
export interface Clip {
  file: string;
  from: number;
  seconds: number;
}

/** Words on screen while they are spoken. */
export interface Caption {
  from: number;
  to: number;
  text: string;
}

/** One stretch of the video: the intro, or a step. */
export interface Part {
  /** -1 for the intro. */
  step: number;
  from: number;
  to: number;
  /** How long its narration is, pauses included. */
  speech: number;
  /** How long its beats take at the usual pace, and as stretched. Zero for the intro. */
  usual: number;
  stretched: number;
}

export interface VideoPlan {
  /** The length of the video. */
  seconds: number;
  /** The scene with its steps fitted to the narration, and its timeline. */
  scene: Scene;
  film: SceneAnimation;
  /** Pixels per half tile width at which the diagram fills the room it was given. */
  unit: number;
  /** How its text is set. The diagram must be drawn with what it was laid out with. */
  labels: LabelLook;
  parts: Part[];
  clips: Clip[];
  captions: Caption[];
  /** The scene's own time at a time in the video. */
  sceneTime(time: number): number;
  /** The part playing at a time in the video, as a position in `parts`. */
  partAt(time: number): number;
}

/** A sentence cut into pieces short enough for a caption, at commas where it can be. */
export function captionPieces(text: string, most: number = VOICE.caption): string[] {
  const pieces: string[] = [];
  let rest = text.trim();
  while (rest.length > most) {
    // The latest comma, colon or dash in the second half of what fits; failing that, a space.
    const head = rest.slice(0, most + 1);
    let cut = -1;
    for (const m of head.matchAll(/[,;:—]\s/g)) {
      if (m.index >= most * 0.4) cut = m.index + 1;
    }
    if (cut < 0) cut = head.lastIndexOf(' ');
    if (cut <= 0) cut = most;
    pieces.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) pieces.push(rest);
  return pieces;
}

/** Where each sentence of a part starts, from the start of the part, and when the voice stops. */
function place(part: Spoken[]): { starts: number[]; speech: number } {
  const starts: number[] = [];
  let clock = 0;
  part.forEach((s, k) => {
    if (k > 0) {
      clock += s.paragraph !== part[k - 1].paragraph ? VOICE.paragraph : VOICE.sentence;
    }
    starts.push(clock);
    clock += s.seconds;
  });
  return { starts, speech: clock };
}

/**
 * Works out the video of a scene from its narration. `room` is the space the
 * diagram has in the frame, in pixels. `follows` plays it as the project page
 * does: the view follows what is there, closing in at the start and pulling
 * back as the diagram grows, and an arrow turns round when something is sent
 * back along its line. Left off, the view stays whole and every arrow keeps
 * the way the scene gives it.
 */
export function planVideo(
  scene: Scene,
  narration: Narration,
  room: { width: number; height: number },
  follows = false,
  labels: LabelLook = VIDEO_LABELS,
): VideoPlan {
  const steps = scene.steps ?? [];
  const placed = [narration.parts[0] ?? [], ...steps.map((_, k) => narration.parts[k + 1] ?? [])];
  const voices = placed.map(place);

  // The size at which the whole diagram fills its room. Text has a smallest
  // size, so the diagram's shape depends a little on the size: ask twice.
  let unit = 32;
  // The area in view is given the room's shape, so the diagram fills it.
  const fit = { shape: room.width / room.height, arrowsFollow: follows, cameraFollows: follows };
  let usual = animateScene(scene, { unit, labels }, fit);
  for (let pass = 0; pass < 2; pass++) {
    const w = usual.view.maxX - usual.view.minX;
    const h = usual.view.maxY - usual.view.minY;
    unit = Math.min(room.width / w, room.height / h);
    usual = animateScene(scene, { unit, labels }, fit);
  }

  // Each step: spread its beats over the narration, then rest until the voice is done.
  // A beat may have to wait for words beside a line to be read. A longer pause
  // takes up such a wait instead of adding to it, so a step can come out
  // shorter than was asked. What came out is measured, and what is still
  // missing is added again; a step never comes out longer than was asked.
  const long = (t: StepTimes) => t.end - t.start;
  const between: number[] = steps.map(() => PACING.between);
  let paced = usual;
  for (let pass = 0; pass < STRETCHES; pass++) {
    let changed = false;
    paced.steps.forEach((t, k) => {
      const short = VOICE.lead + voices[k + 1].speech * VOICE.spread - long(t);
      if (t.pauses === 0 || short < 0.01) return;
      between[k] += short / t.pauses;
      changed = true;
    });
    if (!changed) break;
    paced = animateScene(scene, { unit, labels }, { ...fit, between });
  }
  // The rest is counted from what was measured, so a step is never over before its voice.
  const stretched = paced.steps.map(long);
  const fitted: Scene = {
    ...scene,
    steps: steps.map((step, k) => {
      const speech = voices[k + 1].speech;
      const needs = speech > 0 ? VOICE.lead + speech + VOICE.tail : 0;
      const least = stretched[k] + (step.hold ?? PACING.hold);
      return { ...step, hold: Math.max(least, needs) - stretched[k] };
    }),
  };
  const film = animateScene(fitted, { unit, labels }, { ...fit, between });

  const introSpeech = voices[0].speech;
  const intro = introSpeech > 0 ? VOICE.lead + introSpeech + VOICE.tail : 0.8;
  const seconds = intro + film.duration + VOICE.end;

  const parts: Part[] = [
    { step: -1, from: 0, to: intro, speech: introSpeech, usual: 0, stretched: 0 },
    ...film.steps.map((t, k) => ({
      step: k,
      from: intro + t.start,
      to: k === steps.length - 1 ? seconds : intro + t.next,
      speech: voices[k + 1].speech,
      usual: usual.steps[k].end - usual.steps[k].start,
      stretched: stretched[k],
    })),
  ];

  const clips: Clip[] = [];
  const captions: Caption[] = [];
  placed.forEach((part, p) => {
    const base = parts[p].from + VOICE.lead;
    part.forEach((s, k) => {
      const from = base + voices[p].starts[k];
      clips.push({ file: s.file, from, seconds: s.seconds });
      // A long sentence is shown a piece at a time, each for its share of the recording.
      const pieces = captionPieces(s.text);
      const all = pieces.reduce((sum, piece) => sum + piece.length, 0);
      let at = from;
      pieces.forEach((text, n) => {
        const share = (s.seconds * text.length) / all;
        // The last piece stays until the next sentence, so the words do not blink.
        const last = n === pieces.length - 1;
        const gap = last ? Math.min(VOICE.sentence, 0.3) : 0;
        captions.push({ from: at, to: at + share + gap, text });
        at += share;
      });
    });
  });

  return {
    seconds,
    scene: fitted,
    film,
    unit,
    labels,
    parts,
    clips,
    captions,
    sceneTime: (time) => Math.min(film.duration, Math.max(0, time - intro)),
    partAt: (time) => {
      let at = 0;
      parts.forEach((part, k) => {
        if (time >= part.from) at = k;
      });
      return at;
    },
  };
}
