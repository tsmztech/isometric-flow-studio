# Contributing to Isometric Flow Studio

Thanks for helping improve Isometric Flow Studio. This is a small project with a simple process.

## Where things live

- `bin/ifs.js` is the installer and the `ifs` command. It uses nothing but Node, so that it starts at once under `npx`.
- `scripts/` holds the four commands the skill runs: `check`, `page`, `video` and `narrate`.
- `src/lib/` is the rendering library: the elements (`elements/`), the scene format and its layout (`scene/`), the themes (`theme/`) and the two render styles (`render/`).
- `src/page/` and `src/player/` are the one-file page; `src/video/` is the video; `src/check/` is the report and the pictures of `ifs check`.
- `skill/ifs-diagram/SKILL.md` is the skill. The installer copies it to `.claude/skills/ifs-diagram/` in the user's folder.
- `docs/scene-format.md` is the guide to writing a scene. `src/lib/scene/types.ts` is the source of truth.
- The [explorer](https://tsmztech.github.io/isometric-flow-studio/) is a built page on the `gh-pages` branch. The maintainer rebuilds it when the elements, themes or motion change.
- `test/fixtures/` holds the scenes the tests and CI build. They do not ship with the package.
- `test/install.test.js` tests the installer against empty folders, with no network.

Nothing a command makes is committed: `projects/` and `check/` are ignored. The repository also holds no `CLAUDE.md` and no `.claude/` folder.

## Development loop

You need Node 22 or later. A video also needs ffmpeg.

```bash
npm ci                 # install the dependencies
npm test               # the installer tests
npm run typecheck      # TypeScript, no output
```

The commands run from a checkout as they do when installed. A path to any scene works:

```bash
node bin/ifs.js check test/fixtures/<name>/scene.json   # the report, and pictures in check/<name>/
node bin/ifs.js page test/fixtures/<name>/scene.json    # the page, one HTML file
```

To try the whole path as a user has it, pack the checkout and set a scratch folder up from the tarball:

```bash
npm pack
IFS_INSTALL_SPEC="$PWD/isometric-flow-studio-<version>.tgz" node bin/ifs.js --target /path/to/scratch
```

## Rules of the library

These hold everywhere in `src/lib/`. A pull request that breaks one will be asked to change.

- **Rendering depends only on its inputs and a time value.** No wall-clock time, no free-running loops, no CSS animations or transitions for anything in the diagram. The page and the video draw the same frame from the same numbers.
- **One projection.** `project()` in `src/lib/projection.ts` is the only place grid coordinates become screen coordinates.
- **Colours come from the theme.** No element holds a literal colour.
- **One light.** Its direction is a constant in `src/lib/shading.ts`.
- **Draw order comes from grid position.** No hand-assigned z-indexes.
- **Elements are built from the shared primitives**, never from pasted SVG, and never branch on the render style. Every element must work in solid and in hollow.
- **Durations live in `src/lib/motion/pacing.ts`.** A scene gives no timings.
- **No diagramming, animation, 3D or CSS utility libraries.**
- **Check visual changes by looking.** Run `ifs check` and look at the pictures, in both styles.

Code style: single quotes, lines up to 100 columns, two spaces. There is no formatter configuration, so please do not run a formatter over files you did not change.

## Pull requests

1. Branch from `main`.
2. Keep `npm test` and `npm run typecheck` green.
3. For a visual change, attach a picture from `ifs check`.
4. If the scene format changed, update `docs/scene-format.md` in the same pull request.
5. Add a line to `CHANGELOG.md` under `[Unreleased]`.
6. Fill in the pull request template.

Commit messages use `feat:`, `fix:`, `docs:`, `test:` or `chore:` with an optional scope, for example `fix(install): ...`.

## Releasing (maintainer)

Releases are published from GitHub Actions, never from a laptop. npm authenticates the workflow through OIDC trusted publishing, so there is no npm token anywhere.

1. Open a pull request that bumps the version in `package.json` (and `package-lock.json`, with `npm version X.Y.Z --no-git-tag-version`) and turns the `[Unreleased]` section of `CHANGELOG.md` into `## [X.Y.Z] - YYYY-MM-DD`. Merge it.
2. On GitHub go to **Actions → Release → Run workflow**, branch `main`, enter the same version, tick **dry_run**. This runs the tests and `npm publish --dry-run` only.
3. Run it again without dry_run. The workflow publishes to npm, tags `vX.Y.Z`, and creates the GitHub release from that version's changelog section.

The workflow refuses to run if the version does not match `package.json`, if the changelog has no section for it, or if the tag or the npm version already exists.

## Reporting problems

- Bugs and feature requests: open an issue using the templates.
- Security issues: see [SECURITY.md](SECURITY.md). Please do not file them as public issues.
