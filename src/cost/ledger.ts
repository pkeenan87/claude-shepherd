import { DEFAULT_UNKNOWN_CALL_USD, estimateUsd, isBuiltinPriceRow, priceFor, type PricingRow } from "../config.js";
import { isTierModelId } from "../pricing-defaults.js";
import type { CostRecord, Phase, TokenUsage } from "../domain.js";

export interface UsageInput {
  provider: string;
  model: string;
  phase: Phase;
  taskId: string;
  tier: string;
  usage: TokenUsage;
  outcome: CostRecord["outcome"];
  retries: number;
  reason: string;
}

export function buildCostRecord(input: UsageInput, pricing: PricingRow[], at: Date, id: string): CostRecord {
  const reported =
    input.usage.input !== null &&
    input.usage.output !== null &&
    input.usage.requests > 0;
  const row = priceFor(pricing, input.provider, input.model, at);
  const actualUsd = reported ? estimateUsd(row, input.usage) : null;
  return {
    id,
    at: at.toISOString(),
    taskId: input.taskId,
    phase: input.phase,
    provider: input.provider,
    model: input.model,
    tier: input.tier,
    requests: input.usage.requests,
    inputTokens: input.usage.input,
    outputTokens: input.usage.output,
    cacheReadTokens: input.usage.cacheRead,
    cacheWriteTokens: input.usage.cacheWrite,
    ...(input.usage.cacheWrite1h ? { cacheWrite1hTokens: input.usage.cacheWrite1h } : {}),
    actualUsd,
    ...(typeof input.usage.listPriceUsd === "number" && Number.isFinite(input.usage.listPriceUsd) ? { listPriceUsd: input.usage.listPriceUsd } : {}),
    usageKnown: actualUsd !== null,
    outcome: input.outcome,
    retries: input.retries,
    reason: input.reason,
  };
}

export interface TokenTotals {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
}

export interface SpendBucket {
  knownUsd: number;
  unknown: number;
  /** Estimated spend for unknown-cost entries in this bucket (additive field). */
  estimatedUnknownUsd?: number;
  /** API-equivalent list value (useful when subscription-billed agents record actualUsd = 0). */
  apiEquivalentUsd?: number;
  tokens?: TokenTotals;
}

/** provider/model pairs in the ledger that have no pricing row, in first-seen order. */
export function unpricedModels(records: CostRecord[], pricing: PricingRow[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const record of records) {
    // A subscription agent's "not metered" row has nothing to price.
    if (!record.model || record.meter === "not-metered") continue;
    const key = `${record.provider}/${record.model}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (!priceFor(pricing, record.provider, record.model, new Date(record.at))) out.push(key);
  }
  return out;
}

export interface SpendSummary {
  knownUsd: number;
  /** API-equivalent value across records (equals knownUsd + estimated for API calls, plus listPriceUsd for subscription-billed calls). */
  apiEquivalentUsd: number;
  /** Aggregate token counts across all records in this summary. */
  tokens: TokenTotals;
  unknownRecords: number;
  /** Same as unknownRecords; named to match budget callers. */
  unknownCount: number;
  /** Rows of external agents that are not metered (subscriptions): $0 and never an unknown-cost estimate. */
  notMeteredRecords: number;
  /**
   * Budget-only estimate for unknown-cost entries: tokens x the model's matching pricing row (if added since) or the
   * most expensive configured price for the provider, or the flat `budgets.unknownCallUsd` for an entry with nothing to
   * price it from. The ledger entries stay null.
   */
  estimatedUnknownUsd: number;
  /** Unknown entries that were counted at the flat `unknownCallUsd` (no token counts or no configured price for the provider). */
  unestimatedUnknownCount: number;
  byPhase: Record<string, SpendBucket>;
  byProvider: Record<string, SpendBucket>;
  byModel: Record<string, SpendBucket>;
  byTask: Record<string, SpendBucket>;
}

const MICRO = 1_000_000;

/** Integer micro-USD so repeated sums do not drift. */
function toMicro(usd: number): number {
  return Math.round(usd * MICRO);
}

function fromMicro(micro: number): number {
  return Math.round(micro) / MICRO;
}

/**
 * Worst-case micro-USD for an unknown record (the dearest pricing row of its provider), or null when tokens or prices
 * are unavailable.
 */
function estimateUnknownMicro(record: CostRecord, pricing: PricingRow[]): number | null {
  // Pi's own price for the call, when it gave one, is the next best thing to a pricing row.
  const listed = typeof record.listPriceUsd === "number" && record.listPriceUsd > 0 ? toMicro(record.listPriceUsd) : null;
  const knownTokens = (record.inputTokens ?? 0) + (record.outputTokens ?? 0) + (record.cacheReadTokens ?? 0) + (record.cacheWriteTokens ?? 0);
  const anyNull = record.inputTokens === null || record.outputTokens === null || record.cacheReadTokens === null || record.cacheWriteTokens === null;
  // Without any positive known tokens, a missing counter cannot prove $0 spend; fall back to listed or flat unknownCallUsd.
  if (knownTokens === 0 && anyNull) return listed;
  // Ignore built-in $0 rows (e.g. Cursor's included composer-2) so unknown models never estimate to $0 unless the user explicitly configured a $0 subscription row.
  const rows = pricing.filter(
    (row) =>
      row.provider === record.provider &&
      // A tier row prices only calls ledgered under its own id, so it is not every unknown model's worst case.
      !(isTierModelId(row.model) && row.model !== record.model) &&
      !(isBuiltinPriceRow(row) && row.inputPerMillionUsd === 0 && row.outputPerMillionUsd === 0 && (row.cacheReadPerMillionUsd ?? 0) === 0 && (row.cacheWritePerMillionUsd ?? 0) === 0),
  );
  if (rows.length === 0) return listed;
  let worst = 0;
  const write1h = Math.min(record.cacheWrite1hTokens ?? 0, record.cacheWriteTokens ?? 0);
  for (const row of rows) {
    const writeRate = row.cacheWritePerMillionUsd ?? row.inputPerMillionUsd;
    const usd =
      ((record.inputTokens ?? 0) * row.inputPerMillionUsd +
        (record.outputTokens ?? 0) * row.outputPerMillionUsd +
        // As in estimateUsd: a row without cache rates bills cache tokens at the input rate, never free.
        (record.cacheReadTokens ?? 0) * (row.cacheReadPerMillionUsd ?? row.inputPerMillionUsd) +
        ((record.cacheWriteTokens ?? 0) - write1h) * writeRate +
        write1h * (row.cacheWrite1hPerMillionUsd ?? writeRate)) /
      MICRO;
    worst = Math.max(worst, toMicro(usd));
  }
  return Math.max(worst, listed ?? 0);
}

interface MicroBucket {
  known: number;
  unknown: number;
  estimated: number;
  apiEquiv: number;
  tokens: TokenTotals;
}

function bump(bucket: Record<string, MicroBucket>, key: string, known: number, unknown: number, estimated: number, apiEquiv: number, rec: CostRecord): void {
  const current = bucket[key] ?? { known: 0, unknown: 0, estimated: 0, apiEquiv: 0, tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } };
  current.known += known;
  current.unknown += unknown;
  current.estimated += estimated;
  current.apiEquiv += apiEquiv;
  current.tokens.input += rec.inputTokens ?? 0;
  current.tokens.output += rec.outputTokens ?? 0;
  current.tokens.cacheRead += rec.cacheReadTokens ?? 0;
  current.tokens.cacheWrite += rec.cacheWriteTokens ?? 0;
  bucket[key] = current;
}

function finish(bucket: Record<string, MicroBucket>): Record<string, SpendBucket> {
  const out: Record<string, SpendBucket> = {};
  for (const [key, value] of Object.entries(bucket)) {
    out[key] = {
      knownUsd: fromMicro(value.known),
      unknown: value.unknown,
      estimatedUnknownUsd: fromMicro(value.estimated),
      apiEquivalentUsd: fromMicro(value.apiEquiv),
      tokens: { ...value.tokens },
    };
  }
  return out;
}

/**
 * Pass `pricing` to estimate unknown-cost entries from their token counts. An unknown entry that cannot be priced counts
 * as `unknownCallUsd` (default 0.05, never zero) in the estimate; `knownUsd` and the entries themselves are untouched.
 */
export function summarize(records: CostRecord[], options: { pricing?: PricingRow[]; unknownCallUsd?: number } = {}): SpendSummary {
  const pricing = options.pricing ?? [];
  const flat = toMicro(options.unknownCallUsd ?? DEFAULT_UNKNOWN_CALL_USD);
  let known = 0;
  let apiEquiv = 0;
  let unknown = 0;
  let estimated = 0;
  let unestimated = 0;
  let notMetered = 0;
  const tokens: TokenTotals = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  const phase: Record<string, MicroBucket> = {};
  const provider: Record<string, MicroBucket> = {};
  const model: Record<string, MicroBucket> = {};
  const task: Record<string, MicroBucket> = {};
  for (const record of records) {
    let k = 0;
    let u = 0;
    let e = 0;
    let eq = 0;
    if (record.meter === "not-metered") notMetered += 1;
    if (record.actualUsd === null) {
      u = 1;
      unknown += 1;
      const guess = estimateUnknownMicro(record, pricing);
      if (guess === null) {
        unestimated += 1;
        e = flat;
      } else e = guess;
      estimated += e;
      eq = e;
    } else {
      k = toMicro(record.actualUsd);
      known += k;
      eq = typeof record.listPriceUsd === "number" && Number.isFinite(record.listPriceUsd) && record.listPriceUsd > 0 ? Math.max(k, toMicro(record.listPriceUsd)) : k;
    }
    apiEquiv += eq;
    tokens.input += record.inputTokens ?? 0;
    tokens.output += record.outputTokens ?? 0;
    tokens.cacheRead += record.cacheReadTokens ?? 0;
    tokens.cacheWrite += record.cacheWriteTokens ?? 0;
    bump(phase, record.phase, k, u, e, eq, record);
    bump(provider, record.provider, k, u, e, eq, record);
    bump(model, record.model, k, u, e, eq, record);
    bump(task, record.taskId, k, u, e, eq, record);
  }
  return {
    knownUsd: fromMicro(known),
    apiEquivalentUsd: fromMicro(apiEquiv),
    tokens,
    unknownRecords: unknown,
    unknownCount: unknown,
    notMeteredRecords: notMetered,
    estimatedUnknownUsd: fromMicro(estimated),
    unestimatedUnknownCount: unestimated,
    byPhase: finish(phase),
    byProvider: finish(provider),
    byModel: finish(model),
    byTask: finish(task),
  };
}

/**
 * Budget state. Estimated unknown spend counts as spend, including the flat per-call estimate for entries that cannot
 * be priced, so unknown charges are never invisible to caps and never flip the status by themselves.
 */
export function budgetStatus(
  knownUsd: number,
  limit: number,
  ratio: number,
  unknown: { estimatedUnknownUsd?: number } = {},
): "ok" | "soft" | "hard" {
  const spent = toMicro(knownUsd) + toMicro(unknown.estimatedUnknownUsd ?? 0);
  const cap = toMicro(limit);
  if (spent >= cap) return "hard";
  return spent >= Math.round(cap * ratio) ? "soft" : "ok";
}

export function budgetStatusFor(summary: SpendSummary, limit: number, ratio: number): "ok" | "soft" | "hard" {
  return budgetStatus(summary.knownUsd, limit, ratio, summary);
}

/**
 * Day bucket key (YYYY-MM-DD). Default is the UTC date, matching the previous behavior.
 * Pass an IANA timezone such as "America/New_York" for local-day budget windows.
 */
export function makeDayKey(timeZone?: string): (at: string | Date) => string {
  if (!timeZone) return (at) => (typeof at === "string" ? at : at.toISOString()).slice(0, 10);
  const format = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  return (at) => format.format(typeof at === "string" ? new Date(at) : at);
}

/** Records on the same day as `now` under `dayKey` (default UTC). */
export function recordsForDay(
  records: CostRecord[],
  now: Date,
  dayKey: (at: string | Date) => string = makeDayKey(),
): CostRecord[] {
  const today = dayKey(now);
  return records.filter((record) => dayKey(record.at) === today);
}

export function toCsv(records: CostRecord[]): string {
  const headers = [
    "id",
    "at",
    "taskId",
    "phase",
    "provider",
    "model",
    "tier",
    "requests",
    "inputTokens",
    "outputTokens",
    "cacheReadTokens",
    "cacheWriteTokens",
    "actualUsd",
    "usageKnown",
    "outcome",
    "retries",
    "reason",
    "meter",
  ];
  const lines = [headers.join(",")];
  for (const record of records) {
    const values = headers.map((key) => {
      const value = record[key as keyof CostRecord];
      if (value === null || value === undefined) return "";
      const text = String(value).replaceAll('"', '""');
      return /[",\n]/.test(text) ? `"${text}"` : text;
    });
    lines.push(values.join(","));
  }
  return `${lines.join("\n")}\n`;
}
