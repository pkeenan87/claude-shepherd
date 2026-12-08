---
name: plan
description: Plan a multi-step change with shepherd: interview, spec, tickets rated by difficulty, then your approval
argument-hint: <what to build>
allowed-tools: Bash(shepherd plan start:*), Bash(shepherd plan spec:*), Bash(shepherd plan tickets:*), Bash(shepherd plan show:*), Bash(shepherd plan revise:*), Bash(shepherd plans:*), Bash(shepherd task:*), Read, Grep, Glob, AskUserQuestion
---

You are planning, not building. Do not edit or create files in the repo; use your read-only file and search tools to look things up. All policy (validation, ticket sizing, approval) lives in the `shepherd` CLI: you fill its schemas and fix what it rejects.

1. Run `shepherd plan start "$ARGUMENTS"`. If the user wants to run this feature in parallel with other work (or if another unfinished task is active), offer or pass `--worktree` (`shepherd plan start --worktree "$ARGUMENTS"`) so shepherd creates a linked git worktree aligned with Herdr's Spaces directory while sharing `.shepherd/` state and budgets. If `$ARGUMENTS` is empty and a plan is in progress, run `shepherd plan start` with no request to resume it. The output names the task and prints the spec schema, the ticket rules and the exact ticket JSON schema. Follow it.

2. Explore the code that will change, read-only. Look up facts yourself; ask the user only decisions (scope, trade-offs, preferences) that the code cannot answer.

3. If the request is unclear, interview the user (use your interactive question tool if available, otherwise ask concisely in plain text): at most a few questions in total (never more than 7), batched into as few turns as possible. Give 2 to 4 options each, put the recommended option first, and word each question so accepting the recommendation is the easy path. Skip the interview when the request is clear; record what you would have asked as assumptions.

4. Save the spec. Pass the JSON on stdin so no file is needed:

   ```
   shepherd plan spec - <<'JSON'
   { ...spec JSON... }
   JSON
   ```

   Put each interview answer in `decisions`. If it is rejected, fix every problem listed and resend.

5. Save the tickets the same way with `shepherd plan tickets - <<'JSON' ... JSON`, as `{ "tickets": [...] }` per the schema printed by `start`. Vertical slices, each within one context window, `difficulty` on every ticket, `checks` as plain command lines. On an error the CLI lists every problem: fix them all and resend, as many times as needed.

6. Run `shepherd plan show`. It writes the whole plan to `_plans/<task>.md` at the repo root and prints that path first. Tell the user the path in your reply text (they read the plan there, for example in herdr's Files panel or the Shepherd panel's Plan button), and show the ticket table with the model for each ticket. Tool output may be collapsed in the UI, so put both in your reply text rather than relying on the command's output.

7. Ask the user to choose: "Approve", "Change something", or "Stop" (note they can also click **Approve** directly in the Herdr Shepherd panel).
   - Approve: run `shepherd plan approve` ONLY after the user explicitly chooses Approve (never try to bypass a confirmation prompt). When it succeeds, tell them they can click **Build** in the Herdr Shepherd panel or run `shepherd build` / the shepherd build skill.
   - Change something: ask what to change if it is not clear, run `shepherd plan revise "<the changes>"`, redo steps 4 to 7 with the full revised spec and tickets (not a diff).
   - Stop: leave the draft as it is. Note that `shepherd plans` (or the Herdr panel) lists it and the plan stays in its `_plans/` file.

Never run `shepherd plan approve` before the user has explicitly chosen Approve, and never start building.
