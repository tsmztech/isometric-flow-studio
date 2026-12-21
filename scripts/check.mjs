/**
 * Checks a scene from the command line: prints what is wrong with it, what
 * the layout could not keep apart and how well its elements are placed, and
 * writes a picture of every step to look at.
 *
 *   ifs check checkout-queue
 *   ifs check path/to/a-scene.json
 *   ifs check checkout-queue --no-pictures
 *   ifs check checkout-queue --theme=night-shift --style=hollow
 *
 * A name is a folder in projects/ of the folder the command is run in; anything ending in .json is a file. A
 * project's pictures go to projects/<name>/check/, and a file's to
 * check/<name>/: whole.png, then step-01.png and so
 * on, each a step as it rests when it is over.
 *
 * The command ends with 1 when the scene itself has something wrong, and
 * with 0 otherwise, also when the report has things worth a look.
 *
 * The report comes from src/check/report.ts, loaded through Vite so that it
 * is the same code the page runs. The pictures are Remotion stills.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { framework, home, projectOf, reader, shown } from './paths.mjs';

const flags = process.argv.slice(2).filter((a) => a.startsWith('--'));
const [target] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const flag = (name) => flags.find((f) => f.startsWith(`--${name}=`))?.split('=')[1];
const pictures = !flags.includes('--no-pictures');
const theme = flag('theme') ?? 'playroom';
const style = flag('style') ?? 'solid';

if (!target) {
  console.error('Which scene? For example: npx ifs check checkout-queue');
  process.exit(1);
}
const isFile = target.endsWith('.json');
const file = isFile ? resolve(target) : join(projectOf(target), 'scene.json');
const name = isFile ? basename(file, '.json') : target;
if (!existsSync(file)) {
  console.error(`There is no scene at ${shown(file)}.`);
  process.exit(1);
}

let data;
try {
  data = JSON.parse(readFileSync(file, 'utf8'));
} catch (error) {
  console.error(`${shown(file)} is not valid JSON: ${error.message}`);
  process.exit(1);
}

// The report: the library's own code, read the way the page reads it.
const { createServer } = await import('vite');
const vite = await createServer(reader);
let report;
try {
  const { checkScene, reportText } = await vite.ssrLoadModule('/src/check/report.ts');
  report = checkScene(data);
  console.log(reportText(shown(file), report).join('\n'));
} finally {
  await vite.close();
}

if (!report.drawable) process.exit(1);

if (pictures) {
  const out = isFile ? join(home, 'check', name) : join(projectOf(name), 'check');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const { bundle } = await import('@remotion/bundler');
  const { renderStill, selectComposition, openBrowser } = await import('@remotion/renderer');
  // The pictures need no recordings, so the renderer is handed an empty folder to serve.
  const nothing = mkdtempSync(join(tmpdir(), 'check-public-'));
  const serveUrl = await bundle({
    entryPoint: join(framework, 'src/video/index.ts'),
    publicDir: nothing,
  });
  const browser = await openBrowser('chrome');
  const files = [];
  try {
    for (let step = -1; step < report.counts.steps; step++) {
      const inputProps = { scene: data, step, name, theme, style };
      const composition = await selectComposition({
        serveUrl,
        id: 'check',
        inputProps,
        puppeteerInstance: browser,
        logLevel: 'error',
      });
      const output = join(
        out,
        step < 0 ? 'whole.png' : `step-${String(step + 1).padStart(2, '0')}.png`,
      );
      await renderStill({
        composition,
        serveUrl,
        output,
        inputProps,
        puppeteerInstance: browser,
        logLevel: 'error',
      });
      files.push(output);
    }
  } finally {
    await browser.close({ silent: true });
    rmSync(nothing, { recursive: true, force: true });
    rmSync(serveUrl, { recursive: true, force: true });
  }
  console.log(`\nPictures (${files.length}) in ${shown(out)}/`);
  for (const f of files) console.log(`  ${shown(f)}`);
}

process.exit(report.problems.length > 0 ? 1 : 0);
