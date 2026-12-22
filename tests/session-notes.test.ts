import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseConfig } from "../src/config.js";
import { contextInfo, latestRepoNote, type SessionNote } from "../src/session-notes.js";
import { sessionFile, writeJson } from "../src/shepherd-home.js";

const CONFIG = parseConfig("budgets: { taskUsd: 20, dailyUsd: 75, idleWarnMinutes: 60, idleWarnTokens: 100000 }\n");
const NOW = new Date("2026-10-14T12:30:00.000Z");
const T1 = "2026-10-14T12:00:00.000Z";
const T2 = "2026-10-14T12:15:00.000Z";
const T3 = "2026-10-14T12:25:00.000Z";

function tempShepherd(): string {
  return mkdtempSync(path.join(tmpdir(), "shepherd-notes-"));
}

function writeNote(shepherd: string, id: string, note: Partial<SessionNote>, kind: "" | ".pending" | ".compact" = ""): void {
  writeJson(sessionFile(shepherd, id, kind), note);
}

describe("session-notes", () => {
  it("returns undefined with no sessions directory or no matching repo note", () => {
    const shepherd = tempShepherd();
    expect(latestRepoNote(shepherd, { commonRoot: "/work/repo-a", root: "/work/repo-a" })).toBeUndefined();
    expect(contextInfo(undefined, CONFIG, NOW)).toBeUndefined();

    writeNote(shepherd, "other", {
      lastTurnEnd: T2,
      contextTokens: 90_000,
      model: "claude-opus-5-5",
      transcriptPath: "/home/u/.claude/projects/-work-repo-b/other.jsonl",
      sessionId: "other",
      repo: "/work/repo-b",
    });
    expect(latestRepoNote(shepherd, { commonRoot: "/work/repo-a", root: "/work/repo-a" })).toBeUndefined();
  });

  it("ignores a newer session in another repo", () => {
    const shepherd = tempShepherd();
    writeNote(shepherd, "ours", {
      lastTurnEnd: T1,
      contextTokens: 120_000,
      model: "claude-opus-5-5",
      transcriptPath: "/home/u/.claude/projects/-work-repo-a/ours.jsonl",
      sessionId: "ours",
      repo: "/work/repo-a",
    });
    writeNote(shepherd, "other-newer", {
      lastTurnEnd: T3,
      contextTokens: 300_000,
      model: "claude-sonnet-5-5",
      transcriptPath: "/home/u/.claude/projects/-work-repo-b/other-newer.jsonl",
      sessionId: "other-newer",
      repo: "/work/repo-b",
    });
    const note = latestRepoNote(shepherd, { commonRoot: "/work/repo-a", root: "/work/repo-a" });
    expect(note?.sessionId).toBe("ours");
    expect(contextInfo(note, CONFIG, NOW)).toEqual({
      contextTokens: 120_000,
      warm: true,
      idleMinutes: 30,
      model: "claude-opus-5-5",
    });
  });

  it("shares a note with a linked worktree when note.repo equals commonRoot", () => {
    const shepherd = tempShepherd();
    writeNote(shepherd, "main-sess", {
      lastTurnEnd: T2,
      contextTokens: 85_000,
      model: "claude-opus-5-5",
      transcriptPath: "/home/u/.claude/projects/-work-repo-a/main-sess.jsonl",
      sessionId: "main-sess",
      repo: "/work/repo-a",
    });
    const note = latestRepoNote(shepherd, { commonRoot: "/work/repo-a", root: "/work/wts/repo-a-feat" });
    expect(note?.sessionId).toBe("main-sess");
    expect(contextInfo(note, CONFIG, NOW)).toMatchObject({ contextTokens: 85_000, warm: true, idleMinutes: 15 });
  });

  it("matches notes without repo by transcript folder slug only", () => {
    const shepherd = tempShepherd();
    const root = "/work/my_repo.v2";
    // Every character outside A-Z a-z 0-9 becomes '-'
    const slug = "-work-my-repo-v2";
    writeNote(shepherd, "legacy-match", {
      lastTurnEnd: T1,
      contextTokens: 64_000,
      transcriptPath: `/home/u/.claude/projects/${slug}/legacy-match.jsonl`,
      sessionId: "legacy-match",
    });
    // Newer legacy note in a subfolder must not match
    writeNote(shepherd, "legacy-sub", {
      lastTurnEnd: T2,
      contextTokens: 99_000,
      transcriptPath: `/home/u/.claude/projects/${slug}-sub/legacy-sub.jsonl`,
      sessionId: "legacy-sub",
    });
    // Newer note with explicit different repo must not match even if transcript folder shares the slug
    writeNote(shepherd, "explicit-other", {
      lastTurnEnd: T3,
      contextTokens: 200_000,
      transcriptPath: `/home/u/.claude/projects/${slug}/explicit-other.jsonl`,
      sessionId: "explicit-other",
      repo: "/work/different-repo",
    });

    const note = latestRepoNote(shepherd, { commonRoot: root, root });
    expect(note?.sessionId).toBe("legacy-match");
    expect(contextInfo(note, CONFIG, NOW)).toEqual({ contextTokens: 64_000, warm: true, idleMinutes: 30 });

    // Also matches when root is a worktree whose own transcript folder is the slug
    const wtRoot = "/work/wts/feat_1";
    writeNote(shepherd, "legacy-wt", {
      lastTurnEnd: T2,
      contextTokens: 42_000,
      transcriptPath: "/home/u/.claude/projects/-work-wts-feat-1/legacy-wt.jsonl",
      sessionId: "legacy-wt",
    });
    expect(latestRepoNote(shepherd, { commonRoot: root, root: wtRoot })?.sessionId).toBe("legacy-wt");
  });

  it("picks the newest matching note first so a compacted session (contextTokens 0) never falls back to an older session", () => {
    const shepherd = tempShepherd();
    writeNote(shepherd, "older", {
      lastTurnEnd: T1,
      contextTokens: 250_000,
      model: "claude-opus-5-5",
      transcriptPath: "/home/u/.claude/projects/-work-repo-a/older.jsonl",
      sessionId: "older",
      repo: "/work/repo-a",
    });
    writeNote(shepherd, "compacted", {
      lastTurnEnd: T3,
      contextTokens: 0,
      model: "claude-opus-5-5",
      transcriptPath: "/home/u/.claude/projects/-work-repo-a/compacted.jsonl",
      sessionId: "compacted",
      repo: "/work/repo-a",
    });

    const note = latestRepoNote(shepherd, { commonRoot: "/work/repo-a", root: "/work/repo-a" });
    expect(note?.sessionId).toBe("compacted");
    expect(note?.contextTokens).toBe(0);
    expect(contextInfo(note, CONFIG, NOW)).toBeUndefined();
  });

  it("skips .pending.json and .compact.json files and drops notes older than 24 hours", () => {
    const shepherd = tempShepherd();
    writeNote(shepherd, "real", {
      lastTurnEnd: T1,
      contextTokens: 50_000,
      transcriptPath: "/home/u/.claude/projects/-work-repo-a/real.jsonl",
      sessionId: "real",
      repo: "/work/repo-a",
    });
    writeNote(shepherd, "real", {
      lastTurnEnd: T3,
      contextTokens: 999_000,
      transcriptPath: "/home/u/.claude/projects/-work-repo-a/real.jsonl",
      sessionId: "real",
      repo: "/work/repo-a",
    }, ".pending");
    writeNote(shepherd, "real", {
      lastTurnEnd: T3,
      contextTokens: 888_000,
      transcriptPath: "/home/u/.claude/projects/-work-repo-a/real.jsonl",
      sessionId: "real",
      repo: "/work/repo-a",
    }, ".compact");

    const note = latestRepoNote(shepherd, { commonRoot: "/work/repo-a", root: "/work/repo-a" });
    expect(note?.contextTokens).toBe(50_000);
    // Warm within 60m, cold past 60m, absent past 24h
    expect(contextInfo(note, CONFIG, new Date("2026-10-14T13:30:00.000Z"))).toMatchObject({ warm: false, idleMinutes: 90 });
    expect(contextInfo(note, CONFIG, new Date("2026-10-15T12:01:00.000Z"))).toBeUndefined();
  });
});
