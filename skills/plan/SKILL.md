---
name: plan
description: Plan a multi-step change with shepherd: interview, spec, tickets rated by difficulty, then your approval
argument-hint: <what to build>
allowed-tools: Bash(shepherd plan start:*), Bash(shepherd plan spec:*), Bash(shepherd plan tickets:*), Bash(shepherd plan show:*), Bash(shepherd plan revise:*), Bash(shepherd plans:*), Bash(shepherd task:*), Bash(shepherd advise:*), Read, Grep, Glob, AskUserQuestion
---

Plan the change using read-only exploration. Shepherd validates and saves the plan. Leave implementation to the build skill.

1. Run `shepherd plan start "$ARGUMENTS"`. With no request, resume with `shepherd plan start`. Offer `--worktree` for parallel work or an unfinished active task.
2. Inspect the code. Batch questions about unresolved decisions, recommend an answer and record assumptions. Skip questions when the request is clear.
3. Follow the schemas printed by start. Send the spec on stdin with `shepherd plan spec -`. Include interview answers in `decisions`. Then use `shepherd plan tickets -` with `{"tickets":[...]}`. Give each ticket a vertical slice, difficulty, acceptance criteria and runnable checks. Correct validation errors before continuing.
4. When the tickets output asks for a second opinion, run `shepherd advise --plan` once and wait for it. Weigh it against the code, revise the draft for what holds up, and summarize it for the user.
5. Run `shepherd plan show`. Show the plan path and ticket table with models in your reply.
6. Ask the user to choose “Approve and build”, “Approve only”, “Change”, or “Stop”. Explain that building includes a final review and can spend the configured budget. For Change, run `shepherd plan revise "<changes>"` and repeat from step 3. Stop leaves the draft intact.
7. Only after explicit approval run `shepherd plan approve`. Respect the host confirmation. If approval fails, stop. Only for “Approve and build”, invoke the Shepherd build skill in the approved checkout. If skill invocation is unavailable, run `shepherd build`, then `shepherd review --json` only on success. Report the results. Never ship automatically.
