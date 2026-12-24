# devloop-rn-sandbox

Expo app used as the target repository for [cao-devloop-kit](https://github.com/jedikim/cao-devloop-kit).

## What is here

- the repository root: a small Expo (React Native) app;
- `tools/langfuse-test/`: TypeScript scripts that send traces, prompts, datasets and scores to a local Langfuse (see its README);
- `infra/langfuse/`: scripts that install and start that local Langfuse with Docker Compose;
- `tools/agentplay/`: `view.sh`, which starts the agentplay session viewer on demand;
- `tools/tauri-player/`: a Tauri 2 player app (React, Vite, TypeScript) for `.youstory` files, and
  `scripts/make-sample.mjs`, which writes a small sample `.youstory` file;
- `doc-tasks/`: one folder of task records per finished Story.
- `.tool-versions`: pins the project's Python (3.14.3) and Rust (1.100.1) versions for mise.
- `rust-toolchain.toml`: pins the same Rust version for rustup, with rustfmt and clippy. Change the
  Rust version in both files together: CI fails when they differ.

## Checks

```bash
npm ci && npm test && npm run typecheck && npm run build                  # root app
node --test tools/tauri-player/scripts/                                    # .youstory packing
(cd tools/langfuse-test && npm ci && npm run lint && npm run typecheck && npm test)   # the tool
(cd tools/tauri-player && npm ci && npm run typecheck && npm test && npm run build)   # player page
(cd tools/tauri-player/src-tauri && cargo check && cargo test)   # with Rust, after the page build
```

## Claude Code plugins

`.claude/settings.json` enables two Claude Code plugins for this project. Each comes from a
marketplace pinned to a full commit SHA:

- `pstack@cursor-plugins` (`cursor/plugins`): skills such as `poteto-mode`, `tdd` and the
  `principle-*` skills, plus agents.
- `egm@egm` (`google/elephant-goldfish-model`): skills such as `egm-brainstorm`, `egm-draft`
  and `egm-review`, plus agents.

Neither plugin declares hooks or MCP servers at the pinned commits. Requires Claude Code
v2.1.324 or later (marketplaces pinned by commit SHA); check with `claude --version`.

The settings only enable the plugins; they do not install them. Every contributor does both
steps once in each clone:

1. Start `claude` in the repository folder and trust the folder. This registers the two
   marketplaces from `.claude/settings.json`; it does not install the plugins.
2. Install both plugins at project scope, then run `/reload-plugins` or start a new session:

   ```bash
   claude plugin install pstack@cursor-plugins --scope project
   claude plugin install egm@egm --scope project
   ```

3. Check: `claude plugin marketplace list` shows `cursor-plugins` and `egm`, and
   `claude plugin list` shows both plugins. In a new session the skills appear in the `/` menu.
   A project-scope install writes to `.claude/settings.json`, but both entries are already
   there, so no change in content is expected. Check with `git diff .claude/settings.json`: if
   the file was only reformatted, discard it (`git checkout -- .claude/settings.json`), and never
   commit any other key that was added.

The plugins are enabled for this project only (project scope); no user-scope or machine-wide
install is needed. Claude Code may still keep downloaded copies of the marketplaces and plugins
in its own folder in your home directory, as it does for any plugin.

`poteto-mode` runs only when invoked by name (`/poteto-mode`). To move a pin, change the `ref`
in `.claude/settings.json` and the expected value in `claude-settings.test.ts`.

Caution: skills and agents run with the session's tools, so read a skill before invoking it.
The manually invoked pstack skill `make-bot-ui` suggests a privileged install from a remote
script, which the pin does not cover, and the egm bootstrap agent asks for shell and file-write
tools.

## Understand-Anything (laptop only)

Understand-Anything is a Claude Code plugin (tree-sitter plus an LLM) that builds a knowledge
graph of this repository and a dashboard to browse it. It is not one of the plugins above: it is
not enabled in `.claude/settings.json`, and a person installs it on their own laptop and runs it
on demand.

Do not install it on the machine where the agents run. Once installed, its hooks attach to every
Claude Code session of that account: an update and staleness check at session start, and an
instruction to refresh the graph after each commit. On the agent machine that would reach every
agent session.

It needs Claude Code, Node 22+, pnpm 10+ and a clone of this repository on the laptop. Install it
from the official repository only:

```bash
/plugin marketplace add KnowifyLab/Understand-Anything
/plugin install understand-anything
```

Set `UA_NO_UPDATE_CHECK=1` in the laptop's environment. To use it:

1. `git pull` in the clone, so the graph describes the current code.
2. `/understand --language ko` builds the graph. It is written to `.ua/` in the clone, which git
   ignores.
3. `/understand-dashboard` opens the dashboard.
4. `/understand-diff` for a Story's pull request.
5. `/understand-explain`, `/understand-chat`, `/understand-onboard` and `/understand-domain` as
   needed.

Never use `--auto-update`, and never run `/understand-publish`: it uploads the graph.

Caution: the first analysis is expensive. If the laptop uses the same Claude account as the
agents, run it when the loop is idle. The layers and descriptions in the graph are LLM output, so
a person checks them before relying on them.

## agentplay (on the agent machine, on demand)

agentplay is a session viewer. It reads the agents' session logs (`~/.claude/projects`,
`~/.codex/sessions`) read-only and draws what each session read, edited, retried and failed. It
is a standalone program, not a plugin, hook or MCP server. Unlike Understand-Anything, it runs on
the machine where the agents run. It is not a service and is not started from the Story loop or
CI: a person starts it to review a Story and stops it afterwards.

It needs `uv` for the agents' user. `tools/agentplay/view.sh` runs a pinned agentplay version
through `uvx`, so nothing is downloaded until a person starts it; the first start downloads that
version. Run it as the same user as the agents, in a separate SSH window from the agent tmux
sessions:

```bash
tools/agentplay/view.sh [--since 7d]
```

`--since` sets how far back sessions are shown (default `7d`). The script stops if something
already listens on `127.0.0.1:7317`. It prints the tunnel to open on your laptop and the address
to browse to:

```bash
ssh -N -L 7317:127.0.0.1:7317 <user>@<host>
```

then `http://127.0.0.1:7317`. Ctrl-C in the SSH window stops the viewer.

To find a Story's sessions, search by the Story key in the session title. `agentplay` is not on
the PATH: on the agent machine, replace the leading `agentplay` in the `list`, `stats` and
`export` commands below with `AGENTPLAY_NO_NETWORK=1 uvx agentplay@0.2.6`, the same pinned form
`view.sh` uses. Other views:

```bash
agentplay list --agents codex --since 1d --sort errors --limit 20
agentplay stats --since 7d
```

To share one session, use `agentplay export` with `--path-mode dirs_only --no-titles`, and remove
`remote` before it leaves the machine.

Caution: the viewer is not live. Its cost is a list-price estimate, not a bill. Sessions over 20k
events are cut. agentplay keeps its own data in `~/.agentplay`, which holds repository names,
paths and the start of prompts.

## Sample story (`tools/tauri-player/`)

`tools/tauri-player/scripts/make-sample.mjs` writes a small sample story as one `.youstory` file.
It makes three 5-second clips with ffmpeg (a solid colour and a tone each, H.264 + AAC), adds the
story, a timeline per scene and the English text track, and packs them into one file. The story
has a start scene with a choice between two endings.

It needs Node and `ffmpeg` on the PATH; it has no npm dependencies. From the repository root:

```bash
node tools/tauri-player/scripts/make-sample.mjs
```

It writes the three clips and `sample.youstory` to `tools/tauri-player/sample/`, next to the
script folder, whatever the current directory is. That folder is ignored by git, so nothing it
writes is committed. If ffmpeg is missing or fails, the script prints one line and exits non-zero.

## Tauri player (`tools/tauri-player/`)

A Tauri 2 app (React + Vite + TypeScript, npm). Its Rust side answers an app-internal address and
opens one `.youstory` file when the page asks for it. The page loads the story from that address and
plays it scene by scene, with subtitles, choices and one Play/Pause button, or shows a message that
says what could not be loaded. The app has its own `package.json` and `package-lock.json`, and its
Rust side in `src-tauri/` has its own `Cargo.lock`. It needs Node, Rust 1.100.1 and macOS.
The Rust version is pinned in `.tool-versions`, which mise reads (`mise install` in the repository
folder installs the pinned versions), and in `rust-toolchain.toml`, which rustup reads.

Generate the sample first (see "Sample story" above). Then, from `tools/tauri-player/`:

```bash
npm ci
npm run tauri dev
```

What to look for with the sample, on a screen and with the sound on:

1. The title "Sample story", then the first clip: navy, with a tone and the line "Which way?".
2. At 3 seconds two buttons: "Forest path" and "River path". Press "River path". The clip plays on
   to its end, then comes the maroon clip with "You took the river path.". This is the press that
   proves that a choice works, because "Forest path" is also the default.
3. After the second clip: "The end" and the button "Restart". Press it: the navy clip starts again.
4. Press "Forest path" this time: the green clip with "You took the forest path.".
5. Restart once more and press nothing: the green clip again, as the default.

When something fails, the page says so:

- `Cannot load ...`, `Cannot read ...` or `Cannot use ...` in place of the title: a part of the
  story that could not be loaded, and why.
- `Waiting for the clip...` next to the Play/Pause button, until the clip plays. If it stays, the
  clip does not arrive.
- `Scene s001 did not start: NotAllowedError.`: the web view does not let a clip with sound start by
  itself. Press "Play".
- `Scene s001 cannot be played: MediaError code 4, ...`: the clip failed. Code 2 is a failed read, 3
  a clip that cannot be decoded, 4 a clip that is missing or in a format that is not supported.

The app opens the file that the variable `YOUSTORY_FILE` names. When the variable is unset or
empty, it opens the generated sample, `tools/tauri-player/sample/sample.youstory`. A relative path
in the variable is relative to the working directory of the app's process, so an absolute path is
the safe choice:

```bash
YOUSTORY_FILE=/absolute/path/to/story.youstory npm run tauri dev
```

The file is opened once, by the page's request. After fixing the file or changing the variable,
restart the app.

To test the app on a Mac without building it, download the test build, for Apple Silicon only. On
GitHub, signed in, open "Actions", then the workflow "macOS test app" and one of its runs that
passed. At the end of the run's page, under "Artifacts", are two files with the same app, kept for 14
days. Take one of them:

- `youstory-player-<version>-<arch>-<short commit>.dmg`: open it and drag "YouStory Player" onto
  "Applications".
- `youstory-player-<version>-<arch>-<short commit>.zip`: unpack it in Terminal with `ditto`, here into
  the current folder. `unzip` breaks the app's signature.

```bash
ditto -x -k /absolute/path/to/downloaded.zip .
```

The app is not notarized, so macOS blocks a downloaded copy at first, from the zip and from the DMG
alike. Try to open it once, then allow it with System Settings > Privacy & Security > Open Anyway.

The app has no file picker yet. A double-click finds no story, because without `YOUSTORY_FILE` (see
above) the app looks for the sample in the folder where it was built, which your Mac does not have.
Open it from Terminal with a file, here from the folder that holds the unpacked app:

```bash
open -n --env YOUSTORY_FILE=/absolute/path/to/story.youstory "YouStory Player.app"
```

After an installation from the DMG, the path of the app is `"/Applications/YouStory Player.app"`.

The page asks for these addresses, in this order. They exist only inside the app, without a network
port:

1. `youstory://localhost/v1/stories`: the files that can be opened, as JSON:
   `{"stories": ["sample.youstory"]}`. It is the one file named above, without its folder.
2. `youstory://localhost/v1/stories/<file>`: opens the file, unless it is open already, and gives the
   address of its manifest, with special characters in the name escaped:
   `{"file": "sample.youstory", "manifest": "/v1/stories/sample.youstory/manifest.json"}`.
3. `youstory://localhost/v1/stories/<file>/manifest.json`: the manifest.
4. `youstory://localhost/v1/stories/<file>/blob/<sha256>`: one piece, by its SHA-256 in the manifest.
   One answer holds at most 1 MiB, so a larger piece needs an HTTP `Range`.

A request goes from the page to the web view, which hands it to the app's handler for the scheme
(`src-tauri/src/lib.rs`). The handler calls an axum router (`src-tauri/src/protocol/`), which picks
the function that answers. Around the router is a stack of middleware, which logs every request (debug
builds only), lets the page read every answer (`Access-Control-Allow-Origin`) and refuses every method
but GET. All of it is built once at start and called directly, without axum's server, and the answer is
made on the thread that received the request.

The log goes to stderr. A line is the level, the method, the address and the status; for a piece that
was found, the address ends with only the first 8 characters of the hash, and the piece's name follows
the status, for a part (status 206) with the bytes that were sent:

```text
DEBUG GET /v1/stories/sample.youstory/blob/cabcdfd8 200 story.json
DEBUG GET /v1/stories/sample.youstory/blob/25d9ad6f 206 media/video/s001.mp4 bytes 0-1
TRACE GET /v1/stories/sample.youstory/blob/25d9ad6f 206 media/video/s001.mp4 bytes 8-25
```

The media player of the system reads a clip in small ranges, so one clip is asked for in many parts.
Those that do not start at byte 0 have the level TRACE; everything else, failures included, has DEBUG.
The variable `RUST_LOG` chooses what is shown:

- unset: the DEBUG lines of this app;
- `RUST_LOG=trace`: every part too. On macOS no other crate in the app writes to this log so far;
- `RUST_LOG=tauri_player_lib=trace`: every part, and only the lines of this app in any case.

```bash
RUST_LOG=trace npm run tauri dev
```

A thread of the library `tracing-appender` writes the lines, so no request waits for the log: when
its queue is full, lines are dropped, and when the app ends suddenly, the last ones can be missing.

Every address belongs to a version of the API, so far only to `/v1`. One more address,
`youstory://localhost/v1/app`, gives the app's name and version as JSON; the page does not ask for
it. New code goes into `src-tauri/src/protocol/`:

- a new API function: a file in `v1/`, named in `v1/mod.rs`, with its path written without `/v1`;
- a new version: a folder like `v1/`, nested next to it in `mod.rs`;
- a new middleware: a file in `middleware/`, placed in the stack in `mod.rs`.

A file that is missing or broken does not stop the app: the request that opens it gets status 500 and
the reason as text, and the next such request tries again. Until the file is open, its manifest and
its pieces get 409. A file name that is not in the list and any unknown address get 404, and every
method but GET gets 405.

The content security policy is still unset (`"csp": null` in `src-tauri/tauri.conf.json`). When one
is set, it has to allow the `youstory:` scheme for fetch (`connect-src`) and for media
(`media-src`).

The Rust side embeds the built page, so `cargo check` and `cargo test` in `src-tauri/` need
`npm run build` to have written `dist/` first. CI checks the page (`npm ci`, the typecheck, the unit
tests and the Vite build), then the Rust code on Linux (`cargo check` and `cargo test`, with the pinned
Rust version); it runs no Tauri build. The workflow "macOS test app" builds the app on macOS when a
change touches the player, the files that pin the Rust version or the workflow itself. A person ran the sample on a Mac on 2026-12-23 and it worked (DEV-96);
the agents' own checks still run without a graphical session.
