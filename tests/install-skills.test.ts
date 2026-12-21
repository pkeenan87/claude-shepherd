import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { installSkills, prefixSkillFrontmatter, SHIM_MARKER } from "../src/cli/install-skills.js";
import { main } from "../src/cli/shepherd.js";

const repo = path.resolve(__dirname, "..");

describe("shepherd install-skills", () => {
  let home: string;
  let shepherd: string;
  beforeEach(() => {
    home = mkdtempSync(path.join(tmpdir(), "shepherd-skills-home-"));
    shepherd = path.join(home, ".claude", "shepherd");
  });

  it("rewrites YAML frontmatter name with shepherd- prefix", () => {
    const raw = "---\nname: plan\ndescription: Plan work\n---\n\nBody\n";
    expect(prefixSkillFrontmatter(raw, "plan")).toBe("---\nname: shepherd-plan\ndescription: Plan work\n---\n\nBody\n");
    expect(prefixSkillFrontmatter("---\ndescription: No name\n---\n", "review")).toBe("---\nname: shepherd-review\ndescription: No name\n---\n");
  });

  it("installs all skills into ~/.agents/skills/shepherd-* and installs a working global CLI shim", () => {
    const binDir = path.join(home, ".local", "bin");
    const res = installSkills([], { root: repo, home, shepherdHome: shepherd, env: { PATH: `${binDir}:/usr/bin:/bin` } });
    expect(res.ok).toBe(true);
    const data = res.data as { skillsDir: string; skills: string[]; bin: string; pathWarning: boolean };
    expect(data.skillsDir).toBe(path.join(home, ".agents", "skills"));
    expect(data.skills).toEqual([
      "shepherd-advise",
      "shepherd-build",
      "shepherd-cleanup",
      "shepherd-cost",
      "shepherd-plan",
      "shepherd-plans",
      "shepherd-review",
      "shepherd-ship",
      "shepherd-status",
    ]);
    expect(data.bin).toBe(path.join(binDir, "shepherd"));
    expect(data.pathWarning).toBe(false);

    for (const skill of data.skills) {
      const file = path.join(data.skillsDir, skill, "SKILL.md");
      expect(existsSync(file)).toBe(true);
      const body = readFileSync(file, "utf8");
      expect(body).toMatch(new RegExp(`^---\\nname: ${skill}\\n`));
      // Skills stay tool-agnostic (no Claude-only AskUserQuestion or /shepherd: instructions in body).
      const afterFrontmatter = body.replace(/^---[\s\S]*?---/, "");
      expect(afterFrontmatter).not.toContain("AskUserQuestion");
      expect(afterFrontmatter).not.toContain("/shepherd:");
    }

    // Bundles copied into <shepherdHome>/cli/dist/ and shim executes cleanly.
    expect(existsSync(path.join(shepherd, "cli", "dist", "shepherd.mjs"))).toBe(true);
    expect(existsSync(path.join(shepherd, "cli", "dist", "ticket-mode.mjs"))).toBe(true);
    expect(statSync(data.bin).mode & 0o111).toBeGreaterThan(0);
    const version = execFileSync(data.bin, ["version"], { encoding: "utf8", env: { HOME: home, PATH: "/usr/bin:/bin" } });
    expect(version.trim()).toMatch(/^\d+\.\d+\.\d+/);
  });

  it("warns when binDir is not on PATH and never clobbers a non-shepherd binary without --force", () => {
    const binDir = path.join(home, "custom-bin");
    mkdirSync(binDir, { recursive: true });
    const shim = path.join(binDir, "shepherd");
    writeFileSync(shim, "#!/bin/sh\necho custom\n");

    const kept = installSkills(["--bin-dir", binDir], { root: repo, home, shepherdHome: shepherd, env: { PATH: "/usr/bin" } });
    expect(kept.ok).toBe(true);
    expect(kept.text).toContain("Kept existing");
    expect(readFileSync(shim, "utf8")).toBe("#!/bin/sh\necho custom\n");

    const replaced = installSkills(["--bin-dir", binDir, "--force"], { root: repo, home, shepherdHome: shepherd, env: { PATH: "/usr/bin" } });
    expect(replaced.ok).toBe(true);
    expect(readFileSync(shim, "utf8")).toContain(SHIM_MARKER);
    expect((replaced.data as { pathWarning: boolean }).pathWarning).toBe(true);
    expect(replaced.text).toContain("is not on PATH");
  });

  it("supports --no-bin and --uninstall without touching unrelated skills or binaries", () => {
    const skillsDir = path.join(home, "skills");
    const binDir = path.join(home, "bin");
    mkdirSync(path.join(skillsDir, "my-custom-skill"), { recursive: true });
    writeFileSync(path.join(skillsDir, "my-custom-skill", "SKILL.md"), "---\nname: my-custom-skill\n---\n");

    const noBin = installSkills(["--dir", skillsDir, "--bin-dir", binDir, "--no-bin"], { root: repo, home, shepherdHome: shepherd, env: {} });
    expect(noBin.ok).toBe(true);
    expect(existsSync(path.join(binDir, "shepherd"))).toBe(false);
    expect(readdirSync(skillsDir)).toContain("shepherd-plan");

    // Full install then uninstall
    expect(installSkills(["--dir", skillsDir, "--bin-dir", binDir], { root: repo, home, shepherdHome: shepherd, env: { PATH: binDir } }).ok).toBe(true);
    const removed = installSkills(["--dir", skillsDir, "--bin-dir", binDir, "--uninstall"], { root: repo, home, shepherdHome: shepherd, env: {} });
    expect(removed.ok).toBe(true);
    expect(readdirSync(skillsDir)).toEqual(["my-custom-skill"]);
    expect(existsSync(path.join(binDir, "shepherd"))).toBe(false);
    expect(existsSync(path.join(shepherd, "cli"))).toBe(false);
  });

  it("works through shepherd main CLI with --json and --help", async () => {
    let out = "";
    let err = "";
    const helpCode = await main(["install-skills", "--help"], { out: (t) => (out += t), err: (t) => (err += t) });
    expect(helpCode).toBe(0);
    expect(out).toContain("shepherd install-skills");

    out = "";
    const code = await main(
      ["install-skills", "--no-bin", "--json"],
      { out: (t) => (out += t), err: (t) => (err += t) },
      { home, env: { HOME: home, SHEPHERD_HOME: shepherd } },
    );
    expect(code).toBe(0);
    const parsed = JSON.parse(out) as { ok: boolean; data: { skills: string[] } };
    expect(parsed.ok).toBe(true);
    expect(parsed.data.skills).toContain("shepherd-plan");
  });
});
