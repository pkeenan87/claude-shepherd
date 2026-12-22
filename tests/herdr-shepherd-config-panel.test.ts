import { pathToFileURL } from "node:url";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

// The panel's pure helpers (herdr/shepherd-config/lib.js); main.js needs herdr's runtime and is checked with `herdr-app check`.
type Helpers = {
  filterShepherdTerminals(list: { status: string; labels: Record<string, string> }[]): { status: string }[];
  looksSecret(text: string): boolean;
  modelValue(kind: string, parts: Record<string, string>): { value?: string; error?: string };
  agentPick(row: { kind: string; agent?: string }, name: string): Record<string, string>;
  fmtUsd(n: number): string;
  ratio(spend: number, limit: number): number;
  ctxText(n: number): string;
  ticketsText(plan: { ticketsDone: number; ticketsTotal: number; ticketsFailed: number }): string;
  approvalText(approval: unknown): string;
  durationText(ms: unknown): string;
  ticketStatusText(status: string, live?: boolean): string;
  ticketMeta(tk: Record<string, unknown>, live?: boolean): string;
  parseResult(r: { stdout: string; stderr: string; code: number }): Record<string, unknown>;
  setArgv(root: string, key: string, value: string, sha?: string): string[];
  numberText(n: unknown): string;
  positive(text: string): number | null;
  modelConfigKey(key: string): string;
  modelDataRow(data: unknown, key: string): unknown;
  reviewerSources(agents: string[], localModels: unknown[]): { value: string }[];
  reviewerModelItems(source: string, options: Record<string, unknown>): { value: string; label: string }[];
  reviewerEntries(current: { model: string; focus?: string }[]): unknown[];
  addReviewer(current: { model: string; focus?: string }[], model: string): { next?: unknown[]; error?: string };
};
let h: Helpers;
beforeAll(async () => {
  h = (await import(pathToFileURL(path.join(__dirname, "..", "herdr", "shepherd-config", "lib.js")).href)) as Helpers;
});

describe("panel helpers", () => {
  it("puts blocked Shepherd agents first without rearranging the source list", () => {
    const agents = ["working", "blocked", "idle"].map((status) => ({ status, labels: { "shepherd.ticket": "01" } }));
    expect(h.filterShepherdTerminals([...agents, { status: "blocked", labels: {} }]).map((t) => t.status)).toEqual(["blocked", "working", "idle"]);
    expect(agents[0]!.status).toBe("working");
  });

  it("changing the agent drops the model text typed for the earlier one; the same agent keeps it", () => {
    const row = { kind: "agent", agent: "claude" };
    expect(h.agentPick(row, "codex")).toEqual({ agent: "codex", agentModel: "" });
    expect(h.agentPick(row, "claude")).toEqual({ agent: "claude" });
    expect(h.agentPick({ kind: "pi" }, "claude")).toEqual({ agent: "claude", agentModel: "" });
  });

  it("maps the advisor row to its own key and data", () => {
    expect(h.modelConfigKey("low")).toBe("models.low");
    expect(h.modelConfigKey("advisor")).toBe("advisor.model");
    expect(h.modelDataRow({ models: { low: 1 }, advisor: 2 }, "low")).toBe(1);
    expect(h.modelDataRow({ models: {}, advisor: 2 }, "advisor")).toBe(2);
    expect(h.modelDataRow({ models: {} }, "advisor")).toBeUndefined();
  });

  it("offers every agent, Pi, and Local only when it has models", () => {
    expect(h.reviewerSources(["claude", "codex"], []).map((s) => s.value)).toEqual(["agent:claude", "agent:codex", "pi"]);
    expect(h.reviewerSources([], [{ id: "q" }]).map((s) => s.value)).toEqual(["pi", "local"]);
  });

  it("builds full reviewer values for each source", () => {
    const catalog = { agents: { claude: { models: [{ id: "claude-opus-5-6", label: "Claude Opus 5.6" }] }, x: { models: [{ id: "m" }] } }, piModels: [{ value: "openai/gpt-6.3-astra" }] };
    const options = { agentsWithModelFlag: ["claude"], catalog, localModels: [{ id: "q", contextWindow: 8192 }] };
    const values = (source: string) => h.reviewerModelItems(source, options).map((item) => item.value);
    expect(values("agent:claude")).toEqual(["agent:claude", "agent:claude/claude-opus-5-6"]);
    expect(values("agent:x")).toEqual(["agent:x"]);
    expect(values("pi")).toEqual(["openai/gpt-6.3-astra"]);
    expect(values("local")).toEqual(["local/q"]);
    expect(values("")).toEqual([]);
    // A catalog id that modelValue refuses is not offered.
    const spaced = { agents: { claude: { models: [{ id: "a b" }] } } };
    expect(h.reviewerModelItems("agent:claude", { ...options, catalog: spaced }).map((item) => item.value)).toEqual(["agent:claude"]);
  });

  it("keeps named and focused reviewers on add, and refuses a duplicate", () => {
    const current = [{ model: "agent:codex/gpt-6" }, { model: "agent:claude/opus", focus: "security" }];
    expect(h.reviewerEntries(current)).toEqual(["agent:codex/gpt-6", current[1]]);
    expect(h.addReviewer(current, "xai/grok-5").next).toEqual(["agent:codex/gpt-6", current[1], "xai/grok-5"]);
    expect(h.addReviewer(current, "agent:claude/opus").error).toContain("already");
  });

  it("builds the models.* value for each kind", () => {
    expect(h.modelValue("pi", { piText: "  anthropic/claude-sonnet-5-5:high " })).toEqual({ value: "anthropic/claude-sonnet-5-5:high" });
    expect(h.modelValue("local", { localId: "Qwen3.8-27B" })).toEqual({ value: "local/Qwen3.8-27B" });
    expect(h.modelValue("agent", { agent: "claude", agentModel: "" })).toEqual({ value: "agent:claude" });
    expect(h.modelValue("agent", { agent: "codex", agentModel: " gpt-6 " })).toEqual({ value: "agent:codex/gpt-6" });
  });

  it("explains an input that cannot be a model", () => {
    for (const parts of [{ piText: "" }, { piText: "grok" }, { piText: "a b/c" }, { piText: "x/" }, { piText: "/x" }]) expect(h.modelValue("pi", parts).error, JSON.stringify(parts)).toBeTruthy();
    expect(h.modelValue("local", { localId: "" }).error).toContain("Pick");
    expect(h.modelValue("agent", { agent: "" }).error).toContain("Pick");
    expect(h.modelValue("agent", { agent: "claude", agentModel: "a b" }).error).toContain("spaces");
  });

  it("never lets a secret reach an argv", () => {
    expect(h.modelValue("pi", { piText: "openai/sk-proj-abcdefghijklmnopqrstu" }).error).toContain("secret");
    expect(h.modelValue("agent", { agent: "claude", agentModel: "ghp_abcdefghijklmnopqrstuvwxyz" }).error).toContain("secret");
    expect(h.looksSecret("Bearer abcdefghijkl")).toBe(true);
    expect(h.looksSecret("anthropic/claude-opus-5-5")).toBe(false);
    expect(h.looksSecret("local/Qwen3.8-27B-Q4_K_M-00001-of-00002")).toBe(false);
  });

  it("formats money, context sizes, ratios and tickets", () => {
    expect([h.fmtUsd(0), h.fmtUsd(4.049), h.fmtUsd(0.0042), h.fmtUsd(123.4), h.fmtUsd(NaN)]).toEqual(["$0", "$4.05", "$0.0042", "$123", "—"]);
    expect([h.ctxText(131072), h.ctxText(4096), h.ctxText(800), h.ctxText(NaN)]).toEqual(["128k", "4k", "800", "?"]);
    expect([h.ratio(5, 20), h.ratio(30, 20), h.ratio(0, 20), h.ratio(5, 0)]).toEqual([0.25, 1, 0, 0]);
    expect(h.ticketsText({ ticketsDone: 1, ticketsTotal: 3, ticketsFailed: 0 })).toBe("1/3 tickets");
    expect(h.ticketsText({ ticketsDone: 1, ticketsTotal: 3, ticketsFailed: 2 })).toBe("1/3 tickets, 2 failed");
  });

  it("formats the plan approval summary line and stays empty when absent", () => {
    expect(
      h.approvalText({
        version: 2,
        tickets: 6,
        models: [
          { difficulty: "low", model: "agent:agy/gemini-4-neon-high", count: 1 },
          { difficulty: "medium", model: "agent:codex/gpt-6.3-astra", count: 4 },
          { difficulty: "high", model: "agent:claude/opus", count: 1 },
        ],
      }),
    ).toBe("Approves v2: 6 tickets · 1 low (agent:agy/gemini-4-neon-high), 4 medium (agent:codex/gpt-6.3-astra), 1 high (agent:claude/opus)");
    expect(
      h.approvalText({
        version: 1,
        tickets: 1,
        models: [{ difficulty: "low", model: "local/qwen", count: 1 }],
      }),
    ).toBe("Approves v1: 1 ticket · 1 low (local/qwen)");
    expect(h.approvalText({ version: 1, tickets: 0, models: [] })).toBe("Approves v1: 0 tickets");
    expect(h.approvalText(null)).toBe("");
    expect(h.approvalText(undefined)).toBe("");
    expect(h.approvalText({})).toBe("");
  });

  it("formats ticket durations, statuses and meta lines", () => {
    expect([
      h.durationText(undefined),
      h.durationText(null),
      h.durationText(NaN),
      h.durationText(-500),
      h.durationText(0),
      h.durationText(45_000),
      h.durationText(59_500),
      h.durationText(240_000),
      h.durationText(3_590_000),
      h.durationText(3_600_000),
      h.durationText(3_900_000),
    ]).toEqual(["", "", "", "", "0s", "45s", "1m", "4m", "1h", "1h", "1h 5m"]);

    expect(h.ticketStatusText("done", false)).toBe("done");
    expect(h.ticketStatusText("failed", true)).toBe("failed");
    expect(h.ticketStatusText("pending", true)).toBe("pending");
    expect(h.ticketStatusText("in-progress", true)).toBe("running");
    expect(h.ticketStatusText("in-progress", false)).toBe("stopped");
    expect(h.ticketStatusText("in-progress")).toBe("stopped");

    expect(h.ticketMeta({ status: "failed", elapsedMs: 240_000, costUsd: 1.18 })).toBe("failed · 4m · $1.18");
    expect(h.ticketMeta({ status: "pending" })).toBe("pending");
    expect(h.ticketMeta({ status: "done", elapsedMs: 45_000, costUsd: 0.42 })).toBe("done · 45s · $0.42");
    expect(h.ticketMeta({ status: "done", elapsedMs: 3_900_000, costUsd: null })).toBe("done · 1h 5m · cost unknown");
    expect(h.ticketMeta({ status: "done", costUsd: null, notMetered: true })).toBe("done · cost unknown");
    expect(h.ticketMeta({ status: "done", elapsedMs: 60_000, costUsd: 0, notMetered: true })).toBe("done · 1m · subscription");
    expect(h.ticketMeta({ status: "done", costUsd: 0.5, notMetered: true })).toBe("done · $0.50");
    expect(h.ticketMeta({ status: "done", elapsedMs: 12_000, costUsd: 0 })).toBe("done · 12s · $0");
    expect(h.ticketMeta({ status: "in-progress", costUsd: 0 }, true)).toBe("running");
    expect(h.ticketMeta({ status: "in-progress", costUsd: 0 }, false)).toBe("stopped");
    expect(h.ticketMeta({ status: "in-progress", elapsedMs: 120_000, costUsd: 0.4 }, true)).toBe("running · 2m · $0.40");
    expect(h.ticketMeta({ status: "in-progress", elapsedMs: 120_000, costUsd: 0.4 }, false)).toBe("stopped · 2m · $0.40");
    expect(h.ticketMeta({ status: "in-progress", costUsd: null }, true)).toBe("running · cost unknown");
  });

  it("reads the CLI's answer, or says what it printed instead", () => {
    expect(h.parseResult({ stdout: '{"ok":true,"plans":[]}\n', stderr: "", code: 0 })).toEqual({ ok: true, plans: [] });
    const bad = h.parseResult({ stdout: "", stderr: "node: not found", code: 127 });
    expect(bad.ok).toBe(false);
    expect(bad.error).toContain("exit 127");
    expect(bad.error).toContain("node: not found");
  });

  it("builds the set argv with the stale-write guard, and reads numbers", () => {
    expect(h.setArgv("/p", "models.low", "local/a", "abc")).toEqual(["set", "--cwd", "/p", "--key", "models.low", "--value", "local/a", "--expect", "abc"]);
    expect(h.setArgv("/p", "budgets.taskUsd", "7")).toEqual(["set", "--cwd", "/p", "--key", "budgets.taskUsd", "--value", "7"]);
    expect([h.positive("7.5"), h.positive(" 3 "), h.positive("0"), h.positive("-1"), h.positive("x"), h.positive("")]).toEqual([7.5, 3, null, null, null, null]);
    expect([h.numberText(20), h.numberText(0.30000000000000004), h.numberText(undefined)]).toEqual(["20", "0.3", ""]);
  });
});

describe("panel descriptor and target fallbacks", () => {
  it("parses the descriptor out of login-profile noise in the shell output", () => {
    const noise = "Last login: Sun Sep  7 12:00:00 2026 from host\n" + JSON.stringify({ version: 1, plugin: "0.1.0", cli: ["/usr/bin/node", "/home/me/.claude/shepherd/panel/shepherd-config.mjs"] }) + "\n";
    expect((h as ExtendedHelpers).parseCliDescriptor(noise)).toEqual({ cli: ["/usr/bin/node", "/home/me/.claude/shepherd/panel/shepherd-config.mjs"], plugin: "0.1.0" });
    // herdr-install --remote writes the file pretty-printed: noise before a multi-line descriptor still parses.
    const pretty = "Last login: Thu\nWelcome {friend}\n" + JSON.stringify({ version: 1, plugin: "0.1.0", cli: ["/usr/bin/node", "/home/me/.claude/shepherd/panel/shepherd-config.mjs"] }, null, 2) + "\n";
    expect((h as ExtendedHelpers).parseCliDescriptor(pretty)).toEqual({ cli: ["/usr/bin/node", "/home/me/.claude/shepherd/panel/shepherd-config.mjs"], plugin: "0.1.0" });
  });

  it("treats an empty folder ('home') as no folder, falling back to the previous folder and to localHome", () => {
    const spaces = [{ id: "s1", machine: null, folder: "" }];
    const noCwd = (h as ExtendedHelpers).resolveTarget({ focused: { space: "s1" }, spaces, forcedFolder: null, previous: { machine: null, folder: "/prev/local" }, localHome: "/home/me" });
    expect(noCwd).toEqual({ machine: null, folder: "/prev/local" });
    const noPrevious = (h as ExtendedHelpers).resolveTarget({ focused: { space: "s1" }, spaces, forcedFolder: null, previous: null, localHome: "/home/me" });
    expect(noPrevious).toEqual({ machine: null, folder: "/home/me" });
    const noPreviousHome = (h as ExtendedHelpers).resolveTarget({ focused: { space: "s1" }, spaces: [], forcedFolder: null, previous: null, localHome: null });
    expect(noPreviousHome).toEqual({ machine: null, folder: null });
  });
});

describe("panel model picker with a Cursor model", () => {
  it("builds agent:cursor-agent/auto and the auto-smart settings, brackets and equals sign intact, and does not call them secrets", () => {
    expect(h.modelValue("agent", { agent: "cursor-agent", agentModel: "auto" })).toEqual({ value: "agent:cursor-agent/auto" });
    for (const setting of ["cost", "balanced", "intelligence"]) {
      expect(h.modelValue("agent", { agent: "cursor-agent", agentModel: `auto-smart[optimize_for=${setting}]` })).toEqual({ value: `agent:cursor-agent/auto-smart[optimize_for=${setting}]` });
    }
    expect(h.modelValue("agent", { agent: "cursor-agent", agentModel: "auto-smart [optimize_for=cost]" }).error).toMatch(/no spaces/);
  });
});

type Target = { machine: string | null; folder: string | null };
type Descriptor = { cli?: string[]; plugin?: string; error?: string };
type ExtendedHelpers = Helpers & {
  resolveTarget(args: { focused?: { cwd?: string; space?: string; terminal?: string }; spaces?: Array<{ id: string; machine?: string | null; folder?: string }>; forcedFolder?: string | null; previous?: { machine: string | null; folder: string | null } | null; localHome?: string | null }): Target;
  targetKey(machine: string | null, root: string): string;
  parseCliDescriptor(raw: string): Descriptor;
  remoteCliMissing(machine: string): string;
  machineOfAddress(addr: string): string | null;
  termInTarget(term: { address?: string; cwd?: string }, machine: string | null, root?: string | null): boolean;
  findSpace(spaces: Array<{ id: string; machine?: string | null; folder?: string }>, machine: string | null, folder: string | null): { id: string } | null;
};

describe("machine-aware panel targets", () => {
  it("resolves a remote machine from the focused space, or the terminal address prefix, and never falls back to local paths", () => {
    const spaces = [{ id: "omarchy/s1", machine: "omarchy", folder: "/remote/repo" }, { id: "l1", machine: null, folder: "/local/repo" }];
    const remote = (h as ExtendedHelpers).resolveTarget({ focused: { space: "omarchy/s1" }, spaces, forcedFolder: "/forced", previous: { machine: null, folder: "/prev" }, localHome: "/home/me" });
    expect(remote).toEqual({ machine: "omarchy", folder: "/remote/repo" });
    const fromAddress = (h as ExtendedHelpers).resolveTarget({ focused: { space: "unknown", terminal: "omarchy/t7" }, spaces, forcedFolder: "/forced", previous: null, localHome: "/home/me" });
    expect(fromAddress.machine).toBe("omarchy");
    expect(fromAddress.folder).toBeNull();
    const remoteCwd = (h as ExtendedHelpers).resolveTarget({ focused: { space: "omarchy/s1", cwd: "/remote/repo/sub" }, spaces, forcedFolder: "/forced", previous: { machine: "omarchy", folder: "/prev" }, localHome: "/home/me" });
    expect(remoteCwd).toEqual({ machine: "omarchy", folder: "/remote/repo/sub" });
  });

  it("reuses the previous folder only on the same machine, and local targets fall back to home", () => {
    const spaces = [{ id: "s1", machine: null, folder: "/local/repo" }, { id: "omarchy/s2", machine: "omarchy", folder: "/remote/repo" }];
    const same = (h as ExtendedHelpers).resolveTarget({ focused: { space: "s1" }, spaces, forcedFolder: null, previous: { machine: null, folder: "/prev/local" }, localHome: "/home/me" });
    expect(same.folder).toBe("/local/repo");
    const noSpaces = (h as ExtendedHelpers).resolveTarget({ focused: { space: "gone" }, spaces: [], forcedFolder: null, previous: { machine: null, folder: "/prev/local" }, localHome: "/home/me" });
    expect(noSpaces).toEqual({ machine: null, folder: "/prev/local" });
    const wrongMachine = (h as ExtendedHelpers).resolveTarget({ focused: { space: "omarchy/s2" }, spaces, forcedFolder: null, previous: { machine: null, folder: "/prev/local" }, localHome: "/home/me" });
    expect(wrongMachine).toEqual({ machine: "omarchy", folder: "/remote/repo" });
    const remoteNoPrevious = (h as ExtendedHelpers).resolveTarget({ focused: { space: "omarchy/s2", cwd: undefined }, spaces, forcedFolder: "/forced", previous: { machine: "other", folder: "/prev/remote" }, localHome: "/home/me" });
    expect(remoteNoPrevious.folder).toBe("/remote/repo");
    const remoteNoFolder = (h as ExtendedHelpers).resolveTarget({ focused: { space: "omarchy/s2" }, spaces: [{ id: "omarchy/s2", machine: "omarchy" }], forcedFolder: "/forced", previous: null, localHome: "/home/me" });
    expect(remoteNoFolder).toEqual({ machine: "omarchy", folder: null });
  });

  it("keys state per machine and root", () => {
    expect((h as ExtendedHelpers).targetKey(null, "/repo")).toBe(":/repo");
    expect((h as ExtendedHelpers).targetKey("omarchy", "/repo")).not.toBe((h as ExtendedHelpers).targetKey(null, "/repo"));
    expect((h as ExtendedHelpers).targetKey("omarchy", "/repo")).toBe("omarchy:/repo");
  });

  it("parses addresses, terminals and spaces per machine", () => {
    expect((h as ExtendedHelpers).machineOfAddress("t7")).toBeNull();
    expect((h as ExtendedHelpers).machineOfAddress("omarchy/t7")).toBe("omarchy");
    expect((h as ExtendedHelpers).machineOfAddress("")).toBeNull();
    const term = { address: "omarchy/t7", cwd: "/remote/repo" };
    expect((h as ExtendedHelpers).termInTarget(term, "omarchy", "/remote/repo")).toBe(true);
    expect((h as ExtendedHelpers).termInTarget(term, "omarchy", "/remote/repo/sub")).toBe(false);
    expect((h as ExtendedHelpers).termInTarget(term, "omarchy", null)).toBe(true);
    expect((h as ExtendedHelpers).termInTarget(term, null, "/remote/repo")).toBe(false);
    expect((h as ExtendedHelpers).termInTarget({ address: "t7", cwd: "/remote/repo" }, null, "/remote/repo")).toBe(true);
    expect((h as ExtendedHelpers).termInTarget({ address: "t7", cwd: "/remote/repo" }, "omarchy", "/remote/repo")).toBe(false);
    expect((h as ExtendedHelpers).findSpace([{ id: "a", machine: "omarchy", folder: "/repo" }, { id: "b", machine: null, folder: "/repo" }], "omarchy", "/repo")?.id).toBe("a");
    expect((h as ExtendedHelpers).findSpace([{ id: "a", machine: "omarchy", folder: "/repo" }, { id: "b", machine: null, folder: "/repo" }], null, "/repo")?.id).toBe("b");
  });

  it("validates a remote descriptor and names the machine in the missing message", () => {
    expect((h as ExtendedHelpers).parseCliDescriptor(JSON.stringify({ version: 1, plugin: "0.1.0", cli: ["/usr/bin/node", "/home/me/.claude/shepherd/panel/shepherd-config.mjs"] }))).toEqual({ cli: ["/usr/bin/node", "/home/me/.claude/shepherd/panel/shepherd-config.mjs"], plugin: "0.1.0" });
    expect((h as ExtendedHelpers).parseCliDescriptor("{not json").error).toBeTruthy();
    expect((h as ExtendedHelpers).parseCliDescriptor(JSON.stringify({ cli: [] })).error).toBeTruthy();
    expect((h as ExtendedHelpers).parseCliDescriptor(JSON.stringify({ cli: ["node"] })).error).toBeTruthy();
    expect((h as ExtendedHelpers).parseCliDescriptor(JSON.stringify({ cli: ["/usr/bin/node", 7] })).error).toBeTruthy();
    expect((h as ExtendedHelpers).parseCliDescriptor(JSON.stringify({ cli: "/usr/bin/node" })).error).toBeTruthy();
    expect((h as ExtendedHelpers).parseCliDescriptor(JSON.stringify([1, 2])).error).toBeTruthy();
    expect((h as ExtendedHelpers).remoteCliMissing("omarchy")).toContain("omarchy");
    expect((h as ExtendedHelpers).remoteCliMissing("omarchy")).toContain("shepherd herdr-install --remote");
  });
});

type PanelHelpers = ExtendedHelpers & {
  stripInTarget(term: { address?: string; cwd?: string }, machine: string | null, root?: string | null): boolean;
  remoteCliOutcome(machine: string, res: { code: number; stdout: string; stderr?: string } | null, opts?: { throwDetail?: string; machineLayout?: string }): { error?: string; descriptor?: { cli: string[]; plugin?: string | null } };
  clickedWriteTarget(machine: string | null, root: string | null, entry: unknown): { machine: string | null; root: string | null; entry: unknown; key: string };
  writeStillLands(machine: string | null, root: string | null, clickedKey: string): boolean;
  loadResultStale(args: { capturedKey: string; current: { machine: string | null; folder: string | null } | null; mine: number; seq: number; pendingWrites: number }): boolean;
};

describe("panel click-time writes and stale loads (ticket 03)", () => {
  const H = () => h as PanelHelpers;

  it("captures the machine/root/CLI at click time and refuses a write that survives a space switch", () => {
    const entry = { cli: ["/usr/bin/node", "/x/shepherd-config.mjs"], resolvedNode: null, plugin: "0.1.0" };
    const clicked = H().clickedWriteTarget("omarchy", "/repo", entry);
    expect(clicked).toMatchObject({ machine: "omarchy", root: "/repo", entry, key: "omarchy:/repo" });
    expect(H().clickedWriteTarget(null, "/repo", entry).key).toBe(":/repo");
    // Same target: the write lands.
    expect(H().writeStillLands("omarchy", "/repo", clicked.key)).toBe(true);
    // A space switch mid-write moves machine/root: the write must not land on the new target.
    expect(H().writeStillLands(null, "/repo", clicked.key)).toBe(false);
    expect(H().writeStillLands("omarchy", "/other", clicked.key)).toBe(false);
    expect(H().writeStillLands("omarchy", null, clicked.key)).toBe(false);
    expect(H().writeStillLands("omarchy", "", clicked.key)).toBe(false);
  });

  it("discards a load whose target moved, whose queue moved, or whose seq moved under it", () => {
    const base = { capturedKey: "omarchy:/repo", current: { machine: "omarchy", folder: "/repo" }, mine: 1, seq: 1, pendingWrites: 0 };
    expect(H().loadResultStale(base)).toBe(false);
    expect(H().loadResultStale({ ...base, current: { machine: "local", folder: "/repo" } })).toBe(true);
    expect(H().loadResultStale({ ...base, current: { machine: "omarchy", folder: "/repo2" } })).toBe(true);
    expect(H().loadResultStale({ ...base, current: null })).toBe(true);
    expect(H().loadResultStale({ ...base, mine: 0, seq: 1 })).toBe(true);
    expect(H().loadResultStale({ ...base, pendingWrites: 1 })).toBe(true);
  });

  it("reports a remote cliFor error for unreachable, missing and invalid descriptors", () => {
    // Unreachable: every shell threw. Nothing was read; the machine is named with its layout and the detail.
    const unreachable = H().remoteCliOutcome("omarchy", null, { throwDetail: "connection refused", machineLayout: "docked" });
    expect(unreachable.error).toContain("omarchy is unreachable");
    expect(unreachable.error).toContain("(docked)");
    expect(unreachable.error).toContain("connection refused");
    expect(unreachable.descriptor).toBeUndefined();
    const unreachableNoLayout = H().remoteCliOutcome("omarchy", null, { throwDetail: "" });
    expect(unreachableNoLayout.error).not.toContain("(");
    // Missing descriptor: the command failed or printed nothing.
    expect(H().remoteCliOutcome("omarchy", { code: 127, stdout: "", stderr: "cat: no such file" }).error).toContain("not installed");
    expect(H().remoteCliOutcome("omarchy", { code: 0, stdout: "   ", stderr: "" }).error).toContain("not installed");
    // Invalid descriptor: parsed by the same rules as the rest of the panel.
    const invalid = H().remoteCliOutcome("omarchy", { code: 0, stdout: "{not json", stderr: "" });
    expect(invalid.error).toContain("omarchy:");
    expect(invalid.error).toContain("not valid JSON");
    // Valid descriptor.
    const ok = H().remoteCliOutcome("omarchy", {
      code: 0,
      stdout: JSON.stringify({ version: 1, plugin: "0.1.0", cli: ["/usr/bin/node", "/home/me/.claude/shepherd/panel/shepherd-config.mjs"] }),
      stderr: "",
    });
    expect(ok.error).toBeUndefined();
    expect(ok.descriptor?.cli[0]).toBe("/usr/bin/node");
    expect(ok.descriptor?.plugin).toBe("0.1.0");
  });

  it("keeps a sub-agent with no reported cwd in the strip, but machine-scopes it regardless", () => {
    // termInTarget (sendToSession) stays strict: no cwd, no match.
    expect((h as PanelHelpers).termInTarget({ address: "t7" }, null, "/repo")).toBe(false);
    // The strip restores the pre-machine-change behaviour: a sub-agent whose cwd herdr has not reported
    // yet stays in the strip, on the same machine.
    expect(H().stripInTarget({ address: "t7" }, null, "/repo")).toBe(true);
    expect(H().stripInTarget({ address: "omarchy/t7" }, "omarchy", "/repo")).toBe(true);
    expect(H().stripInTarget({ address: "t7", cwd: "" }, null, "/repo")).toBe(true);
    // cwd-bearing terminals are still machine- and root-scoped.
    expect(H().stripInTarget({ address: "omarchy/t7", cwd: "/other" }, "omarchy", "/repo")).toBe(false);
    expect(H().stripInTarget({ address: "t7", cwd: "/repo" }, "omarchy", "/repo")).toBe(false);
    expect(H().stripInTarget({ address: "t7", cwd: "/repo/sub" }, null, "/repo")).toBe(true);
    // No root: only the machine is enforced.
    expect(H().stripInTarget({ address: "omarchy/t7" }, "omarchy", null)).toBe(true);
    expect(H().stripInTarget({ address: "t7" }, "omarchy", null)).toBe(false);
  });

  it("builds direct hc run argvs for shepherd actions (local, remote, saved PATH, and fallback)", () => {
    const argv = (H() as any).shepherdActionArgv({
      root: "/repo",
      machine: null,
      entry: { shepherd: ["/usr/bin/node", "/mods/dist/shepherd.mjs"], path: "/opt/bin:/usr/bin", resolvedNode: null },
      action: "build",
      args: ["build"],
    });
    expect(argv).toEqual([
      "run",
      "--bg",
      "--json",
      "--no-notify",
      "--cwd",
      "/repo",
      "--label",
      "shepherd.action=build",
      "--",
      "env",
      "PATH=/opt/bin:/usr/bin",
      "/usr/bin/node",
      "/mods/dist/shepherd.mjs",
      "build",
    ]);

    const remoteArgv = (H() as any).shepherdActionArgv({
      root: "/remote/repo",
      machine: "omarchy",
      entry: { shepherd: ["/usr/bin/node", "/home/me/.claude/shepherd/panel/dist/shepherd.mjs"], resolvedNode: "/nvm/node" },
      action: "review",
      args: ["review"],
    });
    expect(remoteArgv).toEqual([
      "run",
      "--bg",
      "--json",
      "--no-notify",
      "--cwd",
      "/remote/repo",
      "--on",
      "omarchy",
      "--label",
      "shepherd.action=review",
      "--",
      "/nvm/node",
      "/home/me/.claude/shepherd/panel/dist/shepherd.mjs",
      "review",
    ]);

    const fallback = (H() as any).shepherdActionArgv({
      root: "/repo",
      machine: null,
      entry: null,
      action: "ship",
      args: ["ship"],
    });
    expect(fallback.slice(-2)).toEqual(["shepherd", "ship"]);
  });

  it("sends Build to the focused space's agent session, whatever its harness, on the target machine", () => {
    const T = (H() as any).buildTarget;
    const agents = [
      { address: "t1", app: "claude-code", space: "sp1", tab: "tb-other", seq: 9, status: "idle", pane: "p1" },
      { address: "t2", app: "claude-code", space: "sp1", tab: "tb1", seq: 3, status: "working", pane: "p2" },
      { address: "t3", app: "codex", space: "sp1", tab: "tb1", seq: 10, status: "idle", pane: "p3" },
      { address: "t4", app: "codex", space: "sp2", tab: "tb9", seq: 20, status: "idle", pane: "p4" },
      { address: "omarchy/t5", app: "claude-code", space: "sp3", tab: "tb3", seq: 1, status: "idle", pane: "p5" },
    ];
    const at = (space: string, tab: string, extra: object = {}) => T({ agents, focused: { space, tab }, machine: null, ...extra });
    // Claude Code wins over a more recent Codex in the same tab.
    // The focused tab's session wins over a more recent one in another tab of the same space; other spaces never.
    expect(at("sp1", "tb1")).toEqual({ terminal: "t2", pane: "p2", argv: ["send", "t2", "--", "/shepherd:build"] });
    // Codex has no /shepherd:build: it is asked for the installed skill in words.
    expect(at("sp2", "tb9")).toEqual({ terminal: "t4", pane: "p4", argv: ["send", "t4", "--", "Use the shepherd-build skill to build the approved shepherd plan."] });
    // A focused session wins outright.
    expect(at("sp1", "tb1", { agents: agents.map((a, i) => (i === 0 ? { ...a, focused: true } : a)) }).terminal).toBe("t1");
    expect(at("sp1", "tb-none").terminal).toBe("t1");
    // shepherd's own sub-agents (visible tabs, kept terminals) are never told to build.
    expect(at("sp1", "tb1", { workers: ["t2"] }).terminal).toBe("t3");
    expect(at("sp1", "tb1", { workers: ["t1", "t2", "t3"] }).error).toMatch(/No agent session/);
    expect(at("sp3", "tb3", { machine: "omarchy" }).argv).toEqual(["send", "omarchy/t5", "--", "/shepherd:build"]);
    expect(at("sp3", "tb3").error).toMatch(/No agent session/);
    expect(T({ agents, focused: null, machine: null }).error).toMatch(/No focused herdr space/);
    const blocked = [{ address: "t1", app: "codex", space: "sp1", tab: "tb1", seq: 1, status: "blocked" }];
    expect(at("sp1", "tb1", { agents: blocked }).error).toMatch(/waiting on a prompt/);
  });

  it("preserves optional shepherd argv and path in parseCliDescriptor and remoteCliOutcome", () => {
    const raw = JSON.stringify({
      version: 1,
      plugin: "0.1.13",
      cli: ["/usr/bin/node", "/home/me/.claude/shepherd/panel/shepherd-config.mjs"],
      shepherd: ["/usr/bin/node", "/home/me/.claude/shepherd/panel/dist/shepherd.mjs"],
      path: "/usr/local/bin:/usr/bin",
    });
    const out = H().remoteCliOutcome("omarchy", { code: 0, stdout: raw, stderr: "" });
    expect(out.descriptor).toMatchObject({
      cli: ["/usr/bin/node", "/home/me/.claude/shepherd/panel/shepherd-config.mjs"],
      shepherd: ["/usr/bin/node", "/home/me/.claude/shepherd/panel/dist/shepherd.mjs"],
      path: "/usr/local/bin:/usr/bin",
    });
  });
});

describe("model summaries and counts", () => {
  it("sums up a model role or reviewer string in one line", async () => {
    const { modelSummary, plural } = (await import(pathToFileURL(path.join(__dirname, "..", "herdr", "shepherd-config", "lib.js")).href)) as any;
    expect(modelSummary("agent:agy/gemini-4-neon-high")).toBe("agy · gemini-4-neon-high");
    expect(modelSummary("agent:codex")).toBe("codex · (agent default)");
    expect(modelSummary("local/qwen")).toBe("local · qwen");
    expect(modelSummary({ kind: "pi", value: "anthropic/x" })).toBe("Pi · anthropic/x");
    expect(modelSummary({ kind: "local", id: "" })).toBe("(agent default)");
    expect(plural(1, "reviewer")).toBe("1 reviewer");
    expect(plural(2, "reviewer")).toBe("2 reviewers");
  });
});
