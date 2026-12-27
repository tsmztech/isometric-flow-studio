# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.3.1] - 2026-12-27

### Changed
- Remotion 4.0.551.

### Security
- `semver`, which Remotion brings in, is 7.8.6. Earlier versions could be made to hang by a crafted version range (medium severity).

## [0.3.0] - 2026-12-27

### Added
- Words beside a line that say what is travelling along it. A `send` can have a `label`, so a request and its answer say different things: `{ "along": "lookup", "what": "reply", "label": "IP address" }`.
- On a project's page, in Explore, picking an element writes the words beside its lines, and its panel lists what travels each way.
- The skill writes these words for everything a step sends, and shows the same words in its plan.
- `ifs check` names each step that sends something without words, under "Worth a look".

### Changed
- The `label` of a link that steps send something along is shown only while something travels along it, in steps and in videos. In Explore it is shown when an element at either end is picked. Existing diagrams change this way when their page or video is made again; no scene needs changing. A link nothing is sent along keeps its label all the time.
- Text beside lines is a quarter larger in videos.
- An unknown field in a `send` is reported as a problem, as it is everywhere else in a scene.

### Fixed
- In a video, the pause after each step's narration is now the same for every step. Some were about half a second longer.

## [0.2.0] - 2026-12-24

### Changed
- The skill is now `/ifs-diagram`, in `.claude/skills/ifs-diagram/`. It was `/diagram`. The new name matches the `ifs` command and keeps clear of other skills called `diagram`. In a folder set up with an earlier version, delete `.claude/skills/diagram/` by hand; the installer does not remove it.

### Added
- The explorer, a web page showing every element, theme, style, line and motion: https://tsmztech.github.io/isometric-flow-studio/. The README links to it.

## [0.1.1] - 2026-12-21

### Changed
- Remotion 4.0.550 and TypeScript 7.1.2.
- Releases are published from GitHub Actions with npm trusted publishing.

## [0.1.0] - 2026-12-20

First public release.

### Added
- The installer: `npx isometric-flow-studio@latest` sets a folder up with the framework, the `/diagram` skill for Claude Code in `.claude/skills/diagram/`, a `projects/` folder, and a `.gitignore` holding `node_modules/` when the folder has none. Running it again brings the framework and the skill up to date and leaves `projects/` and the `.gitignore` alone.
- The `/diagram` skill: writes a diagram from a prompt, a script or an existing diagram, checks it, builds its page and renders it to video when asked.
- The `ifs` command: `check` (a report and a picture of every step), `page` (the diagram as one HTML file that opens from disk), `video` (a narrated video in 16:9, 1:1 or 9:16) and `narrate` (the narration alone).
- The rendering library: isometric elements drawn as SVG, three themes (`playroom`, `night-shift`, `drafting`) and two render styles (solid and hollow).
- The scene format and its guide, `docs/scene-format.md`.
- Videos carry a quiet corner line and a closing card naming the project; `--no-mark` leaves both out.
- The narration voice (`kokoro-js`) is left out of the first install and installs itself the first time a video is asked for.

[Unreleased]: https://github.com/tsmztech/isometric-flow-studio/compare/v0.3.1...HEAD
[0.3.1]: https://github.com/tsmztech/isometric-flow-studio/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/tsmztech/isometric-flow-studio/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/tsmztech/isometric-flow-studio/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/tsmztech/isometric-flow-studio/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/tsmztech/isometric-flow-studio/releases/tag/v0.1.0
