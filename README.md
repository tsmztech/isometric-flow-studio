# Isometric Flow Studio

> Describe how something works. Get an isometric diagram that plays step by step, as a page you can share and a narrated video.

[![npm](https://img.shields.io/npm/v/isometric-flow-studio)](https://www.npmjs.com/package/isometric-flow-studio)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![CI](https://github.com/tsmztech/isometric-flow-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/tsmztech/isometric-flow-studio/actions/workflows/ci.yml)

<p align="center">
  <img src="docs/media/social-login-playroom.png" width="32%" alt="The last step of a sign-in diagram in the playroom theme: a browser, a website, an identity provider and a session store on a light isometric grid, joined by arrows, with words beside the two lines in use.">
  <img src="docs/media/social-login-night-shift.png" width="32%" alt="The same step in the night-shift theme, on a dark grid.">
  <img src="docs/media/social-login-drafting.png" width="32%" alt="The same step in the drafting theme, in muted paper colours.">
</p>
<p align="center"><sub>One scene, three themes: <code>playroom</code>, <code>night-shift</code> and <code>drafting</code>.</sub></p>

**Isometric Flow Studio** runs inside [Claude Code](https://claude.com/claude-code). You ask for a diagram in a sentence, paste a script, or hand over an architecture diagram you already have. A skill plans the steps, writes the diagram as one data file, checks it by looking at pictures of every step, and gives you:

- **a page**: one HTML file that opens from disk in any browser, where the viewer steps through the diagram and picks the theme;
- **a video**, when you ask for one: narrated by a voice that runs on your machine, in wide, square or tall.

Nothing is drawn by hand and nothing is sent to a drawing service. The diagram is data, and the same data makes the page and the video.

## Explore the elements and themes

Want to see what a diagram can hold before you make one? **[Open the explorer](https://tsmztech.github.io/isometric-flow-studio/)**. It runs in your browser, with nothing to install:

- all 98 elements, with search, their options, and a name to copy into your prompt;
- the three themes and two styles, side by side;
- the lines, groups, labels and motion a diagram can use;
- a finished diagram to step through.

## Quickstart

Run this in the folder where your diagrams will live. An empty folder works.

```bash
npx isometric-flow-studio@latest
```

Then open Claude Code in that folder and ask:

```
/ifs-diagram how a password reset works
```

The skill shows a short plan and a name for the project, and waits for your go. Then it writes the diagram, checks it, and hands you a link to the page.

The command sets up five things, all inside the folder: a `package.json`, the framework in `node_modules/`, the skill in `.claude/skills/ifs-diagram/`, an empty `projects/` folder, and a `.gitignore` that keeps `node_modules/` out of git. A `.gitignore` that is already there is left as it is. If Claude Code was already open there, start a new session so that it finds the skill.

## What you can ask for

| You give | What happens |
|----------|--------------|
| A prompt: `/ifs-diagram how a CDN serves an image` | The skill chooses the parts and the steps. |
| A script: the text someone will read or hear | The steps follow your words, in your order. |
| A diagram you have: a picture or Mermaid | Its boxes, lines and groups are redrawn, and steps are added. |
| A change: `/ifs-diagram in checkout, add a cache before the database` | The project is changed, checked and built again. |
| A video: `/ifs-diagram make a video of checkout` | The narration is recorded and the video rendered. |

A diagram holds at most 15 parts and 12 steps, so that every step stays readable.

## What a project is

Each diagram is a folder in `projects/`, and everything made for it stays there:

```
projects/checkout/
  scene.json           the diagram, as data
  site/checkout.html   the page: one file, opens from disk
  check/               a picture of every step
  narration.json       what the video says
  narration/           the recordings
  video/               the videos
```

To share a diagram, send `site/<name>.html`. It holds the diagram and everything it needs, and loads nothing from the network.

## Video

Ask the skill for a video, or run the command yourself:

```bash
npx ifs video checkout                # wide, 16:9
```

```bash
npx ifs video checkout 1x1 9x16       # square and tall
```

```bash
npx ifs video checkout --theme=night-shift
```

Two things to know before the first one:

- **The voice is not part of the first install**, because only videos use it and it is about 750 MB. It installs itself the first time you ask for a video. To have it ready beforehand, run `npm install kokoro-js` in the folder.
- **A video needs [ffmpeg](https://ffmpeg.org) on your machine.** The page and the check do not.

The narration is spoken by [Kokoro](https://github.com/hexgrad/kokoro), a speech model that runs on your machine. No text or sound leaves it.

## The commands

The skill runs these for you. You can run them yourself too.

| Command | What it does |
|---------|--------------|
| `npx ifs check <project>` | Checks a scene and writes a picture of every step. `--no-pictures` gives the report alone. |
| `npx ifs page <project>` | Writes `projects/<project>/site/<project>.html`. `all` builds every project. |
| `npx ifs video <project> [16x9 1x1 9x16 \| all]` | Renders a narrated video. |
| `npx ifs narrate <project>` | Records the narration alone. `--voice=` and `--speed=` change it. |

`--theme=` takes `playroom`, `night-shift` or `drafting`. `--style=` takes `solid` or `hollow`. A video carries a small "Isometric Flow Studio by TSMZ" line in a corner and a short closing card; `--no-mark` leaves both out. `check` and `page` also take a path to any scene `.json` file.

To write or change a scene by hand, the format is described in [docs/scene-format.md](docs/scene-format.md).

## What you need

- **Node.js 22 or later.**
- **Claude Code**, for the `/ifs-diagram` skill. The commands work without it on a scene you write yourself.
- **ffmpeg**, for video only.
- **Disk space.** The first check downloads the browser that takes the pictures, about 140 MB. With the voice and its model the folder comes to about 1.4 GB.

## Updating

Run the same command again in the folder:

```bash
npx isometric-flow-studio@latest
```

It updates the framework and the skill. It does not touch `projects/`.

## Licences of what this uses

Isometric Flow Studio is MIT. Three things it uses have terms of their own, and they apply to you when you use it:

- **[Remotion](https://www.remotion.dev)** takes the check's pictures and renders the video. It is **not MIT**. It is free for individuals, for non-profit organisations and for companies of up to three people. A larger for-profit company needs a [Remotion company licence](https://www.remotion.pro/license). Read [Remotion's licence](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md) to see where you stand; this note is a summary and not the terms.
- **Kokoro**, the voice, and `kokoro-js`, which runs it, are Apache 2.0.
- **ffmpeg** is installed by you and is not shipped here. Its licence depends on the build you install.

## Known security notices

`npm audit` in an installed folder reports notices that sit inside Remotion's own tooling and, once the voice is installed, inside the packages it brings with it. None of them has a fix that can be installed yet without breaking the video. They concern the machine that renders, which reads only the scenes you give it. A page you share contains none of that code.

To report a security problem in this project, see [SECURITY.md](SECURITY.md).

## Contributing

Bug reports and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) says how the project is laid out and how to run the checks.

## Licence

[MIT](LICENSE) © Tapas Mukherjee
