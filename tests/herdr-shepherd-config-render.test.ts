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
    Scrollbar: { vertical: make },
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
  terminals: () => [],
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
beforeAll(async () => {
  Panel = (await import(pathToFileURL(path.join(__dirname, "..", "herdr", "shepherd-config", "main.js")).href)).default;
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
