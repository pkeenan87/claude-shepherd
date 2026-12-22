// The gpui builders replaced by elements that record their tree, for the panel's main.js tests. vi.mock factories are
// hoisted above imports: load this inside the factory with `await import("./panel-elements.js")`.

/** An element of the recorded tree: `calls` holds each method's last arguments, `counts` how often it was called. */
export const element = (kind = "element"): any => {
  const node: any = { kind, calls: {}, counts: {}, kids: [] };
  const proxy: any = new Proxy(node, {
    get(_target, key: string) {
      // Not a thenable: an element returned from an async function must come back as itself.
      if (key === "then") return undefined;
      if (key in node) return node[key];
      return (...args: any[]) => {
        if (key === "child") node.kids.push(args[0]);
        else if (key === "children") node.kids.push(...args[0]);
        else if (key === "when") {
          if (args[0]) args[1](proxy);
        } else {
          node.calls[key] = args;
          node.counts[key] = (node.counts[key] ?? 0) + 1;
        }
        return proxy;
      };
    },
  });
  return proxy;
};

/** `Button.new(id)`: an element of kind "Button" that already has its id. */
export const buttonElement = (id: string): any => element("Button").id(id);

export const findAll = (node: any, match: (n: any) => boolean): any[] => {
  if (!node?.kids) return [];
  return [...(match(node) ? [node] : []), ...node.kids.flatMap((kid: any) => findAll(kid, match))];
};
export const find = (node: any, match: (n: any) => boolean): any => findAll(node, match)[0];
export const byId = (node: any, id: string) => find(node, (n) => n.calls.id?.[0] === id);
