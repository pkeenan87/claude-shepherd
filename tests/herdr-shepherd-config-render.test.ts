// The structure of the panel's controls, icons, tooltips and text colors. Focus and hover themselves can only be seen
// in a real window.
import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { byId, findAll } from "./panel-elements.js";

const THEME = {
  surface: "t.surface",
  chrome: "t.chrome",
  background: "t.background",
  popover: "t.popover",
  raised: "t.raised",
  hover: "t.hover",
  selected: "t.selected",
  border: "t.border",
  input: "t.input",
  accent: "t.accent",
  accent_foreground: "t.accent_foreground",
  foreground: "t.foreground",
  muted: "t.muted",
  dim: "t.dim",
  done: "t.done",
  working: "t.working",
  blocked: "t.blocked",
};

vi.mock("gpui-kit", async () => {
  const { element } = await import("./panel-elements.js");
  return {
    View: class {},
    div: () => element(),
    svg: (src: string) => element("svg").src(src),
    image: (src: string) => element("image").src(src),
  };
});
vi.mock("gpui-base", async () => {
  const { element, buttonElement } = await import("./panel-elements.js");
  const make = () => element();
  return {
    v_flex: make,
    h_flex: make,
    Button: { new: buttonElement },
    InputState: {
      new: () => {
        let value = "";
        const handlers: Record<string, (e: unknown, cx: unknown) => void> = {};
        return {
          value: () => value,
          set_value: (v: string) => { value = v; },
          set_step: () => {},
          set_min: () => {},
          on: (name: string, fn: (e: unknown, cx: unknown) => void) => { handlers[name] = fn; },
          emit: (name: string, c: unknown) => handlers[name]?.({}, c),
        };
      },
    },
    Input: { new: (state: unknown) => element("Input").state(state) },
    NumberInput: { new: (state: unknown) => element("NumberInput").state(state) },
    Select: { new: (id: string) => element("Select").id(id) },
    Popup: { new: (_id: string, trigger: unknown) => element("Popup").child(trigger) },
    Scrollbar: { vertical: (id: string) => element("Scrollbar").vertical(id) },
    ScrollHandle: { new: () => ({ scroll_to_item: vi.fn() }) },
  };
});
vi.mock("herdr", () => ({
  checking: () => true,
  exec: vi.fn(),
  props: () => null,
  focused: () => null,
  spaces: () => [],
  agents: () => [],
  machines: () => [],
  terminals: vi.fn(() => []),
  knownAgents: async () => [],
  theme: () => THEME,
  appHome: () => "/app",
  home: () => "/home/me",
  readTextFile: async () => null,
  watchFolder: vi.fn(),
  run: vi.fn(),
  openOverlay: vi.fn(),
  notify: vi.fn(),
  playSound: vi.fn(),
}));

let Panel: any;
let herdr: any;
beforeAll(async () => {
  Panel = (await import(pathToFileURL(path.join(__dirname, "..", "herdr", "shepherd-config", "main.js")).href)).default;
  herdr = await import("herdr");
});

const cx = () => ({ notify: vi.fn() });

function makePanel(): any {
  const panel = new Panel();
  panel.init(null, { focus_handle: () => ({ focus: vi.fn() }) });
  panel.collapsed = { plans: false, costs: true, models: true, local: true };
  panel.root = "/repo";
  panel.data = {
    costs: { today: { spendUsd: 0, unknown: 0, status: "ok" }, plan: null },
    plans: [{ id: "p1", name: "one", state: "planned", spendUsd: 0, unknown: 0, active: false, closed: false, ticketsTotal: 1, ticketsDone: 0 }],
    errors: [],
    warnings: [],
    activeTickets: [{ id: "1", title: "T1", difficulty: "low", status: "done" }],
  };
  return panel;
}

function makeRichPanel(): any {
  const panel = new Panel();
  panel.init(null, { focus_handle: () => ({ focus: vi.fn() }) });
  panel.collapsed = { plans: false, costs: false, models: false, local: false };
  panel.ticketsOpen = true;
  panel.reviewerSource = "agent:claude";
  panel.root = "/repo";
  panel.catalog = { agents: { claude: { models: [{ id: "sonnet", label: "Sonnet", source: "live" }] } }, piModels: [] };
  panel.detected = { ok: true, reachable: false, error: "connection refused", models: [] };
  panel.data = {
    agents: ["claude", "codex"],
    agentsWithModelFlag: ["claude"],
    agentsBilling: { claude: "api", codex: "subscription" },
    models: {
      low: { kind: "agent", agent: "claude", agentModel: "sonnet", value: "agent:claude/sonnet", source: "user" },
      medium: { kind: "agent", agent: "codex", agentModel: "", value: "agent:codex", source: "default" },
      high: { kind: "pi", value: "anthropic/claude-sonnet", source: "default" },
      review: { kind: "local", id: "qwen", value: "local/qwen", source: "default" },
    },
    advisor: { kind: "agent", agent: "claude", agentModel: "", value: "agent:claude", source: "default", set: false },
    reviewReviewers: [
      { name: "security", model: "agent:claude/sonnet", focus: "auth" },
      { model: "agent:codex" },
    ],
    local: {
      configured: true,
      baseUrl: "http://127.0.0.1:8080/v1",
      presets: [{ name: "Ollama", baseUrl: "http://127.0.0.1:11434/v1" }],
      models: [{ id: "qwen", contextWindow: 32768 }],
    },
    budgets: { taskUsd: 20, dailyUsd: 75, idleAction: "warn" },
    sessionContext: { contextTokens: 45000, warm: true, idleMinutes: 2 },
    costs: {
      today: {
        spendUsd: 1.5,
        limitUsd: 75,
        unknown: 2,
        status: "ok",
        byModel: [{ name: "agent:claude/sonnet", spendUsd: 1.5, unknown: 1 }],
        byPhase: [{ name: "IMPLEMENTING", spendUsd: 1.5 }],
      },
      plan: {
        id: "p1",
        name: "one",
        spendUsd: 0.75,
        limitUsd: 20,
        unknown: 1,
        status: "ok",
        byModel: [{ name: "agent:claude/sonnet", spendUsd: 0.75, unknown: 1 }],
        byPhase: [],
      },
      unpriced: ["agent:codex"],
    },
    plans: [
      { id: "p1", name: "one", state: "implementing", spendUsd: 0.75, unknown: 1, active: true, closed: false, ticketsTotal: 2, ticketsDone: 1, branch: "shepherd/one" },
      { id: "p2", name: "old", state: "closed", spendUsd: 0.25, unknown: 0, active: false, closed: true, ticketsTotal: 1, ticketsDone: 1 },
    ],
    errors: [],
    warnings: [],
    activeTickets: [
      { id: "01", title: "T1", difficulty: "low", model: "agent:claude/sonnet", review: "ok", status: "done", costUsd: 0.5 },
      { id: "02", title: "T2", difficulty: "medium", status: "pending" },
    ],
  };
  return panel;
}

const buttons = (tree: any) => findAll(tree, (n) => n.kind === "Button");
const collectTexts = (node: any): string[] => {
  if (typeof node === "string") return [node];
  if (!node?.kids) return [];
  const nested = node.calls?.content ? collectTexts(node.calls.content[0]) : [];
  return [...node.kids.flatMap(collectTexts), ...nested];
};
const collectAllNodes = (node: any): any[] => {
  if (!node || typeof node !== "object" || !node.kids) return [];
  const popup = node.calls?.content ? collectAllNodes(node.calls.content[0]) : [];
  return [node, ...node.kids.flatMap(collectAllNodes), ...popup];
};

describe("panel controls", () => {
  it("makes every button, section head and the ticket toggle a labelled Button with a focus style and no key handler", () => {
    const tree = makePanel().render(cx());
    const all = buttons(tree);
    const ids = all.map((b) => b.calls.id[0]);
    for (const id of ["refresh", "qa-clean", "ticket-bar-toggle", "sec-head-plans", "sec-head-costs", "sec-head-models", "sec-head-local", "act-p1", "close-p1"]) {
      expect(ids).toContain(id);
    }
    for (const b of all) {
      expect(b.counts.on_click).toBe(1);
      expect(b.calls.accessibility_label[0]).toBeTruthy();
      expect(b.calls.focus).toBeTruthy();
      expect(b.calls.on_key_down).toBeUndefined();
    }
    // Nothing else is clickable: the panel has no open dropdown here, and the triggers are checked below.
    const clickable = findAll(tree, (n) => !!n.calls.on_click && n.kind !== "Button");
    expect(clickable.every((n) => String(n.calls.id?.[0]).startsWith("sel-trig-"))).toBe(true);
    // A row that holds buttons is not a button itself.
    expect(byId(tree, "plan-p1").kind).toBe("element");
  });

  it("says whether a section or the ticket list is open", () => {
    const panel = makePanel();
    const label = (tree: any, id: string) => byId(tree, id).calls.accessibility_label[0];
    const before = panel.render(cx());
    expect(label(before, "sec-head-plans")).toContain("Plans, open");
    expect(label(before, "sec-head-costs")).toContain("Costs, closed");
    expect(label(before, "ticket-bar-toggle")).toBe("Tickets, closed, 1 of 1 done");
    byId(before, "ticket-bar-toggle").calls.on_click[0](null, cx());
    expect(label(panel.render(cx()), "ticket-bar-toggle")).toBe("Tickets, open, 1 of 1 done");
  });

  it("labels a button by ariaLabel, then tooltip, then text", () => {
    const panel = makePanel();
    const label = (opts: object) => panel.button("b", "Text", THEME, { onClick: vi.fn(), ...opts }).calls.accessibility_label[0];
    expect(label({})).toBe("Text");
    expect(label({ tooltip: "Tip" })).toBe("Tip");
    expect(label({ tooltip: "Tip", ariaLabel: "Name" })).toBe("Name");
    expect(panel.button("b", "Text", THEME, { onClick: vi.fn(), tooltip: "Tip" }).calls.tooltip).toEqual(["Tip"]);
  });

  it("does not activate a disabled button", () => {
    const panel = makePanel();
    const onClick = vi.fn();
    const off = panel.button("b", "Text", THEME, { disabled: true, onClick });
    expect(off.kind).toBe("Button");
    expect(off.calls.disabled).toEqual([true]);
    expect(off.calls.on_click).toBeUndefined();
    expect(off.calls.text_color).toEqual([THEME.dim]);
    expect(panel.button("b", "Text", THEME, { onClick }).calls.disabled).toEqual([false]);
  });

  it("leaves a dropdown trigger's activation to Select, styles its focus, and uses chevron SVG icons", () => {
    const panel = makePanel();
    const items = [{ value: "a", label: "A", sub: "detail", badge: "live" }];
    const render = () => panel.selectDropdown("idleAction", "a", items, "a", THEME, { onSelect: vi.fn() });
    const closed = render();
    const trigger = byId(closed, "sel-trig-idleAction");
    expect(trigger.kind).toBe("element");
    expect(trigger.calls.focus).toBeTruthy();
    expect(trigger.calls.on_key_down).toBeUndefined();
    expect(trigger.calls.track_focus).toEqual([panel.focusHandles.idleAction.trigger]);
    expect(closed.calls.track_focus).toEqual([panel.focusHandles.idleAction.trigger]);
    expect(findAll(trigger, (n) => n.kind === "svg").map((s) => s.calls.src[0])).toEqual(["mods/shepherd-config/icons/chevron-down.svg"]);

    closed.calls.on_open_change[0](true, cx());
    expect(panel.openSelect).toBe("idleAction");
    const open = render();
    expect(findAll(byId(open, "sel-trig-idleAction"), (n) => n.kind === "svg").map((s) => s.calls.src[0])).toEqual([
      "mods/shepherd-config/icons/chevron-up.svg",
    ]);
    open.calls.on_open_change[0](false, cx());
    expect(panel.openSelect).toBeNull();
    byId(render(), "sel-trig-idleAction").calls.on_click[0](null, cx());
    expect(panel.openSelect).toBe("idleAction");
    byId(render(), "sel-trig-idleAction").calls.on_click[0](null, cx());
    expect(panel.openSelect).toBeNull();
  });
});

describe("icons, tooltips and readable text", () => {
  it("draws SVG icons instead of arrow, refresh or remove text glyphs", () => {
    const panel = makeRichPanel();
    panel.openSelect = "idleAction";
    panel.editingModel = "low";
    const openTree = panel.render(cx());
    panel.collapsed = { plans: true, costs: true, models: true, local: true };
    panel.ticketsOpen = false;
    const closedTree = panel.render(cx());

    for (const tree of [openTree, closedTree]) {
      const allText = collectTexts(tree).join("\n");
      expect(allText).not.toMatch(/[▴▾▸◂▶◀▼▲↻↺⟳✕✖×✗]/);
    }

    const svgs = [...collectAllNodes(openTree), ...collectAllNodes(closedTree)].filter((n) => n.kind === "svg");
    const srcs = new Set(svgs.map((n) => n.calls.src[0]));
    const iconsDir = path.join(__dirname, "..", "herdr", "shepherd-config", "icons");
    for (const name of ["chevron-down.svg", "chevron-right.svg", "chevron-up.svg", "refresh.svg", "x.svg"]) {
      expect(srcs).toContain(`mods/shepherd-config/icons/${name}`);
      expect(existsSync(path.join(iconsDir, name))).toBe(true);
    }
    for (const icon of svgs) {
      expect(icon.calls.size).toBeTruthy();
      expect(icon.calls.flex_none).toBeTruthy();
      expect(icon.calls.text_color).toBeTruthy();
    }
  });

  it("gives every icon-only control a tooltip and an accessibility label, and explains billing, ctx and +?", () => {
    const panel = makeRichPanel();
    panel.editingModel = "medium";
    const mediumTree = panel.render(cx());
    panel.editingModel = "low";
    const tree = panel.render(cx());

    const iconButtons = buttons(tree).filter((b) => {
      const hasSvg = findAll(b, (n) => n.kind === "svg").length > 0;
      const hasText = collectTexts(b).some((s) => s.trim().length > 0);
      return hasSvg && !hasText;
    });
    const iconIds = iconButtons.map((b) => b.calls.id[0]);
    expect(iconIds).toEqual(expect.arrayContaining(["refresh", "ref-am-low", "rev-ref", "rev-rm-0", "rev-rm-1", "rm-qwen"]));
    for (const b of iconButtons) {
      expect(b.calls.tooltip?.[0]).toBeTruthy();
      expect(b.calls.accessibility_label?.[0]).toBeTruthy();
    }

    expect(byId(tree, "refresh").calls.tooltip).toEqual(["Refresh"]);
    expect(byId(tree, "ref-am-low").calls.tooltip).toEqual(["Refresh the model list"]);
    expect(byId(tree, "rev-ref").calls.tooltip).toEqual(["Refresh the model list"]);
    expect(byId(tree, "rev-rm-0").calls.tooltip).toEqual(["Remove security"]);
    expect(byId(tree, "rev-rm-1").calls.tooltip).toEqual(["Remove agent:codex"]);
    expect(byId(tree, "rm-qwen").calls.tooltip).toEqual(["Remove qwen"]);

    expect(byId(tree, "bill-low").calls.tooltip).toEqual(["Billed per API token. Click for subscription ($0)"]);
    expect(byId(mediumTree, "bill-medium").calls.tooltip).toEqual(["Billed as subscription ($0). Click for API token billing"]);

    expect(byId(tree, "ctx-pill").calls.tooltip?.[0]).toMatch(/45,000 tokens.*warm/);
    panel.data.sessionContext = { contextTokens: 12000, warm: false, idleMinutes: 9 };
    expect(byId(panel.render(cx()), "ctx-pill").calls.tooltip?.[0]).toMatch(/12,000 tokens.*cold/);

    const unknownNodes = collectAllNodes(tree).filter((n) => n.kids.some((k: unknown) => typeof k === "string" && k.includes("+?") && !k.includes("(+?)")));
    expect(unknownNodes.length).toBeGreaterThanOrEqual(5);
    for (const node of unknownNodes) {
      expect(node.calls.tooltip).toEqual(["Includes an estimate for calls of unknown cost"]);
    }
    // A plan row with no unknown calls carries no +? tooltip.
    const cleanSpend = findAll(byId(tree, "plan-p2"), (n) => n.kids.includes("$0.25"))[0];
    expect(cleanSpend.calls.tooltip).toBeUndefined();
  });

  it("uses t.muted instead of t.dim for informational text while keeping t.dim for disabled controls and icons", () => {
    const panel = makeRichPanel();
    panel.editingModel = "low";
    panel.openSelect = "am:low";
    const tree = panel.render(cx());
    const nodes = collectAllNodes(tree);

    for (const n of nodes) {
      if (n.calls.text_color?.[0] !== THEME.dim) continue;
      const isIcon = n.kind === "svg";
      const isDisabledControl = n.calls.disabled?.[0] === true || (n.calls.id?.[0]?.startsWith("sel-trig-") && !n.calls.on_click);
      expect(isIcon || isDisabledControl).toBe(true);
    }

    // Empty states also use t.muted, not t.dim.
    const empty = makePanel();
    empty.collapsed = { plans: false, costs: false, models: false, local: false };
    empty.data = {
      agents: [],
      agentsWithModelFlag: [],
      agentsBilling: {},
      models: {
        low: { kind: "local", id: "", value: "", source: "default" },
        medium: { kind: "local", id: "", value: "", source: "default" },
        high: { kind: "local", id: "", value: "", source: "default" },
        review: { kind: "local", id: "", value: "", source: "default" },
      },
      advisor: { kind: "local", id: "", value: "", source: "default", set: false },
      reviewReviewers: [],
      local: { configured: false, baseUrl: "", presets: [], models: [] },
      budgets: { taskUsd: 20, dailyUsd: 75, idleAction: "warn" },
      costs: { today: { spendUsd: 0, limitUsd: 75, unknown: 0, status: "ok", byModel: [], byPhase: [] }, plan: null, unpriced: [] },
      plans: [],
      errors: [],
      warnings: [],
      activeTickets: [],
    };
    const emptyNodes = collectAllNodes(empty.render(cx()));
    for (const n of emptyNodes) {
      if (n.calls.text_color?.[0] !== THEME.dim) continue;
      const isIcon = n.kind === "svg";
      const isDisabledControl = n.calls.disabled?.[0] === true || (n.calls.id?.[0]?.startsWith("sel-trig-") && !n.calls.on_click);
      expect(isIcon || isDisabledControl).toBe(true);
    }
  });
});

describe("ticket rows and pinned bar", () => {
  function panelWithTickets(activeTickets: Record<string, unknown>[], flags: Record<string, unknown> = {}) {
    const panel = makePanel();
    panel.ticketsOpen = true;
    panel.data = {
      ...panel.data,
      ...flags,
      activeTickets,
    };
    return panel;
  }

  it("shows failed status, meta, wrapping error text, commit on done rows, and title tooltips", () => {
    const errTail = "DIAGNOSTIC_TAIL: expected 'running' to equal 'stopped' on line 42 of tests/panel.test.ts";
    const errText = `vitest check failed: ${"detail ".repeat(30)}${errTail}`;
    expect(errText.length).toBeGreaterThan(200);
    const panel = panelWithTickets([
      {
        id: "01",
        title: "Add icons and tooltips to controls",
        difficulty: "low",
        model: "agent:claude/sonnet",
        review: "ok",
        status: "done",
        elapsedMs: 45_000,
        costUsd: 0.5,
        commit: "abc1234",
      },
      {
        id: "02",
        title: "Ticket rows say their status and why they failed",
        difficulty: "medium",
        model: "agent:codex/gpt-6",
        review: "-",
        status: "failed",
        elapsedMs: 240_000,
        costUsd: 1.18,
        error: errText,
      },
    ]);
    const tree = panel.render(cx());

    const doneRow = byId(tree, "tk-01");
    expect(collectTexts(doneRow)).toContain("done · 45s · $0.50");
    expect(collectTexts(doneRow)).toContain("low · agent:claude/sonnet · rev ok · abc1234");
    const doneTitle = findAll(doneRow, (n) => n.kids.includes("Add icons and tooltips to controls"))[0];
    expect(doneTitle.calls.tooltip).toEqual(["Add icons and tooltips to controls"]);

    const failedRow = byId(tree, "tk-02");
    expect(collectTexts(failedRow)).toContain("failed · 4m · $1.18");
    const errNode = findAll(failedRow, (n) => n.kids.includes(errText))[0];
    expect(errNode).toBeTruthy();
    expect(errNode.calls.text_color).toEqual([THEME.blocked]);
    expect(errNode.calls.truncate).toBeUndefined();
    const failedTitle = findAll(failedRow, (n) => n.kids.includes("Ticket rows say their status and why they failed"))[0];
    expect(failedTitle.calls.tooltip).toEqual(["Ticket rows say their status and why they failed"]);
  });

  it("says running during a live build, stopped otherwise, and never shows $0 for in-progress or unknown cost", () => {
    const tickets = [
      { id: "01", title: "In progress", difficulty: "medium", status: "in-progress", costUsd: 0 },
      { id: "02", title: "Unknown cost", difficulty: "low", status: "done", elapsedMs: 90_000, costUsd: null },
      { id: "03", title: "Subscription", difficulty: "low", status: "done", elapsedMs: 60_000, costUsd: 0, notMetered: true },
    ];

    const liveTree = panelWithTickets(tickets, { liveBuild: true, buildClaimRunning: true }).render(cx());
    const claimTree = panelWithTickets(tickets, { liveBuild: false, buildClaimRunning: true }).render(cx());
    // A killed build leaves its marker (liveBuild) behind, but no live claim.
    const killedTree = panelWithTickets(tickets, { liveBuild: true, buildClaimRunning: false }).render(cx());
    expect(collectTexts(byId(killedTree, "tk-01"))).toContain("stopped");
    const stoppedTree = panelWithTickets(tickets, { liveBuild: false, buildClaimRunning: false }).render(cx());

    for (const tree of [liveTree, claimTree]) {
      const texts = collectTexts(byId(tree, "tk-01"));
      expect(texts).toContain("running");
      expect(texts.join(" ")).not.toContain("$0");
    }
    const stoppedTexts = collectTexts(byId(stoppedTree, "tk-01"));
    expect(stoppedTexts).toContain("stopped");
    expect(stoppedTexts.join(" ")).not.toContain("$0");

    const unknownTexts = collectTexts(byId(stoppedTree, "tk-02"));
    expect(unknownTexts).toContain("done · 2m · cost unknown");
    expect(unknownTexts.join(" ")).not.toContain("$0");

    const subTexts = collectTexts(byId(stoppedTree, "tk-03"));
    expect(subTexts).toContain("done · 1m · subscription");
    expect(subTexts.join(" ")).not.toContain("$0");
  });

  it("draws pending markers as outlined rings in both rows and bar segments, and shows done/total/failed counts", () => {
    const tickets = [
      { id: "01", title: "Done one", difficulty: "low", status: "done", costUsd: 0.1 },
      { id: "02", title: "Done two", difficulty: "low", status: "done", costUsd: 0.2 },
      { id: "03", title: "Failed one", difficulty: "medium", status: "failed", costUsd: 0.3, error: "boom" },
      { id: "04", title: "Pending one", difficulty: "low", status: "pending" },
      { id: "05", title: "Pending two", difficulty: "high", status: "pending" },
    ];
    const tree = panelWithTickets(tickets).render(cx());

    const bar = byId(tree, "ticket-bar-toggle");
    expect(collectTexts(bar)).toContain("2/5 tickets, 1 failed");
    expect(bar.calls.accessibility_label).toEqual(["Tickets, open, 2 of 5 done, 1 failed"]);

    // Bar segments: 3 filled (done, done, failed) and 2 outlined pending rings (border 1, t.muted, no fill).
    const segments = findAll(bar, (n) => n.calls.h?.[0] === 6 && n.calls.rounded?.[0] === 2);
    expect(segments).toHaveLength(5);
    expect(segments[0].calls.bg).toEqual([THEME.done]);
    expect(segments[2].calls.bg).toEqual([THEME.blocked]);
    for (const seg of [segments[3], segments[4]]) {
      expect(seg.calls.bg).toBeUndefined();
      expect(seg.calls.border).toEqual([1]);
      expect(seg.calls.border_color).toEqual([THEME.muted]);
    }

    // Pending row marker: outlined ring on the t.raised row background.
    const pendingRow = byId(tree, "tk-04");
    const pendingDot = findAll(pendingRow, (n) => n.calls.size?.[0] === 6 && n.calls.rounded?.[0] === 3)[0];
    expect(pendingDot).toBeTruthy();
    expect(pendingDot.calls.bg).toBeUndefined();
    expect(pendingDot.calls.border).toEqual([1]);
    expect(pendingDot.calls.border_color).toEqual([THEME.muted]);
    expect(collectTexts(pendingRow)).toContain("pending");

    // Without failures, the bar omits ', N failed'.
    const cleanTree = panelWithTickets([
      { id: "01", title: "Done", difficulty: "low", status: "done", costUsd: 0.1 },
      { id: "02", title: "Pending", difficulty: "low", status: "pending" },
    ]).render(cx());
    const cleanBar = byId(cleanTree, "ticket-bar-toggle");
    expect(collectTexts(cleanBar)).toContain("1/2 tickets");
    expect(cleanBar.calls.accessibility_label).toEqual(["Tickets, open, 1 of 2 done"]);
  });
});

describe("bounded agent strip and honest quick actions", () => {
  it("bounds 12 sub-agents in a scrollable list with paired scrollbar, flex_none rows, blocked first, and no fixed height", () => {
    const list = Array.from({ length: 12 }, (_, i) => ({
      address: `t${i + 1}`,
      cwd: "/repo",
      status: i === 5 || i === 10 ? "blocked" : "working",
      labels: { "shepherd.ticket": String(i + 1).padStart(2, "0") },
      program: { name: "claude" },
    }));
    herdr.terminals.mockReturnValue(list);
    try {
      const panel = makePanel();
      const tree = panel.render(cx());
      const strip = byId(tree, "sub-agents-strip");
      expect(strip).toBeTruthy();
      expect(strip.calls.flex_none).toBeTruthy();
      expect(collectTexts(strip)).toContain("2 waiting for you");

      const scrollList = byId(strip, "sub-agents-list");
      expect(scrollList).toBeTruthy();
      expect(scrollList.calls.overflow_y_scroll).toBeTruthy();
      expect(scrollList.calls.max_h?.[0]).toBeGreaterThanOrEqual(140);
      expect(scrollList.calls.max_h?.[0]).toBeLessThanOrEqual(200);
      expect(scrollList.calls.h).toBeUndefined();

      const scrollbar = findAll(strip, (n) => n.kind === "Scrollbar")[0];
      expect(scrollbar).toBeTruthy();
      expect(scrollbar.calls.vertical).toEqual(["sub-agents-list"]);

      const rows = scrollList.kids;
      expect(rows).toHaveLength(12);
      for (const row of rows) {
        expect(row.calls.flex_none).toBeTruthy();
      }
      // Blocked agents stay first.
      expect(rows.slice(0, 2).map((r: any) => r.calls.id[0])).toEqual(["subagent-t6", "subagent-t11"]);

      // Few agents use the same max_h without fixed height so no blank space is left.
      herdr.terminals.mockReturnValue(list.slice(0, 2));
      const fewStrip = byId(panel.render(cx()), "sub-agents-strip");
      expect(collectTexts(fewStrip)).toContain("Agents (2)");
      const fewList = byId(fewStrip, "sub-agents-list");
      expect(fewList.kids).toHaveLength(2);
      expect(fewList.calls.h).toBeUndefined();
      expect(fewList.calls.max_h?.[0]).toBeGreaterThanOrEqual(140);
    } finally {
      herdr.terminals.mockReturnValue([]);
    }
  });

  it("labels cleanup as Preview cleanup with an honest tooltip and still runs cleanup --dry-run", () => {
    const panel = makePanel();
    const spy = vi.spyOn(panel, "runShepherdAction").mockImplementation(() => {});
    const tree = panel.render(cx());
    const cleanBtn = byId(tree, "qa-clean");
    expect(cleanBtn).toBeTruthy();
    expect(collectTexts(cleanBtn)).toEqual(["Preview cleanup"]);
    expect(cleanBtn.calls.tooltip).toEqual(["Lists what cleanup would remove. Deletes nothing."]);

    const c = cx();
    cleanBtn.calls.on_click[0](null, c);
    expect(spy).toHaveBeenCalledWith("cleanup", ["cleanup", "--dry-run"], c, { peek: true });
  });

  it("shows the wrapping approval summary under Approve and hides it when approved or absent", () => {
    const panel = makePanel();
    panel.data.plans = [
      {
        id: "p1",
        name: "my-plan",
        state: "awaiting approval",
        phase: "AWAITING_PLAN_APPROVAL",
        approved: false,
        active: true,
        closed: false,
        spendUsd: 0,
        unknown: 0,
        ticketsTotal: 6,
        ticketsDone: 0,
        ticketsFailed: 0,
      },
    ];
    panel.data.approval = {
      version: 2,
      tickets: 6,
      models: [
        { difficulty: "low", model: "agent:agy/gemini-4-neon-high", count: 1 },
        { difficulty: "medium", model: "agent:codex/gpt-6.3-astra", count: 4 },
        { difficulty: "high", model: "agent:claude/opus", count: 1 },
      ],
    };

    const tree = panel.render(cx());
    const cockpit = byId(tree, "cockpit-bar");
    expect(byId(cockpit, "qa-approve")).toBeTruthy();
    const approvalNode = byId(cockpit, "cockpit-approval");
    expect(approvalNode).toBeTruthy();
    expect(approvalNode.calls.text_color).toEqual([THEME.muted]);
    expect(approvalNode.calls.truncate).toBeUndefined();
    expect(collectTexts(approvalNode)).toEqual([
      "Approves v2: 6 tickets · 1 low (agent:agy/gemini-4-neon-high), 4 medium (agent:codex/gpt-6.3-astra), 1 high (agent:claude/opus)",
    ]);

    // Older CLI without approval field: Approve still renders, no approval line drawn.
    delete panel.data.approval;
    const olderTree = panel.render(cx());
    expect(byId(olderTree, "qa-approve")).toBeTruthy();
    expect(byId(olderTree, "cockpit-approval")).toBeUndefined();

    // Once approved: Approve is replaced by Build and no approval line is drawn.
    panel.data.plans[0].approved = true;
    panel.data.approval = null;
    const approvedTree = panel.render(cx());
    expect(byId(approvedTree, "qa-approve")).toBeUndefined();
    expect(byId(approvedTree, "qa-build")).toBeTruthy();
    expect(byId(approvedTree, "cockpit-approval")).toBeUndefined();
  });
});

describe("compact models section", () => {
  const panelFor = () => {
    const panel = makeRichPanel();
    panel.syncInputs();
    const writes = vi.spyOn(panel, "mutate").mockImplementation((key: any) => { panel.busy.add(key); });
    return { panel, writes };
  };
  const inputs = (tree: any, id: string) => findAll(byId(tree, id), (n) => n.calls.text_size?.[0] === 12 && n.calls.h?.[0] === 26);
  const dropdowns = (tree: any) => findAll(tree, (n) => n.kind === "Select").map((n) => n.calls.id[0]);
  const click = (panel: any, id: string) => byId(panel.render(cx()), id).calls.on_click[0](null, cx());

  it("draws one summary line per role and no inputs or dropdowns while all are closed", () => {
    const { panel } = panelFor();
    const tree = panel.render(cx());
    const summaries = { low: "claude · sonnet", medium: "codex · (agent default)", high: "Pi · anthropic/claude-sonnet", review: "local · qwen", advisor: "follows review" };
    for (const [key, text] of Object.entries(summaries)) {
      const row = byId(tree, `model-${key}`);
      expect(collectTexts(row)).toEqual([key, text, key === "low" ? "user" : "default"]);
      expect(buttons(row).map((b) => b.calls.id[0])).toEqual([`model-head-${key}`]);
      expect(inputs(tree, `model-${key}`)).toHaveLength(0);
    }
    expect(dropdowns(tree).filter((id) => /:/.test(id))).toEqual([]);
  });

  it("keeps one editor open at a time, keeps it across a refresh, and closes its dropdown", () => {
    const { panel } = panelFor();
    click(panel, "model-head-low");
    panel.openSelect = "am:low";
    click(panel, "model-head-medium");
    panel.syncInputs();
    const tree = panel.render(cx());
    expect(panel.openSelect).toBeNull();
    expect(byId(tree, "model-editor-low")).toBeUndefined();
    expect(byId(tree, "model-editor-medium")).toBeTruthy();
    click(panel, "model-head-medium");
    expect(byId(panel.render(cx()), "model-editor-medium")).toBeUndefined();
  });

  it("puts the advisor's hint inside its editor", () => {
    const { panel } = panelFor();
    expect(collectTexts(panel.render(cx())).join(" ")).not.toContain("Not set: second opinions");
    click(panel, "model-head-advisor");
    expect(collectTexts(byId(panel.render(cx()), "model-editor-advisor")).join(" ")).toContain("Not set: second opinions");
  });

  it("shows the text field for an id outside the catalog, else behind 'Type an id', and saves what is typed", () => {
    const { panel, writes } = panelFor();
    click(panel, "model-head-low");
    expect(inputs(panel.render(cx()), "model-low")).toHaveLength(0);
    click(panel, "type-low");
    expect(inputs(panel.render(cx()), "model-low")).toHaveLength(1);

    click(panel, "model-head-low");
    panel.data.models.low.agentModel = "my-own-model";
    panel.syncInputs();
    click(panel, "model-head-low");
    expect(inputs(panel.render(cx()), "model-low")).toHaveLength(1);
    panel.inputs["am:low"].state.set_value("another-model");
    panel.inputs["am:low"].state.emit("submit", cx());
    expect(writes).toHaveBeenCalledTimes(1);
    expect((writes.mock.calls[0]![1] as any)("/repo", "sha")).toContain("agent:claude/another-model");
  });

  it("does not write an unedited focused field back over a newer saved id", () => {
    for (const blur of [true, false]) {
      const { panel, writes } = panelFor();
      click(panel, "model-head-low");
      const slot = panel.inputs["am:low"];
      slot.state.emit("focus", cx());
      panel.data.models.low = { ...panel.data.models.low, agentModel: "newer", value: "agent:claude/newer" };
      panel.syncInputs();
      if (blur) slot.state.emit("blur", cx());
      click(panel, "model-head-low");
      slot.state.emit("blur", cx());
      expect(writes).not.toHaveBeenCalled();
      expect(slot.state.value()).toBe("newer");
    }
  });

  it("shows the model id once in an open editor", () => {
    const { panel } = panelFor();
    const count = (key: string, id: string) => {
      const row = byId(panel.render(cx()), `model-${key}`);
      const texts = collectTexts(row).filter((s) => s.includes(id)).length;
      return texts + findAll(row, (n) => n.kind === "Input" && n.calls.state[0].value().includes(id)).length;
    };
    const set = (key: string, patch: object) => {
      panel.data.models[key] = { ...panel.data.models[key], ...patch };
      panel.editingModel = null;
      panel.inputs[`am:${key}`].synced = panel.inputs[`pi:${key}`].synced = null;
      panel.syncInputs();
      click(panel, `model-head-${key}`);
    };
    set("low", {});
    expect(count("low", "sonnet")).toBe(1);
    click(panel, "type-low");
    expect(count("low", "sonnet")).toBe(1);
    set("low", { agentModel: "my-own", value: "agent:claude/my-own" });
    expect(count("low", "my-own")).toBe(1);
    set("high", {});
    expect(count("high", "anthropic/claude-sonnet")).toBe(1);
    panel.catalog.piModels = [{ value: "anthropic/claude-sonnet" }];
    expect(count("high", "anthropic/claude-sonnet")).toBe(1);
    set("review", {});
    expect(count("review", "qwen")).toBe(1);
  });

  it("saves typed text once on close, blurred or not, and follows saved values again", () => {
    for (const blur of [true, false]) {
      const { panel, writes } = panelFor();
      click(panel, "model-head-low");
      const slot = panel.inputs["am:low"];
      slot.state.emit("focus", cx());
      slot.state.set_value("typed");
      panel.syncInputs();
      expect(slot.state.value()).toBe("typed");
      if (blur) slot.state.emit("blur", cx());
      click(panel, "model-head-low");
      slot.state.emit("blur", cx());
      expect(writes).toHaveBeenCalledTimes(1);
      expect(slot.focused).toBe(false);
      panel.busy.clear();
      panel.syncInputs(); // the write failed: the config still holds the old id
      expect(slot.state.value()).toBe("sonnet");
    }
  });

  // The real mutate over a CLI whose answers the test releases one by one.
  const panelWithCli = () => {
    const panel = makeRichPanel();
    panel.syncInputs();
    panel.clis.set("", { cli: ["node", "cli.mjs"] });
    const written: string[] = [];
    const answers: ((ok: boolean) => void)[] = [];
    vi.spyOn(panel, "call").mockImplementation((args: any) => {
      const value: string = args[args.indexOf("--value") + 1];
      written.push(value);
      return new Promise((resolve) => {
        answers.push((ok) => {
          const low = { ...panel.data.models.low, value, agentModel: value.split("/")[1] };
          resolve(ok ? { ...panel.data, ok: true, models: { ...panel.data.models, low } } : { ok: false, error: "disk full" });
        });
      });
    });
    const live: any = { notify: vi.fn(), spawn: (fn: any) => void fn(live) };
    const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
    const answer = async (ok: boolean) => {
      await settle();
      answers.shift()!(ok);
      await settle();
    };
    const slot = panel.inputs["am:low"];
    const type = (text: string) => { slot.state.emit("focus", live); slot.state.set_value(text); slot.state.emit("change", live); };
    const head = () => byId(panel.render(live), "model-head-low").calls.on_click[0](null, live);
    return { panel, written, answer, slot, type, head, live };
  };

  it("saves a correction typed after a write failed while the editor was closed", async () => {
    for (const how of ["submit", "close"]) {
      const { written, answer, slot, type, head, live } = panelWithCli();
      head();
      type("first");
      head(); // closes, and saves
      await answer(false);
      expect(slot.state.value()).toBe("sonnet");
      head();
      type("second");
      if (how === "submit") slot.state.emit("submit", live);
      else head();
      await answer(true);
      expect(written).toEqual(["agent:claude/first", "agent:claude/second"]);
    }
  });

  it("never sends a refused id again on blur or close, only on Enter or after a new edit", async () => {
    for (const how of ["blur", "close", "enter", "retype"]) {
      const { panel, written, answer, slot, type, head, live } = panelWithCli();
      head();
      type("first");
      slot.state.emit("submit", live);
      await answer(false); // refused while the field keeps the focus
      expect(slot.state.value()).toBe("first");
      // The refresh after a stale config brings a newer saved id.
      panel.data.models.low = { ...panel.data.models.low, agentModel: "newer", value: "agent:claude/newer" };
      panel.syncInputs();
      if (how === "enter") slot.state.emit("submit", live);
      if (how === "retype") { type("firs"); type("first"); }
      if (how !== "close") slot.state.emit("blur", live);
      head();
      const again = how === "enter" || how === "retype";
      if (again) await answer(true);
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(written).toEqual(again ? ["agent:claude/first", "agent:claude/first"] : ["agent:claude/first"]);
      expect(slot.state.value()).toBe(again ? "first" : "newer");
    }
  });

  it("does not send an id again after its write on blur was refused and the field is only visited", async () => {
    const { written, answer, slot, type, head, live } = panelWithCli();
    head();
    type("first");
    slot.state.emit("blur", live);
    await answer(false);
    slot.state.emit("focus", live);
    slot.state.emit("blur", live);
    head();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(written).toEqual(["agent:claude/first"]);
    expect(slot.state.value()).toBe("sonnet");
  });

  it("saves a typed id once when the kind is switched, blurred or not, and keeps the picked kind", async () => {
    for (const blur of ["none", "before", "after"]) {
      const { panel, written, answer, slot, type, head, live } = panelWithCli();
      const pick = (kind: string) => byId(panel.render(live), `kind-low-${kind}`).calls.on_click[0](null, live);
      head();
      type("my-own");
      if (blur === "before") slot.state.emit("blur", live);
      pick("pi");
      if (blur === "after") slot.state.emit("blur", live);
      expect(slot.focused).toBe(false);
      await answer(true);
      expect(panel.draft.low).toEqual({ kind: "pi" });
      head();
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(written).toEqual(["agent:claude/my-own"]);
      expect(panel.data.models.low.agentModel).toBe("my-own");
      expect(slot.state.value()).toBe("my-own");
    }
  });

  it("saves a typed Pi id when the role is switched back to its saved kind, and stays on the picked kind", async () => {
    const { panel, written, live, head } = panelWithCli();
    const pick = (kind: string) => byId(panel.render(live), `kind-low-${kind}`).calls.on_click[0](null, live);
    head();
    pick("pi");
    const pi = panel.inputs["pi:low"];
    pi.state.emit("focus", live);
    pi.state.set_value("openai/gpt-x");
    pick("agent");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(written).toEqual(["openai/gpt-x"]);
    expect(panel.draft.low).toEqual({ kind: "agent" });
  });

  it("keeps a correction typed in a reopened editor when the earlier write fails under it", async () => {
    const { written, answer, slot, type, head } = panelWithCli();
    head();
    type("first");
    head();
    head(); // reopened while the write is still running
    type("second");
    await answer(false);
    expect(slot.state.value()).toBe("second");
    head();
    await answer(true);
    expect(written).toEqual(["agent:claude/first", "agent:claude/second"]);
  });

  it("saves the old id typed again after a submit that kept the focus, also while that write runs", async () => {
    for (const during of [false, true]) {
      const { panel, written, answer, type, head, slot, live } = panelWithCli();
      head();
      type("other");
      slot.state.emit("submit", live);
      if (!during) await answer(true);
      type("sonnet");
      head();
      if (during) await answer(true);
      await answer(true);
      expect(written).toEqual(["agent:claude/other", "agent:claude/sonnet"]);
      expect(panel.data.models.low.agentModel).toBe("sonnet");
      expect(slot.state.value()).toBe("sonnet");
    }
  });

  it("never saves a typed id under another agent, and says so, when the role changes while typing", () => {
    const changes = {
      "codex · (agent default)": { kind: "agent", agent: "codex", agentModel: "", value: "agent:codex" },
      "Pi · anthropic/claude-sonnet": { kind: "pi", agent: undefined, agentModel: undefined, value: "anthropic/claude-sonnet" },
    };
    for (const [now, row] of Object.entries(changes)) {
      for (const blur of [true, false]) {
        const { panel, writes } = panelFor();
        click(panel, "model-head-low");
        const slot = panel.inputs["am:low"];
        slot.state.emit("focus", cx());
        slot.state.set_value("typed");
        panel.data.models.low = { ...panel.data.models.low, ...row };
        panel.syncInputs();
        if (blur) slot.state.emit("blur", cx());
        click(panel, "model-head-low");
        expect(writes).not.toHaveBeenCalled();
        expect(panel.notes["m:low"]).toMatchObject({ kind: "warn", text: `"typed" was not saved: this role was changed to ${now} while you typed.` });
        expect(slot.state.value()).toBe("");
        // The next edit belongs to the new owner.
        expect(slot.owner).toBe(row.kind === "agent" ? "agent:codex" : "pi");
      }
    }
  });

  it("saves under the new agent after the person switched it here", async () => {
    const { panel, written, answer, slot, type, head } = panelWithCli();
    head();
    panel.saveModel("low", "agent", { agent: "codex", agentModel: "" }, { notify: vi.fn(), spawn: (fn: any) => void fn({ notify: vi.fn() }) }, true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    panel.data.models.low = { ...panel.data.models.low, agent: "codex" };
    await answer(true);
    expect(slot.owner).toBe("agent:codex");
    type("gpt-x");
    head();
    await answer(true);
    expect(written.at(-1)).toBe("agent:codex/gpt-x");
  });

  it("drops an open dropdown when the panel moves to another space", () => {
    const { panel } = panelFor();
    click(panel, "model-head-low");
    panel.openSelect = "am:low";
    panel.resetTargetState(false);
    expect(panel.openSelect).toBeNull();
    expect(panel.editingModel).toBeNull();
  });

  it("wraps the three presets in a row of their own and counts reviewers", () => {
    const { panel } = panelFor();
    const row = byId(panel.render(cx()), "rev-presets");
    expect(row.calls.flex_wrap).toBeTruthy();
    expect(row.kids.map((b: any) => b.calls.id[0])).toEqual(["rev-pre-0", "rev-pre-1", "rev-pre-2"]);
    panel.data.reviewReviewers = [{ model: "agent:codex" }];
    expect(byId(panel.render(cx()), "sec-head-models").calls.accessibility_label[0]).toContain("1 reviewer");
    expect(byId(panel.render(cx()), "sec-head-models").calls.accessibility_label[0]).not.toContain("1 reviewers");
  });
});

describe("complete costs, notices and less repetition", () => {
  it("reveals all models in Costs via Show N more / Show fewer and lists every unpriced model", () => {
    const panel = makeRichPanel();
    panel.data.costs.today.byModel = Array.from({ length: 11 }, (_, i) => ({
      name: `model-${i + 1}`,
      spendUsd: (i + 1) * 0.1,
      unknown: 0,
    }));
    panel.data.costs.unpriced = ["u1", "u2", "u3", "u4", "u5", "u6"];

    const collapsedTree = panel.render(cx());
    const collapsedTexts = collectTexts(byId(collapsedTree, "sec-costs"));
    expect(collapsedTexts).toContain("model-8");
    expect(collapsedTexts).not.toContain("model-9");
    expect(collapsedTexts).not.toContain("model-11");
    expect(collectTexts(byId(collapsedTree, "toggle-models-spend"))).toEqual(["Show 3 more"]);
    expect(collapsedTexts).toContain("No pricing row: u1, u2, u3, u4, u5, u6");

    byId(collapsedTree, "toggle-models-spend").calls.on_click[0](null, cx());
    const expandedTree = panel.render(cx());
    const expandedTexts = collectTexts(byId(expandedTree, "sec-costs"));
    expect(expandedTexts).toContain("model-9");
    expect(expandedTexts).toContain("model-11");
    expect(collectTexts(byId(expandedTree, "toggle-models-spend"))).toEqual(["Show fewer"]);

    byId(expandedTree, "toggle-models-spend").calls.on_click[0](null, cx());
    expect(collectTexts(byId(panel.render(cx()), "sec-costs"))).not.toContain("model-9");

    panel.data.costs.today.byModel = panel.data.costs.today.byModel.slice(0, 8);
    expect(byId(panel.render(cx()), "toggle-models-spend")).toBeUndefined();
  });

  it("reveals all warnings via Show N more warnings / Show fewer warnings", () => {
    const panel = makePanel();
    panel.data.warnings = ["warn-1", "warn-2", "warn-3", "warn-4", "warn-5"];

    const collapsed = panel.render(cx());
    const collapsedTexts = collectTexts(collapsed);
    expect(collapsedTexts).toContain("warn-3");
    expect(collapsedTexts).not.toContain("warn-4");
    expect(collapsedTexts).not.toContain("warn-5");
    expect(collectTexts(byId(collapsed, "toggle-warnings"))).toEqual(["Show 2 more warnings"]);

    byId(collapsed, "toggle-warnings").calls.on_click[0](null, cx());
    const expanded = panel.render(cx());
    const expandedTexts = collectTexts(expanded);
    expect(expandedTexts).toContain("warn-4");
    expect(expandedTexts).toContain("warn-5");
    expect(collectTexts(byId(expanded, "toggle-warnings"))).toEqual(["Show fewer warnings"]);

    byId(expanded, "toggle-warnings").calls.on_click[0](null, cx());
    expect(collectTexts(panel.render(cx()))).not.toContain("warn-4");

    panel.data.warnings = ["w1", "w2", "w3", "w4"];
    expect(collectTexts(byId(panel.render(cx()), "toggle-warnings"))).toEqual(["Show 1 more warning"]);

    panel.data.warnings = ["w1", "w2", "w3"];
    expect(byId(panel.render(cx()), "toggle-warnings")).toBeUndefined();
  });

  it("shows a model discovery failure at the top of Models through loadCatalog and omits empty noteLine placeholders", async () => {
    const panel = makeRichPanel();
    panel.clis.set("", { cli: ["node", "cli.mjs"] });
    const tasks: Promise<void>[] = [];
    const liveCx: any = { notify: vi.fn(), spawn: (fn: any) => { tasks.push(Promise.resolve(fn(liveCx))); } };
    const callSpy = vi.spyOn(panel, "call");

    expect(panel.noteLine("catalog", THEME)).toBeNull();
    expect(collectTexts(byId(panel.render(cx()), "sec-models")).join("\n")).not.toContain("discovery failed");

    // Partial/per-agent failure: discoverAgentModels returns ok: true with source: "unavailable".
    callSpy.mockResolvedValueOnce({
      ok: true,
      agents: {
        claude: { source: "curated", models: [{ id: "sonnet", label: "Sonnet", source: "curated" }] },
        codex: { source: "unavailable", models: [{ id: "gpt-6.3-astra", label: "GPT-6.3-Astra", source: "curated" }] },
        agy: { source: "unavailable", models: [] },
        opencode: { source: "unavailable", missing: true, models: [] },
      },
      piModels: [],
    });
    panel.loadCatalog(liveCx, true);
    await tasks.pop();
    const unavailableModels = byId(panel.render(cx()), "sec-models");
    const unavailableNote = findAll(unavailableModels, (n) =>
      n.kids.includes("Live model discovery failed for codex, agy; showing curated list."),
    )[0];
    expect(unavailableNote).toBeTruthy();
    expect(unavailableNote.calls.text_color).toEqual([THEME.working]);

    // Whole-command failure: ok: false.
    callSpy.mockResolvedValueOnce({ ok: false, error: "agent-models timed out" });
    panel.loadCatalog(liveCx, true);
    await tasks.pop();
    const failedModels = byId(panel.render(cx()), "sec-models");
    const failedNote = findAll(failedModels, (n) => n.kids.includes("agent-models timed out"))[0];
    expect(failedNote).toBeTruthy();
    expect(failedNote.calls.text_color).toEqual([THEME.working]);

    // A repo switch on the same machine keeps the warning and has load() try again; another machine starts clean.
    panel.catalogMachine = null;
    panel.resetTargetState(false);
    expect(panel.notes).toEqual({ catalog: { kind: "warn", text: "agent-models timed out" } });
    expect(panel.catalogMachine).toBeUndefined();

    // Recovery clears the warning when all probes succeed.
    callSpy.mockResolvedValueOnce({
      ok: true,
      agents: {
        claude: { source: "curated", models: [{ id: "sonnet", label: "Sonnet", source: "curated" }] },
        codex: { source: "live", models: [{ id: "gpt-6.3-astra", label: "GPT-6.3-Astra", source: "live" }] },
      },
      piModels: [],
    });
    panel.loadCatalog(liveCx, true);
    await tasks.pop();
    expect(panel.noteLine("catalog", THEME)).toBeNull();
    expect(collectTexts(byId(panel.render(cx()), "sec-models")).join("\n")).not.toContain("discovery failed");
    expect(collectTexts(byId(panel.render(cx()), "sec-models")).join("\n")).not.toContain("agent-models timed out");

    // Nothing to retry after a success, and a machine switch drops the old machine's warning.
    panel.resetTargetState(false);
    expect(panel.catalogMachine).toBe(null);
    panel.notes.catalog = { kind: "warn", text: "old machine" };
    panel.resetTargetState(true);
    expect(panel.notes).toEqual({});
  });

  it("styles budget number inputs with visible borders matching input() and labels each on its own line with $", () => {
    const panel = makeRichPanel();
    const tree = panel.render(cx());
    const costs = byId(tree, "sec-costs");
    const daily = byId(costs, "num-dailyUsd");
    const task = byId(costs, "num-taskUsd");
    for (const num of [daily, task]) {
      expect(num).toBeTruthy();
      expect(num.kind).toBe("NumberInput");
      expect(num.calls.border).toEqual([1]);
      expect(num.calls.border_color).toEqual([THEME.input]);
      expect(num.calls.rounded).toEqual([4]);
      expect(num.calls.bg).toEqual([THEME.background]);
      expect(num.calls.h).toEqual([26]);
      expect(num.calls.text_color).toEqual([THEME.foreground]);
      expect(num.calls.text_size).toEqual([12]);
    }
    const texts = collectTexts(costs);
    expect(texts).toContain("Daily budget");
    expect(texts).toContain("Plan budget");
    expect(texts.filter((s) => s === "$")).toHaveLength(2);
    // Daily budget and Plan budget are on separate lines.
    const dailyRow = findAll(costs, (n) => n.kids.some((k: any) => k?.kids?.includes?.("Daily budget")))[0];
    expect(byId(dailyRow, "num-dailyUsd")).toBeTruthy();
    expect(byId(dailyRow, "num-taskUsd")).toBeUndefined();
  });

  it("draws the active plan's state once and removes repeated summaries while keeping the plan meter", () => {
    const panel = makeRichPanel();
    const tree = panel.render(cx());
    const allTexts = collectTexts(tree);

    // Active plan's state text appears exactly once (in the pinned plan bar, not in its planRow).
    expect(allTexts.filter((s) => s === "implementing")).toHaveLength(1);

    // Active plan row keeps tickets, branch and actions, and leaves out state and spend.
    const activeRow = byId(tree, "plan-p1");
    const activeRowTexts = collectTexts(activeRow);
    expect(activeRowTexts).not.toContain("implementing");
    expect(activeRowTexts).not.toContain("$0.75+?");
    expect(activeRowTexts).toContain("1/2 tickets · shepherd/one");
    expect(byId(activeRow, "close-p1")).toBeTruthy();

    // Closed/inactive plan row still shows its state and spend.
    const closedRowTexts = collectTexts(byId(tree, "plan-p2"));
    expect(closedRowTexts).toContain("closed");
    expect(closedRowTexts).toContain("$0.25");

    // Plans summary is only 'N open'; Costs summary is only today's spend; Plan meter stays.
    expect(collectTexts(byId(tree, "sec-head-plans"))).toContain("1 open");
    expect(collectTexts(byId(tree, "sec-head-plans")).join(" ")).not.toContain("one");
    expect(collectTexts(byId(tree, "sec-head-costs"))).toContain("today $1.50+?");
    expect(collectTexts(byId(tree, "sec-head-costs")).join(" ")).not.toContain("plan");
    expect(collectTexts(byId(tree, "sec-costs"))).toContain("Plan one");
  });

  it("draws No active plan once when there is no plan and simplifies empty Plans text", () => {
    const panel = makeRichPanel();
    panel.data.plans = [];
    panel.data.costs.plan = null;
    const tree = panel.render(cx());
    const allTexts = collectTexts(tree);

    const noActiveMatches = allTexts.filter((s) => s.includes("No active plan"));
    expect(noActiveMatches).toHaveLength(1);
    expect(collectTexts(byId(tree, "sec-plans"))).toContain("No plans in this project.");
    expect(collectTexts(byId(tree, "sec-plans")).join(" ")).not.toContain("/shepherd:plan starts one.");
    expect(collectTexts(byId(tree, "sec-costs")).join(" ")).not.toContain("No active plan");
  });

  it("gives scroll content a right gutter while keeping section borders full width, fixes addLocal text, and removes panelWidth", () => {
    const panel = makeRichPanel();
    expect(panel.panelWidth).toBeUndefined();
    const tree = panel.render(cx());
    expect(tree.calls.on_size_change).toBeUndefined();

    for (const id of ["plans", "costs", "models", "local"]) {
      const sec = byId(tree, `sec-${id}`);
      expect(sec.calls.border_b).toEqual([1]);
      expect(sec.calls.pr).toBeUndefined();
      const head = byId(sec, `sec-head-${id}`);
      expect(head.calls.pr[0]).toBeGreaterThan(head.calls.pl[0]);
      const bodyWrap = sec.kids[1];
      expect(bodyWrap.calls.pr[0]).toBeGreaterThan(bodyWrap.calls.pl[0]);
    }
    const tkRows = byId(tree, "ticket-rows");
    expect(tkRows.calls.border_b).toEqual([1]);
    expect(tkRows.calls.pr[0]).toBeGreaterThan(tkRows.calls.pl[0]);

    const c = cx();
    panel.addLocal({ id: "llama" }, c);
    expect(panel.notes.local).toEqual({
      kind: "err",
      text: "The server did not report a context window: enter one in the context field.",
    });
  });
});
