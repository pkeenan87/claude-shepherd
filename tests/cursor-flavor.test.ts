import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { agentLaunch, cursorAgentCommand, grokModel, TRUST_PROMPTS } from "../src/agents.js";
import { probeCursorFlavor, resetCursorFlavorCache } from "../src/runner/cursor-flavor.js";

const cursor = (model?: string) => ({ kind: "agent" as const, name: "cursor-agent", ...(model ? { model } : {}) });

describe("agentLaunch", () => {
  it("leaves every other agent as agentCommand and TRUST_PROMPTS, whatever the flavour", () => {
    expect(agentLaunch({ kind: "agent", name: "grok", model: "g" }, {}, "grok")).toEqual({ argv: ["grok", "--permission-mode", "auto", "-m", "g"], trust: TRUST_PROMPTS.grok, cursorStatusHook: false });
    expect(agentLaunch({ kind: "agent", name: "claude" })).toEqual({ argv: ["claude", "--permission-mode", "auto"], cursorStatusHook: false });
  });

  it("is today's behaviour for cursor-agent by default and as the cursor flavour", () => {
    for (const launch of [agentLaunch(cursor("auto-smart[optimize_for=cost]")), agentLaunch(cursor("auto-smart[optimize_for=cost]"), {}, "cursor")]) {
      expect(launch).toEqual({ argv: ["cursor-agent", "--auto-review", "--trust", "--model", "auto-smart[optimize_for=cost]"], cursorStatusHook: true });
    }
  });

  it("gives the grok flavour Grok's flags and trust prompt, no Cursor hook, and maps auto-smart to auto", () => {
    expect(agentLaunch(cursor("composer-2.5"), {}, "grok")).toEqual({ argv: ["cursor-agent", "--permission-mode", "auto", "--model", "composer-2.5"], trust: TRUST_PROMPTS.grok, cursorStatusHook: false, flavor: "grok" });
    expect(agentLaunch(cursor("auto-smart"), {}, "grok").argv.slice(-2)).toEqual(["--model", "auto"]);
    expect(agentLaunch(cursor("auto-smart[optimize_for=balanced]"), {}, "grok").argv.slice(-2)).toEqual(["--model", "auto"]);
    expect(agentLaunch(cursor(), {}, "grok").argv).toEqual(["cursor-agent", "--permission-mode", "auto"]);
    expect(grokModel("auto-smarter")).toBe("auto-smarter");
    expect(grokModel("default")).toBe("default");
  });

  it("keeps a user's run override for cursor-agent and only maps the model", () => {
    const config = { agents: { "cursor-agent": { run: ["/opt/ca", "--mine"] } } };
    expect(agentLaunch(cursor("auto-smart[optimize_for=cost]"), config, "grok")).toMatchObject({ argv: ["/opt/ca", "--mine", "--model", "auto"], trust: TRUST_PROMPTS.grok, cursorStatusHook: false });
    expect(cursorAgentCommand(config)).toBe("/opt/ca");
    expect(cursorAgentCommand({})).toBe("cursor-agent");
  });
});

describe("probeCursorFlavor", () => {
  beforeEach(() => resetCursorFlavorCache());
  const script = (body: string) => {
    const file = path.join(mkdtempSync(path.join(tmpdir(), "flavor-")), "cursor-agent");
    writeFileSync(file, `#!/bin/sh\n${body}\n`);
    chmodSync(file, 0o755);
    return file;
  };

  it("reads grok from the version line, Cursor's date version as cursor, and a missing command as cursor", () => {
    expect(probeCursorFlavor(script("echo 'grok 2.0.9 (a43f92cc35ed, public 1.0.100) [unified]'"))).toBe("grok");
    expect(probeCursorFlavor(script("echo '2026.12.02-8b70b6c'"))).toBe("cursor");
    expect(probeCursorFlavor(script("exit 3"))).toBe("cursor");
    expect(probeCursorFlavor("/nonexistent/cursor-agent")).toBe("cursor");
  });

  it("caches per command", () => {
    const file = script("echo 'grok 2.0.9'");
    expect(probeCursorFlavor(file)).toBe("grok");
    writeFileSync(file, "#!/bin/sh\necho 2026.12.02\n");
    expect(probeCursorFlavor(file)).toBe("grok");
  });
});
