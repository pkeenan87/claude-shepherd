# Commands

Nine slash commands, backed by the `shepherd` CLI. A skill tells Claude Code which CLI calls to make; every rule (validation, redaction, ticket sizing, phases, budgets, approval, commits) is in the CLI. `/shepherd:build` and `/shepherd:review` never push or open PRs; remote operations exist only in `/shepherd:ship` (`--push`/`--pr`) and `/shepherd:cleanup --remote`, both gated by Claude Code's `PreToolUse` confirmation prompt.

| Command | Effect |
|---|---|
| `/shepherd:plan <request>` | Review a draft and choose whether to build after approval. |
| `/shepherd:plans [<name> \| close <name> \| --all]` | List, switch to, or close tasks. |
| `/shepherd:status` | Concise dashboard of active task, ticket progress, spend, and cache warmth. |
| `/shepherd:build` | Build approved tickets in Herdr and review the branch on success. |
| `/shepherd:review [--with <model>]...` | Checks, static scan and single- or multi-model parallel review with consensus badges. |
| `/shepherd:advise [<question>]` | Second opinion from another model on a decision, a bug or the draft plan. |
| `/shepherd:ship` | Branch preflight, PR body generator, and confirmation-gated `--push` / `--pr`. |
| `/shepherd:cleanup` | Preview and clean stale worktrees, merged local/remote branches, closed plan mirrors, and expired sessions. |
| `/shepherd:cost` | Spend by model, job, task, and ticket against budgets (with tokens, cache-hit %, and API-equivalent value). |

## The CLI

```text
shepherd version
shepherd cost [--json]
shepherd status [--json] [--statusline]           one line (or JSON): plan, ticket progress, spend, cache warmth
shepherd statusline-install [--force]             puts that line in Claude Code's status line (~/.claude/settings.json)
shepherd compact-config [--pct <30..90> | --off]  sets CLAUDE_AUTOCOMPACT_PCT_OVERRIDE in ~/.claude/settings.json
shepherd plan <start [--worktree [dir]] [--base <branch>]|spec|tickets|show|revise|approve> ...
shepherd plans [<name> | close <name> | --all]
shepherd task <list|use <name>|close [<name>] [--force]>
shepherd build [--once] [--json] | pause
shepherd review [--with <model>]... [--json]
shepherd fix <--tab|--list> [--json]
shepherd advise [--plan] [--with <model>] [--json] [<question> | -]   second opinion; - reads the brief from stdin
shepherd ship [--push | --pr [--draft]] [--base <branch>] [--json]
shepherd cleanup [--dry-run] [--worktrees] [--branches] [--plans] [--sessions] [--remote] [--force] [--json]
shepherd hook <stop|prompt|pretool|precompact|postcompact>   the plugin's hooks; reads hook JSON on stdin
shepherd herdr-install [--layout <name>] [--no-dock] [--remote]         installs shepherd-config + shepherd-viewer mods (or the panel CLI for a remote machine)
shepherd migrate-config [--force] [--json]
```

`--json` prints one `{ok, code?, text, data?}` document. A failed command exits 1. A hook never fails: any error is one stderr line and exit 0, except where it blocks by its JSON output.

## /shepherd:plan

`plan start "<request>"` opens a task, and prints the spec schema, the ticket rules and the ticket schema. Claude Code then:

1. **Explores** the code that will change, read-only, and looks up facts itself.
2. **Asks** about unresolved decisions in one batch. A clear request skips the interview. Assumptions go in the spec.
3. **Saves the spec** with `plan spec`: a technical plan (context, approach, files to change, reuse, decisions, assumptions, risks, verification) with the planner's rating of complexity and risk. Nothing scans the request for keywords; the rating is the planner's.
4. **Saves the tickets** with `plan tickets`: vertical slices, each with a difficulty (`low`, `medium`, `high`), implementation steps, acceptance criteria and `checks`. The CLI rejects, and lists every problem at once: a duplicate id, a missing blocker, a cycle, a ticket without acceptance criteria, a ticket too big for its model's context (150000 tokens, or half the `contextWindow` of a local model), and a check that has shell syntax, is destructive, or is not a command on `PATH`.
5. **Shows the plan** at `_plans/<task>.md` and lists the tickets and models. Choose **Approve and build**, **Approve only**, **Change** or **Stop**. Either approval runs `shepherd plan approve` with the host confirmation. Only the first choice starts the build. Change revises the draft for another review. Stop preserves the draft.

Every request starts a new task: a finished active task is closed, an unfinished one is parked (`/shepherd:plans <name>` brings it back). `plan start` with no request resumes the plan in progress. Files go under `.shepherd/tasks/<id>/`: `plan.md`, `spec.md`, `interview.json`, `tickets/NN-slug.md`.

## /shepherd:plans

One request is one task, named from the request (`retry-ingest-parser`). The active task is the one whose build branch is checked out; otherwise the last one you created or switched to.

- `shepherd plans` lists open tasks, newest first, with the active one marked. `--all` adds closed ones.
- `shepherd plans <name>` (a name, id or unique prefix) makes it active.
- `shepherd plans close <name>` closes a task; when work is unbuilt it declines, and `shepherd task close <name> --force` closes it anyway. Files and branches are kept, and closing clears the task's build-in-progress marker.

## /shepherd:build

The skill runs `shepherd build` in dependency order, then `shepherd review --json` once on success unless you ask for build only. A stopped build skips review. Resume with the same skill. Completed tickets are skipped.

Scripts can run `shepherd build` alone or `shepherd build --once --json` for one ticket. Neither CLI command launches a branch review. Use `shepherd review` for that step.

**Waiting for input.** Open the named agent in herdr’s agents list and answer its prompt. With `--json`, build, review and fix send these notices immediately to stderr and reserve stdout for the final JSON document. A host that buffers both streams may only show the notice after completion.

**Needs herdr.** Claude Code must run in a [herdr](https://herdr.dev) terminal with `hc` working; otherwise the build stops (`NEEDS_HERDR`) before it touches git. Every ticket and its review run as `hc run` children of that terminal: paneless sub-agents in herdr's agents list, or labelled tabs with `build.visibleTabs`.

**Branch.** A fresh build creates `<branchPrefix>/<task name>` in the current checkout, from the default branch (`origin/HEAD`, else `main` or `master`). Uncommitted changes refuse the build (`DIRTY_TREE`). One build runs a task at a time (`BUILD_RUNNING`).

**Build in progress.** A build sets a marker for the task when it starts and clears it when it is done or stopped (a ticket that stops it, a signal, or closing the task). While the marker is set, or a ticket is running, the `PreToolUse` hook denies `git push`, branch switches and `git worktree` changes from Claude Code's Bash tool. A run that never starts (no herdr, a refused start such as a dirty tree or a spent budget) leaves the marker as it was. If a build was killed hard and left it set, run `shepherd build` again, or `shepherd task close <name> --force`.

**Per ticket:**

1. **Route.** The ticket goes to `models.low`, `models.medium` or `models.high` by its difficulty. A Pi model needs `pi` on `PATH` (`NEEDS_PI`).
2. **Run.** A Pi model runs as a `pi` of its own (with a ticket extension that applies the turn limit, the bash rules and your `local` provider). An agent (`agent:claude`) is that CLI: shepherd types the ticket in with "do not commit" and a file to write its summary and acceptance-criteria checklist to, waits for the turn, and waits while it is blocked on an approval from you (it prints which sub-agent is waiting). shepherd reads the summary file (else the tail of the screen). A commit the agent makes anyway is undone (`git reset --soft`); an agent that switched to another branch stops the ticket, and HEAD is left as it is. New files an agent leaves under `.claude/`, `.codex/`, `.cursor/`, `.gemini/`, `.opencode/` or `.grok/` are not committed. A passed ticket's sub-agent is closed; a failed one stays to read. A Pi ticket's bash tool blocks `git push`, branch switches and `git worktree` changes.
3. **Checks.** `setup` runs once per build, then the ticket's `checks` (else `config.checks`). Build progress shows when each step starts and how long it takes. To shorten the wait before review, choose focused ticket checks that cover the acceptance criteria. Keep any required full-suite checks. A failure sends the output tail back to the same sub-agent for one retry. A check that cannot run fails the ticket without blaming the model.
4. **Review.** For the first review with a single reviewer, Shepherd starts the reviewer process during ticket checks. It waits for checks to pass before sending the ticket and closes the unused process if they fail. Deferred reviews and custom high-risk reviewer lists skip this early start. Under [the ticket review policy](configuration.md#review), when a ticket needs a separate review, `models.review` runs in its own sub-agent, reads the ticket and its diff (`git diff HEAD`) and writes findings to a file. Each finding is rated 1 to 10 for likelihood and severity; risk is the product, shown as `L7×S8=56`. Risk below 5 is dropped. A finding with risk 20 or more fails the ticket (one fix round, then it fails); lower ones are saved and listed as "carried from build" in the first `/shepherd:review` after the ticket was built. A review that cannot run, or edits the tree, is recorded as unavailable and the ticket is committed with a warning.
5. **Commit.** The whole tree (the `.shepherd/` workspace excepted) is committed as `<id>: <title>` and the ticket file is marked done. A ticket with no checks is committed with a warning.

A failed ticket climbs to the next rung with a different model (a rung naming the same model is skipped but counts as climbed; up to `routing.maxEscalations` rungs) and stops the build when none is left. A hand fix in the chat is re-checked and reviewed on the next build and committed if it passes.

Spend is ledgered per ticket. Claude Code and Codex are metered from their own logs as API-equivalent cost; other agents show as "not metered" in `/shepherd:cost`. One line per finished ticket is appended to `.shepherd/metrics/tickets.jsonl`. The result has a line per ticket and, at the end, a table.

## /shepherd:review

Reviews what differs from the base (the build's recorded base, else the default branch): commits ahead of the merge-base plus uncommitted and untracked changes. Works after `/shepherd:build`, after chat fixes, or with no task (the report goes under `.shepherd/reports/`). With nothing changed it says so and stops. With an active task, Claude Code and Codex use in the repo that shepherd did not start is counted first.

1. `setup`, then the checks (`config.checks`, else the plan's ticket checks).
2. A static scan of the added lines (secrets, auth bypass, `eval`, TODO/FIXME).
3. A model pass (`models.review`, off with `review.model: false`) in a herdr sub-agent that runs `git diff <merge-base>` itself and writes scored findings; those below risk 5 are dropped. Without herdr this stage is skipped and the report says so.

A review passes when configured setup and checks succeed and the scan finds no blockers. Model findings are advisory. **Passed · no checks ran** means there is no test evidence. Setup commands such as `npm ci` count separately. A blocking review returns `REVIEW_BLOCKING` and exit 1. The JSON result gives the saved report path in `data.report`. After another commit, the proposed PR marks the earlier passing review as outdated.

**Fixing.** The skill asks what to do with the findings. `shepherd fix --tab` runs `models.medium` (a Pi model or an agent) in its own sub-agent: it fixes the findings in your working tree, then closes, and the result shows what it reported. Its spend is ledgered as "review fix" (an agent not metered shows as such), so your main session never pays for it. Nothing is committed: a commit the fixer makes anyway is undone with `git reset --soft`, and a branch switch is left alone and reported; a failed fix leaves its sub-agent open. `shepherd fix --list` prints the numbered findings with the rules, for Claude Code to fix in the chat.

`shepherd review --with <provider/id | agent:name[/model]>` reviews with another model for this run (it also runs the model pass when `review.model` is false).

## /shepherd:cost

Spend by model, job and task against the budgets. Claude Code and Codex use in this repo that shepherd did not start (for example `hc run claude` from the chat) is counted first, under the job "outside chef"; it starts counting when the repo is first swept, or when a task is created. A cost that could not be priced shows as unknown, never $0. `shepherd cost --json` prints the same as data.

**Idle warning.** The `UserPromptSubmit` hook holds back a message sent after `budgets.idleWarnMinutes` idle minutes (default 60) into a context of at least `budgets.idleWarnTokens` tokens (default 100000), because the prompt cache has probably expired. It says what re-sending costs at the model's cache-write price when `pricing` has a row for it. It warns once per idle stretch: send it again, or any message, to go ahead; `/clear` starts fresh and the task resumes from the branch. `/` commands are never held. Set either value to `0` to turn it off.

## Hooks

Installed by the plugin (`hooks/hooks.json`):

- **Stop** ledgers the new turns of the session's transcript and records its context size for the idle check.
- **UserPromptSubmit** blocks a prompt at a hard budget, warns once per task per day at a soft one, and holds back a prompt after a cold, big chat (above).
- **PreToolUse (Bash)** denies `git push`, branch changes and `git worktree` during a build; denies `shepherd build|review|fix` and `hc run` over budget; and asks you to confirm `shepherd plan approve`.

## Other setup commands

- `shepherd install-skills [--dir <path>] [--bin-dir <path>] [--no-bin] [--force] [--uninstall] [--json]`: installs tool-agnostic `shepherd-*` skills into `~/.agents/skills/` (discovered natively by Cursor / `cursor-agent`, Claude Code, Antigravity, and Codex) and copies `dist/shepherd.mjs` + `dist/ticket-mode.mjs` into `<shepherdHome>/cli/dist/` with a `~/.local/bin/shepherd` shim so any agent can run `shepherd` outside Claude Code's plugin sandbox. Never overwrites a non-shepherd binary at `<bin-dir>/shepherd` without `--force`.
- `shepherd migrate-config`: copies `~/.pi/agent/chef.yaml` (or `.yml`) to `~/.claude/shepherd.yaml` when that does not exist, drops the settings shepherd does not read and says which, and checks the result with the config loader before writing. `--force` replaces an existing file after copying it to `shepherd.yaml.bak` (then `.bak.2`, and so on; an older backup is never overwritten). An older pi-chef file that routes with `tiers` has the first model of `ticketLow`, `ticketMedium`, `ticketHigh` and `premium` carried over to `models.low`, `medium`, `high` and `review` (where `models` names none), and `providers.local` with the `local` tier's models to `local`; `localMode` becomes a note, since shepherd has no local mode. When nothing else of the file applies, the result is the commented template with those settings at the end. The pi-chef file is left where it is.
- `shepherd herdr-install --remote`: installs the panel CLI and `shepherd` bundles for a remote herdr machine (run it once on that machine; needs Node 22+ there). It copies the bundled CLIs to a stable folder under the remote's shepherd home and writes `panel-cli.json` there: `{ version: 1, plugin, cli: [<node>, <panel-bundle>], shepherd: [<node>, <shepherd-bundle>], path? }` where paths are absolute and `plugin` is the plugin's version, so a panel on a remote space can run the panel CLI and quick actions (`Approve`, `Build`, `Review`, `Fix`, `Ship`, `Cleanup`) there and warn on version skew. It touches no app home, mods or layouts; run the normal `shepherd herdr-install` for the local machine. The panel shows that machine's `~/.claude/shepherd.yaml`, `.shepherd/` ledger and plans, never the local ones.
- `node bin/shepherd-config.mjs`: the JSON CLI behind the herdr panel; see the [README](../README.md#herdr-panel).
