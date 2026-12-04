/**
 * Cursor's CLI has release channels. On the "grok" channel the `cursor-agent` command is the Grok CLI (`grok 2.0.9 (...)`),
 * which wants Grok's flags and trust answer and reports its own status; the classic one prints a date version.
 * `probeCursorFlavor` tells them apart by `--version`. Tests inject a fake instead of running a binary.
 */
import { execFileSync } from "node:child_process";
import type { CursorFlavor } from "../agents.js";

export type { CursorFlavor } from "../agents.js";

const cache = new Map<string, CursorFlavor>();

/** "grok" when `<command> --version` starts with "grok", else "cursor" (also when the command cannot run). Cached per command. */
export function probeCursorFlavor(command: string): CursorFlavor {
  const known = cache.get(command);
  if (known) return known;
  let flavor: CursorFlavor = "cursor";
  try {
    const out = execFileSync(command, ["--version"], { timeout: 5000, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    if (/^\s*grok\b/i.test(out)) flavor = "grok";
  } catch {
    /* not installed or no --version: treat as Cursor's */
  }
  cache.set(command, flavor);
  return flavor;
}

/** Forgets the cached probes (tests). */
export function resetCursorFlavorCache(): void {
  cache.clear();
}

/** The progress line posted when cursor-agent turns out to be the Grok CLI. */
export const GROK_FLAVOR_LINE = "cursor-agent is the Grok CLI (Cursor's grok channel): running it with Grok's flags";
