/**
 * What `ifs narrate` and `ifs video` share: finding a project's scene by its
 * name, and cutting its text into the sentences that are spoken.
 *
 * Everything made for a project stays in its own folder:
 *
 *   projects/<name>/scene.json        the diagram
 *   projects/<name>/narration.json    what is spoken and how long each recording is
 *   projects/<name>/narration/        the recordings
 *   projects/<name>/video/            the videos
 *   projects/<name>/check/            the check's pictures
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { projectOf, shown } from './paths.mjs';

/** The folder a narration's `file` paths start from: the project's own. */
export const baseOf = (name) => projectOf(name);

/** Where a project's recordings, their measured lengths and its videos are kept. */
export const recordingsOf = (name) => join(projectOf(name), 'narration');
export const manifestOf = (name) => join(projectOf(name), 'narration.json');
export const videosOf = (name) => join(projectOf(name), 'video');

/**
 * The scene of a project: `{ scene, file }`, or `{ error }` in a plain
 * sentence when there is none or it cannot be read.
 */
export function findScene(name) {
  const file = join(projectOf(name), 'scene.json');
  if (!existsSync(file)) return { error: `There is no project projects/${name}/ in this folder.` };
  try {
    const scene = JSON.parse(readFileSync(file, 'utf8'));
    if (!scene || !Array.isArray(scene.elements)) {
      return { error: `${shown(file)} does not hold a scene.` };
    }
    return { scene, file };
  } catch (error) {
    return { error: `${shown(file)} is not valid JSON: ${error.message}` };
  }
}

/** A text as sentences, each knowing which paragraph it is in. */
export const sentences = (text) =>
  (text ?? '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .flatMap((p, paragraph) =>
      p
        .split(/(?<=[.!?]["”’]?)\s+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((text) => ({ text, paragraph })),
    );

/** What is spoken: the intro's sentences, then each step's. */
export const spokenParts = (scene) =>
  [scene.intro, ...(scene.steps ?? []).map((s) => s.text)].map(sentences);

/** The measured narration of a project, or null when none is recorded. */
export function readManifest(name) {
  const file = manifestOf(name);
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * Whether a narration says the scene's words as they are now, and has every
 * recording. Returns a plain sentence saying what is off, or null.
 */
export function staleness(scene, narration, name) {
  if (!narration) return 'No narration is recorded.';
  const now = spokenParts(scene).map((part) => part.map((s) => s.text));
  const then = (narration.parts ?? []).map((part) => part.map((s) => s.text));
  if (JSON.stringify(now) !== JSON.stringify(then)) {
    return 'The text has changed since the narration was recorded.';
  }
  const base = baseOf(name);
  const missing = narration.parts.flat().find((s) => !existsSync(join(base, s.file)));
  return missing ? `A recording is missing: ${shown(join(base, missing.file))}` : null;
}
