/**
 * The one scene a project's page shows, handed in by `scripts/page.mjs` when
 * the page is built. It is not a file: it exists only during that build.
 */
declare module 'virtual:project' {
  import type { Scene } from '../lib';

  /** The project's folder name. */
  export const id: string;
  /** Where the scene was read from, to name it if it cannot be drawn. */
  export const file: string;
  export const scene: Scene;
}
