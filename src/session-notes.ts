/**
 * Per-session hook notes (`$SHEPHERD_HOME/sessions/<id>.json`) and how both `shepherd status` and
 * the herdr panel (`shepherd-config show`) turn the latest note of a repository into context info.
 */
import { readdirSync, realpathSync } from "node:fs";
import path from "node:path";
import type { WorkflowConfig } from "./config.js";
import { readJson } from "./shepherd-home.js";

export interface SessionNote {
  lastTurnEnd: string;
  contextTokens: number;
  model?: string;
  /** Recorded so a `shepherd cost` run mid-turn can tell this session's log from outside use. */
  transcriptPath: string;
  sessionId: string;
  /** Git common root of the repository this session belongs to (absent in notes from older plugin hooks). */
  repo?: string;
}

export interface SessionContext {
  contextTokens: number;
  warm: boolean;
  idleMinutes: number;
  model?: string;
}

export interface RepoScope {
  commonRoot: string;
  root: string;
}

/** Claude Code's project folder name for a working directory (every char outside A-Z a-z 0-9 becomes '-'). */
const repoSlug = (dir: string): string => dir.replace(/[^A-Za-z0-9]/g, "-");

function pathForms(dir: string): string[] {
  const forms = new Set([path.resolve(dir)]);
  try {
    forms.add(realpathSync(dir));
  } catch {
    /* a path that does not exist on disk has only its resolved form */
  }
  return [...forms];
}

function belongsToRepo(note: Partial<SessionNote>, commonRoots: Set<string>, slugs: Set<string>): boolean {
  if (typeof note.repo === "string" && note.repo.length > 0) {
    return pathForms(note.repo).some((form) => commonRoots.has(form));
  }
  if (typeof note.transcriptPath === "string" && note.transcriptPath.length > 0) {
    return slugs.has(path.basename(path.dirname(note.transcriptPath)));
  }
  return false;
}

/**
 * The newest session note in `$SHEPHERD_HOME/sessions/` belonging to this repository.
 * Picks by `lastTurnEnd` before inspecting `contextTokens`, so a compacted session (`contextTokens: 0`)
 * is returned instead of falling back to an older session.
 */
export function latestRepoNote(shepherd: string, scope: RepoScope): Partial<SessionNote> | undefined {
  const commonRoots = new Set(pathForms(scope.commonRoot));
  const slugs = new Set([...pathForms(scope.commonRoot), ...pathForms(scope.root)].map(repoSlug));
  let best: Partial<SessionNote> | undefined;
  let bestTime = -Infinity;
  try {
    for (const name of readdirSync(path.join(shepherd, "sessions"))) {
      if (!name.endsWith(".json") || name.endsWith(".pending.json") || name.endsWith(".compact.json")) continue;
      const candidate = readJson<Partial<SessionNote>>(path.join(shepherd, "sessions", name));
      if (!candidate || !belongsToRepo(candidate, commonRoots, slugs)) continue;
      const t = candidate.lastTurnEnd ? Date.parse(candidate.lastTurnEnd) : NaN;
      if (Number.isFinite(t) && t > bestTime) {
        bestTime = t;
        best = candidate;
      }
    }
  } catch {
    return undefined;
  }
  return best;
}

/** Turns a session note into context & prompt-cache warmth info, or undefined when empty/compacted/stale. */
export function contextInfo(note: Partial<SessionNote> | undefined, config: WorkflowConfig, now: Date): SessionContext | undefined {
  if (!note || typeof note.contextTokens !== "number" || note.contextTokens <= 0 || !note.lastTurnEnd) return undefined;
  const ended = Date.parse(note.lastTurnEnd);
  if (!Number.isFinite(ended)) return undefined;
  const idleMs = Math.max(0, now.getTime() - ended);
  if (idleMs > 24 * 60 * 60_000) return undefined;
  const thresholdMs = Math.max(1, config.budgets.idleWarnMinutes || 5) * 60_000;
  return {
    contextTokens: note.contextTokens,
    warm: idleMs < thresholdMs,
    idleMinutes: Math.round(idleMs / 60_000),
    ...(note.model ? { model: note.model } : {}),
  };
}
