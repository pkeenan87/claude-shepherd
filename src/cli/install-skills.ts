/**
 * `shepherd install-skills [--dir <skills dir>] [--bin-dir <dir>] [--no-bin] [--force] [--uninstall] [--json]`:
 * installs the repo's `skills/<name>/SKILL.md` files into `~/.agents/skills/shepherd-<name>/SKILL.md` (discovered
 * natively by Cursor / cursor-agent, Claude Code, Antigravity, and Codex) and installs a standalone `shepherd` CLI
 * wrapper in `~/.local/bin/shepherd` backed by `<shepherdHome>/cli/dist/` so any agent can run `shepherd` outside
 * Claude Code's plugin sandbox without pointing into a moving plugin cache.
 */
import { chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { CommandResult } from "../domain.js";
import { done, fail } from "../orchestrator/context.js";
import { shepherdHome } from "../shepherd-home.js";
import { atomicWrite } from "../storage/store.js";
import { pluginVersion } from "./herdr-install.js";

export const INSTALL_SKILLS_USAGE =
  "Usage: shepherd install-skills [--dir <skills dir>] [--bin-dir <dir>] [--no-bin] [--force] [--uninstall] [--json]";

export const SHIM_MARKER = "# Installed by shepherd install-skills";
export const SKILL_PREFIX = "shepherd-";

export interface InstallSkillsOptions {
  /** Package root holding `skills/` and `dist/`. Default: walked up from this module. */
  root?: string;
  /** User home directory (tests pass a temp dir). */
  home?: string;
  /** Shepherd home (`<shepherdHome>/cli/dist`). Default: `$SHEPHERD_HOME` or `~/.claude/shepherd`. */
  shepherdHome?: string;
  /** Environment used for `$PATH` check and `$SHEPHERD_HOME`. */
  env?: NodeJS.ProcessEnv;
  /** Absolute path to the Node binary written into the CLI shim. Default: `process.execPath`. */
  nodePath?: string;
}

function findRoot(): string {
  let dir = path.dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 4; i += 1) {
    if (existsSync(path.join(dir, "skills"))) return dir;
    dir = path.dirname(dir);
  }
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
}

function shellQuote(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

function expandHome(raw: string, home: string): string {
  if (raw === "~") return home;
  if (raw.startsWith("~/")) return path.join(home, raw.slice(2));
  return path.resolve(raw);
}

/** Rewrites YAML frontmatter `name: <name>` to `name: shepherd-<name>` so portable skills never collide with built-in slash commands. */
export function prefixSkillFrontmatter(content: string, skillName: string): string {
  const prefixed = skillName.startsWith(SKILL_PREFIX) ? skillName : `${SKILL_PREFIX}${skillName}`;
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(content);
  if (!match) return content;
  const front = match[1]!;
  const updated = /^name:\s*.*$/m.test(front)
    ? front.replace(/^name:\s*.*$/m, `name: ${prefixed}`)
    : `name: ${prefixed}\n${front}`;
  return content.slice(0, match.index) + `---\n${updated}\n---` + content.slice(match.index + match[0].length);
}

function listSourceSkills(root: string): string[] {
  const dir = path.join(root, "skills");
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(path.join(dir, entry.name, "SKILL.md")))
    .map((entry) => entry.name)
    .sort();
}

function parseFlags(args: string[]): {
  dir?: string;
  binDir?: string;
  noBin: boolean;
  force: boolean;
  uninstall: boolean;
  error?: string;
} {
  let dir: string | undefined;
  let binDir: string | undefined;
  let noBin = false;
  let force = false;
  let uninstall = false;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]!;
    if (arg === "--json") continue;
    if (arg === "--no-bin") {
      noBin = true;
      continue;
    }
    if (arg === "--force") {
      force = true;
      continue;
    }
    if (arg === "--uninstall") {
      uninstall = true;
      continue;
    }
    if (arg === "--dir" || arg === "--bin-dir") {
      const value = args[i + 1];
      if (!value || value.startsWith("--")) return { noBin, force, uninstall, error: `${arg} needs a directory path` };
      if (arg === "--dir") dir = value;
      else binDir = value;
      i += 1;
      continue;
    }
    return { noBin, force, uninstall, error: `unknown option "${arg}"` };
  }
  return { ...(dir ? { dir } : {}), ...(binDir ? { binDir } : {}), noBin, force, uninstall };
}

function isManagedShim(file: string): boolean {
  try {
    const stat = lstatSync(file);
    if (stat.isSymbolicLink() || !stat.isFile()) return false;
    return readFileSync(file, "utf8").includes(SHIM_MARKER);
  } catch {
    return false;
  }
}

function pathContains(envPath: string | undefined, dir: string): boolean {
  if (!envPath) return false;
  const resolved = path.resolve(dir);
  return envPath
    .split(path.delimiter)
    .filter(Boolean)
    .some((entry) => path.resolve(entry) === resolved);
}

export function installSkills(args: string[], options: InstallSkillsOptions = {}): CommandResult {
  const parsed = parseFlags(args);
  if (parsed.error) return fail("USAGE", `${parsed.error}\n${INSTALL_SKILLS_USAGE}`);

  const root = options.root ?? findRoot();
  const home = options.home ?? homedir();
  const env = options.env ?? process.env;
  const shepherd = options.shepherdHome ?? shepherdHome(env, home);
  const skillsDir = parsed.dir ? expandHome(parsed.dir, home) : path.join(home, ".agents", "skills");
  const binDir = parsed.binDir ? expandHome(parsed.binDir, home) : path.join(home, ".local", "bin");
  const shimPath = path.join(binDir, "shepherd");
  const cliRoot = path.join(shepherd, "cli");
  const sourceSkills = listSourceSkills(root);

  if (parsed.uninstall) {
    const removedSkills: string[] = [];
    for (const name of sourceSkills) {
      const targetDir = path.join(skillsDir, `${SKILL_PREFIX}${name}`);
      if (existsSync(targetDir)) {
        rmSync(targetDir, { recursive: true, force: true });
        removedSkills.push(`${SKILL_PREFIX}${name}`);
      }
    }
    let removedBin = false;
    if (!parsed.noBin) {
      if (isManagedShim(shimPath)) {
        rmSync(shimPath, { force: true });
        removedBin = true;
      }
      if (existsSync(cliRoot)) rmSync(cliRoot, { recursive: true, force: true });
    }
    const lines = [
      removedSkills.length > 0
        ? `Removed ${removedSkills.length} skill(s) from ${skillsDir}: ${removedSkills.join(", ")}`
        : `No shepherd skills found in ${skillsDir}.`,
      ...(removedBin ? [`Removed ${shimPath} and ${cliRoot}.`] : []),
    ];
    return done(lines.join("\n"), { skillsDir, removedSkills, removedBin });
  }

  if (sourceSkills.length === 0) {
    return fail("MISSING_FILES", `install-skills: no skills found under ${path.join(root, "skills")}`);
  }

  mkdirSync(skillsDir, { recursive: true });
  const installedSkills: string[] = [];
  for (const name of sourceSkills) {
    const src = path.join(root, "skills", name, "SKILL.md");
    const targetName = `${SKILL_PREFIX}${name}`;
    const dest = path.join(skillsDir, targetName, "SKILL.md");
    const content = prefixSkillFrontmatter(readFileSync(src, "utf8"), name);
    atomicWrite(dest, content);
    installedSkills.push(targetName);
  }

  const lines: string[] = [
    `Installed ${installedSkills.length} portable skill(s) in ${skillsDir}: ${installedSkills.join(", ")}`,
  ];
  let binInstalled: string | null = null;
  let binSkippedReason: string | undefined;

  if (!parsed.noBin) {
    const bundle = path.join(root, "dist", "shepherd.mjs");
    if (!existsSync(bundle)) {
      return fail("MISSING_FILES", `install-skills: ${bundle} is missing; run \`npm run bundle\` first.`);
    }
    const existingShim = (() => {
      try {
        lstatSync(shimPath);
        return true;
      } catch {
        return false;
      }
    })();
    if (existingShim && !isManagedShim(shimPath) && !parsed.force) {
      binSkippedReason = `${shimPath} already exists and was not installed by shepherd (pass --force to replace it)`;
      lines.push(`Kept existing ${shimPath}: ${binSkippedReason}`);
    } else {
      const cliDist = path.join(cliRoot, "dist");
      mkdirSync(cliDist, { recursive: true });
      const targetBundle = path.join(cliDist, "shepherd.mjs");
      copyFileSync(bundle, targetBundle);
      const ticketBundle = path.join(root, "dist", "ticket-mode.mjs");
      if (existsSync(ticketBundle)) copyFileSync(ticketBundle, path.join(cliDist, "ticket-mode.mjs"));
      const version = pluginVersion(root) ?? "unknown";
      atomicWrite(
        path.join(cliRoot, "package.json"),
        JSON.stringify({ name: "claude-shepherd", version, type: "module" }, null, 2) + "\n",
      );
      const nodeBin = options.nodePath || process.execPath || "node";
      const shim = `#!/bin/sh\n${SHIM_MARKER}; overwritten on update.\nexec ${shellQuote(nodeBin)} ${shellQuote(targetBundle)} "$@"\n`;
      mkdirSync(binDir, { recursive: true });
      if (existingShim) rmSync(shimPath, { force: true });
      atomicWrite(shimPath, shim);
      chmodSync(shimPath, 0o755);
      binInstalled = shimPath;
      lines.push(`Installed shepherd CLI shim in ${shimPath} (backed by ${targetBundle})`);
      if (!pathContains(env.PATH, binDir)) {
        lines.push(`Note: ${binDir} is not on PATH; add it so Cursor, Antigravity, Codex and terminals can run \`shepherd\`.`);
      }
    }
  }

  return done(lines.join("\n"), {
    skillsDir,
    skills: installedSkills,
    bin: binInstalled,
    ...(binSkippedReason ? { binSkipped: binSkippedReason } : {}),
    pathWarning: binInstalled !== null && !pathContains(env.PATH, binDir),
  });
}
