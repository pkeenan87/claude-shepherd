---
name: advise
description: Get a second opinion from another model in a herdr sub-agent, on a decision, a bug you are stuck on, a finished change or the draft plan. Use before committing to a big approach, when the same error comes back after a fix, or when the user asks for a second opinion or the advisor.
argument-hint: "[what to ask about]"
allowed-tools: Bash(shepherd advise:*)
---

Ask the configured adviser (`advisor.model`, else `models.review`) about: $ARGUMENTS

1. Write a brief. The adviser reads the repository but has not seen this conversation, so include the user's goal and constraints, what you found with file paths, what you tried and the exact errors, the approach you favor and the alternatives, and the question. State doubts as doubts. Leave out secrets. With no subject given, ask about the decision in front of you.
2. Send it on stdin with `shepherd advise -`, using a quoted heredoc. For the draft shepherd plan use `shepherd advise --plan`, adding `-` when you also have a brief. Use `--with <model>` only if the user names a model. It can take several minutes: run it in the background when supported and wait without polling. Relay a request for input at once.
3. Weigh the advice against your own evidence. Check a claim before you act on it. If it contradicts something you verified, tell the user about the conflict instead of switching silently.
4. Tell the user what the adviser said, in short, and what you will do about it.

On failure, report the reason and carry on without the advice. NEEDS_HERDR requires a herdr terminal.
