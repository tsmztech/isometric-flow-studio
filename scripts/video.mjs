/**
 * Renders a project to video, in one or more sizes.
 *
 *   ifs video one-time-code                 wide (16x9)
 *   ifs video one-time-code 16x9 1x1 9x16   the sizes named
 *   ifs video one-time-code all             all three
 *   ifs video one-time-code 9x16 --theme=night-shift --style=hollow
 *
 * A name is a folder in projects/ of the folder the command is run in. The
 * files go to projects/<name>/video/<name>-<size>.mp4, with the theme and
 * style in the name when they are not the usual ones.
 *
 * A video carries a small "Isometric Flow Studio by TSMZ" line in a corner
 * and a closing card of two and a half seconds. --no-mark leaves both out.
 *
 * The narration is recorded first when there is none, or when the scene's
 * text has changed since it was recorded (`ifs narrate`, with --voice= for
 * another of Kokoro's voices). Recordings of your own, measured with
 * `ifs narrate <name> --measure`, are never recorded over: when the text no
 * longer matches them the command stops and says so.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import {
  baseOf,
  findScene,
  readManifest,
  recordingsOf,
  staleness,
  videosOf,
} from './narration.mjs';
import { framework, reader, shown } from './paths.mjs';

const SIZES = ['16x9', '1x1', '9x16'];
const all = process.argv.slice(2);

const flags = all.filter((a) => a.startsWith('--'));
const [name, ...asked] = all.filter((a) => !a.startsWith('--'));
const flag = (key) => flags.find((f) => f.startsWith(`--${key}=`))?.split('=')[1];
const theme = flag('theme') ?? 'playroom';
const style = flag('style') ?? 'solid';
const voice = flag('voice');

if (!name) {
  console.error('Which project? For example: npx ifs video one-time-code');
  process.exit(1);
}
const sizes = asked.includes('all') ? SIZES : asked.length > 0 ? asked : ['16x9'];
const unknown = sizes.find((s) => !SIZES.includes(s));
if (unknown) {
  console.error(`"${unknown}" is not a size. The sizes are ${SIZES.join(', ')}, or "all".`);
  process.exit(1);
}

const found = findScene(name);
if (found.error) {
  console.error(found.error);
  process.exit(1);
}
if ((found.scene.steps ?? []).length === 0) {
  console.error(`${shown(found.file)} has no steps, so there is nothing to tell.`);
  process.exit(1);
}

// The narration must say the scene's words as they are now.
let narration = readManifest(name);
const recordings = recordingsOf(name);
const off = staleness(found.scene, narration, name);
if (off) {
  if (narration && narration.voice === 'recorded') {
    console.error(
      `${off}\nThe recordings in ${shown(recordings)}/ are your own, so they are not recorded over. ` +
        `Record the changed sentences and run: npx ifs narrate ${name} --measure`,
    );
    process.exit(1);
  }
  // A narration recorded again keeps the voice and pace it had, unless a voice is named.
  const [, was, pace] = /^kokoro: ([^,]+)(?:, speed (.+))?$/.exec(narration?.voice ?? '') ?? [];
  const again = [
    ...(voice || was ? [`--voice=${voice ?? was}`] : []),
    ...(pace ? [`--speed=${pace}`] : []),
  ];
  console.log(`${off} Recording it now.`);
  const recorded = spawnSync(
    process.execPath,
    [join(framework, 'scripts/narrate.mjs'), name, ...again],
    { stdio: 'inherit' },
  );
  // The recording said why it stopped. There is no video without it.
  if (recorded.status !== 0) process.exit(recorded.status ?? 1);
  narration = readManifest(name);
} else {
  console.log(`The narration is up to date (${narration.voice}).`);
}

const { bundle } = await import('@remotion/bundler');
const { renderMedia, selectComposition, openBrowser } = await import('@remotion/renderer');

// Only this project's recordings are handed to the renderer.
const publicDir = mkdtempSync(join(tmpdir(), 'video-public-'));
// They keep the path a narration's `file` names them by, from the project's folder.
const served = join(publicDir, relative(baseOf(name), recordings));
mkdirSync(dirname(served), { recursive: true });
cpSync(recordings, served, { recursive: true });

const inputProps = {
  project: name,
  scene: found.scene,
  narration,
  theme,
  style,
  mark: !flags.includes('--no-mark'),
};
const outDir = videosOf(name);
mkdirSync(outDir, { recursive: true });
const suffix =
  (theme === 'playroom' ? '' : `-${theme}`) +
  (style === 'solid' ? '' : `-${style}`);

const serveUrl = await bundle({ entryPoint: join(framework, 'src/video/index.ts'), publicDir });
const browser = await openBrowser('chrome');
const made = [];
try {
  for (const size of sizes) {
    const composition = await selectComposition({
      serveUrl,
      id: `project-${size}`,
      inputProps,
      puppeteerInstance: browser,
      logLevel: 'error',
    });
    const output = join(outDir, `${name}-${size}${suffix}.mp4`);
    const seconds = composition.durationInFrames / composition.fps;
    console.log(
      `Rendering ${size}: ${composition.width}×${composition.height}, ${seconds.toFixed(0)} s…`,
    );
    const started = Date.now();
    await renderMedia({
      composition,
      serveUrl,
      codec: 'h264',
      outputLocation: output,
      inputProps,
      puppeteerInstance: browser,
      logLevel: 'error',
    });
    made.push({
      output,
      seconds,
      took: (Date.now() - started) / 1000,
      width: composition.width,
      height: composition.height,
    });
  }
} finally {
  await browser.close({ silent: true });
  rmSync(publicDir, { recursive: true, force: true });
  rmSync(serveUrl, { recursive: true, force: true });
}

console.log(`\nVideos (${made.length}), theme ${theme}, style ${style}:`);
for (const v of made) {
  const mb = statSync(v.output).size / 1e6;
  const m = Math.floor(v.seconds / 60);
  const s = String(Math.round(v.seconds % 60)).padStart(2, '0');
  console.log(
    `  ${shown(v.output)}  ${m}:${s}, ${mb.toFixed(1)} MB, rendered in ${v.took.toFixed(0)} s`,
  );
}

// When each step is on, so that a frame can be taken from every one of them. The seconds in
// the narration's file are each sentence's length; the video adds pauses and the diagram's
// own movement, so the starts cannot be worked out from them.
if (made.length > 0) {
  const { createServer } = await import('vite');
  const vite = await createServer(reader);
  try {
    const { planFor } = await vite.ssrLoadModule('/src/video/narrations.ts');
    const { parts, captions } = planFor(inputProps, made[0].width, made[0].height);
    const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
    console.log('\nWhen each step is on, and a second at which it is at rest (for a frame):');
    for (const part of parts) {
      const what = part.step < 0 ? 'intro  ' : `step ${String(part.step + 1).padEnd(2)}`;
      // Late in the step, when the diagram has stopped moving, but while its last words are
      // still on screen: the last step's speech ends before the video does.
      const said = captions.filter((c) => c.from >= part.from && c.from < part.to).pop();
      const late = part.to - 1.5;
      const shown = said ? Math.max(said.from, Math.min(late, said.to - 0.7)) : late;
      const rest = Math.max(part.from, shown);
      console.log(`  ${what}  ${clock(part.from)} to ${clock(part.to)}  at rest at ${rest.toFixed(0)} s`);
    }
  } catch (error) {
    console.log(`\nThe steps' times could not be worked out: ${error.message}`);
  } finally {
    await vite.close();
  }
}
process.exit(0);
