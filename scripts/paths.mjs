/**
 * The two places every command works with.
 *
 * `framework` is where this package is installed: its source is read from
 * there and never written to. `home` is the folder the command is run in:
 * the user's own, where `projects/` is and where everything made is written.
 */
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const framework = join(dirname(fileURLToPath(import.meta.url)), '..');
export const home = process.cwd();

/** A project's folder in the user's folder. */
export const projectOf = (name) => join(home, 'projects', name);

/** A path as the user would write it: from their folder when it is inside it. */
export const shown = (file) => {
  const rel = relative(home, file);
  return rel && !rel.startsWith('..') ? rel : file;
};

/**
 * The settings of a Vite server that only reads the framework's source, so
 * that a command runs the same code the page does. The framework is installed
 * under node_modules, where Vite would hand TypeScript to Node as it is, so
 * its own files are always taken through Vite.
 */
export const reader = {
  root: framework,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
  ssr: { noExternal: ['isometric-flow-studio'] },
};
