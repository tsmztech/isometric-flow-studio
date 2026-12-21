# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

First public release.

### Added
- The installer: `npx isometric-flow-studio@latest` sets a folder up with the framework, the `/diagram` skill for Claude Code in `.claude/skills/diagram/`, a `projects/` folder, and a `.gitignore` holding `node_modules/` when the folder has none. Running it again brings the framework and the skill up to date and leaves `projects/` and the `.gitignore` alone.
- The `/diagram` skill: writes a diagram from a prompt, a script or an existing diagram, checks it, builds its page and renders it to video when asked.
- The `ifs` command: `check` (a report and a picture of every step), `page` (the diagram as one HTML file that opens from disk), `video` (a narrated video in 16:9, 1:1 or 9:16) and `narrate` (the narration alone).
- The rendering library: isometric elements drawn as SVG, three themes (`playroom`, `night-shift`, `drafting`) and two render styles (solid and hollow).
- The scene format and its guide, `docs/scene-format.md`.
- The narration voice (`kokoro-js`) is left out of the first install and installs itself the first time a video is asked for.

[Unreleased]: https://github.com/tsmztech/isometric-flow-studio/commits/main
