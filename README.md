# devloop-rn-sandbox

Expo app used as the target repository for [cao-devloop-kit](https://github.com/jedikim/cao-devloop-kit).

## Claude Code plugins

`.claude/settings.json` enables two Claude Code plugins for this project. Each comes from a
marketplace pinned to a full commit SHA:

- `pstack@cursor-plugins` (`cursor/plugins`): skills such as `poteto-mode`, `tdd` and the
  `principle-*` skills, plus agents.
- `egm@egm` (`google/elephant-goldfish-model`): skills such as `egm-brainstorm`, `egm-draft`
  and `egm-review`, plus agents.

Neither plugin declares hooks or MCP servers at the pinned commits. Requires Claude Code
v2.1.324 or later (marketplaces pinned by commit SHA); check with `claude --version`.

The settings only enable the plugins; a fresh checkout still has to install them once:

1. Start `claude` in the repository folder and trust the folder. Claude Code then offers to add
   the two marketplaces and install the plugins from `.claude/settings.json`; accept.
2. Or, after trusting the folder, install them from the shell at project scope:

   ```bash
   claude plugin install pstack@cursor-plugins --scope project
   claude plugin install egm@egm --scope project
   ```

3. Check: `claude plugin marketplace list` shows `cursor-plugins` and `egm`, and
   `claude plugin list` shows both plugins. In a new session the skills appear in the `/` menu.
   `git diff .claude/settings.json` should stay empty (the plugins are already enabled there).

Nothing is installed machine-wide or at user scope, and nothing needs to be. `poteto-mode` runs
only when invoked by name (`/poteto-mode`). To move a pin, change the `ref` in
`.claude/settings.json` and the expected value in `claude-settings.test.ts`.

Caution: skills and agents run with the session's tools, so read a skill before invoking it.
The manually invoked pstack skill `make-bot-ui` suggests a privileged install from a remote
script, which the pin does not cover, and the egm bootstrap agent asks for shell and file-write
tools.
