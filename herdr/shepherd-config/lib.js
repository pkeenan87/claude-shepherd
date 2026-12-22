// Pure helpers of the shepherd-config panel (no herdr imports, so tests can load them).

export const THINKING_LEVELS = ["default", "off", "minimal", "low", "medium", "high", "xhigh"];

// Cheap guard against sending a secret: the CLI refuses them too, but nothing secret should reach even an argv.
export function looksSecret(text) {
  const v = String(text).trim();
  if (/-----BEGIN [A-Z ]*PRIVATE KEY/.test(v)) return true;
  if (/\b(sk|pk|rk|xai|ghp|gho|ghs|github_pat|xox[abp]|AKIA|AIza|hf|glpat|xapp|pypi)[-_][A-Za-z0-9_-]{12,}/.test(v)) return true;
  if (/^(bearer|basic)\s+\S{8,}/i.test(v)) return true;
  if (/^eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\./.test(v)) return true;
  return false;
}

/** Splits a Pi `provider/id[:thinking]` string into `{ base, thinking }`. */
export function splitThinking(value) {
  const text = String(value ?? "").trim();
  const match = /:((?:off|minimal|low|medium|high|xhigh))$/.exec(text);
  if (!match) return { base: text, thinking: "default" };
  return { base: text.slice(0, match.index), thinking: match[1] };
}

/** Recombines a Pi model id with an optional thinking level (`"default"` omits the suffix). */
export function withThinking(value, thinking) {
  const { base } = splitThinking(value);
  if (!base) return "";
  return !thinking || thinking === "default" ? base : `${base}:${thinking}`;
}

// The models.* value for a kind and what was entered: { value } or { error }. The CLI validates again with the real parser.
export function modelValue(kind, parts) {
  const clean = (s) => String(s ?? "").trim();
  let value;
  if (kind === "local") {
    const id = clean(parts.localId);
    if (!id) return { error: "Pick a local model." };
    value = "local/" + id;
  } else if (kind === "agent") {
    const name = clean(parts.agent);
    if (!name) return { error: "Pick an agent." };
    const model = clean(parts.agentModel);
    if (/\s/.test(model)) return { error: "An agent model has no spaces." };
    value = "agent:" + name + (model ? "/" + model : "");
  } else {
    value = clean(parts.piText);
    if (!value) return { error: "Enter provider/id, for example anthropic/claude-sonnet-5-5." };
    if (/\s/.test(value) || value.indexOf("/") < 1 || value.endsWith("/")) return { error: "Use provider/id, for example anthropic/claude-sonnet-5-5." };
  }
  if (looksSecret(value)) return { error: "That looks like a secret. shepherd config never holds secrets; nothing was sent." };
  return { value };
}

// The parts a click on agent `name` saves for a models row: another agent drops the model text (a model id belongs to one
// agent's CLI), the agent already chosen keeps it.
export function agentPick(row, name) {
  return row.kind === "agent" && row.agent === name ? { agent: name } : { agent: name, agentModel: "" };
}

// The config key and the `show` row behind a model row of the panel: the advisor is not under `models`.
export function modelConfigKey(key) {
  return key === "advisor" ? "advisor.model" : "models." + key;
}

export function modelDataRow(data, key) {
  return key === "advisor" ? data?.advisor : data?.models?.[key];
}

// A model role's row, or a model string such as a reviewer's, in one short line.
export function modelSummary(row) {
  if (typeof row === "string") {
    const agent = /^agent:([^/]+)(?:\/(.*))?$/.exec(row);
    if (agent) return modelSummary({ kind: "agent", agent: agent[1], agentModel: agent[2] });
    if (row.startsWith("local/")) return modelSummary({ kind: "local", id: row.slice("local/".length) });
    return modelSummary({ kind: "pi", value: row });
  }
  if (row?.kind === "agent" && row.agent) return `${row.agent} · ${row.agentModel || "(agent default)"}`;
  if (row?.kind === "local" && row.id) return `local · ${row.id}`;
  if (row?.kind === "pi" && row.value) return `Pi · ${row.value}`;
  return "(agent default)";
}

export function plural(n, one, many = one + "s") {
  return `${n} ${n === 1 ? one : many}`;
}

// The model dropdown items of an agent, from its catalog models; `value` is the bare model id.
export function agentModelItems(models) {
  return [
    { value: "", label: "(agent default)", sub: "let the CLI choose its default model" },
    ...(models ?? []).map((m) => ({
      value: m.id,
      label: m.label || m.id,
      sub: [m.id, m.pricing ? `$${m.pricing.input}/$${m.pricing.output}` : m.note].filter(Boolean).join(" · "),
      ...(m.source === "live" ? { badge: "live" } : {}),
    })),
  ];
}

export function piModelItems(piModels) {
  return (piModels ?? []).map((m) => ({
    value: m.value,
    label: m.value,
    sub: m.pricing ? `$${m.pricing.input}/M in · $${m.pricing.output}/M out` : undefined,
    badge: m.group,
  }));
}

// The reviewer picker's first dropdown: every agent, Pi, and Local when the local server lists models.
export function reviewerSources(agents, localModels) {
  return [
    ...(agents ?? []).map((name) => ({ value: "agent:" + name, label: name, agent: name })),
    { value: "pi", label: "Pi" },
    ...((localModels ?? []).length > 0 ? [{ value: "local", label: "Local" }] : []),
  ];
}

// The second dropdown for a source: every item's value is the full reviewer model string.
export function reviewerModelItems(source, { agentsWithModelFlag, catalog, localModels } = {}) {
  if (source === "pi") return piModelItems(catalog?.piModels);
  if (source === "local") return (localModels ?? []).map((m) => ({ value: "local/" + m.id, label: m.id, sub: `${ctxText(m.contextWindow)} context` }));
  if (!source?.startsWith("agent:")) return [];
  const name = source.slice("agent:".length);
  const models = (agentsWithModelFlag ?? []).includes(name) ? catalog?.agents?.[name]?.models : [];
  return agentModelItems(models).flatMap((item) => {
    const r = modelValue("agent", { agent: name, agentModel: item.value });
    return r.error ? [] : [{ ...item, value: r.value }];
  });
}

// The reviewers as they are written back: a bare model unless it carries a name or focus.
export function reviewerEntries(current) {
  return (current ?? []).map((r) => (r.name || r.focus ? r : r.model));
}

// The list with `model` appended: { next }, or { error } when it is already there.
export function addReviewer(current, model) {
  if ((current ?? []).some((r) => r.model === model)) return { error: `${model} is already in the list.` };
  return { next: [...reviewerEntries(current), model] };
}

// "$4.05", "$0.0042" for small amounts, "$0" for none.
export function fmtUsd(n) {
  if (typeof n !== "number" || !Number.isFinite(n)) return "—";
  if (n === 0) return "$0";
  if (Math.abs(n) < 0.01) return "$" + n.toFixed(4);
  if (Math.abs(n) >= 100) return "$" + Math.round(n);
  return "$" + n.toFixed(2);
}

// How much of a limit is spent, 0 to 1.
export function ratio(spend, limit) {
  if (!(limit > 0) || !(spend > 0)) return 0;
  return Math.min(1, spend / limit);
}

// 131072 -> "128k"; small numbers as they are.
export function ctxText(n) {
  if (typeof n !== "number" || !Number.isFinite(n)) return "?";
  return n >= 1024 ? Math.round(n / 1024) + "k" : String(n);
}

export function formatCtxPill(ctx) {
  if (!ctx || typeof ctx.contextTokens !== "number" || ctx.contextTokens <= 0) return null;
  const k = ctx.contextTokens >= 1000 ? Math.round(ctx.contextTokens / 1000) + "k" : String(ctx.contextTokens);
  return `ctx ${k} ${ctx.warm ? "warm" : "cold"}`;
}

export function ticketsText(plan) {
  const failed = plan.ticketsFailed > 0 ? ", " + plan.ticketsFailed + " failed" : "";
  return plan.ticketsDone + "/" + plan.ticketsTotal + " tickets" + failed;
}

// 'Approves v2: 6 tickets · 1 low (agent:agy/...), 4 medium (...), 1 high (...)', or '' when absent.
export function approvalText(approval) {
  if (!approval || typeof approval !== "object") return "";
  if (typeof approval.version !== "number" || !Number.isFinite(approval.version)) return "";
  if (typeof approval.tickets !== "number" || !Number.isFinite(approval.tickets)) return "";
  const head = `Approves v${approval.version}: ${approval.tickets} ${approval.tickets === 1 ? "ticket" : "tickets"}`;
  const parts = Array.isArray(approval.models)
    ? approval.models
        .filter((m) => m && typeof m.count === "number" && m.count > 0 && m.difficulty)
        .map((m) => `${m.count} ${m.difficulty}${m.model ? ` (${m.model})` : ""}`)
    : [];
  return parts.length > 0 ? `${head} · ${parts.join(", ")}` : head;
}

// '45s', '4m', '1h 5m', '' when unknown.
export function durationText(ms) {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) return "";
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const rem = min % 60;
  return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
}

// 'done', 'failed', 'pending', and for in-progress 'running' while a build is live, else 'stopped'.
export function ticketStatusText(status, live = false) {
  if (status === "in-progress") return live ? "running" : "stopped";
  return status || "pending";
}

// Status, elapsed time and cost for one expanded ticket row, e.g. 'failed · 4m · $1.18'.
export function ticketMeta(tk, live = false) {
  if (!tk) return "";
  const status = ticketStatusText(tk.status, live);
  const dur = durationText(tk.elapsedMs);
  let cost = "";
  if (tk.costUsd === null || (typeof tk.costUsd === "number" && !Number.isFinite(tk.costUsd))) {
    cost = "cost unknown";
  } else if (tk.notMetered && !tk.costUsd) {
    cost = "subscription";
  } else if (typeof tk.costUsd === "number") {
    if (!(tk.status === "in-progress" && tk.costUsd === 0)) {
      cost = fmtUsd(tk.costUsd);
    }
  }
  return [status, dur, cost].filter(Boolean).join(" · ");
}

/** Filters Herdr `terminals()` to live shepherd sub-agents (carrying any `shepherd.*` label). */
export function filterShepherdTerminals(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((term) => {
    const labels = term?.labels;
    if (!labels || typeof labels !== "object") return false;
    return Object.keys(labels).some((key) => key.startsWith("shepherd."));
  }).sort((a, b) => Number(b.status === "blocked") - Number(a.status === "blocked"));
}

// What an exec of the CLI gives back as one document: the JSON it printed, or an { ok: false, error }.
export function parseResult(r) {
  let json = null;
  try { json = JSON.parse(r.stdout); } catch { json = null; }
  if (json && typeof json === "object") return json;
  return { ok: false, error: "shepherd-config printed no JSON (exit " + r.code + "): " + String(r.stderr || r.stdout || "").trim().slice(0, 300) };
}

// The CLI argv (after its own command prefix) for a user-file write; `sha` is the file's sha256 from the last show.
export function setArgv(root, key, value, sha) {
  return ["set", "--cwd", root, "--key", key, "--value", String(value), ...(sha ? ["--expect", sha] : [])];
}

// The text of an input for a number: no trailing zeros.
export function numberText(n) {
  return typeof n === "number" && Number.isFinite(n) ? String(Math.round(n * 1e6) / 1e6) : "";
}

// A positive number from input text, or null.
export function positive(text) {
  const t = String(text).trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) && n > 0 ? n : null;
}

// The machine an address belongs to: the text before the first "/" ("omarchy/t7" -> "omarchy"), null for a local address.
export function machineOfAddress(addr) {
  const text = String(addr ?? "");
  const slash = text.indexOf("/");
  if (slash < 1) return null;
  return text.slice(0, slash);
}

// Resolves where the panel should work: the focused space's machine and the folder to use on it. A remote target
// never falls back to a local path (no forced folder, no home): the machine it resolves to owns the folder.
export function resolveTarget({ focused, spaces, forcedFolder, previous, localHome }) {
  const list = Array.isArray(spaces) ? spaces : [];
  const space = focused?.space ? list.find((s) => s.id === focused.space) : null;
  const machine = (space && space.machine) ?? machineOfAddress(focused?.terminal) ?? null;
  if (machine === null) {
    // An empty folder (herdr's value for 'home') is not a folder: it skips the local fallbacks too.
    const folder = forcedFolder || focused?.cwd || (space && space.folder) || (previous?.machine === null ? previous?.folder : null) || localHome || null;
    return { machine: null, folder };
  }
  const folder = focused?.cwd ?? (space && space.folder) ?? (previous?.machine === machine ? previous?.folder : null) ?? null;
  return { machine, folder };
}

// Per-machine, per-repo state key: the same path on two machines is two targets.
export function targetKey(machine, root) {
  return `${machine ?? ""}:${root}`;
}

// The message shown when the panel CLI is not installed on a remote machine.
export function remoteCliMissing(machine) {
  return `shepherd's panel CLI is not installed on ${machine}: run \`shepherd herdr-install --remote\` there (inside Claude Code: \`! shepherd herdr-install --remote\`).`;
}

// Parses a remote panel-cli.json: a JSON object whose cli is a non-empty array of absolute-path strings.
// Returns { cli, plugin? } or { error }.
export function parseCliDescriptor(raw) {
  const text = String(raw ?? "");
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // A login shell may print profile noise (motd, notices) before the descriptor, which herdr-install writes
    // pretty-printed over several lines: parse the shortest tail that starts with a line opening an object.
    const lines = text.split(/\r?\n/);
    for (let i = lines.length - 1; i > 0 && json === null; i--) {
      if (!lines[i].trimStart().startsWith("{")) continue;
      try { json = JSON.parse(lines.slice(i).join("\n")); } catch { json = null; }
    }
  }
  if (json === null) return { error: "panel-cli.json is not valid JSON." };
  if (!json || typeof json !== "object" || Array.isArray(json)) return { error: "panel-cli.json must be an object." };
  const cli = json.cli;
  if (!Array.isArray(cli) || cli.length === 0) return { error: "panel-cli.json needs a non-empty cli array." };
  for (const part of cli) {
    if (typeof part !== "string" || !part.startsWith("/")) return { error: "panel-cli.json cli entries must be strings starting with /." };
  }
  const out = { cli };
  if (Array.isArray(json.shepherd) && json.shepherd.length > 0 && json.shepherd.every((part) => typeof part === "string" && part.startsWith("/"))) {
    out.shepherd = json.shepherd;
  }
  if (typeof json.plugin === "string" && json.plugin) out.plugin = json.plugin;
  if (typeof json.path === "string" && json.path && !json.path.includes("\n")) out.path = json.path;
  return out;
}

// A terminal belongs to a machine+root when it is on the same machine and its cwd is the root or under it.
export function termInTarget(term, machine, root) {
  if (!term || machineOfAddress(term.address) !== machine) return false;
  const cwd = term.cwd;
  if (!root) return true;
  if (!cwd) return false;
  return cwd === root || cwd.startsWith(root + "/");
}

// The space at machine+folder (null machine is this computer).
export function findSpace(spaces, machine, folder) {
  if (!Array.isArray(spaces)) return null;
  return spaces.find((s) => (s?.machine ?? null) === machine && s?.folder === folder) ?? null;
}

// The strip's predicate: same machine, and the cwd (when the terminal has one and a root is set) is the root or
// under it. A sub-agent whose cwd herdr has not reported yet stays in the strip, as it did before the strip
// became machine-aware.
export function stripInTarget(term, machine, root) {
  if (!term || machineOfAddress(term.address) !== machine) return false;
  if (!root) return true;
  const cwd = term.cwd;
  if (!cwd) return true;
  return cwd === root || cwd.startsWith(root + "/");
}

// cliFor's remote lookup: given the outcome of reading panel-cli.json on the machine (res = the shell result, or
// null when every shell threw), the error message to report, or the parsed descriptor.
export function remoteCliOutcome(machine, res, { throwDetail = "", machineLayout = "" } = {}) {
  if (res === null || res === undefined) {
    const detail = String(throwDetail ?? "").trim();
    const state = machineLayout ? ` (${machineLayout})` : "";
    return { error: `${machine} is unreachable${state}${detail ? `: ${detail}` : "."}` };
  }
  if (res.code !== 0 || !res.stdout || !res.stdout.trim()) return { error: remoteCliMissing(machine) };
  const parsed = parseCliDescriptor(res.stdout);
  if (parsed.error) return { error: `${machine}: ${parsed.error}` };
  return {
    descriptor: {
      cli: parsed.cli,
      ...(parsed.shepherd ? { shepherd: parsed.shepherd } : {}),
      plugin: parsed.plugin ?? null,
      ...(parsed.path ? { path: parsed.path } : {}),
    },
  };
}

// The argv of the shepherd CLI itself on the target machine: the installed bundle (under the saved PATH) or `shepherd`.
export function shepherdChildArgv(entry, args = []) {
  const cmd =
    Array.isArray(entry?.shepherd) && entry.shepherd.length > 0
      ? [entry.resolvedNode || entry.shepherd[0], ...entry.shepherd.slice(1)]
      : ["shepherd"];
  return typeof entry?.path === "string" && entry.path && !entry.path.includes("\n")
    ? ["env", `PATH=${entry.path}`, ...cmd, ...args]
    : [...cmd, ...args];
}

// Builds the `hc` argv to run a shepherd command directly in a paneless herdr sub-agent (no Claude Code session needed).
export function shepherdActionArgv({ root, machine = null, entry = null, action, args = [] }) {
  const child = shepherdChildArgv(entry, args);
  return [
    "run",
    "--bg",
    "--json",
    "--no-notify",
    "--cwd",
    root,
    ...(machine ? ["--on", machine] : []),
    "--label",
    `shepherd.action=${action}`,
    "--",
    ...child,
  ];
}

// The panel's Build is typed into the main agent session of the focused space, so ticket sub-agents hang under that
// terminal exactly as when the person types it. Any harness counts (Claude Code, Codex, agy, ...): the focused session,
// else one in the focused tab, else one in the space (Claude Code first, then the most recent). `workers` are shepherd's own sub-agents, which show up
// as agents too when they have a pane, and must never be told to build.
export function buildTarget({ agents = [], workers = [], focused = null, machine = null }) {
  const space = focused?.space;
  if (!space) return { error: "No focused herdr space: focus the space whose agent session should build." };
  const mine = (Array.isArray(agents) ? agents : []).filter(
    (a) => a?.app && a.space === space && typeof a.address === "string" && machineOfAddress(a.address) === machine && !workers.includes(a.address),
  );
  if (mine.length === 0) return { error: "No agent session in this space: start one (claude, codex, ...) in a terminal here, then click Build again." };
  const claude = (a) => Number(a.app === "claude-code");
  const recent = (list) => [...list].sort((x, y) => claude(y) - claude(x) || (y.seq ?? 0) - (x.seq ?? 0))[0];
  const pick = mine.find((a) => a.focused) ?? recent(mine.filter((a) => a.tab === focused.tab)) ?? recent(mine);
  if (pick.status === "blocked") return { error: "The agent session here is waiting on a prompt: answer it, then click Build again." };
  return { terminal: pick.address, pane: pick.pane ?? null, argv: ["send", pick.address, "--", buildPrompt(pick.app)] };
}

// Claude Code has the plugin's slash command. Every other harness gets a sentence, because each invokes skills its own way.
export function buildPrompt(app) {
  return app === "claude-code" ? "/shepherd:build" : "Use the shepherd-build skill to build the approved shepherd plan.";
}

// A write is captured at click time (not re-read when the CLI is exec'd): the machine/root/entry a click ran
// against, kept so a space switch mid-write can neither send the change to the new target nor report success
// for a target that is gone.
export function clickedWriteTarget(machine, root, entry) {
  return { machine, root, entry, key: targetKey(machine, root ?? "") };
}

// Whether a write that started at `key` still belongs to the current machine+root.
export function writeStillLands(machine, root, clickedKey) {
  return typeof root === "string" && root !== "" && targetKey(machine, root) === clickedKey;
}

// Whether a load captured at `capturedKey` (machine+folder) is stale when checked now: the queue or seq moved
// under it, the target disappeared, or it moved to another machine/folder. A stale load must not overwrite the UI.
export function loadResultStale({ capturedKey, current, mine, seq, pendingWrites }) {
  if (mine !== seq) return true;
  if (pendingWrites > 0) return true;
  if (!current) return true;
  return targetKey(current.machine ?? null, current.folder ?? "") !== capturedKey;
}
