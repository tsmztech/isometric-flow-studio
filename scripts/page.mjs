/**
 * Builds a project's page: one HTML file that holds that diagram and nothing
 * else, opens straight from disk and can be sent to anyone.
 *
 *   ifs page food-delivery
 *   ifs page all
 *   ifs page path/to/a-scene.json
 *
 * A name is a folder in projects/ of the folder the command is run in, and its page is written to
 * projects/<name>/site/<name>.html. A path to any other .json file writes
 * site/<name>.html beside it. The page is made from the scene and is made
 * again after the scene changes.
 *
 * The page carries the flow viewer and only the elements its scene names.
 * The element list (src/lib/scene/kinds.ts) imports every element so that a
 * scene can name any of them; for this build it is cut down to the kinds the
 * scene uses, and the bundler leaves the rest out.
 *
 * A scene with something wrong in it gets no page: the command prints what
 * is wrong, writes nothing, and ends with 1.
 */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { framework, home, projectOf, reader, shown as shownPath } from './paths.mjs';

const [target] = process.argv.slice(2).filter((a) => !a.startsWith('--'));

if (!target) {
  console.error('Which project? For example: npx ifs page food-delivery   (or: all)');
  process.exit(1);
}

/** The scenes to build, each with the name of its page and where the page goes. */
const jobs =
  target === 'all'
    ? (existsSync(join(home, 'projects')) ? readdirSync(join(home, 'projects')) : [])
        .filter((name) => existsSync(join(projectOf(name), 'scene.json')))
        .sort()
        .map((name) => ({
          name,
          file: join(projectOf(name), 'scene.json'),
          out: join(projectOf(name), 'site'),
        }))
    : target.endsWith('.json')
      ? [
          {
            name: basename(target, '.json'),
            file: resolve(target),
            out: join(dirname(resolve(target)), 'site'),
          },
        ]
      : [
          {
            name: target,
            file: join(projectOf(target), 'scene.json'),
            out: join(projectOf(target), 'site'),
          },
        ];

const { build, createServer } = await import('vite');
const { default: react } = await import('@vitejs/plugin-react');
const { viteSingleFile } = await import('vite-plugin-singlefile');

// The validator is the library's own code, read the way the page reads it.
const server = await createServer(reader);
let validateScene;
try {
  ({ validateScene } = await server.ssrLoadModule('/src/lib/scene/validate.ts'));
} catch (error) {
  await server.close();
  throw error;
}

if (jobs.length === 0) {
  console.error('There are no projects in projects/ in this folder.');
  await server.close();
  process.exit(1);
}

let failed = false;
try {
  for (const job of jobs) {
    if (!(await buildPage(job))) failed = true;
  }
} finally {
  await server.close();
}
process.exit(failed ? 1 : 0);

/** Builds one page. Says what it made, or why it made nothing; true when it made one. */
async function buildPage({ name, file, out }) {
  const shown = shownPath(file);
  if (!existsSync(file)) {
    console.error(`There is no scene at ${shown}.`);
    return false;
  }
  let scene;
  try {
    scene = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    console.error(`${shown} is not valid JSON: ${error.message}`);
    return false;
  }
  const problems = validateScene(scene);
  if (problems.length > 0) {
    console.error(`${shown}: no page, because the scene has something wrong in it:`);
    for (const p of problems) console.error(`  - ${p}`);
    console.error(`Run: npx ifs check ${target === 'all' ? name : target}`);
    return false;
  }

  const kinds = [...new Set(scene.elements.map((e) => e.kind))].sort();
  const temp = mkdtempSync(join(tmpdir(), 'page-'));
  try {
    await build({
      configFile: false,
      root: join(framework, 'src', 'page'),
      base: './',
      logLevel: 'error',
      publicDir: false,
      plugins: [
        react(),
        projectModule({ id: name, file: shown, scene }),
        onlyKinds(kinds),
        pageTitle(scene.title ?? name),
        viteSingleFile(),
      ],
      build: {
        outDir: temp,
        emptyOutDir: true,
        rollupOptions: { input: join(framework, 'src', 'page', 'page.html') },
      },
    });
    mkdirSync(out, { recursive: true });
    const page = join(out, `${name}.html`);
    rmSync(page, { force: true });
    renameSync(join(temp, 'page.html'), page);
    const kb = Math.round(statSync(page).size / 1024);
    console.log(`${shownPath(page)}  ${kb} KB  ${kinds.length} element kinds (${kinds.join(', ')})`);
    console.log(`  ${pathToFileURL(page).href}`);
    return true;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

/** Hands the page its scene as `virtual:project`, so nothing is read when it opens. */
function projectModule({ id, file, scene }) {
  const virtual = 'virtual:project';
  const resolved = `\0${virtual}`;
  return {
    name: 'project-scene',
    resolveId: (source) => (source === virtual ? resolved : undefined),
    load: (source) =>
      source === resolved
        ? [
            `export const id = ${JSON.stringify(id)};`,
            `export const file = ${JSON.stringify(file)};`,
            `export const scene = ${JSON.stringify(scene)};`,
          ].join('\n')
        : undefined,
  };
}

/**
 * Cuts the element list down to the given kinds. It reads the list as it is
 * written: one `import { ... } from '../elements/...'` line per file, and one
 * `id: Component,` line per kind inside `KINDS = { ... }`. Anything else in
 * that block stops the build, so a change to the file's layout cannot quietly
 * leave elements out of a page.
 */
function onlyKinds(kinds) {
  return {
    name: 'only-kinds',
    enforce: 'pre',
    transform(code, id) {
      if (!id.replace(/\\/g, '/').endsWith('/src/lib/scene/kinds.ts')) return undefined;
      const start = code.indexOf('export const KINDS = {');
      const end = code.indexOf('} satisfies', start);
      if (start < 0 || end < 0) this.error('kinds.ts: could not find `export const KINDS = { ... } satisfies`.');

      const entry = /^\s*(?:'([\w-]+)'|([\w-]+)): (\w+),$/;
      const lines = code.slice(start, end).split('\n').slice(1);
      const entries = [];
      for (const line of lines) {
        if (line.trim() === '') continue;
        const m = line.match(entry);
        if (!m) this.error(`kinds.ts: a line in KINDS is not "id: Component,": ${line.trim()}`);
        entries.push({ kind: m[1] ?? m[2], component: m[3] });
      }
      const missing = kinds.filter((k) => !entries.some((e) => e.kind === k));
      if (missing.length) this.error(`kinds.ts: no element for ${missing.join(', ')}.`);

      const keep = entries.filter((e) => kinds.includes(e.kind));
      const used = new Set(keep.map((e) => e.component));
      const head = code
        .slice(0, start)
        .split('\n')
        .map((line) => {
          const m = line.match(/^import \{ ([^}]+) \} from '(\.\.\/elements\/[^']+)';$/);
          if (!m || m[1].startsWith('type ')) return line;
          const names = m[1].split(',').map((n) => n.trim()).filter((n) => used.has(n));
          return names.length ? `import { ${names.join(', ')} } from '${m[2]}';` : '';
        })
        .join('\n');
      const body = keep.map((e) => `  ${JSON.stringify(e.kind)}: ${e.component},`).join('\n');
      return { code: `${head}export const KINDS = {\n${body}\n${code.slice(end)}`, map: null };
    },
  };
}

/** Names the page after its scene, so a tab or a bookmark says what it is. */
function pageTitle(title) {
  const escaped = String(title).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  return {
    name: 'page-title',
    transformIndexHtml: (html) => html.replace(/<title>.*<\/title>/, `<title>${escaped}</title>`),
  };
}
