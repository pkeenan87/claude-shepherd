import { agentTable } from "../agents.js";
import { fromMicroUsd, toMicroUsd } from "../config.js";
import type { CommandResult, CostRecord, Phase, TokenUsage } from "../domain.js";
import { budgetStatusFor, buildCostRecord, makeDayKey, recordsForDay, summarize, type SpendSummary } from "../cost/ledger.js";
import { tierModelId } from "../pricing-defaults.js";
import type { AgentLedgerEntry } from "../runner/agent-usage.js";
import { active, fail, type WorkflowContext } from "./context.js";

/** Pseudo task id for model calls made with no active task (the main session's turns, a review outside a task). */
export const SESSION_TASK_ID = "session";

export type BudgetStatus = "ok" | "soft" | "hard";

export interface BudgetState {
  status: BudgetStatus;
  daily: SpendSummary;
  task: SpendSummary;
}

export function budgetState(ctx: WorkflowContext, taskId?: string, records = ctx.store.readLedger()): BudgetState {
  const pricing = ctx.config.pricing;
  const { dailyUsd, taskUsd, softWarningRatio, unknownCallUsd, timeZone } = ctx.config.budgets;
  const dayKey = makeDayKey(timeZone);
  const daily = summarize(recordsForDay(ctx.dailyRecords ? ctx.dailyRecords() : records, ctx.now(), dayKey), { pricing, unknownCallUsd });
  const task = summarize(taskId ? records.filter((record) => record.taskId === taskId) : [], { pricing, unknownCallUsd });
  const statuses = [budgetStatusFor(daily, dailyUsd, softWarningRatio), budgetStatusFor(task, taskUsd, softWarningRatio)];
  return { status: statuses.includes("hard") ? "hard" : statuses.includes("soft") ? "soft" : "ok", daily, task };
}

export function statusFor(ctx: WorkflowContext, summary: SpendSummary, limit: number): BudgetStatus {
  return budgetStatusFor(summary, limit, ctx.config.budgets.softWarningRatio);
}

export function warnSoft(ctx: WorkflowContext, key: string): void {
  if (ctx.warned.has(key)) return;
  ctx.warned.add(key);
  ctx.notify("Budget warning: spend is near the task or daily limit. Run /cost for details.");
}

/** Returns a refusal when the budget is exhausted, and warns (once per task) when it is nearly spent. */
export function gateBudget(ctx: WorkflowContext, taskId: string): CommandResult | undefined {
  const { status } = budgetState(ctx, taskId);
  if (status === "hard") return fail("BUDGET", "Task or daily budget is exhausted. Unknown charges were not treated as zero.");
  if (status === "soft") warnSoft(ctx, taskId);
  return undefined;
}

export function record(
  ctx: WorkflowContext,
  taskId: string,
  phase: Phase,
  tier: string,
  provider: string,
  model: string,
  usage: TokenUsage,
  outcome: CostRecord["outcome"],
  retries: number,
  reason: string,
  /** A fixed id and time, for a call recorded after the fact (Pi's own calls, read from the session file). */
  when: {
    id?: string;
    at?: Date;
    /** An external agent's row (see `recordAgentUsage`). */
    meter?: "agent-log" | "not-metered";
    /** Subscription billing records $0 billed while preserving API-equivalent `listPriceUsd` for transparency. */
    billing?: "api" | "subscription";
    /** Optional per-million-token routing surcharge added on top of API list price (e.g. Cursor Teams/Enterprise). */
    routingFeePerMillionUsd?: number;
  } = {},
): CostRecord {
  const entry = buildCostRecord({ provider, model, phase, taskId, tier, usage, outcome, retries, reason }, ctx.config.pricing, when.at ?? ctx.now(), when.id ?? ctx.id());
  // Model-free work (a failure before any request) reports all-zero tokens: that is a known zero charge, not an unknown one.
  // Keep `actualUsd === null` when any counter is missing (`null`), so omitted cache counters are never masked as $0.
  if (usage.input === 0 && usage.output === 0 && usage.cacheRead === 0 && usage.cacheWrite === 0 && entry.actualUsd === null) {
    entry.actualUsd = 0;
    entry.usageKnown = true;
  }
  if (when.routingFeePerMillionUsd && when.routingFeePerMillionUsd > 0 && entry.actualUsd !== null) {
    const totalTokens = (usage.input ?? 0) + (usage.output ?? 0) + (usage.cacheRead ?? 0) + (usage.cacheWrite ?? 0);
    const feeMicro = Math.round((totalTokens * toMicroUsd(when.routingFeePerMillionUsd)) / 1_000_000);
    entry.actualUsd = fromMicroUsd(toMicroUsd(entry.actualUsd) + feeMicro);
  }
  // Always capture API-equivalent list price when known so subscription vs API transparency works cleanly.
  if (entry.actualUsd !== null && entry.listPriceUsd === undefined) entry.listPriceUsd = entry.actualUsd;
  if (when.meter) entry.meter = when.meter;
  if (when.billing === "subscription" && when.meter !== "not-metered") {
    entry.actualUsd = 0;
    entry.usageKnown = true;
  }
  // A subscription agent has no per-token price: a known $0 that /cost counts as "not metered", never an unknown call.
  if (when.meter === "not-metered") {
    entry.actualUsd = 0;
    entry.usageKnown = true;
  }
  ctx.store.appendLedger(entry);
  return entry;
}

export function observeUsage(
  ctx: WorkflowContext,
  input: { provider: string; model: string; usage: TokenUsage },
  /** A call read back after the fact (a herdr child's session file): its ledger id and time, and the ticket it belongs to. */
  extra: { id?: string; at?: Date; ticketId?: string; /** The job the rows are ledgered under, instead of the main session's "observed assistant usage" (a fix run in a tab). */ job?: string; tier?: string; /** The task and phase the row is ledgered under, instead of the active task's (a review or fix tab, which names them). */ taskId?: string; phase?: Phase } = {},
): CostRecord | undefined {
  const state = active(ctx);
  const when = { ...(extra.id ? { id: extra.id } : {}), ...(extra.at ? { at: extra.at } : {}) };
  const known = input.usage.input !== null && input.usage.output !== null;
  const base = extra.job ? (known ? extra.job : `${extra.job} missing tokens`) : known ? "observed assistant usage" : "observed assistant usage missing tokens";
  const tier = extra.tier ?? "interactive";
  if (extra.taskId) return record(ctx, extra.taskId, extra.phase ?? state?.phase ?? "IDLE", tier, input.provider, input.model, input.usage, "unknown", 0, extra.ticketId ? `${base} · ticket ${extra.ticketId}` : base, when);
  // No task: still ledger the turn so it counts toward the daily limit.
  if (!state) return record(ctx, SESSION_TASK_ID, "IDLE", tier, input.provider, input.model, input.usage, "unknown", 0, extra.ticketId ? `${base} · ticket ${extra.ticketId}` : base, when);
  // Only a runner that reads a ticket's tab back names the ticket (`extra.ticketId`); the main session's own turns are not a ticket's spend.
  return record(ctx, state.taskId, state.phase, tier, input.provider, input.model, input.usage, "unknown", 0, extra.ticketId ? `${base} · ticket ${extra.ticketId}` : base, when);
}

/** A session-file entry as `sessionManager.getEntries()` returns it; only the fields the ledger reads. */
interface PiEntry {
  type?: unknown;
  id?: unknown;
  timestamp?: unknown;
  kind?: unknown;
  provider?: unknown;
  model?: unknown;
  fromHook?: unknown;
  usage?: { input?: unknown; output?: unknown; cacheRead?: unknown; cacheWrite?: unknown; cacheWrite1h?: unknown; cost?: { total?: unknown } };
}

/**
 * The ledger ids of Pi's calls that are already recorded. The set is loaded once per context, so a second Workflow on the
 * same workspace (or a process that wrote since) could have recorded an id this one does not know; call this right
 * before recording an id that looks new, and it adds what the ledger file holds now.
 */
export function refreshPiLedgered(ctx: WorkflowContext): Set<string> {
  const seen = (ctx.piLedgered ??= new Set());
  for (const row of ctx.store.readLedger()) if (row.id.startsWith("pi-")) seen.add(row.id);
  return seen;
}

/**
 * Ledgers the model calls a Pi ticket child makes on its own (cache-warming refreshes, the compaction and branch summaries
 * Pi wrote itself; a hook's own summary is ledgered where it ran). Each entry is recorded once, under the id
 * `pi-<session>-<entry>`, at the entry's time, on the active task. `model` is the one the child ran; a usage entry names its own.
 */
export function recordPiUsage(
  ctx: WorkflowContext,
  input: {
    sessionId: string;
    entries: readonly unknown[];
    model?: { provider: string; id: string };
    since?: Date;
    ticketId?: string;
    taskId?: string;
    phase?: Phase;
    tier?: string;
    job?: string;
  },
): CostRecord[] {
  const seen = (ctx.piLedgered ??= new Set(ctx.store.readLedger().map((entry) => entry.id).filter((id) => id.startsWith("pi-"))));
  const state = input.taskId ? undefined : active(ctx);
  const out: CostRecord[] = [];
  let refreshed = false;
  const count = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null);
  for (const raw of input.entries) {
    const entry = raw as PiEntry;
    if (typeof entry?.id !== "string" || !entry.usage) continue;
    const piJob =
      entry.type === "usage" ? `Pi ${String(entry.kind ?? "usage").replace(/_/g, " ").replace(/^cache warm$/, "cache warming")}`
      : entry.type === "compaction" && entry.fromHook !== true ? "Pi compaction"
      : entry.type === "branch_summary" && entry.fromHook !== true ? "Pi branch summary"
      : undefined;
    if (!piJob) continue;
    const job = input.job ? `${input.job} (${piJob})` : piJob;
    const id = `pi-${input.sessionId}-${entry.id}`;
    const at = typeof entry.timestamp === "string" && !Number.isNaN(Date.parse(entry.timestamp)) ? new Date(entry.timestamp) : ctx.now();
    // A resumed session's history belongs to whatever ran then, not to the task active now.
    if (seen.has(id) || (input.since && at < input.since)) continue;
    if (!refreshed) {
      refreshed = true;
      refreshPiLedgered(ctx);
      if (seen.has(id)) continue;
    }
    seen.add(id);
    const provider = typeof entry.provider === "string" ? entry.provider : input.model?.provider ?? "pi";
    const named = typeof entry.model === "string" ? entry.model : input.model?.id ?? "unknown";
    const listed = count(entry.usage.cost?.total);
    const usage: TokenUsage = { input: count(entry.usage.input), output: count(entry.usage.output), cacheRead: count(entry.usage.cacheRead), cacheWrite: count(entry.usage.cacheWrite), requests: 1, ...(listed !== null ? { listPriceUsd: listed } : {}) };
    const write1h = count(entry.usage.cacheWrite1h);
    if (write1h) usage.cacheWrite1h = write1h;
    const model = tierModelId(provider, named, { promptTokens: (usage.input ?? 0) + (usage.cacheRead ?? 0) + (usage.cacheWrite ?? 0) });
    out.push(
      record(
        ctx,
        input.taskId ?? state?.taskId ?? SESSION_TASK_ID,
        input.phase ?? state?.phase ?? "IDLE",
        input.tier ?? "pi",
        provider,
        model,
        usage,
        "success",
        0,
        input.ticketId ? `${job} · ticket ${input.ticketId}` : job,
        { id, at },
      ),
    );
  }
  return out;
}

/**
 * Ledgers what an external agent spent (`src/runner/agent-usage.ts`). A metered entry is priced from the `pricing` row of
 * its provider and model like any call (no row: unknown cost), and marked `agent-log`. A "not metered" entry is the one row
 * of a subscription agent: $0, marked `not-metered`, so it never counts as an unknown call and /cost shows it as a count.
 * `reason` is the job (`agent claude`, `model review`); a ticket's rows end ` · ticket <id>`.
 */
export function recordAgentUsage(ctx: WorkflowContext, input: { reason: string; entries: readonly AgentLedgerEntry[]; ticketId?: string; taskId?: string; phase?: Phase; tier?: string }): CostRecord[] {
  const state = input.taskId ? undefined : active(ctx);
  const reason = input.ticketId ? `${input.reason} · ticket ${input.ticketId}` : input.reason;
  const agents = agentTable(ctx.config);
  const out: CostRecord[] = [];
  for (const item of input.entries) {
    const def = agents[item.agent];
    const surcharge = item.firstPartyCursor ? 0 : def?.routingFeePerMillionUsd;
    out.push(
      record(ctx, input.taskId ?? state?.taskId ?? SESSION_TASK_ID, input.phase ?? state?.phase ?? "IDLE", input.tier ?? "agent", item.provider, item.model, item.usage, "success", 0, reason, {
        meter: item.meter,
        ...(def?.billing ? { billing: def.billing } : {}),
        ...(surcharge ? { routingFeePerMillionUsd: surcharge } : {}),
      }),
    );
  }
  return out;
}
