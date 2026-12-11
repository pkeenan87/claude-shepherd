---
name: build
description: Build the approved shepherd plan one ticket at a time in herdr sub-agents
allowed-tools: Bash(shepherd build:*), Bash(shepherd review:*), Bash(shepherd plan show:*), Bash(shepherd cost:*)
---

Run the approved plan. Shepherd owns each ticket, check, review and commit. Leave the checkout and branch alone.

1. Run `shepherd build` once in the background when supported. Wait without polling. Relay live requests for input immediately so the user can open the named agent in herdr. Show progress, spend and the final table once.
2. On a nonzero exit, stop. Otherwise run `shepherd review --json` once unless the user requested build only. Wait as above. Show the review result and report path. Distinguish a blocked review from a failed build. Leave fixes and shipping to the user.

On build failure, explain the stop and wait for the user. For a missing plan or approval, show `shepherd plan show`. NEEDS_HERDR requires a herdr terminal. NEEDS_PI requires pi on PATH.

For a failed ticket review, offer a retry with `--with <model>`, a manual fix followed by a rebuild, or a revised plan. Only use `--override-review` with explicit user confirmation after they inspect the findings. Checks must still pass.
