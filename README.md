# devloop-rn-sandbox

Expo app used as the target repository for [cao-devloop-kit](https://github.com/jedikim/cao-devloop-kit).

## What is here

- the repository root: a small Expo (React Native) app;
- `tools/langfuse-test/`: TypeScript scripts that send traces, prompts, datasets and scores to a local Langfuse (see its README);
- `infra/langfuse/`: scripts that install and start that local Langfuse with Docker Compose;
- `doc-tasks/`: one folder of task records per finished Story.
- `.tool-versions`: pins the project's Python version (3.14.3).

## Checks

```bash
npm ci && npm test && npm run typecheck && npm run build                  # root app
cd tools/langfuse-test && npm ci && npm run lint && npm run typecheck && npm test   # the tool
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
