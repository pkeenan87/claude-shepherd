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
    InputState: { new: make },
    Input: { new: make },
    NumberInput: { new: make },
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
    expect(byId(tree, "bill-medium").calls.tooltip).toEqual(["Billed as subscription ($0). Click for API token billing"]);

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

    const liveTree = panelWithTickets(tickets, { liveBuild: true, buildClaimRunning: false }).render(cx());
    const claimTree = panelWithTickets(tickets, { liveBuild: false, buildClaimRunning: true }).render(cx());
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
