import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { main } from "../src/cli/shepherd.js";
import { guardHits } from "../src/cli/bash-guard.js";
import { parseConfig } from "../src/config.js";
import { fakeHerdrClient, type FakeHerdrClientOptions, type FakeTab } from "./herdr-fake.js";
import { tempRepo, tieredConfig, workflow } from "./helpers.js";

const outFileOf = (text: string) => /to (\/\S+\.md), then say/.exec(text)![1]!;
const answers = (advice = "Sound. Check the retry path.") => (_tab: FakeTab, text: string) => writeFileSync(outFileOf(text), advice);

async function setup(yaml = "", fake: FakeHerdrClientOptions = { onSend: answers() }) {
  const herdr = fakeHerdrClient(fake);
  const cwd = await tempRepo();
  const app = workflow(cwd, { config: tieredConfig(yaml), herdr: herdr.client, herdrTimings: { sleep: async () => undefined }, ticketModePath: "/shepherd/src/ticket-mode.ts" });
  return { app, cwd, herdr };
}

describe("shepherd advise", () => {
  it("runs advisor.model in a sub-agent, returns its advice, ledgers it and closes the tab", async () => {
    const t = await setup("advisor: { model: 'agent:gemini/gemini-helium' }");
    const result = await t.app.advise({ brief: "Is a queue right here?" });
    expect(result.ok, result.text).toBe(true);
    expect(result.text).toContain("Second opinion · agent:gemini/gemini-helium");
    expect(result.text).toContain("Check the retry path.");
    const tab = t.herdr.tabs[0]!;
    expect(tab.options.argv).toContain("gemini-helium");
    expect(tab.options.labels).toHaveProperty("shepherd.advice");
    expect(tab.sends[0]).toContain("Is a queue right here?");
    expect(tab.killed).toBe(true);
    expect(t.app.store.readLedger().at(-1)).toMatchObject({ reason: "second opinion", tier: "review", taskId: "session" });
  });

  it("falls back to models.review, and --with wins over both", async () => {
    const t = await setup("models: { review: 'agent:gemini' }\nadvisor: { plan: false }");
    expect((await t.app.advise({ brief: "q" })).data).toMatchObject({ model: "agent:gemini" });
    expect((await t.app.advise({ brief: "q", model: "agent:opencode" })).data).toMatchObject({ model: "agent:opencode" });
  });

  it("fails with the reason, and leaves the tab open, when no advice was written", async () => {
    const t = await setup("advisor: { model: 'agent:gemini' }", {});
    expect(await t.app.advise({ brief: "q" })).toMatchObject({ ok: false, code: "NO_ADVICE" });
    expect(t.herdr.tabs[0]!.killed).toBe(false);
  });

  it("says so when the tree changed, and undoes nothing", async () => {
    const t = await setup("advisor: { model: 'agent:gemini' }", {
      onSend: (tab, text) => {
        writeFileSync(path.join(tab.options.cwd!, "stray.txt"), "x\n");
        answers()(tab, text);
      },
    });
    const result = await t.app.advise({ brief: "q" });
    expect(result).toMatchObject({ ok: true });
    expect(result.text).toContain("The working tree changed");
  });

  it("needs a question, a plan for --plan, and herdr", async () => {
    const t = await setup("advisor: { model: 'agent:gemini' }");
    expect(await t.app.advise({ brief: " " })).toMatchObject({ ok: false, code: "USAGE" });
    expect((await t.app.advise({ plan: true })).ok).toBe(false);
    const outside = await setup("advisor: { model: 'agent:gemini' }", { self: { problem: "not inside herdr" } });
    expect(await outside.app.advise({ brief: "q" })).toMatchObject({ ok: false, code: "NEEDS_HERDR" });
    expect(t.herdr.tabs).toHaveLength(0);
  });

  it("reads the brief from stdin on the command line, and counts as spend for the guard", async () => {
    const t = await setup("advisor: { model: 'agent:gemini' }");
    let out = "";
    const io = { out: (s: string) => void (out += s), err: (s: string) => void (out += s) };
    const code = await main(["advise", "--with", "agent:gemini", "-", "--json"], io, { cwd: t.cwd, stdin: "From stdin?", herdr: t.herdr.client, herdrTimings: { sleep: async () => undefined } });
    expect(code, out).toBe(0);
    expect(JSON.parse(out).data.advice).toContain("retry path");
    expect(t.herdr.tabs[0]!.sends[0]).toContain("From stdin?");
    expect(await main(["advise"], io, { cwd: t.cwd })).toBe(1);
    expect(guardHits("shepherd advise --plan")).toEqual(["shepherd run"]);
  });

  it("validates its config", () => {
    expect(parseConfig("").advisor).toEqual({ plan: true });
    expect(() => parseConfig("advisor: { plan: 1 }")).toThrow(/advisor\.plan/);
    expect(() => parseConfig("advisor: { model: 'agent:nope' }")).toThrow(/advisor\.model/);
  });
});

describe("default prices", () => {
  it("prices and offers Opus 5.6 and Sonnet 5.6, and leaves the opus and sonnet aliases on 5.5", async () => {
    const { priceFor, canonicalModelId } = await import("../src/config.js");
    const rows = parseConfig("models: { medium: agent:claude/claude-sonnet-5-6, high: agent:claude/claude-opus-5-6 }");
    expect(rows.warnings).toBeUndefined();
    const at = new Date("2026-12-21");
    for (const id of ["claude-opus-5-6", "claude-opus-5.6", "claude-opus-5-6-high"]) expect(priceFor(rows.pricing, "anthropic", id, at), id).toMatchObject({ model: "claude-opus-5-6", inputPerMillionUsd: 4, outputPerMillionUsd: 20 });
    expect(priceFor(rows.pricing, "anthropic", "claude-sonnet-5-6", at)).toMatchObject({ inputPerMillionUsd: 2, outputPerMillionUsd: 10 });
    expect([canonicalModelId("anthropic", "opus"), canonicalModelId("anthropic", "sonnet")]).toEqual(["claude-opus-5-5", "claude-sonnet-5-5"]);
  });

  it("prices the current Astra and Helium, effort suffixes included", async () => {
    const { priceFor } = await import("../src/config.js");
    const rows = parseConfig("").pricing;
    const at = new Date("2026-12-11");
    expect(priceFor(rows, "openai", "gpt-6.3-astra", at)).toMatchObject({ inputPerMillionUsd: 8, outputPerMillionUsd: 40, cacheReadPerMillionUsd: 0.4 });
    for (const id of ["gemini-helium", "gemini-helium-xhigh", "Gemini Helium", "gemini-4-helium-high"]) expect(priceFor(rows, "google", id, at), id).toMatchObject({ inputPerMillionUsd: 1.5, outputPerMillionUsd: 7.5 });
  });
});
