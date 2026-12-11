---
name: review
description: Review the changes on this branch (checks, static scan, a model review in a herdr sub-agent) and offer to fix the findings
allowed-tools: Bash(shepherd review:*), Bash(shepherd fix:*), Bash(shepherd cost:*), AskUserQuestion
---

Run `shepherd review --json` in the background when supported. Add `--with <model>` for each requested reviewer. Wait without polling or touching the checkout. Relay live requests for input immediately.

1. Read stdout as JSON. Show `text` verbatim. A REVIEW_BLOCKING result is a completed review. Stop on any other error or if there are no findings.
2. Passing reviews have optional findings. If no checks ran, say so before discussing shipping. Ask what to do using the question tool when available. Offer to leave the findings, fix in chat, or fix in a tab when `data.fixTab` names a model.
3. For a tab, run `shepherd fix --tab --json`, wait as above and show `text`. For chat, run `shepherd fix --list`, follow its rules, change only the listed issues, run the named checks and report each outcome.
4. After fixes suggest another review. Never commit, push, open a PR or switch branches.
