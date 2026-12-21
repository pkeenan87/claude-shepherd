import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { piModelCatalog } from "../src/agent-models.js";
import { main } from "../src/cli/shepherd.js";
import { DEFAULT_PRICING, parseConfig, priceFor, type PricingRow } from "../src/config.js";
import { buildCostRecord, summarize } from "../src/cost/ledger.js";
import type { CostRecord } from "../src/domain.js";
import { claudeProjectSlug, createAgentMeter, readAgentLog, type AgentCall } from "../src/runner/agent-usage.js";
import { TaskStore } from "../src/storage/store.js";
import { usageOfMessage } from "../src/usage-message.js";
import { workflow } from "./helpers.js";

const dir = () => mkdtempSync(path.join(tmpdir(), "cache-pricing-"));
const at = new Date("2026-12-21T12:00:00.000Z");

/** Claude Code's usage shape: the total cache write beside its split by lifetime. */
const use = (u: { input?: number; output?: number; read?: number; w5?: number; w1?: number; speed?: string }) => ({
  input_tokens: u.input ?? 0,
  output_tokens: u.output ?? 0,
  cache_read_input_tokens: u.read ?? 0,
  cache_creation_input_tokens: (u.w5 ?? 0) + (u.w1 ?? 0),
  cache_creation: { ephemeral_5m_input_tokens: u.w5 ?? 0, ephemeral_1h_input_tokens: u.w1 ?? 0 },
  ...(u.speed ? { speed: u.speed } : {}),
});
const line = (id: string, model: string, usage: object) => `${JSON.stringify({ type: "assistant", message: { id, model, usage } })}\n`;

function read(...text: string[]): AgentCall[] {
  const file = path.join(dir(), "s.jsonl");
  writeFileSync(file, text.join(""));
  return readAgentLog("claude", file, { offset: 0, repos: [] })!.calls;
}

const priced = (call: AgentCall, pricing: PricingRow[] = [...DEFAULT_PRICING]): CostRecord =>
  buildCostRecord({ ...call, phase: "IDLE", taskId: "t", tier: "agent", outcome: "success", retries: 0, reason: "t" }, pricing, at, "1");

const one = (model: string, usage: object) => priced(read(line("m", model, usage))[0]!);

describe("1-hour cache writes", () => {
  it("are priced at their own rate, as a subset of the cache write total", () => {
    const row = one("claude-opus-5-6", use({ w1: 9970 }));
    expect(row).toMatchObject({ cacheWriteTokens: 9970, cacheWrite1hTokens: 9970, actualUsd: 0.07976 });
    // 1000 at 5/MTok and 2000 at 8/MTok.
    expect(one("claude-opus-5-6", use({ w5: 1000, w1: 2000 })).actualUsd).toBe(0.021);
    const store = new TaskStore(dir());
    store.appendLedger(row);
    expect(store.readLedger()[0]!.cacheWrite1hTokens).toBe(9970);
  });

  it("leave a log line or ledger row without the split at the 5-minute rate", () => {
    const row = one("claude-opus-5-6", { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 1000 });
    expect(row.actualUsd).toBe(0.005);
    expect(row).not.toHaveProperty("cacheWrite1hTokens");
    const old: CostRecord = { ...row, actualUsd: null, usageKnown: false };
    const opus = DEFAULT_PRICING.filter((r) => r.model === "claude-opus-5-6");
    expect(summarize([old], { pricing: [...opus] }).estimatedUnknownUsd).toBe(0.005);
    expect(summarize([{ ...old, cacheWrite1hTokens: 1000 }], { pricing: [...opus] }).estimatedUnknownUsd).toBe(0.008);
  });

  it("fall back to the 5-minute rate on a user row that gives no 1-hour one", () => {
    const user = parseConfig('pricing:\n  - { provider: anthropic, model: claude-opus-5-6, effectiveFrom: "2026-01-01", inputPerMillionUsd: 4, outputPerMillionUsd: 20, cacheWritePerMillionUsd: 6 }\n').pricing;
    const [call] = read(line("m", "claude-opus-5-6", use({ w1: 1000 })));
    expect(priced(call!, user).actualUsd).toBe(0.006);
    expect(() => parseConfig('pricing:\n  - { provider: a, model: b, effectiveFrom: "2026-01-01", inputPerMillionUsd: 1, outputPerMillionUsd: 1, cacheWrite1hPerMillionUsd: -1 }\n')).toThrow(/cacheWrite1hPerMillionUsd/);
  });

  it("are read from Pi's usage", () => {
    const call = usageOfMessage({ role: "assistant", provider: "anthropic", model: "claude-opus-5-6", usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 1000, cacheWrite1h: 1000 } })!;
    expect(call.usage.cacheWrite1h).toBe(1000);
    const [row] = workflow(dir()).recordPiUsage({ sessionId: "s", model: { provider: "anthropic", id: "claude-haiku-5-5" }, entries: [{ type: "compaction", id: "e", usage: { input: 0, output: 0, cacheRead: 100_000, cacheWrite: 1000, cacheWrite1h: 1000 } }] });
    expect(row).toMatchObject({ model: "claude-haiku-5-5[long]", cacheWrite1hTokens: 1000 });
  });

  it("are kept by migrate-config", async () => {
    const home = dir();
    const prior = process.env.HOME;
    process.env.HOME = home;
    try {
      mkdirSync(path.join(home, ".pi", "agent"), { recursive: true });
      writeFileSync(path.join(home, ".pi", "agent", "chef.yaml"), 'pricing:\n  - { provider: anthropic, model: x, effectiveFrom: "2026-01-01", inputPerMillionUsd: 1, outputPerMillionUsd: 1, cacheWrite1hPerMillionUsd: 2 }\n');
      expect(await main(["migrate-config"], { out: () => {}, err: () => {} }, { home, cwd: home })).toBe(0);
      expect(readFileSync(path.join(home, ".claude", "shepherd.yaml"), "utf8")).toContain("cacheWrite1hPerMillionUsd: 2");
    } finally {
      process.env.HOME = prior;
    }
  });
});

describe("per-request price tiers", () => {
  it("prices a Haiku 5.5 request over 100k prompt tokens on the long row, per message", () => {
    const calls = read(line("a", "claude-haiku-5-5", use({ input: 100_000 })), line("b", "claude-haiku-5-5", use({ input: 1, read: 90_000, w1: 10_000 })));
    expect(calls.map((call) => call.model)).toEqual(["claude-haiku-5-5", "claude-haiku-5-5[long]"]);
    expect(priced(calls[0]!).actualUsd).toBe(0.01);
    // 1 at 0.5, 90000 at 0.05, 10000 at 1.
    expect(priced(calls[1]!).actualUsd).toBe(0.014501);
  });

  it("prices fast mode on the fast row, dated ids included", () => {
    const row = one("claude-opus-5-5-20261001", use({ input: 1000, output: 1000, read: 1000, w5: 1000, w1: 1000, speed: "fast" }));
    expect(row).toMatchObject({ model: "claude-opus-5-5-20261001[fast]", actualUsd: 0.0744 });
    expect(one("claude-fable-5-2", use({ output: 1000, speed: "fast" })).actualUsd).toBe(0.08);
    // No fast price for this model: it stays on its own row.
    expect(one("claude-sonnet-5-6", use({ output: 1000, speed: "fast" })).model).toBe("claude-sonnet-5-6");
    expect(one("claude-opus-5-6", use({ output: 1000, speed: "standard" })).model).toBe("claude-opus-5-6");
  });

  it("keeps the whole message's tier for the part past a boundary", () => {
    const home = dir();
    const project = path.join(home, ".claude", "projects", claudeProjectSlug("/work/app"));
    mkdirSync(project, { recursive: true });
    const file = path.join(project, "s.jsonl");
    writeFileSync(file, line("m", "claude-haiku-5-5", use({ read: 200_000, output: 1 })));
    const meter = createAgentMeter("claude", { cwd: "/work/app", home })!;
    appendFileSync(file, line("m", "claude-haiku-5-5", use({ read: 200_000, output: 101 })));
    expect(meter.collect()).toEqual([{ provider: "anthropic", model: "claude-haiku-5-5[long]", usage: { input: 0, output: 100, cacheRead: 0, cacheWrite: 0, requests: 1 } }]);
  });

  it("tags a long Haiku request from Pi", () => {
    const call = usageOfMessage({ role: "assistant", provider: "anthropic", model: "claude-haiku-5-5", usage: { input: 100_001, output: 0, cacheRead: 0, cacheWrite: 0 } })!;
    expect(call.model).toBe("claude-haiku-5-5[long]");
  });

  it("prices a tier on its own rows: a user row for the base model does not cover it", () => {
    const row = (model: string, input: number) => `  - { provider: anthropic, model: "${model}", effectiveFrom: "2026-01-01", inputPerMillionUsd: ${input}, outputPerMillionUsd: 0 }\n`;
    const call = read(line("m", "claude-haiku-5-5", use({ input: 200_000 })))[0]!;
    expect(priced(call, parseConfig(`pricing:\n${row("claude-haiku-5-5", 0)}`).pricing).actualUsd).toBe(0.1);
    expect(priced(call, parseConfig(`pricing:\n${row("claude-haiku-5-5", 0)}${row("claude-haiku-5-5[long]", 0)}`).pricing).actualUsd).toBe(0);
  });

  it("stays out of the model picker and the worst-case estimate of other models", () => {
    expect(piModelCatalog().filter((option) => option.value.includes("["))).toEqual([]);
    expect(priceFor([...DEFAULT_PRICING], "anthropic", "opus[fast]", at)?.model).toBe("claude-opus-5-5[fast]");
    const unknown = priced({ provider: "anthropic", model: "other", usage: { input: 1_000_000, output: 0, cacheRead: 0, cacheWrite: 0, requests: 1 } });
    expect(summarize([unknown], { pricing: [...DEFAULT_PRICING] }).estimatedUnknownUsd).toBe(8);
  });
});
