import type { TokenUsage } from "./domain.js";
import { tierModelId } from "./pricing-defaults.js";

/**
 * The ledger entry of one finished assistant message (the session's own turn or a /build ticket child's), or
 * undefined for a message that bills nothing: not an assistant turn, no usage, or a failed attempt with no tokens
 * (Pi retries it, possibly on another model, and the retry ledgers its own message).
 */
const finiteNonNeg = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null);

export function usageOfMessage(message: { role: string; usage?: unknown; stopReason?: unknown; provider?: unknown; model?: unknown }): { provider: string; model: string; usage: TokenUsage } | undefined {
  if (message.role !== "assistant" || !message.usage || typeof message.usage !== "object") return undefined;
  const raw = message.usage as { input?: unknown; output?: unknown; cacheRead?: unknown; cacheWrite?: unknown; cacheWrite1h?: unknown; cost?: { total?: unknown } };
  const stop = message.stopReason;
  if ((stop === "error" || stop === "aborted") && !raw.input && !raw.output && !raw.cacheRead && !raw.cacheWrite) return undefined;
  const usage: TokenUsage = {
    input: finiteNonNeg(raw.input),
    output: finiteNonNeg(raw.output),
    cacheRead: finiteNonNeg(raw.cacheRead),
    cacheWrite: finiteNonNeg(raw.cacheWrite),
    requests: 1,
  };
  const write1h = finiteNonNeg(raw.cacheWrite1h);
  if (write1h) usage.cacheWrite1h = write1h;
  // Pi's own price for the call: stored beside ours, and the estimate when no pricing row prices it.
  const listed = raw.cost?.total;
  if (typeof listed === "number" && Number.isFinite(listed) && listed >= 0) usage.listPriceUsd = listed;
  const provider = String(message.provider ?? "");
  const promptTokens = (usage.input ?? 0) + (usage.cacheRead ?? 0) + (usage.cacheWrite ?? 0);
  return { provider, model: tierModelId(provider, String(message.model ?? ""), { promptTokens }), usage };
}
