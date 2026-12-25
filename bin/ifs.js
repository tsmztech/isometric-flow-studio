#!/usr/bin/env node
/**
 * The command of Isometric Flow Studio.
 *
 *   npx isometric-flow-studio@latest     set a folder up: the framework and the skill
 *   npx ifs check <project>              check a scene and take a picture of every step
 *   npx ifs page <project>               write the project's page, one HTML file
 *   npx ifs video <project>              render the project to video
 *   npx ifs narrate <project>            record the narration alone
 *
 * Setting a folder up installs this package into it, copies the skill to
 * .claude/skills/ifs-diagram/, makes projects/ and, when the folder has none, a
 * .gitignore. Running it again brings the framework and the skill up to date
 * and leaves projects/ and the .gitignore alone.
 *
 * This file uses nothing but Node, so that it starts at once under npx.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const framework = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(framework, 'package.json'), 'utf8'));
const COMMANDS = ['check', 'page', 'video', 'narrate'];
/** The package that speaks a video's narration. Only a video uses it. */
const VOICE = 'kokoro-js';

/** Draws lines of text in a box, for a note that must not be missed. */
function boxed(title, lines) {
  const width = Math.max(title.length + 2, ...lines.map((l) => l.length));
  return [
    `┌─ ${title} ${'─'.repeat(width - title.length - 1)}┐`,
    ...lines.map((l) => `│ ${l.padEnd(width)} │`),
    `└${'─'.repeat(width + 2)}┘`,
  ].join('\n');
}

const VOICE_NOTE =
  '\n' +
  boxed('Videos: one part is not installed yet', [
    `The voice that narrates a video (${VOICE}, about 750 MB) was left out,`,
    'because only videos use it. Diagrams and their pages need nothing more.',
    '',
    'It installs itself the first time you ask for a video.',
    'To have it ready now instead:',
    '',
    `  npm install ${VOICE}`,
    '',
    'A video also needs ffmpeg on this machine.',
  ]);

const HELP = `Isometric Flow Studio ${pkg.version}

Set a folder up, or bring it up to date:
  npx ${pkg.name}@latest [--target <folder>]

Then, in Claude Code in that folder:
  /ifs-diagram how a password reset works

The commands the skill runs, which you can run yourself:
  npx ifs check <project>     check a scene; pictures of every step (--no-pictures)
  npx ifs page <project>      write projects/<project>/site/<project>.html (or: all)
  npx ifs video <project>     render a narrated video (16x9 1x1 9x16, or: all)
  npx ifs narrate <project>   record the narration alone (--voice=, --speed=)

A project is a folder in projects/ holding a scene.json. check and page also
take a path to any scene .json file. --theme= and --style= choose the look.
A video carries a small corner line and a closing card; --no-mark leaves them out.

  --help, -h       this text
  --version, -v    the version
`;

const args = process.argv.slice(2);
const [first, ...rest] = args;

if (args.includes('--help') || args.includes('-h') || first === 'help') {
  console.log(HELP);
  process.exit(0);
}
if (first === '--version' || first === '-v') {
  console.log(pkg.version);
  process.exit(0);
}

if (COMMANDS.includes(first)) {
  const done = spawnSync(process.execPath, [join(framework, 'scripts', `${first}.mjs`), ...rest], {
    stdio: 'inherit',
  });
  process.exit(done.status ?? 1);
}

if (first === 'install' || first === undefined || first.startsWith('--')) {
  const flags = first === 'install' ? rest : args;
  // Started from a folder's own copy with no word, the command explains itself:
  // setting up again is asked for by name, or by npx with @latest.
  if (first === undefined && installedIn(process.cwd())) {
    console.log(HELP);
    process.exit(0);
  }
  process.exit(install(flags));
}

console.error(`"${first}" is not a command. The commands are ${COMMANDS.join(', ')}.\n`);
console.error(HELP);
process.exit(1);

/** Whether this file is the copy installed in a folder's own node_modules. */
function installedIn(folder) {
  return framework === join(resolve(folder), 'node_modules', pkg.name);
}

/** Sets a folder up. Returns the exit code. */
function install(flags) {
  const at = flags.indexOf('--target');
  if (at >= 0 && !flags[at + 1]) {
    console.error('--target needs a folder, for example: --target my-diagrams');
    return 1;
  }
  const unknown = flags.find((f, k) => f !== '--target' && (at < 0 || k !== at + 1));
  if (unknown) {
    console.error(`"${unknown}" is not an option here. See: npx ${pkg.name} --help`);
    return 1;
  }
  const target = resolve(at >= 0 ? flags[at + 1] : '.');
  if (target.split(sep).includes('node_modules')) {
    console.error(`${target} is inside node_modules. Choose the folder your diagrams will live in.`);
    return 1;
  }
  mkdirSync(target, { recursive: true });
  console.log(`Isometric Flow Studio ${pkg.version}\nSetting up ${target}\n`);

  // 1. The folder becomes an npm project when it is not one, so the framework has a home.
  const manifest = join(target, 'package.json');
  if (!existsSync(manifest)) {
    const name =
      basename(target)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'diagrams';
    writeFileSync(manifest, JSON.stringify({ name, private: true }, null, 2) + '\n');
    console.log('  made package.json');
  }

  // 2. The framework, at the version of this command. A test may name another source.
  const spec = process.env.IFS_INSTALL_SPEC || `${pkg.name}@${pkg.version}`;
  console.log(`  installing the framework (${spec}); the first time takes a few minutes…`);
  const npm = spawnSync('npm', ['install', spec, '--no-fund', '--no-audit', '--loglevel=error'], {
    cwd: target,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (npm.status !== 0) {
    console.error('\nnpm could not install the framework. Nothing else was changed.');
    return 1;
  }

  // 3. The skill, replaced whole so that an update leaves no old file behind.
  const skill = join(target, '.claude', 'skills', 'ifs-diagram');
  rmSync(skill, { recursive: true, force: true });
  cpSync(join(framework, 'skill', 'ifs-diagram'), skill, { recursive: true });
  // The format's guide is kept once in the framework and read from beside the skill.
  cpSync(join(framework, 'docs', 'scene-format.md'), join(skill, 'scene-format.md'));
  console.log('  put the skill in .claude/skills/ifs-diagram/');

  // 4. Where the diagrams go. Never touched when it is there.
  const projects = join(target, 'projects');
  if (!existsSync(projects)) {
    mkdirSync(projects);
    console.log('  made projects/');
  }

  // 5. So that git does not take the framework in. One that is there is the user's own.
  const ignore = join(target, '.gitignore');
  if (!existsSync(ignore)) {
    writeFileSync(ignore, 'node_modules/\n');
    console.log('  made .gitignore');
  }

  console.log(`
Done. Open Claude Code in this folder and ask for a diagram:

  /ifs-diagram how a password reset works

Each diagram is a folder in projects/, with its page at
projects/<name>/site/<name>.html: one file that opens from disk.
More: npx ifs --help`);
  if (!existsSync(join(target, 'node_modules', VOICE))) console.log(VOICE_NOTE);
  return 0;
}
