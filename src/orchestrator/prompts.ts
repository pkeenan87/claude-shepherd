/** Planning guidance the CLI hands to Claude Code (`shepherd plan start|spec`), and the prompt of a /build ticket. */

/** What a plan must contain. */
export const TECHNICAL_PLAN = `The spec is a technical implementation plan, like an engineer's plan mode, not a product brief. Read the code that will change first. In plan_spec:
- context: what the code does today in that area, naming the files and functions you read.
- approach: the design. Components, data flow, new types and function signatures, error handling, config.
- changes: every file to create or modify, each with the concrete change (functions added or edited, fields, exports).
- reuse: existing functions and utilities to build on, with their paths.
- verification: the tests to add and the commands to run to prove it works end to end.
- complexity, risk (low, medium or high), securitySensitive (true when it touches authentication, authorization, secrets, credentials, permissions or production deployment) and classificationReason (one short sentence): you rate the task. They are shown with the plan.`;

export const TICKET_RULES = (target: number) => `[PLAN TICKETS]
The spec is saved. Break the work into tickets, then call plan_tickets.
- Vertical tracer-bullet slices: each ticket delivers one end-to-end behavior and is independently demoable and testable. Never slice layer by layer.
- Each ticket must fit ONE fresh context window. Soft target: ${target} tokens (estimatedContextTokens counts the ticket text, the files it touches, and about 20K of system and tool overhead). The tool rejects a ticket estimated above the target; split it.
- For wide refactors use expand-contract: add the new path, migrate callers in small tickets, then remove the old path.
- whatToBuild states the end-to-end behavior. implementation is the technical how: the files to create or change, the functions, types and signatures to add (with names), how they wire into existing code, and the tests to write. Name real paths and symbols from the code you read.
- List "files" for every file the ticket will touch (ownership hints; overlapping tickets are serialized).
- id is a two-digit ordinal ("01"). blockedBy lists ids of tickets that must finish first. No cycles. Every ticket needs at least one acceptance criterion.
- difficulty (low, medium or high) picks the model that builds the ticket: low = mechanical or small and well specified; medium = typical feature work; high = cross-cutting, tricky logic, concurrency, or a large blast radius. Rate a ticket high when it touches auth, secrets, untrusted input, or egress; the difficulty picks the implementer. Set it on every ticket. A failed ticket is retried on the next stronger model.
- Prefer focused checks that cover the ticket. Leave broader checks to branch review when that review runs them and the repo rules allow it.
- checks is optional: command lines /build runs in the repo root after the ticket, one command per entry with plain space-separated arguments. There is no shell: no &&, |, ;, redirects, quotes, $VARS or globs (use two entries instead of &&). Destructive commands are refused. Verification steps that are not a command belong in implementation.`;

/** One difficulty whose model is a local model with a known context window (`routing.localLimits`). */
export interface LocalLimit {
  difficulty: string;
  /** `local/<id>`. */
  model: string;
  contextWindow: number;
  /** What a ticket of this difficulty must fit: half the window, the system prompt and tools included. */
  targetTokens: number;
}

/** Added to the ticket-stage planning prompt when a difficulty is built by a local model: its tickets must fit that model's window. */
export const LOCAL_SIZE_RULES = (limits: LocalLimit[]) => `[LOCAL MODEL LIMITS]
${limits.map((item) => `- ${item.difficulty} tickets are built by ${item.model}, a local model with a ${item.contextWindow}-token context window. Each must fit in about ${item.targetTokens} tokens (estimatedContextTokens; the tool rejects more): few files, one change per step, small tickets.`).join("\n")}
A local model follows instructions literally and explores little. For those tickets write implementation as numbered steps that name the file and the exact function, type or test to change, and repeat any spec detail the ticket needs.`;

export interface TicketPromptInput {
  configuredChecks?: boolean;
  ticket: { id: string; title: string; whatToBuild: string; implementation?: string; acceptanceCriteria: string[]; files?: string[]; checks?: string[] };
  /** Saved spec text (summary and decisions). */
  spec?: string;
  /** Completion summaries of the tickets this one is blocked by. */
  blockers: { id: string; title: string; summary: string }[];
  /** The target repo's AGENTS.md, if any. */
  repoRules?: string;
  /** Why the previous attempt failed, when this is an escalation. */
  previousFailure?: string;
  /** Earlier work from a previous version of this ticket is already on the branch (the plan was revised). */
  priorWork?: boolean | string;
}

export const TICKET_PROMPT_LIMITS = { spec: 12000, blocker: 1500, rules: 6000, failure: 4000 };

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max)}\n[truncated]` : text);

/** The prompt for one /build ticket. Pure: callers pass already-redacted text. */
export function ticketPrompt(input: TicketPromptInput): string {
  const { ticket } = input;
  const parts = [
    `# Ticket ${ticket.id}: ${ticket.title}`,
    "",
    "## What to build",
    "",
    ticket.whatToBuild,
    ...(ticket.implementation ? ["", "## Implementation", "", ticket.implementation] : []),
    "",
    "## Acceptance criteria",
    "",
    ...ticket.acceptanceCriteria.map((item) => `- [ ] ${item}`),
  ];
  if (ticket.files?.length) parts.push("", "## Files (ownership hints)", "", ...ticket.files.map((file) => `- ${file}`));
  if (ticket.checks?.length) parts.push("", "## Checks Shepherd runs after your turn", "", ...ticket.checks.map((check) => `- ${check}`));
  if (input.spec) parts.push("", "## Spec (technical plan and decisions)", "", clip(input.spec, TICKET_PROMPT_LIMITS.spec));
  if (input.blockers.length) {
    parts.push("", "## Completed blocking tickets (already on the branch)", "");
    for (const blocker of input.blockers) parts.push(`### ${blocker.id}: ${blocker.title}`, clip(blocker.summary || "(no summary recorded)", TICKET_PROMPT_LIMITS.blocker), "");
  }
  if (input.previousFailure) parts.push("", "## Previous attempt failed", "", "A cheaper model already tried this ticket. Build on its changes where they are sound.", "", clip(input.previousFailure, TICKET_PROMPT_LIMITS.failure));
  else if (input.priorWork) parts.push("", "## Earlier work on this branch", "", typeof input.priorWork === "string" ? input.priorWork : "An earlier version of this ticket already made changes here (see `git log`). The ticket was revised since: build on what still fits the ticket as written above, and change or remove what no longer does.");
  if (input.repoRules) parts.push("", "## Repo rules (AGENTS.md)", "", clip(input.repoRules, TICKET_PROMPT_LIMITS.rules));
  parts.push(
    "",
    "## Instructions",
    "",
    "Implement only this ticket and keep changes scoped.",
    ticket.checks?.length || input.configuredChecks
      ? "Shepherd runs the checks after your turn. Avoid duplicating them unless needed for debugging or required by repo rules."
      : "No automatic checks are configured. Run the tests for the acceptance criteria.",
    'Finish with a summary that lists each acceptance criterion as "- [x]" (met) or "- [ ]" (not met), then the files you changed.',
  );
  return parts.join("\n");
}
