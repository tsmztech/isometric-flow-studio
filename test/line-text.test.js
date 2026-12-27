/**
 * The words beside a line: when they are there, what room they take, and that
 * a video still leaves time for its narration.
 *
 * The library is TypeScript, so it is read through Vite, as the commands do.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { reader } from '../scripts/paths.mjs';

let vite, lib, planVideo, checkScene;
before(async () => {
  vite = await createServer(reader);
  lib = await vite.ssrLoadModule('/src/lib/index.ts');
  ({ checkScene } = await vite.ssrLoadModule('/src/check/report.ts'));
  ({ planVideo } = await vite.ssrLoadModule('/src/video/plan.ts'));
});
after(() => vite.close());

const here = dirname(fileURLToPath(import.meta.url));
const signIn = JSON.parse(readFileSync(join(here, 'fixtures/social-login/scene.json'), 'utf8'));

/** Two elements, a line that carries things and a line that does not. */
const scene = (steps, label) => ({
  elements: [
    { id: 'a', kind: 'browser', at: [0, 0], label: 'A', description: 'A.' },
    { id: 'b', kind: 'server', at: [3, 0], label: 'B', description: 'B.' },
    { id: 'c', kind: 'database', at: [6, 0], label: 'C', description: 'C.' },
  ],
  links: [
    { id: 'ask', from: 'a', to: 'b', ...(label ? { label } : {}) },
    { id: 'still', from: 'b', to: 'c', label: 'HTTPS' },
  ],
  steps: steps.map((beats) => ({ name: 'S', title: 'S', text: 'S.', beats })),
});
const there = [
  { send: { along: 'ask', label: 'name' } },
  { send: { along: 'ask', what: 'reply', label: 'address' } },
];
const shown = (film, time, link = 0) => {
  const words = film.at(time).links[link].words;
  return words && words.opacity > 0.99 ? words.text : undefined;
};

test('words come with what travels, change with the answer and go with the step', () => {
  const film = lib.animateScene(scene([there, [{ pulse: 'c' }]]), { unit: 40 });
  assert.equal(film.at(0).links[0].words.opacity, 0);
  const seen = [];
  for (let t = 0; t < film.duration; t += 0.05) {
    const now = shown(film, t);
    if (now && now !== seen.at(-1)) seen.push(now);
  }
  assert.deepEqual(seen, ['name', 'address']);
  assert.equal(shown(film, film.steps[0].next - 0.01), 'address');
  assert.equal(shown(film, film.steps[1].end), undefined);
});

test('words can be read before an answer takes their place', () => {
  const film = lib.animateScene(scene([there]), { unit: 40 });
  let first, last;
  for (let t = 0; t < film.duration; t += 0.02) {
    if (shown(film, t) !== 'name') continue;
    first ??= t;
    last = t;
  }
  assert.ok(last - first > 0.9, `"name" could be read for ${(last - first).toFixed(2)} s`);
});

test('a sending without words shows the label of its link', () => {
  const film = lib.animateScene(scene([[{ send: 'ask' }]], 'order'), { unit: 40 });
  assert.equal(film.at(0).links[0].words.opacity, 0);
  assert.equal(shown(film, film.steps[0].end), 'order');
});

test('a line nothing travels along keeps its label', () => {
  const film = lib.animateScene(scene([there]), { unit: 40 });
  assert.equal(film.at(0).links[1].words, undefined);
});

test('a scene without words is laid out and played as before', () => {
  const plain = scene([[{ send: 'ask' }, { send: { along: 'ask', what: 'reply' } }]]);
  const film = lib.animateScene(plain, { unit: 40 });
  const still = lib.animateScene(plain, { unit: 40 }, { arrowsFollow: false });
  assert.equal(film.duration, still.duration);
  assert.equal(film.layouts[0].links.find((l) => l.link.id === 'ask').note, undefined);
});

test('in Explore only the lines of the element that is picked are told', () => {
  const s = scene([there]);
  // The line nothing travels along is always told.
  assert.deepEqual([...lib.toldLines(s)], [1]);
  assert.deepEqual([...lib.toldLines(s, 'a')].sort(), [0, 1]);
});

test('a misspelt field in a send is reported', () => {
  assert.deepEqual(lib.validateScene(scene([there])), []);
  const problems = lib.validateScene(scene([[{ send: { along: 'ask', lable: 'name' } }]]));
  assert.equal(problems.length, 1);
  assert.match(problems[0], /lable/);
});

test('no step of a video ends before its narration', () => {
  for (const s of [signIn, scene([there, there]), scene([[...there, ...there]])]) {
    for (const seconds of [0.5, 3, 5, 12]) {
      const spoken = [{ text: 'Said.', paragraph: 0, file: 'x.mp3', seconds }];
      const parts = [spoken, ...s.steps.map(() => spoken)];
      const plan = planVideo(s, { project: 'x', voice: 'x', parts }, { width: 1872, height: 884 }, true);
      plan.parts.forEach((part, k) => {
        const left = part.to - part.from - 0.4 - seconds;
        assert.ok(left >= 0.7 - 1e-6, `part ${k} leaves ${left.toFixed(2)} s after ${seconds} s`);
      });
      // Its beats are over before it rests, so nothing is cut off.
      plan.film.steps.forEach((t) => assert.ok(t.next >= t.end));
    }
  }
});

test('the check names each step that sends something without words', () => {
  const silent = (s) => checkScene(s).look.filter((l) => l.includes('without words'));
  assert.deepEqual(silent(signIn), []);
  assert.deepEqual(silent(scene([[{ send: 'ask' }]], 'order')), []);
  const found = silent(scene([there, [{ send: 'ask' }, { send: { along: 'ask', what: 'reply' } }]]));
  assert.equal(found.length, 1);
  assert.match(found[0], /^Step 2 .*"ask"/);
});
