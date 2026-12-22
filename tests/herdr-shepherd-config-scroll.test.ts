// A long plan's ticket rows must sit inside the panel's scroll area: rendered above it, 17 of them push every
// section off the window and nothing scrolls. The gpui builders are replaced by elements that record their tree.
import { pathToFileURL } from "node:url";
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";

const { element } = vi.hoisted(() => {
  const element = (): any => {
    const node: any = { calls: {}, kids: [] };
    const proxy: any = new Proxy(node, {
      get(_target, key: string) {
        if (key === "calls" || key === "kids") return node[key];
        return (...args: any[]) => {
          if (key === "child") node.kids.push(args[0]);
          else if (key === "children") node.kids.push(...args[0]);
          else if (key === "when") {
            if (args[0]) args[1](proxy);
          } else node.calls[key] = args;
          return proxy;
        };
      },
    });
    return proxy;
  };
  return { element };
});

vi.mock("gpui-kit", () => ({ View: class {}, div: element, svg: element, image: element }));
vi.mock("gpui-base", () => ({
  v_flex: element,
  h_flex: element,
  InputState: { new: element },
  Input: { new: element },
  NumberInput: { new: element },
  Select: { new: element },
  Popup: { new: element },
  Scrollbar: { vertical: element },
  ScrollHandle: { new: () => ({ scroll_to_item: vi.fn() }) },
}));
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

const find = (node: any, match: (n: any) => boolean): any => {
  if (!node?.kids) return undefined;
  if (match(node)) return node;
  for (const kid of node.kids) {
    const hit = find(kid, match);
    if (hit) return hit;
  }
  return undefined;
};
const byId = (node: any, id: string) => find(node, (n) => n.calls.id?.[0] === id);

function panelWith(tickets: number): any {
  const panel = new Panel();
  panel.init(null, { focus_handle: () => ({}) });
  panel.collapsed = { plans: true, costs: true, models: true, local: true };
  panel.root = "/repo";
  panel.data = {
    costs: { today: { spendUsd: 0, unknown: 0, status: "ok" }, plan: null },
    plans: [],
    errors: [],
    warnings: [],
    activeTickets: Array.from({ length: tickets }, (_, i) => ({ id: String(i + 1), title: `T${i + 1}`, difficulty: "low", status: "pending" })),
  };
  return panel;
}

describe("panel ticket list scrolling", () => {
  it("keeps the toggle pinned and puts the open rows inside the scroll area", () => {
    const panel = panelWith(17);
    const cx = { notify: vi.fn() };
    const isScroll = (n: any) => !!n.calls.overflow_y_scrollbar;

    const closed = panel.render(cx);
    expect(byId(closed, "ticket-bar-toggle")).toBeTruthy();
    expect(byId(closed, "ticket-rows")).toBeUndefined();

    byId(closed, "ticket-bar-toggle").calls.on_click[0](null, cx);
    expect(panel.bodyScroll.scroll_to_item).toHaveBeenCalledWith(0);

    const open = panel.render(cx);
    const scroll = find(open, isScroll);
    expect(scroll.calls.track_scroll[0]).toBe(panel.bodyScroll);
    expect(byId(scroll, "ticket-rows").kids).toHaveLength(17);
    expect(byId(scroll, "ticket-bar-toggle")).toBeUndefined();
    expect(open.kids.some((k: any) => !isScroll(k) && byId(k, "ticket-rows"))).toBe(false);
  });
});
