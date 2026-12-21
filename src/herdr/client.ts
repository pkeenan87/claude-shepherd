/**
 * The herdr client: a small injected interface over the `hc` command, like `ChildSdk`. The real one spawns with
 * `execFile` and argv arrays (never a shell); tests use a fake exec. Every failure is a `HerdrError` carrying the
 * command (text sent to a terminal is never put in it, since it may hold prompts) and redacted stderr; nothing here
 * throws anything else, and hc's JSON is parsed defensively.
 */
import { execFile } from "node:child_process";
import { redact } from "../redact.js";
import { assertCommandSafe } from "../sandbox.js";

export class HerdrError extends Error {
  constructor(
    message: string,
    readonly command: string,
    readonly stderr = "",
    /** hc's error kind (for example `status_mismatch` when the terminal was blocked and nothing was typed), when it gave one. */
    readonly kind?: string,
  ) {
    super(message);
    this.name = "HerdrError";
  }
}

export interface ExecResult {
  stdout: string;
  stderr: string;
  /** Exit code; null when the process could not start or was killed. */
  code: number | null;
  /** Set when the process could not be started at all (ENOENT). */
  spawnError?: string;
}

export type HerdrExec = (file: string, args: string[], options: { timeoutMs?: number; env?: Record<string, string> }) => Promise<ExecResult>;

export function execFileExec(): HerdrExec {
  return (file, args, options) =>
    new Promise((resolve) => {
      execFile(file, args, { timeout: options.timeoutMs, maxBuffer: 16 * 1024 * 1024, encoding: "utf8", env: options.env }, (error, stdout, stderr) => {
        if (!error) return resolve({ stdout, stderr, code: 0 });
        const e = error as NodeJS.ErrnoException & { code?: number | string; signal?: string | null; killed?: boolean };
        const out = { stdout: stdout ?? "", stderr: stderr ?? "" };
        if (typeof e.code === "number") return resolve({ ...out, code: e.code });
        // Died by signal or timeout. Node's message is "Command failed: <full argv>", which may hold a pasted prompt, so it is never kept.
        if (e.signal != null || e.killed) return resolve({ ...out, code: null });
        resolve({ ...out, code: null, spawnError: typeof e.code === "string" ? e.code : "spawn failed" });
      });
    });
}

export type Labels = Record<string, string>;

/** `space` is the terminal's `herdr.space` label, when it has one; only visible tabs (`build.visibleTabs`) need it. */
export type SelfResult = { terminal: string; space?: string } | { problem: string };

export interface RunOptions {
  argv: string[];
  cwd?: string;
  name?: string;
  labels?: Labels;
}

export type WaitStatus = "working" | "idle" | "done" | "blocked" | "error" | "ended" | "timeout" | string;
export interface WaitResult {
  /** The last status seen: "working" when a `send` checked in before its turn ended, "ended" when the terminal exited, or "timeout" when the deadline passed. */
  status: WaitStatus;
  exitCode: number | null;
  turn?: number;
  /** True when the overall deadline passed while the terminal was still working. */
  timedOut: boolean;
}

export interface HerdrClient {
  /** Live notice for callers that buffer normal progress until the command finishes. */
  onBlocked?(message: string): void;
  self(): Promise<SelfResult>;
  run(options: RunOptions): Promise<string>;
  /**
   * Pastes `text`, presses Enter and waits for the turn THIS send started (`hc send --wait`), for at most `timeoutMs`; one
   * hc call blocks for at most its wait slice. It does not check the status first (hc refuses a blocked terminal and queues
   * text for a working one), so callers look before sending. The result is "working" when the call checked in before the
   * turn ended: look again with `waitIdle`. The text goes without `HC_TERMINAL_ID` and `HC_SCOPE`, so hc adds no `<hc from=…>` tag.
   */
  send(terminal: string, text: string, options: { timeoutMs: number }): Promise<WaitResult>;
  /** Waits until the terminal is no longer working, or the deadline passes. Any other status returns at once (`done` and `idle` alike). */
  waitIdle(terminal: string, options: { timeoutMs: number }): Promise<WaitResult>;
  /** The terminal's screen as text, with `lines` of history above it (`hc read --json --lines`). */
  read(terminal: string, lines?: number): Promise<string>;
  kill(terminal: string): Promise<void>;
  /** Whether the program in the terminal has ever reported a status (`hc get --json`, `reported`); undefined when hc cannot say. */
  reported(terminal: string): Promise<boolean | undefined>;
  /** Presses keys in the terminal (`hc keys <t> <keys...>`: enter, y, down …). */
  keys(terminal: string, keys: string[]): Promise<void>;
}

export interface ClientOptions {
  /** The hc binary, later `isolation.herdrCommand`. */
  command?: string;
  exec?: HerdrExec;
  env?: Record<string, string | undefined>;
  now?: () => number;
  /** Seconds a single `hc wait` may block (hc's default is 180). */
  waitSliceSeconds?: number;
  /** Where shepherd runs, to find its own Codex session (`ownTerminal`). Default: `process.cwd()`. */
  cwd?: string;
}

const LABEL_KEY = /^[A-Za-z0-9_.-]+$/;

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}

/** hc's wait JSON (also what `send --wait` prints) as a result, or undefined when it names no status and no exit. */
function waitResult(parsed: Record<string, unknown> | undefined): WaitResult | undefined {
  if (!parsed) return undefined;
  const exitCode = typeof parsed.exit_code === "number" ? parsed.exit_code : null;
  const turn = typeof parsed.turn === "number" ? parsed.turn : undefined;
  if (exitCode !== null || parsed.signal != null) return { status: "ended", exitCode, turn, timedOut: false };
  return typeof parsed.status === "string" ? { status: parsed.status, exitCode: null, turn, timedOut: false } : undefined;
}

export function createHerdrClient(options: ClientOptions = {}): HerdrClient {
  const command = options.command?.trim() || "hc";
  const exec = options.exec ?? execFileExec();
  const env = options.env ?? process.env;
  const now = options.now ?? Date.now;
  const slice = Math.max(1, Math.floor(options.waitSliceSeconds ?? 180));

  /** Runs hc; `display` is what an error may say about the call (never the text sent). */
  async function call(args: string[], display: string, timeoutMs?: number, checked: string[] = args, childEnv?: Record<string, string>): Promise<unknown> {
    const shown = `${command} ${display}`;
    try {
      // Pasted text and child argv are data for the terminal, not commands of ours: only the structural args are checked.
      assertCommandSafe(command, checked);
    } catch (error) {
      throw new HerdrError(`${command} was refused by the command rules`, shown);
    }
    const result = await exec(command, args, { timeoutMs, env: childEnv });
    if (result.spawnError) {
      throw new HerdrError(result.spawnError === "ENOENT" ? `${command} is not installed or not on PATH` : `could not run ${command}: ${redact(result.spawnError)}`, shown);
    }
    const parsed = parse(result.stdout);
    if (result.code !== 0) {
      // hc prints its error JSON ({"error":{"kind","message"}}) on stdout or stderr, depending on the command.
      const err = asRecord(asRecord(parsed)?.error) ?? asRecord(asRecord(parse(result.stderr))?.error);
      const reason = typeof err?.message === "string" ? err.message : result.code === null ? "killed or timed out" : `exit ${result.code}`;
      throw new HerdrError(`${shown} failed: ${redact(reason)}`, shown, redact(result.stderr.trim()), typeof err?.kind === "string" ? err.kind : undefined);
    }
    return parsed;
  }

  function parse(text: string): unknown {
    const trimmed = text.trim();
    if (!trimmed) return undefined;
    try {
      return JSON.parse(trimmed);
    } catch {
      return undefined;
    }
  }

  function terminalArg(terminal: string, what: string): string {
    if (!terminal || terminal.startsWith("-")) throw new HerdrError(`${what}: bad terminal address`, `${command} ${what}`);
    return terminal;
  }

  /** The environment for sends: hc tags text with `<hc from=…>` when it finds the caller's terminal, so that is removed. */
  function untaggedEnv(): Record<string, string> {
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(env)) if (v !== undefined && k !== "HC_TERMINAL_ID" && k !== "HC_SCOPE") clean[k] = v;
    return clean;
  }

  /** Seconds for one hc call that blocks: at most the wait slice, at least 1. */
  const sliceFor = (remainingMs: number) => Math.max(1, Math.min(slice, Math.ceil(remainingMs / 1000)));

  /**
   * The terminal shepherd was started from. That is `HC_TERMINAL_ID`, except under Codex: when its TUI uses a shared
   * app-server, commands run in the SERVER's environment, so the variable names whichever terminal started the server, or is
   * missing, and sub-agents would hang under the wrong terminal. Seen live 2026-12-21 (codex 0.177.1) with `codex --remote`;
   * the background daemon is the same server, not tried live. The variable is overruled only when it cannot be this session:
   * missing, a terminal with no Codex status, or a Codex that is neither working nor in this folder. Then the one working
   * Codex terminal of this folder is used; with none or several, the variable stands.
   */
  let own: Promise<string | undefined> | undefined;
  function ownTerminal(): Promise<string | undefined> {
    return (own ??= findOwnTerminal());
  }
  async function findOwnTerminal(): Promise<string | undefined> {
    const named = env.HC_TERMINAL_ID?.trim() || undefined;
    if (!env.CODEX_THREAD_ID) return named;
    try {
      const listed = await call(["ls", "--json"], "ls --json");
      const here = options.cwd ?? process.cwd();
      const inside = (dir: unknown) => typeof dir === "string" && (here === dir || here.startsWith(`${dir.replace(/\/$/, "")}/`));
      const rows = asRecord(listed)?.terminals;
      const sessions = (Array.isArray(rows) ? rows : []).map(asRecord).filter((t) => t?.agent === "codex" && typeof t.status === "string");
      if (sessions.some((t) => t!.address === named && (t!.status === "working" || inside(t!.cwd)))) return named;
      const mine = sessions.filter((t) => t!.status === "working" && inside(t!.cwd) && typeof t!.address === "string");
      return mine.length === 1 ? (mine[0]!.address as string) : named;
    } catch {
      return named;
    }
  }

  return {
    async self() {
      const terminal = await ownTerminal();
      if (!terminal) return { problem: "HC_TERMINAL_ID is not set; shepherd is not running inside a herdr terminal" };
      try {
        const info = asRecord(await call(["get", terminal, "--json"], `get ${terminal} --json`));
        if (typeof info?.address !== "string") return { problem: `${command} get ${terminal} returned no terminal` };
        const space = asRecord(info.labels)?.["herdr.space"];
        return typeof space === "string" && space ? { terminal, space } : { terminal };
      } catch (error) {
        return { problem: (error as Error).message };
      }
    },

    async run(opts) {
      if (!opts.argv.length) throw new HerdrError("run: empty argv", `${command} run`);
      try {
        assertCommandSafe(opts.argv[0]!, opts.argv.slice(1));
      } catch {
        throw new HerdrError("run: child command was refused by the command rules", `${command} run`);
      }
      // No notes about the child go into the parent's chat (--no-notify).
      const args = ["run", "--bg", "--json", "--no-notify"];
      // hc takes the parent from HC_TERMINAL_ID; name it only when that variable is wrong (see ownTerminal).
      const parent = await ownTerminal();
      if (parent && parent !== env.HC_TERMINAL_ID?.trim()) args.push("--parent", parent);
      if (opts.name) args.push("--name", opts.name);
      if (opts.cwd) args.push("--cwd", opts.cwd);
      for (const [k, v] of Object.entries(opts.labels ?? {})) {
        if (!LABEL_KEY.test(k) || v.includes("\n")) throw new HerdrError(`run: bad label "${k}"`, `${command} run`);
        args.push("--label", `${k}=${v}`);
      }
      const structural = [...args];
      args.push("--", ...opts.argv);
      const parsed = asRecord(await call(args, `run --bg${opts.name ? ` --name ${opts.name}` : ""} (argv omitted)`, undefined, structural));
      const address = typeof parsed?.address === "string" ? parsed.address : undefined;
      if (!address) throw new HerdrError("run: hc printed no terminal address", `${command} run`);
      return address;
    },

    async send(terminal, text, { timeoutMs }) {
      const seconds = sliceFor(timeoutMs);
      const args = ["send", "--json", "--wait", "--timeout", String(seconds), terminalArg(terminal, "send")];
      const parsed = asRecord(await call([...args, "--", text], `send ${terminal} (text omitted)`, seconds * 1000 + 15_000, args, untaggedEnv()));
      // Verified live (hc, 2026-11-08): `send --wait --json` prints {started, status, turn, wait: {...}}. The top-level
      // status is the terminal's state BEFORE the send; the turn's outcome is the nested `wait` object. Reading the top
      // level would report a still-working turn as idle. A `wait` without a status (a check-in timeout) means the caller
      // keeps waiting with waitIdle.
      const waited = asRecord(parsed?.wait);
      if (!waited) throw new HerdrError("send: hc printed no wait result", `${command} send ${terminal}`);
      return waitResult(waited) ?? { status: "working", exitCode: null, timedOut: false };
    },

    async waitIdle(terminal, { timeoutMs }) {
      terminalArg(terminal, "wait");
      const deadline = now() + timeoutMs;
      for (;;) {
        const remaining = deadline - now();
        if (remaining <= 0) return { status: "timeout", exitCode: null, timedOut: true };
        const seconds = sliceFor(remaining);
        const before = now();
        const parsed = asRecord(await call(["wait", terminal, "--json", "--timeout", String(seconds)], `wait ${terminal}`, seconds * 1000 + 15_000));
        if (!parsed) throw new HerdrError("wait: hc printed no JSON", `${command} wait ${terminal}`);
        const result = waitResult(parsed);
        // A timeout or a message to the caller returns while it is still working: keep waiting.
        if (result && result.status !== "working") return result;
        if (!options.now && now() - before < 50) await new Promise((resolve) => setTimeout(resolve, 100));
      }
    },

    async read(terminal, lines = 0) {
      const parsed = asRecord(await call(["read", terminalArg(terminal, "read"), "--json", "--lines", String(Math.max(0, Math.floor(lines)))], `read ${terminal}`));
      return typeof parsed?.text === "string" ? parsed.text : "";
    },

    async kill(terminal) {
      await call(["kill", terminalArg(terminal, "kill"), "--json"], `kill ${terminal}`);
    },

    async reported(terminal) {
      try {
        const parsed = asRecord(await call(["get", terminalArg(terminal, "get"), "--json"], `get ${terminal} --json`));
        return typeof parsed?.reported === "boolean" ? parsed.reported : undefined;
      } catch {
        return undefined;
      }
    },

    async keys(terminal, keys) {
      if (!keys.length || keys.some((key) => !/^[a-z0-9+-]{1,16}$/.test(key))) throw new HerdrError("keys: bad key name", `${command} keys`);
      await call(["keys", terminalArg(terminal, "keys"), ...keys], `keys ${terminal}`);
    },
  };
}
