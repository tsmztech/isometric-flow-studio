# Security Policy

## Reporting a vulnerability

Please do not report security problems through public issues or pull requests.

Use GitHub's private vulnerability reporting instead:

**https://github.com/tsmztech/isometric-flow-studio/security/advisories/new**

Include a description, steps to reproduce, the impact you see, and a suggested fix if you have one. Reports stay private until a fix is available.

## Response timeline

- Acknowledgement: within 72 hours
- Fix or mitigation: within 14 days for critical issues, next release otherwise

Reporters are credited in the release notes unless they prefer to stay anonymous.

## Scope

Isometric Flow Studio is an installer (`bin/ifs.js`), four commands (`scripts/`), a rendering library (`src/`) and a skill for Claude Code (`skill/ifs-diagram/`). Everything runs on the user's own machine. Reports that matter most:

- The installer writing or deleting files outside what it owns in the target folder: `package.json` (made only when missing), `node_modules/`, `.claude/skills/ifs-diagram/`, `projects/` (made only when missing) and `.gitignore` (made only when missing).
- A command writing outside the project's own folder in `projects/`, or a `scene.json` that makes a command run code or read files it should not.
- A page (`projects/<name>/site/<name>.html`) that loads anything from the network or runs content from a scene as script.
- Skill content that would lead Claude Code to send data away, run destructive commands, or act outside making a diagram.
- A published npm package whose contents differ from this repository at the matching tag.

Problems in a dependency (Remotion, Vite, React, kokoro-js) belong with that project, unless the way this project uses it is what makes them exploitable.

## Supported versions

| Version | Supported |
|---------|-----------|
| Latest 0.x release | Yes |
| Older releases | Please upgrade to the latest release |
