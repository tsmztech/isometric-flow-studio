/**
 * Records the narration of a project, one sentence to a file, and writes down
 * how long each recording is. The video takes the length of every step from
 * these numbers.
 *
 *   ifs narrate one-time-code
 *   ifs narrate one-time-code --voice=bf_emma --speed=0.9
 *
 * A name is a folder in projects/ of the folder the command is run in. What
 * is spoken is the scene's intro and each step's text, exactly as written.
 *
 * The voice is Kokoro's, a speech model that runs on this machine (the
 * package kokoro-js). The package is not part of the first install: this
 * command installs it the first time it is needed. It fetches its model once,
 * about 90 MB. The voice is
 * Heart (af_heart) unless another of Kokoro's is named. To use a recorded
 * voice, replace the files in projects/<name>/narration/ under the same names
 * and run with --measure, which keeps the files and only measures them again.
 *
 * The recordings go to projects/<name>/narration/ and their lengths to
 * projects/<name>/narration.json.
 *
 * Needs ffmpeg with ffprobe.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, sep } from 'node:path';
import {
  baseOf,
  findScene,
  manifestOf,
  recordingsOf,
  spokenParts,
} from './narration.mjs';
import { framework, shown } from './paths.mjs';

/** The package that speaks, and the versions of it this framework was made with. */
const VOICE = 'kokoro-js';
const VOICE_RANGE = JSON.parse(readFileSync(join(framework, 'package.json'), 'utf8'))
  .devDependencies[VOICE];
/** The folder whose node_modules holds this framework: where the voice goes too. */
const installedAt =
  basename(dirname(framework)) === 'node_modules' ? dirname(dirname(framework)) : framework;
/** Whether the voice's package is where this framework will look for it. */
const hasVoice = () => existsSync(join(installedAt, 'node_modules', VOICE, 'package.json'));

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const flag = (key) =>
  process.argv
    .slice(2)
    .find((a) => a.startsWith(`--${key}=`))
    ?.split('=')[1];
const measureOnly = process.argv.includes('--measure');
const project = args[0];
const voice = flag('voice') ?? args[1] ?? 'af_heart';
const speed = Number(flag('speed') ?? 1);
if (!project) {
  console.error('Which project? For example: npx ifs narrate one-time-code');
  process.exit(1);
}
if (!(speed > 0)) {
  console.error('--speed must be a number above 0, for example --speed=0.9');
  process.exit(1);
}
const found = findScene(project);
if (found.error) {
  console.error(found.error);
  process.exit(1);
}
const scene = found.scene;

// Both tools come with ffmpeg. Without them nothing can be recorded or measured.
for (const tool of ['ffmpeg', 'ffprobe']) {
  try {
    execFileSync(tool, ['-version'], { stdio: 'ignore' });
  } catch {
    console.error(`The narration needs ${tool}, which is part of ffmpeg. Install ffmpeg and run this again.`);
    process.exit(1);
  }
}

// The voice's package is not part of the first install, because only a video uses it. It is
// installed here the first time it is wanted, before anything is removed, so that a folder
// where that fails loses nothing.
if (!measureOnly && !hasVoice()) {
  const spec = process.env.IFS_VOICE_SPEC || `${VOICE}@${VOICE_RANGE}`;
  console.log(
    `The voice that narrates a video (${VOICE}) is not installed in this folder yet.\n` +
      'Installing it now, once: about 750 MB, which takes a few minutes…',
  );
  const npm = spawnSync('npm', ['install', spec, '--no-fund', '--no-audit', '--loglevel=error'], {
    cwd: installedAt,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (npm.status !== 0 || !hasVoice()) {
    console.error(
      `\nnpm could not install ${VOICE}, so nothing was recorded and nothing was changed.\n` +
        `Install it yourself and run this again: npm install ${VOICE}`,
    );
    process.exit(1);
  }
  console.log('The voice is installed.\n');
}

const out = recordingsOf(project);
const base = baseOf(project);
if (!measureOnly) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const seconds = (f) =>
  Number(
    execFileSync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'csv=p=0',
      f,
    ])
      .toString()
      .trim(),
  );

// Kokoro leaves up to a second of silence around what it says. The video sets its own
// pauses, so all but a breath of it is cut: 0.04 s before the first sound, 0.1 s after the last.
const TRIM =
  'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,areverse,' +
  'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.1,areverse';
// Kokoro's sentences differ in loudness. Every one is brought to the same.
const LEVEL = 'loudnorm=I=-16:TP=-1.5:LRA=11';

let kokoro = null;
/** Says one sentence into a sound file and returns the file. */
async function say(text, to) {
  if (!kokoro) {
    const { KokoroTTS } = await import('kokoro-js');
    kokoro = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
      dtype: 'q8',
      device: 'cpu',
    });
    if (!(voice in kokoro.voices)) {
      console.error(
        `Kokoro has no voice "${voice}". Its voices: ${Object.keys(kokoro.voices).join(', ')}`,
      );
      process.exit(1);
    }
  }
  const file = `${to}.wav`;
  await (await kokoro.generate(text, { voice, speed })).save(file);
  return file;
}

const parts = [];
for (const [part, said] of spokenParts(scene).entries()) {
  const made = [];
  for (const [k, s] of said.entries()) {
    const name = `${part === 0 ? 'intro' : `step-${String(part).padStart(2, '0')}`}-${k + 1}.mp3`;
    const mp3 = join(out, name);
    if (!measureOnly) {
      // Curly and straight quotes are not read aloud, and make some voices pause oddly.
      const raw = await say(s.text.replace(/["“”]/g, ''), join(out, 'take'));
      execFileSync('ffmpeg', [
        '-y',
        '-loglevel',
        'error',
        '-i',
        raw,
        '-af',
        `${TRIM},${LEVEL}`,
        '-ac',
        '1',
        '-ar',
        '44100',
        '-b:a',
        '96k',
        mp3,
      ]);
      rmSync(raw);
    } else if (!existsSync(mp3)) {
      console.error(`Missing recording: ${mp3}`);
      process.exit(1);
    }
    made.push({
      text: s.text,
      paragraph: s.paragraph,
      file: relative(base, mp3).split(sep).join('/'),
      seconds: Math.round(seconds(mp3) * 1000) / 1000,
    });
  }
  parts.push(made);
}

const manifest = manifestOf(project);
const pace = speed === 1 ? '' : `, speed ${speed}`;
writeFileSync(
  manifest,
  JSON.stringify(
    { project, voice: measureOnly ? 'recorded' : `kokoro: ${voice}${pace}`, parts },
    null,
    2,
  ) + '\n',
);
const total = parts.flat().reduce((sum, s) => sum + s.seconds, 0);
console.log(
  `${parts.flat().length} sentences, ${total.toFixed(1)} s of speech, in ${readdirSync(out).length} files.\nWrote ${shown(manifest)}`,
);
