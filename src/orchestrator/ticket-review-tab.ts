/**
 * The per-ticket review run in a herdr tab (outside Pi, where there is no model call to make): `models.review` is an
 * external agent (`agent:<name>`) or a Pi model (`provider/id`, a `pi -ne -e ticket-mode.ts` child), like /review's model pass
 * and "Fix all in a tab". The reviewer reads the checkout itself (`git diff HEAD`), writes its scored findings as JSON to a file
 * under the task's reports dir, and shepherd reads that file with the same parser, risk filter and verdict rule as the
 * one-shot review, so the ticket gate is the same. Its spend is ledgered as "ticket review · ticket <id>", tier "review".
 *
 * The review runs before the commit, which takes the whole tree: the reviewer is told not to edit anything, HEAD and the
 * branch are recorded first (a commit it makes anyway is undone with `git reset --soft`), and the diff is fingerprinted
 * before and after, so a review that changed the tree is reported rather than trusted. The tab is closed once the
 * findings were read; a failed review leaves it open to read. Never throws: any failure is an `error`.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import { modelText, type TicketModel } from "../agents.js";
import { fromMicroUsd, toMicroUsd } from "../config.js";
import type { Ticket, TaskState } from "../domain.js";
import { redact } from "../redact.js";
import { launchTab, messageOf, tabName, type Tab } from "../runner/tab.js";
import { herdrSpace } from "../runner/ticket.js";
import { budgetState } from "./budget.js";
import { excludedPaths, type WorkflowContext } from "./context.js";
import { formatDuration } from "./format.js";
import { displayName } from "./tasks.js";
import { agentProgram, piProgram, type Program } from "./tab-program.js";

/** A review is one pass over a diff, not a ticket: its own wall-clock limit, never shorter than the configured per-call time. */
const MIN_REVIEW_MS = 15 * 60_000;

/**
 * Optional warm reviewer tab handle kept open between round 1 (fail) and round 2 (re-review) of the same ticket,
 * so round 2 sends a short follow-up prompt instead of cold-starting a second reviewer tab.
 */
export interface WarmReviewTab {
  tab: Tab;
  program: Program;
  modelKey: string;
}

export interface TabReviewInput<T> {
  state: TaskState;
  ticket: Ticket;
  model: TicketModel;
  /** The review rounds so far on this rung plus one, for the tab name. */
  round: number;
  /** Optional warm tab from round 1 of this ticket; if kept open on failure, returned on `TabAsked.warmTab`. */
  warmTab?: WarmReviewTab;
  /** Unprompted reviewer launched during checks. */
  prewarm?: Promise<ReviewerLaunch | undefined>;
  /** Whether to keep the tab open for a round-2 follow-up if the parsed review fails the ticket. */
  keepWarm?: (parsed: T) => boolean;
  /** Follow-up prompt used when reusing an already-open warm tab on round 2. */
  followUpPrompt?: (outFile: string) => string;
  /** The prompt, given the absolute path the findings file is to be written to. */
  prompt(outFile: string): string;
  parse(text: string): T | undefined;
  progress(line: string): void;
}

export interface TabAsked<T> {
  parsed?: T;
  /** Cost of the tab's spend; null when any of it is unknown. */
  costUsd: number | null;
  by?: string;
  error?: string;
  /** Populated when `keepWarm` returned true so the caller can pass it to round 2 (and must close it afterward). */
  warmTab?: WarmReviewTab;
}

const fingerprint = (diff: string) => createHash("sha256").update(diff).digest("hex");

export type ReviewerLaunch = Awaited<ReturnType<typeof launchReviewer>>;

/** Start the process only. Readiness, trust prompts and the review itself wait for passing checks. */
export async function launchReviewer(ctx: WorkflowContext, input: Pick<TabReviewInput<unknown>, "state" | "ticket" | "model" | "round" | "progress">, space: string | undefined, at: number) {
  const { state, ticket, model, round, progress } = input;
  const label = modelText(model);
  const taskDir = ctx.store.taskDir(state.taskId);
  const ledger = { job: "ticket review", tier: "review", phase: state.phase, taskId: state.taskId, ticketId: ticket.id };
  // The agent's log is snapshotted when its program is made, before the tab opens.
  const program =
    model.kind === "agent"
      ? agentProgram(ctx, model, ledger)
      : piProgram(ctx, model, { ...ledger, sessionDir: path.join(taskDir, "sessions", `review-${ticket.id}-${at}`), label: `review-${ticket.id}` });
  const name = tabName(displayName(state), `r${ticket.id}`, round, at);
  progress(`opening ${label} in a herdr sub-agent`);
  const opening = ctx.now().getTime();
  const launched = await launchTab({
    ...ctx.herdrTimings,
    ...(program.readyTimeoutMs ? { readyTimeoutMs: program.readyTimeoutMs } : {}),
    turnTimeoutMs: ctx.herdrTimings?.turnTimeoutMs ?? Math.max(ctx.config.review.timeoutMs, MIN_REVIEW_MS),
    client: ctx.herdr!,
    ...(space ? { space } : {}),
    cwd: ctx.git.repoRoot,
    argv: program.argv,
    ...(program.trust ? { trust: program.trust } : {}),
    ...(program.silentHint ? { silentHint: program.silentHint } : {}),
    name,
    labels: { "shepherd.ticket-review": ticket.id },
    progress,
    blockedNotice: `The review of ticket ${ticket.id} (${label}) is waiting for you in herdr sub-agent ${name} (agents list)`,
  });
  let claimed = false;
  return {
    program, opening,
    ready() {
      claimed = true;
      return launched.ready();
    },
    async discard() {
      if (!claimed) await launched.close();
    },
  };
}

export async function askInTab<T>(ctx: WorkflowContext, input: TabReviewInput<T>): Promise<TabAsked<T>> {
  const { state, ticket, model, progress } = input;
  const label = modelText(model);
  let cost: number | null = 0;
  let tab: Tab | undefined;
  const failed = async (error: string): Promise<TabAsked<T>> => {
    if (input.warmTab && tab !== input.warmTab.tab) await input.warmTab.tab.close().catch(() => undefined);
    return { costUsd: cost, error };
  };
  try {
    const started = ctx.now().getTime();
    if (budgetState(ctx, state.taskId).status === "hard") return await failed("the task or daily budget is exhausted");
    if (model.kind === "pi" && !ctx.ticketModePath) return await failed(`${label} is a Pi model and this install does not know where the ticket-mode extension is`);
    const at = ctx.now().getTime();
    const taskDir = ctx.store.taskDir(state.taskId);
    const reports = path.join(taskDir, "reports");
    mkdirSync(reports, { recursive: true });
    const outFile = path.resolve(reports, `ticket-review-${ticket.id}-${at}.json`);
    if (existsSync(outFile)) unlinkSync(outFile);
    const exclude = excludedPaths(ctx);
    const [headBefore, branchBefore, before, prewarm] = await Promise.all([
      ctx.git.head().catch(() => undefined),
      ctx.git.currentBranch().catch(() => undefined),
      ctx.git.workingDiff("HEAD", exclude).then(fingerprint),
      input.prewarm,
    ]);
    const reusing = input.warmTab && input.warmTab.modelKey === label ? input.warmTab : undefined;
    if (input.warmTab && !reusing) await input.warmTab.tab.close().catch(() => undefined);
    let program: Program;
    if (reusing) {
      tab = reusing.tab;
      program = reusing.program;
      progress(`reusing warm ${label} sub-agent (${tab.name}) for round ${input.round}`);
    } else {
      const where = prewarm ? {} : await herdrSpace(ctx.herdr, ctx.config.build.visibleTabs);
      if ("problem" in where) return await failed(`${label} reviews in a herdr sub-agent; run from a terminal inside herdr (${where.problem})`);
      const launched = prewarm ?? await launchReviewer(ctx, input, where.space, at);
      program = launched.program;
      tab = await launched.ready();
      const ready = ctx.now().getTime();
      const timing = prewarm
        ? `prewarmed · ready ${formatDuration(ready - started)} after checks`
        : `ready · preparation ${formatDuration(launched.opening - started)} · startup ${formatDuration(ready - launched.opening)}`;
      progress(`${label} ${timing}`);
    }
    const opened = tab;
    let failure: string | undefined;
    try {
      await opened.prompt(reusing && input.followUpPrompt ? input.followUpPrompt(outFile) : input.prompt(outFile));
    } catch (error) {
      failure = messageOf(error);
    }
    // What the reviewer spent is ledgered even when the turn failed: it happened.
    try {
      let micro: number | null = 0;
      for (const row of program.collect()) micro = micro === null || row.actualUsd === null ? null : micro + toMicroUsd(row.actualUsd);
      cost = micro === null ? null : fromMicroUsd(micro);
    } catch (error) {
      cost = null;
      progress(`could not ledger the review's usage: ${messageOf(error)}`);
    }
    const left = (why: string) => `${why} (the herdr sub-agent ${opened.name} is left open to read)`;
    const branchAfter = await ctx.git.currentBranch().catch(() => undefined);
    const headAfter = await ctx.git.head().catch(() => undefined);
    if (branchBefore && branchAfter && branchAfter !== branchBefore) return await failed(left(`${label} left ${branchBefore} and is on ${branchAfter}; shepherd left HEAD alone`));
    let note = "";
    if (headBefore && headAfter && headAfter !== headBefore) {
      await ctx.git.resetSoft(headBefore);
      note = ` (it committed anyway; shepherd moved HEAD back to ${headBefore.slice(0, 7)})`;
    }
    const reason = failure ?? program.failed?.();
    if (reason) return await failed(left(`${label} did not finish: ${reason}${note}`));
    if (!existsSync(outFile)) return await failed(left(`${label} did not write the findings file ${outFile}${note}`));
    const parsed = input.parse(readFileSync(outFile, "utf8"));
    if (parsed === undefined) return await failed(left(`the findings file ${outFile} from ${label} is not the JSON asked for${note}`));
    if (fingerprint(await ctx.git.workingDiff("HEAD", exclude)) !== before) {
      return await failed(left(`${label} changed the working tree during the review (it was told not to edit files), so the diff it judged is not the one that would be committed${note}`));
    }
    if (input.keepWarm?.(parsed)) {
      tab = undefined;
      return { parsed, costUsd: cost, by: label, warmTab: { tab: opened, program, modelKey: label } };
    }
    await opened.close();
    tab = undefined;
    return { parsed, costUsd: cost, by: label };
  } catch (error) {
    return await failed(`${label} could not review: ${redact(messageOf(error))}${tab ? ` (the herdr sub-agent ${tab.name} is left open)` : ""}`);
  }
}
