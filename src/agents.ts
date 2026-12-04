import { THINKING_LEVELS, WorkflowError, type ThinkingLevel } from "./domain.js";

/** An external coding agent: the argv that starts it in a terminal, the flag that picks its model, and optional billing metadata. */
export interface AgentDef {
  run: string[];
  modelFlag?: string;
  /** "api" bills tokens against budgets (default); "subscription" records $0 billed while still tracking API-equivalent `listPriceUsd`. */
  billing?: "api" | "subscription";
  /** Optional per-million-token routing fee added on top of API list prices (e.g. 0.25 for Cursor Teams/Enterprise on third-party models). */
  routingFeePerMillionUsd?: number;
}

/** A CLI's "trust this folder?" first-run prompt: shepherd presses `keys` when the screen matches `screen`. */
export interface TrustPrompt {
  screen: RegExp;
  keys: string[];
}

/**
 * The trust prompts shepherd answers for the folder it builds in, for agents with no flag to skip one. Each was seen live
 * on 2026-11-12 in an untrusted folder; the match includes the selected "yes" option, so nothing is pressed on a prompt that
 * changed shape. Claude Code is left out on purpose: its prompt's default is "No, exit", and its tickets run in the repo the
 * main Claude Code session already trusts. cursor-agent takes `--trust`.
 */
export const TRUST_PROMPTS: Readonly<Record<string, TrustPrompt>> = {
  agy: { screen: /Do you trust the contents of this project\?[\s\S]*> Yes, I trust this folder/, keys: ["enter"] },
  grok: { screen: /Do you trust the contents of this directory\?[\s\S]*Yes, proceed\s+y\b/, keys: ["y"] },
  codex: { screen: /Trust this folder\?[\s\S]*› 1\. Trust and continue/, keys: ["enter"] },
};

/**
 * The agents shepherd knows. `agents:` in the user config overrides an entry key by key, or adds one; an override's `run`
 * replaces the whole argv, flags below included. Each default runs safe tool calls (the ticket's checks, tests, builds)
 * without asking and still stops risky ones: the CLI's auto (classifier) mode, never a "skip all permissions" flag. Plain
 * "accept edits" modes stopped every ticket at its first shell command. From each CLI's `--help`; live-checked 2026-11-12
 * as herdr sub-agents (a safe command ran unasked, `rm -rf .git` was stopped) unless marked:
 * - claude `--permission-mode auto`; grok `--permission-mode auto` (auto-review); agy `--mode auto` (its sandbox);
 * - cursor-agent `--auto-review --trust` (a server classifier; `--trust` skips the workspace prompt; `--force`/`--yolo` is not used);
 * - codex `--approve-for-me`: commands run in its workspace-write sandbox, and a request to leave it goes to Codex's
 *   automatic review instead of the person. Live: `git status` and `rm -rf .git` (inside the sandbox) ran unasked, as
 *   they did with the old `-s workspace-write -a on-request`; `touch ~/x` (outside) was approved by the review, where the
 *   old flags asked;
 * - gemini `--approval-mode auto_edit` and opencode (no flag) have no classifier mode, only approve-everything
 *   (`yolo`, `--auto`), so they still ask for shell commands.
 */
export const BUILTIN_AGENTS: Readonly<Record<string, AgentDef>> = {
  claude: { run: ["claude", "--permission-mode", "auto"], modelFlag: "--model" },
  codex: { run: ["codex", "--no-daemon", "--approve-for-me"], modelFlag: "-m" },
  "cursor-agent": { run: ["cursor-agent", "--auto-review", "--trust"], modelFlag: "--model", billing: "subscription" },
  grok: { run: ["grok", "--permission-mode", "auto"], modelFlag: "-m" },
  agy: { run: ["agy", "--mode", "auto"], modelFlag: "--model" },
  gemini: { run: ["gemini", "--approval-mode", "auto_edit"], modelFlag: "-m" },
  opencode: { run: ["opencode"], modelFlag: "--model" },
};

/** The slice of the config these functions read. */
export interface AgentsConfig {
  agents?: Record<string, AgentDef>;
}

/** What a `models.*` value names: a Pi model, or an external agent run in a herdr tab. */
export type TicketModel =
  | { kind: "pi"; provider: string; id: string; thinking?: ThinkingLevel }
  | { kind: "agent"; name: string; model?: string };

export const AGENT_PREFIX = "agent:";
/** The `provider` a ticket run records when an agent built it; its `model` is `<name>[/<model>]`. */
export const AGENT_PROVIDER = "agent";

/** A recorded run's model for messages and tables: `provider/id`, or `agent:<name>[/<model>]` for an agent run. */
export function ranModelText(provider: string, id: string): string {
  return provider === AGENT_PROVIDER ? `${AGENT_PREFIX}${id}` : `${provider}/${id}`;
}
const AGENT_NAME = /^[A-Za-z][A-Za-z0-9_-]*$/;

/** Splits `provider/id` at the first slash. Undefined when either part is empty or there is whitespace. */
export function parseModelRef(value: string): { provider: string; id: string } | undefined {
  const slash = value.indexOf("/");
  if (slash <= 0 || slash === value.length - 1 || /\s/.test(value)) return undefined;
  return { provider: value.slice(0, slash), id: value.slice(slash + 1) };
}

/** The built-in agents with the config's overrides applied (an override keeps the built-in `modelFlag` it does not set). */
export function agentTable(config: AgentsConfig): Record<string, AgentDef> {
  const out: Record<string, AgentDef> = { ...BUILTIN_AGENTS };
  for (const [name, def] of Object.entries(config.agents ?? {})) out[name] = { ...out[name], ...def };
  return out;
}

function bad(text: string, why: string): never {
  throw new WorkflowError("CONFIG_INVALID", `"${text}" ${why}`);
}

/**
 * Reads a `models.*` value. `provider/id` is a Pi model, with an optional `:thinking` suffix (`anthropic/claude-opus-5-5:high`)
 * that counts only when it is one of Pi's thinking levels, so an id with a colon (`local/qwen3.5:9b`) stays whole.
 * `agent:<name>` or `agent:<name>/<model>` is an external agent; the name must be built in or defined under `agents`.
 * Throws a `CONFIG_INVALID` WorkflowError for anything else. `anyAgent` checks the shape only, for a file that may name
 * an agent another file defines.
 */
export function parseTicketModel(text: string, config: AgentsConfig = {}, options: { anyAgent?: boolean } = {}): TicketModel {
  const value = text.trim();
  if (value === "") throw new WorkflowError("CONFIG_INVALID", "A model must not be empty. Use provider/id or agent:<name>.");
  if (value.startsWith(AGENT_PREFIX)) {
    const rest = value.slice(AGENT_PREFIX.length);
    const slash = rest.indexOf("/");
    const name = slash < 0 ? rest : rest.slice(0, slash);
    const model = slash < 0 ? undefined : rest.slice(slash + 1);
    if (!AGENT_NAME.test(name)) bad(value, "must be agent:<name> or agent:<name>/<model>");
    const known = agentTable(config);
    if (!options.anyAgent && !known[name]) bad(value, `names an unknown agent. Known agents: ${Object.keys(known).join(", ")}; add your own under agents.`);
    if (model !== undefined && (model === "" || /\s/.test(model))) bad(value, "has an empty model or one with whitespace");
    if (!options.anyAgent && model !== undefined && !known[name]!.modelFlag) bad(value, `names a model, but the ${name} agent has no modelFlag`);
    return { kind: "agent", name, ...(model !== undefined ? { model } : {}) };
  }
  let ref = value;
  let thinking: ThinkingLevel | undefined;
  const colon = value.lastIndexOf(":");
  if (colon > 0) {
    const suffix = value.slice(colon + 1);
    if ((THINKING_LEVELS as readonly string[]).includes(suffix)) {
      thinking = suffix as ThinkingLevel;
      ref = value.slice(0, colon);
    }
  }
  const parsed = parseModelRef(ref);
  if (!parsed) bad(value, "must be provider/id (for example anthropic/claude-sonnet-5-5), or agent:<name>");
  return { kind: "pi", provider: parsed.provider, id: parsed.id, ...(thinking ? { thinking } : {}) };
}

/** The `parseTicketModel` error message, or undefined when `text` is a valid model. */
export function ticketModelProblem(text: string, config: AgentsConfig = {}, options: { anyAgent?: boolean } = {}): string | undefined {
  try {
    parseTicketModel(text, config, options);
    return undefined;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

/** How a model reads in messages and tables: `provider/id`, or `agent:<name>[/<model>]`. */
export function modelText(model: TicketModel): string {
  return model.kind === "pi" ? `${model.provider}/${model.id}` : `${AGENT_PREFIX}${model.name}${model.model ? `/${model.model}` : ""}`;
}

/** The argv that starts an agent in a terminal: its `run` plus the model flag and model when one is named. */
export function agentCommand(ref: Extract<TicketModel, { kind: "agent" }>, config: AgentsConfig = {}): string[] {
  const def = agentTable(config)[ref.name];
  if (!def) throw new WorkflowError("CONFIG_INVALID", `Unknown agent "${ref.name}".`);
  if (!ref.model) return [...def.run];
  if (!def.modelFlag) throw new WorkflowError("CONFIG_INVALID", `The ${ref.name} agent has no modelFlag, so agent:${ref.name}/${ref.model} cannot pick a model.`);
  return [...def.run, def.modelFlag, ref.model];
}

/** Which CLI the `cursor-agent` command is: Cursor's own, or the Grok CLI that Cursor's "grok" release channel installs under that name. */
export type CursorFlavor = "cursor" | "grok";

/** The command `agent:cursor-agent` starts (the first word of its `run`), which `probeCursorFlavor` asks for its version. */
export function cursorAgentCommand(config: AgentsConfig = {}): string {
  return agentTable(config)["cursor-agent"]?.run[0] ?? "cursor-agent";
}

/** Grok does not take Cursor's `auto-smart[...]` router models; `auto` is its nearest. Other models pass through. */
export function grokModel(model: string): string {
  return /^auto-smart(\[.*\])?$/.test(model) ? "auto" : model;
}

/** How an agent is started in a tab. */
export interface AgentLaunch {
  argv: string[];
  /** The trust prompt to answer, if the CLI has one. */
  trust?: TrustPrompt;
  /** Whether Cursor's hooks.json status hook (and `silentHint`) is needed: cursor-agent in its Cursor flavour only. */
  cursorStatusHook: boolean;
  /** Set when `agent:cursor-agent` is the Grok CLI. */
  flavor?: CursorFlavor;
}

/**
 * The one place that decides how an agent starts. Everything but cursor-agent is `agentCommand` and `TRUST_PROMPTS`.
 * cursor-agent as the Grok CLI (`flavor: "grok"`) gets Grok's flags and trust prompt, reports its own status to herdr
 * (no Cursor hook), and an `auto-smart` model becomes `auto`; a user `run` override for it is kept, only the model mapped.
 */
export function agentLaunch(ref: Extract<TicketModel, { kind: "agent" }>, config: AgentsConfig = {}, flavor: CursorFlavor = "cursor"): AgentLaunch {
  const isCursor = ref.name === "cursor-agent";
  if (!isCursor || flavor === "cursor") {
    return { argv: agentCommand(ref, config), ...(TRUST_PROMPTS[ref.name] ? { trust: TRUST_PROMPTS[ref.name] } : {}), cursorStatusHook: isCursor };
  }
  const mapped = ref.model !== undefined ? { ...ref, model: grokModel(ref.model) } : ref;
  const overridden = config.agents?.["cursor-agent"]?.run !== undefined;
  let argv: string[];
  if (overridden) argv = agentCommand(mapped, config);
  else {
    const def = BUILTIN_AGENTS["cursor-agent"]!;
    argv = [def.run[0]!, ...BUILTIN_AGENTS.grok!.run.slice(1)];
    if (mapped.model !== undefined) argv.push(agentTable(config)["cursor-agent"]!.modelFlag ?? def.modelFlag!, mapped.model);
  }
  return { argv, trust: TRUST_PROMPTS.grok, cursorStatusHook: false, flavor: "grok" };
}
