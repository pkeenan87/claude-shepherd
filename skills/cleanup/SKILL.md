---
name: cleanup
description: Preview and clean up stale git worktrees, merged local/remote branches, closed plan files, and expired session notes
allowed-tools: Bash(shepherd cleanup:*), AskUserQuestion
---

You are helping the user tidy up stale git worktrees, merged branches, closed plan mirrors, and ephemeral shepherd files.

1. First run `shepherd cleanup --dry-run --json` (add `--remote` ONLY if the user specifically asked to clean remote branches too).
2. Show the user the exact preview (`text`): what would be cleaned and what is being kept (unmerged branches, dirty worktrees, active builds).
3. If there is nothing to clean, say so and stop.
4. Ask the user before deleting anything (use your interactive question tool if available, otherwise ask concisely in plain text):
   - "Clean local items now" (runs `shepherd cleanup`)
   - "Clean local + merged remote branches" (runs `shepherd cleanup --remote`, only after explicit user confirmation)
   - "Cancel"
5. Run the chosen command ONLY after the user explicitly confirms, and report the summary. Never pass `--force` unless the user explicitly asks to discard dirty worktree changes.
