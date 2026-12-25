/**
 * The installer, run for real against empty folders.
 *
 * The framework itself is not fetched: IFS_INSTALL_SPEC names a stand-in
 * package on disk, so the test needs no network and takes a few seconds.
 * What is tested is everything the installer does around `npm install`.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ifs = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'ifs.js');
const work = mkdtempSync(join(tmpdir(), 'ifs-test-'));
after(() => rmSync(work, { recursive: true, force: true }));

// A stand-in for the framework: a package of the same name with nothing in it.
const standIn = join(work, 'stand-in');
mkdirSync(standIn);
writeFileSync(
  join(standIn, 'package.json'),
  JSON.stringify({ name: 'isometric-flow-studio', version: '0.0.0' }),
);

const run = (cwd, ...args) =>
  spawnSync(process.execPath, [ifs, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, IFS_INSTALL_SPEC: standIn },
  });
const folder = (name) => {
  const made = join(work, name);
  mkdirSync(made);
  return made;
};

test('sets an empty folder up', () => {
  const at = folder('Empty Folder');
  const done = run(at);
  assert.equal(done.status, 0, done.stderr);
  const manifest = JSON.parse(readFileSync(join(at, 'package.json'), 'utf8'));
  assert.equal(manifest.name, 'empty-folder');
  assert.equal(manifest.private, true);
  assert.ok(manifest.dependencies['isometric-flow-studio']);
  assert.ok(existsSync(join(at, 'node_modules', 'isometric-flow-studio', 'package.json')));
  assert.ok(existsSync(join(at, '.claude', 'skills', 'ifs-diagram', 'SKILL.md')));
  assert.ok(existsSync(join(at, '.claude', 'skills', 'ifs-diagram', 'scene-format.md')));
  assert.ok(existsSync(join(at, 'projects')));
  assert.equal(readFileSync(join(at, '.gitignore'), 'utf8'), 'node_modules/\n');
  assert.match(done.stdout, /\/ifs-diagram/);
});

test('keeps a .gitignore that is there', () => {
  const at = folder('has-gitignore');
  writeFileSync(join(at, '.gitignore'), 'dist\n');
  const done = run(at);
  assert.equal(done.status, 0, done.stderr);
  assert.equal(readFileSync(join(at, '.gitignore'), 'utf8'), 'dist\n');
  assert.doesNotMatch(done.stdout, /made \.gitignore/);
});

test('keeps a package.json that is there', () => {
  const at = folder('has-manifest');
  writeFileSync(join(at, 'package.json'), JSON.stringify({ name: 'mine', version: '3.0.0' }));
  assert.equal(run(at).status, 0);
  const manifest = JSON.parse(readFileSync(join(at, 'package.json'), 'utf8'));
  assert.equal(manifest.name, 'mine');
  assert.equal(manifest.version, '3.0.0');
});

test('a second run renews the skill and leaves projects alone', () => {
  const at = folder('twice');
  assert.equal(run(at).status, 0);
  const scene = join(at, 'projects', 'mine', 'scene.json');
  mkdirSync(dirname(scene), { recursive: true });
  writeFileSync(scene, '{"elements":[]}');
  const stale = join(at, '.claude', 'skills', 'ifs-diagram', 'old-file.md');
  writeFileSync(stale, 'from an earlier version');
  const skill = join(at, '.claude', 'skills', 'ifs-diagram', 'SKILL.md');
  writeFileSync(skill, 'changed by hand');

  assert.equal(run(at, 'install').status, 0);
  assert.equal(readFileSync(scene, 'utf8'), '{"elements":[]}');
  assert.ok(!existsSync(stale));
  assert.notEqual(readFileSync(skill, 'utf8'), 'changed by hand');
});

test('--target sets another folder up, making it when it is not there', () => {
  const from = folder('elsewhere');
  const at = join(work, 'made-by-target');
  assert.equal(run(from, '--target', at).status, 0);
  assert.ok(existsSync(join(at, '.claude', 'skills', 'ifs-diagram', 'SKILL.md')));
  assert.ok(!existsSync(join(from, 'package.json')));
});

test('other skills in the folder are not touched', () => {
  const at = folder('other-skills');
  const other = join(at, '.claude', 'skills', 'other', 'SKILL.md');
  mkdirSync(dirname(other), { recursive: true });
  writeFileSync(other, 'another skill');
  assert.equal(run(at).status, 0);
  assert.equal(readFileSync(other, 'utf8'), 'another skill');
});

test('--help and --version say what they should and change nothing', () => {
  const at = folder('help');
  const help = run(at, '--help');
  assert.equal(help.status, 0);
  assert.match(help.stdout, /npx ifs check/);
  const version = run(at, '--version');
  assert.match(version.stdout.trim(), /^\d+\.\d+\.\d+$/);
  assert.ok(!existsSync(join(at, 'package.json')));
});

test('an unknown word or option is refused and changes nothing', () => {
  const at = folder('refused');
  assert.equal(run(at, 'nonsense').status, 1);
  assert.equal(run(at, '--nonsense').status, 1);
  assert.equal(run(at, '--target').status, 1);
  assert.ok(!existsSync(join(at, 'package.json')));
});

test('a command without a project says which one is missing', () => {
  const at = folder('no-project');
  const done = run(at, 'check');
  assert.equal(done.status, 1);
  assert.match(done.stderr, /Which scene\?/);
});
