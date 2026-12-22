// The structure of the panel's controls: each one is a gpui-base Button (tab stop, Enter and Space as a click) with a
// label and a focus style. Focus itself can only be seen in a real window.
import { pathToFileURL } from "node:url";
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { byId, findAll } from "./panel-elements.js";

vi.mock("gpui-kit", async () => {
  const { element } = await import("./panel-elements.js");
  return { View: class {}, div: () => element(), svg: () => element(), image: () => element() };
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
  theme: () => ({}),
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

const theme = { accent: "#111111", raised: "#222222", hover: "#333333", foreground: "#ffffff" };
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

const buttons = (tree: any) => findAll(tree, (n) => n.kind === "Button");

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
    const label = (opts: object) => panel.button("b", "Text", theme, { onClick: vi.fn(), ...opts }).calls.accessibility_label[0];
    expect(label({})).toBe("Text");
    expect(label({ tooltip: "Tip" })).toBe("Tip");
    expect(label({ tooltip: "Tip", ariaLabel: "Name" })).toBe("Name");
    expect(panel.button("b", "Text", theme, { onClick: vi.fn(), tooltip: "Tip" }).calls.tooltip).toEqual(["Tip"]);
  });

  it("does not activate a disabled button", () => {
    const panel = makePanel();
    const onClick = vi.fn();
    const off = panel.button("b", "Text", theme, { disabled: true, onClick });
    expect(off.kind).toBe("Button");
    expect(off.calls.disabled).toEqual([true]);
    expect(off.calls.on_click).toBeUndefined();
    expect(panel.button("b", "Text", theme, { onClick }).calls.disabled).toEqual([false]);
  });

  it("leaves a dropdown trigger's activation to Select and only styles its focus", () => {
    const panel = makePanel();
    const items = [{ value: "a", label: "A" }];
    const render = () => panel.selectDropdown("idleAction", "a", items, "a", theme, { onSelect: vi.fn() });
    const tree = render();
    const trigger = byId(tree, "sel-trig-idleAction");
    expect(trigger.kind).toBe("element");
    expect(trigger.calls.focus).toBeTruthy();
    expect(trigger.calls.on_key_down).toBeUndefined();
    expect(trigger.calls.track_focus).toEqual([panel.focusHandles.idleAction.trigger]);
    expect(tree.calls.track_focus).toEqual([panel.focusHandles.idleAction.trigger]);

    tree.calls.on_open_change[0](true, cx());
    expect(panel.openSelect).toBe("idleAction");
    render().calls.on_open_change[0](false, cx());
    expect(panel.openSelect).toBeNull();
    byId(render(), "sel-trig-idleAction").calls.on_click[0](null, cx());
    expect(panel.openSelect).toBe("idleAction");
    byId(render(), "sel-trig-idleAction").calls.on_click[0](null, cx());
    expect(panel.openSelect).toBeNull();
  });
});
