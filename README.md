# claude-shepherd

In a Claude Code session inside Herdr, describe the change you want.

```text
/shepherd:plan Add retries to failed imports and test the timeout
```

Choose **Approve and build** to run the tickets and review the branch, or **Approve only** to save the plan for later. Confirm the plan when prompted. Shepherd records one commit per ticket. You decide when to ship.

Use `/shepherd:status` for progress and `/shepherd:cost` for spend. If an agent needs input, open it in Herdr’s agents list.

## Requirements

- [Claude Code](https://claude.com/claude-code), with Node 22 or newer on the machine (the plugin runs `node`).
- [herdr](https://herdr.dev) and its `hc` command. `/shepherd:build`, the model pass of `/shepherd:review` and "Fix all in a tab" start sub-agents with `hc run`, so Claude Code must run in a herdr terminal (`HC_TERMINAL_ID` set, `hc` working). Without herdr, planning, cost and the checks of a review still work; a build stops before it touches git.
- git, and a repository to work in (shepherd's `.shepherd/` workspace in it ignores itself, so it never shows up as untracked files).
- Optional: [`pi`](https://github.com/earendil-works/pi) on `PATH`, for tickets and reviews on a Pi model (`provider/id`) or a local model (`local/<id>`).
- Optional: `codex`, `cursor-agent` (or any other agent in the table in [docs/configuration.md](docs/configuration.md#agents)), installed and signed in, to use them as `agent:<name>` ticket builders or reviewers. Claude Code itself is the default agent (`agent:claude`).

## Install

Inside Claude Code:

```text
/plugin marketplace add pkeenan87/claude-shepherd
/plugin install shepherd@claude-shepherd
```

Or run it from a checkout, for one session:

```bash
git clone https://github.com/pkeenan87/claude-shepherd.git
claude --plugin-dir ./claude-shepherd
```

The plugin ships its built CLI (`dist/shepherd.mjs`, with `yaml` bundled in) and the Pi worker (`dist/ticket-mode.mjs`), so an install needs no `npm install`. Its hooks (`Stop`, `UserPromptSubmit`, `PreToolUse` on Bash) and the `bin/shepherd` command come with it; check with `claude plugin validate .` from the checkout.

### Using Shepherd with Cursor, Antigravity, Codex, or any terminal (portable skills)

You do not need a separate Cursor or Antigravity plugin. Install the portable `shepherd-*` skills into `~/.agents/skills/` and a standalone `shepherd` CLI shim into `~/.local/bin/shepherd`:

```bash
shepherd install-skills
```

(From a checkout: `node dist/shepherd.mjs install-skills`.) Cursor (`cursor-agent`), Claude Code, Antigravity (`agy`), and Codex all discover `~/.agents/skills/` natively, exposing `/shepherd-plan`, `/shepherd-build`, `/shepherd-review`, `/shepherd-ship`, `/shepherd-cleanup`, `/shepherd-cost`, `/shepherd-plans`, and `/shepherd-status` from one shared skill set. Run `shepherd install-skills --uninstall` to remove them.

## First run

Your settings live in `~/.claude/shepherd.yaml`, for every project. Every setting has a default, so the file is optional. To start from the commented template:

```bash
mkdir -p ~/.claude && cp templates/shepherd.yaml ~/.claude/shepherd.yaml   # from a checkout of this repo
```

`shepherd` is on `PATH` inside Claude Code's Bash tool (the plugin's `bin/`). In your own terminal run it from a checkout (`node dist/shepherd.mjs <command>`, or `npm link` once to get `shepherd`).

Coming from pi-chef? Copy its config instead; it keeps your comments and drops the settings shepherd does not read, and tells you which:

```bash
shepherd migrate-config            # ~/.pi/agent/chef.yaml  ->  ~/.claude/shepherd.yaml (never overwrites)
shepherd migrate-config --force    # replace an existing one; the old file is kept as shepherd.yaml.bak
```

Then add a `pricing` row for every model you use (a model with no row has an unknown cost, never $0), set the models for each difficulty, and the budgets. All of it is described in [docs/configuration.md](docs/configuration.md). Per-project settings go in `.shepherd/config.yaml` (see `templates/project-config.yaml`); that file layers over yours a whole section at a time.

## Commands

| Command | Effect |
|---|---|
| `/shepherd:plan <request>` | Inspect the proposed tickets and models before approving. |
| `/shepherd:build` | Build or resume an approved plan, then review the branch. |
| `/shepherd:advise` | Get a second opinion from another model (`advisor.model`); also runs on every draft plan. |
| `/shepherd:review` | Rerun checks, scan the diff and request advisory model feedback. |
| `/shepherd:status` | See the current ticket and spend. |
| `/shepherd:cost` | Break down spend by model, job and ticket. |
| `/shepherd:plans` | List, switch or close plans. |
| `/shepherd:ship` | Preview a pull request. Pushing or opening it requires a separate confirmation. |
| `/shepherd:cleanup` | Preview stale branches, worktrees and plans. |

The standalone CLI keeps `shepherd build` and `shepherd review` separate for scripts. See [all commands](docs/commands.md).

## How a build works

Shepherd selects a model by ticket difficulty and escalates failures within the configured limit. It runs checks before each commit. By default, straightforward low-difficulty tickets that pass on the first try can share the final branch review. Set [`review.tickets`](docs/configuration.md#review) to `true` for a separate review on every ticket.

**Review passed · no checks ran** means the scan found no blockers. It gives no evidence that tests passed. A later commit makes the earlier pass outdated.

**Sub-agents.** Each ticket, review and fix runs as `hc run`, a child of the herdr terminal Claude Code is in. It shows in herdr's agents list and has no pane of its own, so your screen stays yours. Set `build.visibleTabs: true` to open each one in a labelled tab beside you instead (the terminal then needs a `herdr.space` label).

**Permissions.** Agents start in their auto mode (`claude --permission-mode auto`, `grok --permission-mode auto`, `agy --mode auto`, `cursor-agent --auto-review`, `codex --approve-for-me`): safe tool calls, the ticket's checks included, run without asking and risky ones are stopped. shepherd also trusts the repo folder for them (`cursor-agent --trust`; agy's, grok's and codex's trust prompt is answered). gemini and opencode have no auto mode and may still ask; see [configuration](docs/configuration.md#agents). When an agent asks, `shepherd build` prints a line such as `Ticket 02 is waiting for you in herdr sub-agent <name> (agents list)`. Open that agent in herdr and answer; the build carries on when it does. No agent runs with a "skip all permissions" flag.

**Guards.** While a build is in progress a `PreToolUse` hook refuses `git push`, branch switches and `git worktree` changes from Claude Code's own Bash tool, and a ticket child cannot do them either. "In progress" holds from the first ticket until the build is done or stopped, also between manual `shepherd build --once` runs. If a build was killed and left the guard on, run the build again to finish or stop it, or close the task (`shepherd task close <name> --force`). Nothing pushes, opens a PR or merges.

## Cost tracking and budgets

- Every call is ledgered in `.shepherd/` and priced from your `pricing` rows. A cost that cannot be priced is unknown and is counted at an estimate in budget math; it is never $0. Claude Code and Codex are metered from their own logs. Other agents, **Cursor included**, are recorded as "not metered" and count $0.
- The `Stop` hook ledgers the turns of your Claude Code session. Claude Code and Codex use in the repo that shepherd did not start (a second window, `hc run claude` from the chat) is counted too, as "outside chef".
- Budgets: `budgets.taskUsd` (default $20) and `budgets.dailyUsd` (default $75, across every repo shepherd has worked in). At 80% a warning shows once; at the limit a prompt is blocked, and `shepherd build`, `review`, `fix` and `hc run` are refused.
- **Idle warning.** A prompt cache lapses while a chat sits idle, so the first message into a big, idle chat re-sends the whole context at full price. After `budgets.idleWarnMinutes` idle (default 60) with at least `budgets.idleWarnTokens` of context (default 100000), the first message is held back once and says what re-sending costs. Send it again (or any message) to go ahead, or `/clear` to start fresh; your task resumes from its branch. Set either to `0` to turn it off.

## Status line

A plugin cannot set Claude Code's status line itself, so run this once per machine:

```
shepherd statusline-install
```

It sets `statusLine` in `~/.claude/settings.json` to a small launcher in `~/.claude/shepherd/`, which every prompt points at the plugin version you are running, so it survives `/plugin update`. The line reads `shepherd · <plan> · plan $1.20/$20 · today $3.40/$75` for the repo you are in (`≈` marks spend that includes estimates for calls of unknown cost). If you already have a status line, it is left alone unless you pass `--force`; the old settings are kept in `settings.json.shepherd.bak`.

## Herdr panel

The optional Herdr panel pins the active plan's name, state and spend against `budgets.taskUsd` at the top, followed by live sub-agents, quick actions and the ticket progress bar, over a single scrollable body. All controls are keyboard-reachable and carry tooltips.

- **Sub-agents:** lists running shepherd sub-agents with those waiting for input first (`Answer` / `Peek`, `Keep`), bounded to about four rows with its own scrollbar.
- **Quick actions:** `Plan`, `Approve` (showing the draft version, ticket count and models it approves), `Build`/`Resume`, `Pause`, `Review`, `Report`, `Fix`, `Ship`, and `Preview cleanup` (dry-run preview that deletes nothing), alongside this repo's prompt-cache context badge (`ctx <N>k warm|cold`).
- **Tickets:** a pinned progress bar with done/failed counts and outlined rings for pending tickets. Opening it scrolls the ticket rows into view, each showing its status (`done`, `running`, `stopped`, `failed`, `pending`), duration, cost, model/review/commit, and full failure error.
- **Plans & Costs:** open and closed plans above today's and the active plan's spend meters, spend by model (expandable to show every model), all unpriced model names, bordered Daily and Plan budget inputs, and the idle-cache hook setting. Warnings are also expandable so none are hidden.
- **Models & Local model** (collapsed by default): edits `~/.claude/shepherd.yaml` — one compact summary line per role (`low`, `medium`, `high`, `review`, `advisor`), opening one editor at a time with agent/Pi/local pickers, billing toggle, optional free-text id, model-discovery warnings, and wrapping `/review` reviewer presets.

Install it from the plugin, with nothing to build:

```bash
! shepherd herdr-install                     # inside Claude Code: the plugin's bin/ is on its Bash PATH
! shepherd herdr-install --layout mine       # dock into another layout of yours
! shepherd herdr-install --no-dock           # copy the mod only
```

From a plain terminal, run the same with node and the plugin's folder: `node <the plugin's folder>/dist/shepherd.mjs herdr-install`. From a checkout of this repo, `npm run herdr:install` bundles and runs it. Run it again after a plugin update to refresh the panel.

`$HERDR_APP_HOME` overrides `~/.config/herdr-app`. herdr places a mod only the first time it sees it, so the install adds the panel to a layout of its own named `shepherd` (made from the layout in use) as a 340 px column on the right edge; it never edits the layouts herdr ships and rewrites. It is idempotent. Switch to it with `herdr-app do layout.switch '{"name":"shepherd"}'`, and optionally bind a toggle in `~/.config/herdr-app/keys.json`:

```json
"ctrl-shift-g": {"command": "layout.toggle", "args": {"id": "shepherd"}}
```

The install copies the mod, the bundled panel CLI, and the `shepherd` CLI bundles (`dist/shepherd.mjs`, `dist/ticket-mode.mjs`) into `<herdr app home>/mods/shepherd-config/` and writes `install.json` naming those copies, so the panel does not depend on where the plugin lives (its folder changes on every update). The panel's Quick Actions bar (`Approve`, `Build`, `Pause`, `Review`, `Fix`, `Ship`, `Preview cleanup`) runs `shepherd` directly via `hc run` or `shepherd-config` on the focused space's machine — no Claude Code session required. `Build` is the exception: it sends `/shepherd:build` (or the `shepherd-build` skill prompt for other harnesses) into the main agent session of the focused space (`hc send`) and focuses that pane, so the build runs with its ticket sub-agents under your session where you can answer their permission prompts. It needs an agent session in that space, and does nothing while that session waits on a prompt of its own. The other actions run as paneless sub-agents. The panel's CLI (`shepherd-config show|set|local-add|local-remove|local-detect|cursor-models|plan-activate|plan-approve|plan-close|build-pause`) prints one JSON document per command; `set` refuses a stale file (`--expect <sha256>`) and anything that looks like a secret.

**Remote machines.** A focused herdr space on another machine (run `hc machine ls` to see them) makes the panel follow that machine: it runs git, the panel CLI, and quick actions (`Approve`, `Build`, `Review`, `Fix`, `Ship`, `Preview cleanup`) there, shows that machine's repo, plans, costs and sub-agents, and opens the plan and review files in shepherd-viewer on that machine. Set it up once per remote machine, where Node 22+ is installed:

```bash
! shepherd herdr-install --remote
```

The local `shepherd herdr-install` is still run as usual on this computer. The remote install copies the panel CLI to a stable folder under the remote's shepherd home (`$SHEPHERD_HOME`, default `~/.claude/shepherd`) and writes `panel-cli.json` naming it, so the panel finds it without knowing where the plugin lives there. Config, spend and ledgers are per machine: the panel shows the remote's `~/.claude/shepherd.yaml`, its `.shepherd/` ledger and its plans, never this computer's; a remote space with no `panel-cli.json` shows the install message instead. Run `shepherd herdr-install --remote` again on a remote after a plugin update to refresh it. Remote spaces are refreshed by the panel's timer, not by folder watching.

**Cursor.** In the model picker, choose the `cursor-agent` agent to see `auto` (`agent:cursor-agent/auto`) and, when `cursor-agent --list-models` lists `auto-smart`, its three router settings: `auto-smart[optimize_for=cost]`, `[optimize_for=balanced]` and `[optimize_for=intelligence]`. The list is read with a short timeout and cached for an hour. Cursor is metered from its stop hook; by default (`billing: subscription`) it records the API-equivalent price for reference and counts $0 against budgets. The `auto-smart` router needs a Teams or Enterprise plan. In YAML, quote a value with brackets: `medium: "agent:cursor-agent/auto-smart[optimize_for=balanced]"`.

## Documentation

- [docs/commands.md](docs/commands.md): each command and the CLI behind it.
- [docs/configuration.md](docs/configuration.md): every setting and its default.
- [docs/providers.md](docs/providers.md): local models, Pi models, external agents.
- [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md): what is verified live and what is not.
- [docs/PLAN.md](docs/PLAN.md): the migration plan and its status.
- [AGENTS.md](AGENTS.md): for people and agents changing this repo.

## Development

```bash
npm install
npm run typecheck && npm test && npm run bundle     # bundle rebuilds dist/, which is committed
claude plugin validate .
```

Tests use fakes for herdr, Pi, agents and the network; nothing in them calls a real service.
