// shepherd-config: Mission-Control Herdr side panel for shepherd.
// Features: gpui-base Select + Popup dropdowns with knownAgents() icons & installed badges,
// unified 2026 live+curated model discovery, live sub-agent activity strip (Peek/Keep + alerts),
// phase-aware Quick Actions cockpit bar, expandable interactive ticket progress board,
// multi-model reviewers editor, idle-cache action control, and cross-repo spend telemetry.
// Everything is read and written through the shepherd-config CLI named in install.json.

import { View, div, svg, image } from "gpui-kit";
import { v_flex, h_flex, Button, InputState, Input, NumberInput, Select, Popup, Scrollbar, ScrollHandle } from "gpui-base";
import {
  checking,
  exec,
  props,
  focused,
  spaces,
  agents,
  machines,
  terminals,
  knownAgents,
  theme,
  appHome,
  home,
  readTextFile,
  watchFolder,
  run,
  openOverlay,
  notify,
  playSound,
} from "herdr";
import {
  THINKING_LEVELS,
  addReviewer,
  agentModelItems,
  agentPick,
  approvalText,
  buildTarget,
  clickedWriteTarget,
  ctxText,
  filterShepherdTerminals,
  findSpace,
  fmtUsd,
  formatCtxPill,
  loadResultStale,
  modelConfigKey,
  modelDataRow,
  modelSummary,
  modelValue,
  numberText,
  parseResult,
  piModelItems,
  plural,
  positive,
  ratio,
  remoteCliOutcome,
  remoteCliMissing,
  resolveTarget,
  reviewerEntries,
  reviewerModelItems,
  reviewerSources,
  setArgv,
  shepherdActionArgv,
  splitThinking,
  stripInTarget,
  targetKey,
  ticketMeta,
  ticketsText,
  withThinking,
  writeStillLands,
} from "./lib.js";

const REFRESH_MS = 8000;
const AGENT_POLL_MS = 2000;
const SUB_AGENT_LIST_MAX_H = 176;
const SCROLL_GUTTER = 18;
const NO_RING = "#00000000"; // the focus border takes its place, so focusing never moves anything
const ICON_DIR = "mods/shepherd-config/icons";
const UNKNOWN_COST_TIP = "Includes an estimate for calls of unknown cost";
const REMOTE_CLI_TTL_MS = 60000;
const MODEL_KEYS = ["low", "medium", "high", "review"];
const MODEL_ROWS = [...MODEL_KEYS, "advisor"];
const KINDS = [["agent", "Agent"], ["local", "Local (Pi)"], ["pi", "Pi"]];
const IDLE_ACTIONS = [
  { value: "warn", label: "warn (non-blocking)" },
  { value: "block", label: "block (once per idle)" },
  { value: "off", label: "off (silent)" },
];
const REVIEWER_PRESETS = [
  { label: "Astra + Neon", models: ["agent:codex/gpt-6.3-astra", "agent:agy/gemini-4-neon-high"] },
  { label: "Astra + Helium", models: ["agent:codex/gpt-6.3-astra", "agent:agy/gemini-helium-high"] },
  { label: "Fable + Astra", models: ["agent:claude/fable", "agent:codex/gpt-6.3-astra"] },
];
const SECTIONS = [
  ["plans", "Plans"],
  ["costs", "Costs"],
  ["models", "Models"],
  ["local", "Local model"],
];

export default class ShepherdConfig extends View {
  init(_props, cx) {
    this.machine = null;
    this.root = null;
    this.target = null;             // last loaded { machine, folder }
    this.start = null;              // current { machine, folder } from location()
    this.data = null;
    this.failure = null;
    this.loading = false;
    this.pending = false;
    this.clis = new Map();          // machine key ("" for local) -> { cli, resolvedNode, plugin }
    this.localPlugin = null;
    this.watches = new Map();       // dir -> FolderWatch handle
    this.wanted = new Set();
    this.notes = {};                // note key -> { kind: "ok" | "warn" | "err", text, needsForce? }
    this.busy = new Set();
    this.busyCounts = new Map();    // note key -> active count (supports duplicate queued writes)
    this.pendingWrites = 0;         // only active mutations block refresh(), never catalog/detect probes
    this.draft = {};                // model key -> { kind }
    this.editingModel = null;       // the one model role whose editor is open
    this.typedModel = {};           // model key -> the free-text id field was asked for
    this.reviewerSource = "";       // reviewer picker: "agent:<name>", "pi" or "local"
    this.detected = null;
    this.detectedFor = null;
    this.detectTargetKey = null;
    this.catalog = null;            // { agents: { name: { source, smart, models } }, piModels }
    this.catalogMachine = undefined;
    this.agentMeta = new Map();     // agent name -> Program & { installed }
    this.agentMetaMachine = undefined;
    this.scope = "today";
    this.allModels = false;
    this.allWarnings = false;
    this.seq = 0;
    this.ticketsOpen = false;
    this.bodyScroll = ScrollHandle.new(); // the panel's one scroll area, below the pinned bars
    this.openSelect = null;         // currently open Select id
    this.highlightIdx = 0;
    this.outClosedId = null;        // flag set by on_mouse_down_out, consumed cleanly by trigger mousedown/click
    this.suppressTriggerClick = null;
    this.prevTermStatus = new Map();// address -> status (for blocked/done alerts)
    this.writeQueue = Promise.resolve();
    try {
      this.collapsed = JSON.parse(localStorage.getItem("collapsed") ?? "{}");
    } catch {
      this.collapsed = {};
    }

    this.collapsed = { models: true, local: true, ...this.collapsed };

    // Allocate all InputStates and Select FocusHandle/ScrollHandle triples once in init(), never in render().
    this.inputs = {};
    this.focusHandles = {};
    const allocSelect = (id) => {
      this.focusHandles[id] = { trigger: cx.focus_handle(), list: cx.focus_handle(), scroll: ScrollHandle.new() };
    };
    for (const k of MODEL_ROWS) {
      this.field(`pi:${k}`, "provider/id");
      this.field(`am:${k}`, "model (blank = agent default)");
      allocSelect(`agent:${k}`);
      allocSelect(`am:${k}`);
      allocSelect(`pi:${k}`);
      allocSelect(`think:${k}`);
      allocSelect(`local:${k}`);
    }
    allocSelect("idleAction");
    allocSelect("revSource");
    allocSelect("revModel");
    // Reviewer free text adds on Enter or the Add button only, never on blur.
    this.field("revAgentModel", "or type a model id", false, (cx) => this.addTypedReviewer(cx));
    this.field("revPi", "or type provider/id", false, (cx) => this.addTypedReviewer(cx));
    this.field("base", "http://127.0.0.1:8080/v1");
    this.field("ctx", "context window", true);
    this.field("taskUsd", "20", true);
    this.field("dailyUsd", "75", true);

    if (checking()) return;
    this.refresh(cx);
    this.loadKnownAgents(cx, null);
    cx.timer.every(REFRESH_MS, (cx) => this.refresh(cx));
    cx.timer.every(AGENT_POLL_MS, (cx) => this.checkSubAgentAlerts(cx));
  }

  async close(_cx) {
    this.wanted.clear();
    for (const handle of this.watches.values()) {
      try {
        handle?.cancel?.();
      } catch { /* ignore */ }
    }
    this.watches.clear();
  }

  field(name, placeholder, numeric, onSubmit) {
    const state = InputState.new({ placeholder });
    if (numeric) {
      state.set_step(1);
      state.set_min(1);
    }
    const slot = (this.inputs[name] = { state, synced: "", focused: false });
    state.on("focus", () => { slot.focused = true; });
    state.on("blur", (_e, cx) => { slot.focused = false; if (!onSubmit) this.commit(name, cx); });
    state.on("submit", (_e, cx) => (onSubmit ? onSubmit(cx) : this.commit(name, cx, true)));
    // Typing anything else makes a refused text an edit again, even when it is typed back.
    state.on("change", () => { if (slot.state.value() !== slot.failed) slot.failed = null; });
  }

  text(name) {
    return this.inputs[name].state.value();
  }

  follow(name, text) {
    const slot = this.inputs[name];
    if (!slot || slot.focused || slot.synced === text) return;
    slot.state.set_value(text);
    slot.synced = text;
    slot.tried = null;
    slot.failed = null;
  }

  syncInputs() {
    const d = this.data;
    if (!d) return;
    for (const k of MODEL_ROWS) this.followModel(k);
    if (d.local.configured) this.follow("base", d.local.baseUrl);
    this.follow("taskUsd", numberText(d.budgets.taskUsd));
    this.follow("dailyUsd", numberText(d.budgets.dailyUsd));
  }

  // The text a model role's `pi:` or `am:` field shows for the saved config.
  savedModelText(kind, row) {
    if (kind === "pi") return row.kind === "pi" ? row.value : "";
    return row.kind === "agent" ? (row.agentModel ?? "") : "";
  }

  followModel(key) {
    const row = modelDataRow(this.data, key);
    if (!row) return;
    for (const kind of ["pi", "am"]) {
      const name = `${kind}:${key}`;
      this.follow(name, this.savedModelText(kind, row));
      if (this.inputs[name] && !this.inputs[name].focused) this.inputs[name].owner = this.modelOwner(row);
    }
  }

  // What a role runs on, without the model: text typed for one owner is never saved under another.
  modelOwner(row) {
    return row.kind === "agent" ? `agent:${row.agent}` : row.kind;
  }

  // The role was switched elsewhere while this field was being typed in: say so, and show what is saved now.
  modelConflict(name, cx) {
    const [kind, key] = name.split(":");
    const row = modelDataRow(this.data, key);
    const slot = this.inputs[name];
    const text = this.text(name);
    slot.synced = this.savedModelText(kind, row);
    slot.state.set_value(slot.synced);
    slot.tried = null;
    slot.failed = null;
    slot.owner = this.modelOwner(row);
    this.note(`m:${key}`, "warn", `"${text}" was not saved: this role was changed to ${modelSummary(row)} while you typed.`, cx);
  }

  // An unmounted input may emit no blur, so its slot is let go by hand: the next follow() sets the saved value.
  releaseModelFields(key) {
    for (const name of [`pi:${key}`, `am:${key}`]) {
      this.inputs[name].focused = false;
      this.inputs[name].synced = null;
    }
  }

  // The model writes ended, saved or refused: edits are measured against the config again. A focused field keeps its
  // text, which may be newer typing. Text that was sent and is not what the config holds is marked `failed`: blur and
  // closing leave it alone, only Enter sends it again.
  settleModelFields(key) {
    const row = modelDataRow(this.data, key);
    if (!row) return;
    for (const kind of ["pi", "am"]) {
      const name = `${kind}:${key}`;
      const slot = this.inputs[name];
      if (!slot) continue;
      const saved = this.savedModelText(kind, row);
      if (slot.tried != null) slot.failed = this.text(name) === slot.tried && slot.tried !== saved ? slot.tried : null;
      slot.tried = null;
      if (!slot.focused) continue;
      slot.synced = saved;
      slot.owner = this.modelOwner(row);
    }
    this.followModel(key);
  }

  // ---- loading & discovery

  location() {
    return resolveTarget({
      focused: focused(),
      spaces: spaces(),
      forcedFolder: props()?.folder || null,
      previous: this.target,
      localHome: home(),
    });
  }

  refresh(cx) {
    this.start = this.location();
    if (this.loading) {
      this.pending = true;
      return;
    }
    this.loading = true;
    cx.spawn(async (cx) => {
      do {
        this.pending = false;
        try {
          await this.load(cx);
          this.watch(cx);
        } catch (e) {
          this.failure = String(e?.message ?? e);
        }
        if (!this.pending) this.loading = false;
        cx.notify();
      } while (this.pending);
    });
  }

  resetTargetState(machineChanged) {
    // The catalog is per machine, so its warning outlives a repo switch, and load() tries discovery once more.
    const catalogNote = machineChanged ? undefined : this.notes.catalog;
    this.notes = catalogNote ? { catalog: catalogNote } : {};
    if (catalogNote && !this.busy.has("catalog")) this.catalogMachine = undefined;
    this.draft = {};
    this.editingModel = null;
    this.openSelect = null;
    this.typedModel = {};
    this.allModels = false;
    this.allWarnings = false;
    for (const k of MODEL_ROWS) this.releaseModelFields(k);
    this.clearReviewerPick();
    this.detected = null;
    this.detectedFor = null;
    this.detectTargetKey = null;
    this.busy.delete("detect");
    if (machineChanged) {
      this.catalog = null;
      this.catalogMachine = undefined;
      this.busy.delete("catalog");
      this.agentMeta = new Map();
      this.agentMetaMachine = undefined;
    }
  }

  clearReviewerPick() {
    this.reviewerSource = "";
    for (const name of ["revAgentModel", "revPi"]) {
      const slot = this.inputs[name];
      slot.state.set_value("");
      slot.synced = "";
    }
  }

  async readLocalPlugin() {
    try {
      const raw = await readTextFile(`${appHome()}/mods/shepherd-config/install.json`);
      if (!raw) return;
      const json = JSON.parse(raw);
      if (json && typeof json.plugin === "string" && json.plugin) this.localPlugin = json.plugin;
    } catch { /* ignore */ }
  }

  async cliFor(machine) {
    const key = machine ?? "";
    if (machine === null) {
      const raw = await readTextFile(`${appHome()}/mods/shepherd-config/install.json`);
      if (!raw) {
        this.clis.delete(key);
        return { error: "install.json is missing: run `shepherd herdr-install`." };
      }
      let json;
      try {
        json = JSON.parse(raw);
      } catch {
        this.clis.delete(key);
        return { error: "install.json is not valid JSON: run `shepherd herdr-install` again." };
      }
      const cli = json?.cli;
      if (!Array.isArray(cli) || cli.length === 0 || !cli.every((p) => typeof p === "string" && p.length > 0)) {
        this.clis.delete(key);
        return { error: "install.json has no `cli` argv array: run `shepherd herdr-install` again." };
      }
      const plugin = typeof json.plugin === "string" && json.plugin ? json.plugin : null;
      const shepherd = Array.isArray(json.shepherd) && json.shepherd.length > 0 && json.shepherd.every((p) => typeof p === "string" && p.length > 0) ? json.shepherd : null;
      const savedPath = typeof json.path === "string" && json.path && !json.path.includes("\n") ? json.path : null;
      const prev = this.clis.get(key);
      const resolvedNode = prev && prev.cli?.[0] === cli[0] ? prev.resolvedNode : null;
      const entry = { cli, ...(shepherd ? { shepherd } : {}), ...(savedPath ? { path: savedPath } : {}), resolvedNode, plugin };
      this.clis.set(key, entry);
      this.localPlugin = entry.plugin;
      return { entry };
    }
    // A remote descriptor is re-read at most once a minute: every refresh would otherwise start up to four login shells.
    const cached = this.clis.get(key);
    if (cached?.readAt && Date.now() - cached.readAt < REMOTE_CLI_TTL_MS) return { entry: cached };
    // Read the descriptor through a login shell where possible: SHEPHERD_HOME may live only in the user's
    // login/interactive profile, which a plain `/bin/sh -c` never sources.
    const descriptorCmd = 'cat "${SHEPHERD_HOME:-$HOME/.claude/shepherd}/panel-cli.json"';
    let res = null;
    let lastError = "";
    for (const [shell, shellArgs] of [
      ["/bin/zsh", ["-lc", descriptorCmd]],
      ["/bin/bash", ["-lc", descriptorCmd]],
      ["/bin/sh", ["-lc", descriptorCmd]],
      ["/bin/sh", ["-c", descriptorCmd]],
    ]) {
      try {
        res = await exec(shell, shellArgs, { on: machine, timeout: 10000 });
        break;
      } catch (e) {
        lastError = String(e?.message ?? e).trim();
      }
    }
    if (res === null) {
      let machineLayout = "";
      try {
        const m = machines().find((x) => x.name === machine);
        if (m?.layout) machineLayout = m.layout;
      } catch { /* ignore */ }
      const outcome = remoteCliOutcome(machine, null, { throwDetail: lastError, machineLayout });
      this.clis.delete(key);
      return { error: outcome.error };
    }
    const parsed = remoteCliOutcome(machine, res);
    if (parsed.error) {
      this.clis.delete(key);
      return { error: parsed.error };
    }
    const descriptor = parsed.descriptor;
    const prev = this.clis.get(key);
    const resolvedNode = prev && prev.cli?.[0] === descriptor.cli[0] ? prev.resolvedNode : null;
    const entry = {
      cli: descriptor.cli,
      ...(descriptor.shepherd ? { shepherd: descriptor.shepherd } : {}),
      ...(descriptor.path ? { path: descriptor.path } : {}),
      resolvedNode,
      plugin: descriptor.plugin ?? null,
      readAt: Date.now(),
    };
    this.clis.set(key, entry);
    return { entry };
  }

  async load(cx) {
    const start = this.start;
    const machine = start?.machine ?? null;
    const folder = start?.folder ?? null;
    const startKey = targetKey(machine, folder ?? "");
    const startChanged = () => !this.start || targetKey(this.start.machine ?? null, this.start.folder ?? "") !== startKey;

    if (!folder) {
      if (machine !== this.machine) {
        this.machine = machine;
        this.root = null;
        this.data = null;
        this.target = start;
        this.resetTargetState(true);
      }
      this.failure =
        machine !== null
          ? `Open a terminal in a folder on ${machine}.`
          : "No project folder: open the panel from a space with a folder.";
      return;
    }

    const cliRes = await this.cliFor(machine);
    if (startChanged()) return;
    if (cliRes.error) {
      if (machine !== this.machine) {
        this.machine = machine;
        this.root = null;
        this.data = null;
        this.target = start;
        this.resetTargetState(true);
      }
      this.failure = cliRes.error;
      return;
    }
    const entry = cliRes.entry;
    if (machine !== null && this.localPlugin === null) {
      await this.readLocalPlugin();
      if (startChanged()) return;
    }

    let root = folder;
    try {
      const gitOpts = machine !== null ? { cwd: folder, on: machine } : { cwd: folder };
      const g = await exec("git", ["rev-parse", "--show-toplevel"], gitOpts);
      if (g.code === 0 && g.stdout.trim()) root = g.stdout.trim();
    } catch { /* not a git repo: use the folder itself */ }
    if (startChanged()) return;

    const mine = this.seq;
    const target = { machine, entry };
    const json = await this.call(["show", "--cwd", root], target);
    // Gate on seq, pending writes, and start target so space/project switches never overwrite with stale data.
    if (loadResultStale({ capturedKey: startKey, current: this.start, mine, seq: this.seq, pendingWrites: this.pendingWrites })) return;
    if (json.ok === false) {
      if (machine !== this.machine) {
        this.machine = machine;
        this.root = null;
        this.data = null;
        this.target = start;
        this.resetTargetState(true);
      }
      this.failure = json.error ?? "shepherd-config failed";
      return;
    }

    this.failure = null;
    const prevKey = this.root !== null ? targetKey(this.machine, this.root) : null;
    const nextKey = targetKey(machine, root);
    const machineChanged = machine !== this.machine;
    if (nextKey !== prevKey) {
      this.machine = machine;
      this.root = root;
      this.target = { machine, folder: root };
      this.resetTargetState(machineChanged);
    }
    this.data = json;
    this.rememberSha(machine, json);
    for (const key of Object.keys(this.notes)) {
      if (this.notes[key].kind === "ok") delete this.notes[key];
    }
    if (machine !== null && entry.plugin && this.localPlugin && entry.plugin !== this.localPlugin) {
      this.notes.versionSkew = {
        kind: "warn",
        text: `Plugin version mismatch: ${machine} has ${entry.plugin}, local has ${this.localPlugin}. Run \`shepherd herdr-install --remote\` on ${machine}.`,
      };
    } else {
      delete this.notes.versionSkew;
    }
    this.syncInputs();
    if (json.local.configured && this.detectedFor !== nextKey) {
      this.detectedFor = nextKey;
      this.detect(cx, true);
    }
    if (this.catalog === null || this.catalogMachine !== machine) {
      this.loadCatalog(cx, false);
    }
    if (this.agentMetaMachine !== machine) {
      this.loadKnownAgents(cx, machine);
    }
  }

  loadCatalog(cx, forceRefresh) {
    const machine = this.machine;
    const root = this.root;
    const entry = this.clis.get(machine ?? "");
    if (!entry) return;
    if (this.busy.has("catalog") && this.catalogMachine === machine) return;
    this.catalogMachine = machine;
    this.busy.add("catalog");
    if (this.catalog === null) this.catalog = { agents: {}, piModels: [] };
    cx.notify();
    cx.spawn(async (cx) => {
      const args = ["agent-models", ...(root ? ["--cwd", root] : []), ...(forceRefresh ? ["--refresh"] : [])];
      const json = await this.call(args, { machine, entry });
      this.busy.delete("catalog");
      // A repo switch on the same machine invalidates the result too: the old root's catalog must not overwrite the
      // new one, so load the new repo's catalog instead (load() only reloads it when the machine changes).
      if (machine !== this.machine || root !== this.root) {
        if (machine === this.machine && this.root) this.loadCatalog(cx, forceRefresh);
        return;
      }
      if (json.ok !== false && json.agents) {
        this.catalog = json;
        const unavailable = Object.entries(json.agents)
          .filter(([, info]) => info?.source === "unavailable" && !info.missing) // a CLI that is not installed is no failure
          .map(([name]) => name);
        if (unavailable.length > 0) {
          this.notes.catalog = {
            kind: "warn",
            text: `Live model discovery failed for ${unavailable.join(", ")}; showing curated list.`,
          };
        } else {
          delete this.notes.catalog;
        }
      } else {
        this.notes.catalog = { kind: "warn", text: json.error ?? "Model discovery failed; using curated list." };
      }
      cx.notify();
    });
  }

  loadKnownAgents(cx, machine = this.machine) {
    this.agentMetaMachine = machine;
    cx.spawn(async (cx) => {
      try {
        const list = await knownAgents({ on: machine });
        if (machine !== this.machine) return;
        if (!Array.isArray(list)) return;
        const map = new Map();
        for (const item of list) {
          const bin = Array.isArray(item.run) && item.run[0] ? String(item.run[0]).split("/").pop() : item.key;
          if (item.key) map.set(item.key, item);
          if (bin) map.set(bin, item);
        }
        this.agentMeta = map;
        cx.notify();
      } catch { /* knownAgents unavailable */ }
    });
  }

  checkSubAgentAlerts(cx) {
    let list;
    try {
      list = filterShepherdTerminals(terminals());
    } catch {
      return;
    }
    const seen = new Set();
    let changed = false;
    for (const term of list) {
      const addr = term.address;
      if (!addr) continue;
      seen.add(addr);
      const prev = this.prevTermStatus.get(addr);
      const next = term.status ?? "idle";
      if (prev !== next) {
        changed = true;
        this.prevTermStatus.set(addr, next);
        if (next === "blocked") {
          try {
            playSound("blocked");
            notify({
              title: "Shepherd sub-agent needs input",
              body: term.name || addr,
              level: "warning",
              action: { name: "terminal.peek", args: { terminal: addr } },
            });
          } catch { /* ignore notification errors */ }
        } else if (prev === "working" && next === "done") {
          try {
            playSound("done");
          } catch { /* ignore */ }
        }
      }
    }
    for (const addr of [...this.prevTermStatus.keys()]) {
      if (!seen.has(addr)) {
        this.prevTermStatus.delete(addr);
        changed = true;
      }
    }
    if (changed) cx.notify();
  }

  async resolveNode(machine, entry) {
    if (entry?.resolvedNode) return entry.resolvedNode;
    const opts = machine !== null ? { on: machine, timeout: 5000 } : { timeout: 5000 };
    for (const [shell, shellArgs] of [
      ["/bin/zsh", ["-lc", "command -v node"]],
      ["/bin/bash", ["-lc", "command -v node"]],
      ["/bin/sh", ["-lc", "command -v node"]],
    ]) {
      try {
        const res = await exec(shell, shellArgs, opts);
        const found = res.code === 0 ? res.stdout.trim().split(/\r?\n/).pop()?.trim() : "";
        if (found && found.startsWith("/")) {
          if (entry) entry.resolvedNode = found;
          return found;
        }
      } catch { /* try next shell */ }
    }
    return null;
  }

  async call(args, target) {
    const machine = target?.machine ?? null;
    const entry = target?.entry;
    if (!entry || !Array.isArray(entry.cli) || entry.cli.length === 0) {
      return {
        ok: false,
        error: machine !== null ? remoteCliMissing(machine) : "install.json is missing: run `shepherd herdr-install`.",
      };
    }
    const cmd = entry.resolvedNode || entry.cli[0];
    const argv = [...entry.cli.slice(1), ...args];
    const execOpts = machine !== null ? { on: machine, timeout: 60000 } : { timeout: 60000 };
    try {
      return parseResult(await exec(cmd, argv, execOpts));
    } catch (e) {
      const msg = String(e?.message ?? e);
      // A remote exec that cannot start (machine gone, CLI moved): read the descriptor again on the next refresh.
      if (machine !== null && this.clis.get(machine) === entry) this.clis.delete(machine);
      // If the saved node path disappeared (e.g. nvm version removed) or plain "node" isn't in launchd PATH,
      // resolve node once through a login shell on the same machine and retry.
      const base = String(cmd).split("/").pop();
      if (base === "node" && !entry.resolvedNode) {
        const fallback = await this.resolveNode(machine, entry);
        if (fallback && fallback !== cmd) {
          try {
            return parseResult(await exec(fallback, argv, execOpts));
          } catch (e2) {
            return { ok: false, error: String(e2?.message ?? e2) };
          }
        }
      }
      return { ok: false, error: msg };
    }
  }

  // Watch ~/.claude/shepherd.yaml and .shepherd subdirs directly (Linux skips git-ignored roots).
  // Remote targets rely on the 8 s REFRESH_MS timer and cancel any local watches.
  watch(cx) {
    if (this.machine !== null) {
      this.wanted.clear();
      for (const handle of this.watches.values()) {
        try { handle?.cancel?.(); } catch { /* ignore */ }
      }
      this.watches.clear();
      return;
    }
    const f = this.data?.files;
    if (!f) return;
    const userDir = f.user.path.slice(0, f.user.path.lastIndexOf("/"));
    const dirs = new Map([
      [userDir, f.user.path],
      [f.workspace, null],
      [`${f.workspace}/tasks`, null],
      [`${f.workspace}/cost`, null],
    ]);
    const nextWanted = new Set(dirs.keys());
    for (const [dir, handle] of this.watches) {
      if (!nextWanted.has(dir)) {
        try { handle?.cancel?.(); } catch { /* ignore */ }
        this.watches.delete(dir);
      }
    }
    this.wanted = nextWanted;
    for (const [dir, only] of dirs) {
      if (this.watches.has(dir)) continue;
      this.watches.set(dir, null);
      cx.spawn(async (cx) => {
        let handle = null;
        try {
          while (this.wanted.has(dir)) {
            handle = watchFolder(dir);
            this.watches.set(dir, handle);
            const changed = await handle;
            if (!this.wanted.has(dir)) break;
            if (!Array.isArray(changed) || changed.length === 0) break;
            const abs = (p) => (p.startsWith("/") ? p : `${dir}/${p}`);
            if (only === null || changed.some((p) => p === dir || abs(p) === only)) this.refresh(cx);
          }
        } catch { /* timer covers unwatched folders */ }
        if (this.watches.get(dir) === handle) this.watches.delete(dir);
      });
    }
  }

  // ---- serialized writes (prevents stale --expect sha256 races on rapid clicks)

  mutate(noteKey, argsOrFactory, cx, done) {
    const clicked = clickedWriteTarget(this.machine, this.root, this.clis.get(this.machine ?? ""));
    if (!clicked.root || !clicked.entry) return;
    const clickedRoot = clicked.root;
    const clickedKey = clicked.key;
    const clickedTarget = { machine: clicked.machine, entry: clicked.entry };
    const clickedSha = this.sha();
    this.pendingWrites += 1;
    this.busyCounts.set(noteKey, (this.busyCounts.get(noteKey) ?? 0) + 1);
    this.busy.add(noteKey);
    delete this.notes[noteKey];
    cx.notify();
    const finishBusy = () => {
      this.pendingWrites = Math.max(0, this.pendingWrites - 1);
      const next = (this.busyCounts.get(noteKey) ?? 1) - 1;
      if (next <= 0) {
        this.busyCounts.delete(noteKey);
        this.busy.delete(noteKey);
      } else {
        this.busyCounts.set(noteKey, next);
      }
    };
    const runOne = async (cx) => {
      const sameTarget = () => writeStillLands(this.machine, this.root, clickedKey);
      try {
        // The --expect guard always goes with the write. After a space switch it is the newest sha known for the
        // clicked machine's user file (an earlier queued write refreshes it), else the one seen at click time.
        const sha = sameTarget() ? this.sha() : (this.knownSha(clicked.machine) ?? clickedSha);
        const args = typeof argsOrFactory === "function" ? argsOrFactory(clickedRoot, sha) : argsOrFactory;
        const json = await this.call(args, clickedTarget);
        this.seq++;
        if (json.ok !== false) this.rememberSha(clicked.machine, json);
        if (!sameTarget()) {
          // The panel moved on: a failure on the clicked target still reaches the user, as a toast.
          if (json.ok === false) this.writeFailedElsewhere(clicked, json.error ?? "shepherd-config refused the change");
          return;
        }
        if (json.ok === false) {
          this.notes[noteKey] = {
            kind: "err",
            text: json.error ?? "shepherd-config refused the change",
            needsForce: json.needsForce === true,
          };
          if (noteKey === "budgets") {
            if (this.inputs.taskUsd) this.inputs.taskUsd.synced = "";
            if (this.inputs.dailyUsd) this.inputs.dailyUsd.synced = "";
            this.syncInputs();
          }
          if (/changed since it was read/.test(json.error ?? "")) this.refresh(cx);
        } else {
          if (Array.isArray(json.plans)) {
            this.data = json;
            this.syncInputs();
          }
          this.notes[noteKey] = { kind: json.note ? "warn" : "ok", text: json.note ?? "Saved." };
          if (done) done(json, cx);
        }
      } catch (e) {
        if (sameTarget()) {
          this.notes[noteKey] = { kind: "err", text: String(e?.message ?? e) };
        } else {
          this.writeFailedElsewhere(clicked, String(e?.message ?? e));
        }
      } finally {
        finishBusy();
        if (noteKey.startsWith("m:") && !this.busy.has(noteKey) && sameTarget()) this.settleModelFields(noteKey.slice(2));
        cx.notify();
      }
    };
    // Only the spawned task's own cx stays valid across awaits (the event's cx does not), so done() gets that one.
    const previous = this.writeQueue;
    let release;
    this.writeQueue = new Promise((resolve) => { release = resolve; });
    cx.spawn(async (cx) => {
      try {
        await previous;
        await runOne(cx);
      } finally {
        release();
      }
    });
  }

  note(key, kind, text, cx) {
    this.notes[key] = { kind, text };
    cx.notify();
  }

  sha() {
    return this.data?.files?.user?.sha256;
  }

  // The newest user-file sha seen per machine (from show and from each write's answer), so a write queued before
  // a space switch keeps its stale-write guard.
  rememberSha(machine, json) {
    const sha = json?.files?.user?.sha256;
    if (typeof sha !== "string" || !sha) return;
    if (!this.shaByMachine) this.shaByMachine = new Map();
    this.shaByMachine.set(machine ?? "", sha);
  }

  knownSha(machine) {
    return this.shaByMachine?.get(machine ?? "") ?? null;
  }

  writeFailedElsewhere(clicked, text) {
    const repo = String(clicked.root ?? "").split("/").pop() || clicked.root;
    const where = clicked.machine ? `${clicked.machine}: ${repo}` : repo;
    try {
      notify({ title: "Shepherd change not saved", body: `${where}: ${String(text).slice(0, 200)}`, level: "warning" });
    } catch { /* ignore notification errors */ }
  }

  // `retry` marks Enter: it sends a refused text again, which blur and closing never do.
  commit(name, cx, retry = false) {
    const d = this.data;
    if (!d) return;
    const [kind, key] = name.split(":");
    if (kind === "pi" || kind === "am") {
      // Only an edit is saved: a focused field is not followed, so unedited text may be older than the config. A
      // released field (synced null) was already dealt with when its editor closed.
      // While a write is queued its text is the baseline: blur, submit and closing may all report it, and going back to
      // the saved value is an edit.
      const { synced, tried, failed } = this.inputs[name];
      const baseline = this.busy.has(`m:${key}`) ? (tried ?? synced) : synced;
      if (baseline === null || this.text(name) === baseline) return;
      if (!retry && failed != null && this.text(name) === failed) return;
      // A Pi id is complete by itself, so it still saves while the Pi field is the one shown.
      const row = modelDataRow(d, key);
      const shown = this.draft[key]?.kind ?? row?.kind;
      if (row && this.inputs[name].owner !== this.modelOwner(row) && !(kind === "pi" && shown === "pi")) {
        this.modelConflict(name, cx);
        return;
      }
    }
    if (kind === "pi") this.saveModel(key, "pi", {}, cx);
    else if (kind === "am") {
      const row = modelDataRow(d, key);
      if (row?.kind === "agent") {
        this.saveModel(key, "agent", { agent: row.agent }, cx);
      }
    } else if (name === "base") this.saveBase(cx);
    else if (name === "taskUsd" || name === "dailyUsd") this.saveBudget(name, cx);
  }

  // `explicit` marks a dropdown pick: it pins an unset advisor even to the review model it already shows.
  saveModel(key, kind, pick, cx, explicit = false) {
    const row = modelDataRow(this.data, key);
    if (!row) return;
    const parts = { piText: this.text(`pi:${key}`), agentModel: this.text(`am:${key}`), ...pick };
    const r = modelValue(kind, parts);
    if (r.error) {
      if (kind === "pi" && parts.piText.trim() === "" && row.kind !== "pi") return;
      this.note(`m:${key}`, "err", r.error, cx);
      return;
    }
    // With a write queued, the row is not what the config will hold: the saved value must be written again.
    if (r.value === row.value && !(explicit && row.set === false) && !this.busy.has(`m:${key}`)) {
      delete this.notes[`m:${key}`];
      cx.notify();
      return;
    }
    const field = kind === "pi" ? `pi:${key}` : kind === "agent" ? `am:${key}` : null;
    if (field) {
      this.inputs[field].tried = this.text(field);
      this.inputs[field].failed = null;
    }
    // A kind picked while this write runs is a newer choice, so it stays.
    const draft = this.draft[key];
    this.mutate(`m:${key}`, (root, sha) => setArgv(root, modelConfigKey(key), r.value, sha), cx, () => {
      if (this.draft[key] === draft) delete this.draft[key];
    });
  }

  saveReviewers(nextList, cx) {
    const payload = nextList.length > 0 ? JSON.stringify(nextList) : "";
    this.mutate("reviewers", (root, sha) => setArgv(root, "review.reviewers", payload, sha), cx);
  }

  addReviewerModel(model, cx) {
    if (this.busy.has("reviewers")) return;
    const r = addReviewer(this.data?.reviewReviewers, model);
    if (r.error) {
      this.note("reviewers", "warn", r.error, cx);
      return;
    }
    const payload = JSON.stringify(r.next);
    this.mutate("reviewers", (root, sha) => setArgv(root, "review.reviewers", payload, sha), cx, () => this.clearReviewerPick());
  }

  addTypedReviewer(cx) {
    const source = this.reviewerSource;
    const agent = source.startsWith("agent:") ? source.slice("agent:".length) : null;
    if (!agent && source !== "pi") return;
    const text = this.text(agent ? "revAgentModel" : "revPi").trim();
    if (!text) return;
    const r = modelValue(agent ? "agent" : "pi", { agent, agentModel: text, piText: text });
    if (r.error) {
      this.note("reviewers", "err", r.error, cx);
      return;
    }
    this.addReviewerModel(r.value, cx);
  }

  saveIdleAction(action, cx) {
    if (action === this.data?.budgets?.idleAction) return;
    this.mutate("budgets", (root, sha) => setArgv(root, "budgets.idleAction", action, sha), cx);
  }

  toggleAgentBilling(agent, cx) {
    const current = this.data?.agentsBilling?.[agent] ?? "api";
    const next = current === "subscription" ? "api" : "subscription";
    this.mutate(`billing:${agent}`, (root, sha) => setArgv(root, `agents.${agent}.billing`, next, sha), cx);
  }

  saveBudget(name, cx) {
    const n = positive(this.text(name));
    const saved = this.data.budgets[name];
    if (n === null) {
      this.note("budgets", "err", "Enter a dollar amount greater than 0.", cx);
      this.inputs[name].synced = "";
      this.follow(name, numberText(saved));
      return;
    }
    if (n === saved) return;
    this.mutate("budgets", (root, sha) => setArgv(root, `budgets.${name}`, String(n), sha), cx);
  }

  saveBase(cx) {
    const d = this.data;
    const url = this.text("base").trim();
    if (!d.local.configured || url === d.local.baseUrl) return;
    if (url === "") {
      this.follow("base", d.local.baseUrl);
      return;
    }
    this.mutate("local", (root, sha) => setArgv(root, "local.baseUrl", url, sha), cx, (_j, cx) => this.detect(cx, true));
  }

  preset(url, cx) {
    this.inputs.base.state.set_value(url);
    if (this.data.local.configured) this.saveBase(cx);
    else cx.notify();
  }

  detect(cx, quiet) {
    const url = this.text("base").trim() || this.data?.local?.baseUrl || "";
    if (!url) {
      if (!quiet) this.note("local", "err", "Enter the server URL or pick a preset first.", cx);
      return;
    }
    const machine = this.machine;
    const root = this.root;
    const entry = this.clis.get(machine ?? "");
    if (!root || !entry) return;
    const key = targetKey(machine, root);
    if (this.busy.has("detect") && this.detectTargetKey === key) return;
    this.detectTargetKey = key;
    this.busy.add("detect");
    cx.notify();
    cx.spawn(async (cx) => {
      const json = await this.call(["local-detect", "--base-url", url, "--cwd", root], { machine, entry });
      if (this.root === null || targetKey(this.machine, this.root) !== key) return;
      this.busy.delete("detect");
      this.detected = json;
      if (json.ok !== false && json.reachable && json.baseUrl !== url && !this.inputs.base.focused) {
        this.inputs.base.state.set_value(json.baseUrl);
      }
      cx.notify();
    });
  }

  addLocal(m, cx) {
    const ctx = m.contextWindow ?? positive(this.text("ctx"));
    if (!ctx) {
      this.note("local", "err", "The server did not report a context window: enter one in the context field.", cx);
      return;
    }
    const url = this.detected?.baseUrl || this.text("base").trim();
    this.mutate(
      "local",
      (root, sha) => [
        "local-add",
        "--cwd",
        root,
        "--id",
        m.id,
        "--context-window",
        String(Math.round(ctx)),
        ...(url ? ["--base-url", url] : []),
        ...(sha ? ["--expect", sha] : []),
      ],
      cx,
      (_j, cx) => this.detect(cx, true),
    );
  }

  removeLocal(id, cx) {
    this.mutate(
      "local",
      (root, sha) => ["local-remove", "--cwd", root, "--id", id, ...(sha ? ["--expect", sha] : [])],
      cx,
      (_j, cx) => this.detect(cx, true),
    );
  }

  activate(id, cx) {
    this.mutate(`p:${id}`, (root) => ["plan-activate", "--cwd", root, "--id", id], cx);
  }

  closePlan(id, force, cx) {
    this.mutate(`p:${id}`, (root) => ["plan-close", "--cwd", root, "--id", id, ...(force ? ["--force"] : [])], cx);
  }

  openDoc(file) {
    if (!file) return;
    openOverlay({
      kind: "window",
      mod: "shepherd-viewer",
      key: "shepherd-viewer",
      props: { file, on: this.target?.machine ?? this.machine ?? null },
      width: 780,
      height: 640,
    });
  }

  approvePlan(id, cx) {
    this.mutate("cockpit", (root) => ["plan-approve", "--cwd", root, "--id", id], cx);
  }

  pauseBuild(id, cx) {
    this.mutate("cockpit", (root) => ["build-pause", "--cwd", root, ...(id ? ["--id", id] : [])], cx);
  }

  // Build is typed into the space's main agent session (Claude Code, Codex, ...), so ticket sub-agents hang under that terminal
  // and their permission prompts can be answered there. Never a paneless `hc run`.
  startBuild(cx) {
    if (!this.root) return;
    const target = buildTarget({ agents: agents(), workers: filterShepherdTerminals(terminals()).map((w) => w.address), focused: focused(), machine: this.machine });
    if (target.error) {
      notify({ title: "Shepherd build not started", body: target.error, level: "warning" });
      return;
    }
    this.launchAction("build", target.argv, cx, { pane: target.pane });
  }

  runShepherdAction(action, args, cx, options = {}) {
    const { machine, root } = this;
    if (!root) return;
    const entry = this.clis.get(machine ?? "") ?? null;
    this.launchAction(action, shepherdActionArgv({ root, machine, entry, action, args }), cx, options);
  }

  launchAction(action, argv, cx, { pane, peek } = {}) {
    if (this.busy.has("cockpit")) return;
    this.busy.add("cockpit");
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        const r = await exec("hc", argv, { timeout: 15000 });
        if (r.code !== 0) throw new Error((r.stderr || r.stdout || `exit ${r.code}`).trim().slice(0, 200));
        try {
          if (pane) run("pane.focus", { pane });
          if (peek) {
            const { address } = JSON.parse(r.stdout);
            if (address) run("terminal.peek", { terminal: address });
          }
        } catch { /* The command succeeded even if the terminal cannot be shown. */ }
        if (action !== "build") this.checkSubAgentAlerts(cx);
      } catch (e) {
        notify({ title: `Shepherd ${action} failed`, body: String(e?.message ?? e), level: "error" });
      } finally {
        this.busy.delete("cockpit");
        cx.notify();
      }
    });
  }

  openOrJumpSpace(name, folder) {
    if (!folder) return;
    const machine = this.machine;
    const match = findSpace(spaces(), machine, folder);
    if (match) run("space.select", { id: match.id });
    else run("space.new", { name, folder, ...(machine ? { machine } : {}) });
  }

  toggle(id, cx) {
    if (id === "models" && !this.collapsed[id] && this.editingModel) this.closeModelEditor(this.editingModel, cx);
    this.collapsed[id] = !this.collapsed[id];
    try {
      localStorage.setItem("collapsed", JSON.stringify(this.collapsed));
    } catch { /* not persisted */ }
    cx.notify();
  }

  // ---- reusable UI primitives

  icon(name, size, color) {
    const src = name.includes("/") ? name : `${ICON_DIR}/${name}.svg`;
    return svg(src).size(size).flex_none().text_color(color);
  }

  // Button from gpui-base is unstyled, and gives the tab stop, the disabled state and Enter/Space as an on_click.
  button(id, label, t, { selected, disabled, accent, onClick, tooltip, ariaLabel, icon }) {
    const color = disabled ? t.dim : accent ? (t.accent_foreground ?? t.foreground) : selected ? t.foreground : t.muted;
    return Button.new(id)
      .disabled(!!disabled)
      .accessibility_label(ariaLabel ?? tooltip ?? label)
      .flex()
      .items_center()
      .justify_center()
      .gap(4)
      .px(6)
      .py(1)
      .rounded(4)
      .border(1)
      .border_color(NO_RING)
      .text_size(11)
      .flex_none()
      .bg(accent ? t.accent : selected ? t.selected : t.raised)
      .text_color(color)
      .focus((s) => s.border_color(t.foreground))
      .when(!!tooltip, (el) => el.tooltip(tooltip))
      .when(!disabled, (el) => el.cursor_pointer().hover((s) => s.bg(accent ? t.accent : t.hover)).on_click(onClick))
      .when(!!icon, (el) => el.child(this.icon(icon, 12, color)))
      .child(label);
  }

  iconButton(id, name, t, { selected, disabled, dimmed, accent, onClick, tooltip, ariaLabel, size = 12 }) {
    const color = disabled || dimmed ? t.dim : accent ? (t.accent_foreground ?? t.foreground) : selected ? t.foreground : t.muted;
    return Button.new(id)
      .disabled(!!disabled)
      .accessibility_label(ariaLabel ?? tooltip ?? name)
      .flex()
      .items_center()
      .justify_center()
      .p(4)
      .rounded(4)
      .border(1)
      .border_color(NO_RING)
      .flex_none()
      .bg(accent ? t.accent : selected ? t.selected : t.raised)
      .text_color(color)
      .focus((s) => s.border_color(t.foreground))
      .when(!!tooltip, (el) => el.tooltip(tooltip))
      .when(!disabled, (el) => el.cursor_pointer().hover((s) => s.bg(accent ? t.accent : t.hover)).on_click(onClick))
      .child(this.icon(name, size, color));
  }

  input(name, t, busy) {
    return Input.new(this.inputs[name].state)
      .disabled(!!busy)
      .h(26)
      .px(7)
      .items_center()
      .rounded(4)
      .border(1)
      .border_color(t.input)
      .bg(t.background)
      .text_color(t.foreground)
      .text_size(12);
  }

  numberInput(name, t, busy, onStep) {
    return div()
      .w(104)
      .child(
        NumberInput.new(this.inputs[name].state)
          .id(`num-${name}`)
          .disabled(!!busy)
          .h(26)
          .px(7)
          .items_center()
          .rounded(4)
          .border(1)
          .border_color(t.input)
          .bg(t.background)
          .text_color(t.foreground)
          .text_size(12)
          .on_step((action, cx) => onStep(action === "increment" ? 1 : -1, cx))
          .controls_right()
          .decrement_button(div().px(5).text_size(12).text_color(t.muted).child("−"))
          .increment_button(div().px(5).text_size(12).text_color(t.muted).child("+")),
      );
  }

  stepBudget(name, dir, cx) {
    const cur = positive(this.text(name)) ?? this.data.budgets[name];
    const next = Math.max(1, Math.round((cur + dir) * 100) / 100);
    this.inputs[name].state.set_value(String(next));
    this.saveBudget(name, cx);
  }

  agentIcon(agentName, t) {
    const meta = this.agentMeta.get(agentName);
    if (!meta?.icon) return null;
    return meta.tint
      ? svg(meta.icon).size(12).text_color(t.muted)
      : image(meta.icon).size(12);
  }

  agentItem(name, t) {
    const meta = this.agentMeta.get(name);
    const installed = meta ? meta.installed : undefined;
    const b = this.data.agentsBilling?.[name] ?? "api";
    return {
      value: name,
      label: meta?.name ? `${name} (${meta.name})` : name,
      icon: this.agentIcon(name, t),
      badge: installed === false ? "missing" : b === "subscription" ? "sub" : installed ? "ready" : undefined,
      badgeColor: installed === false ? t.blocked : b === "subscription" ? t.accent : t.done,
    };
  }

  openDropdown(id, items, currentValue, cx) {
    this.openSelect = id;
    const idx = Math.max(0, items.findIndex((item) => item.value === currentValue));
    this.highlightIdx = idx;
    const handles = this.focusHandles[id];
    if (handles) {
      handles.list.focus();
      if (items.length > 0) handles.scroll.scroll_to_item(idx);
    }
    cx.notify();
  }

  closeDropdown(id, cx, refocusTrigger = false) {
    if (this.openSelect === id) this.openSelect = null;
    if (refocusTrigger) this.focusHandles[id]?.trigger?.focus();
    cx.notify();
  }

  // Native gpui-base Select + Popup dropdown with scrollable list, ScrollHandle keyboard tracking, and click-outside dismissal.
  selectDropdown(id, displayLabel, items, currentValue, t, { disabled, onSelect, width }) {
    const handles = this.focusHandles[id];
    const open = this.openSelect === id && !disabled;
    const trigger = h_flex()
      .id(`sel-trig-${id}`)
      .track_focus(handles.trigger)
      .h(26)
      .px(8)
      .gap(6)
      .items_center()
      .rounded(4)
      .border(1)
      .border_color(open ? t.accent : t.input)
      .bg(t.background)
      .text_size(11)
      .text_color(disabled ? t.dim : t.foreground)
      .when(!disabled, (el) =>
        el
          .hover((s) => s.bg(t.hover))
          .focus((s) => s.border_color(t.foreground))
          .on_mouse_down("left", () => {
            // If on_mouse_down_out just closed this exact dropdown on this press, consume the follow-up click so it stays closed.
            if (this.outClosedId === id) {
              this.suppressTriggerClick = id;
              this.outClosedId = null;
            }
          })
          .on_click((_e, cx) => {
            if (this.suppressTriggerClick === id) {
              this.suppressTriggerClick = null;
              return;
            }
            if (open) this.closeDropdown(id, cx, true);
            else this.openDropdown(id, items, currentValue, cx);
          }),
      )
      .child(div().flex_1().min_w(0).truncate().child(displayLabel))
      .child(this.icon(open ? "chevron-up" : "chevron-down", 12, t.dim));

    // Exact height: sum per-row heights + 2px gaps between rows + 8px vertical padding + 2px borders, capped at 280px.
    const rowsHeight = items.reduce((sum, item) => sum + (item.sub ? 38 : 26), 0) + Math.max(0, items.length - 1) * 2;
    const listH = Math.min(280, Math.max(36, rowsHeight + 10));
    const scrollId = `sel-scroll-${id}`;
    const scrollEl = v_flex()
      .id(scrollId)
      .size_full()
      .overflow_y_scroll()
      .track_scroll(handles.scroll)
      .p(4)
      .pr(10)
      .gap(2)
      .children(
        items.length === 0
          ? [div().px(6).py(4).text_size(11).text_color(t.muted).child("No options")]
          : items.map((item, idx) => {
              const active = item.value === currentValue;
              const hi = idx === this.highlightIdx;
              const row = h_flex()
                .id(`sel-opt-${id}-${idx}`)
                .role("list_box_option")
                .flex_none()
                .gap(6)
                .px(6)
                .py(4)
                .rounded(4)
                .items_center()
                .when(active || hi, (el) => el.bg(active ? t.selected : t.hover))
                .hover((s) => s.bg(t.hover))
                .on_click((_e, cx) => {
                  if (disabled) return;
                  this.closeDropdown(id, cx, true);
                  onSelect(item.value, cx);
                });
              if (hi) row.aria_active_descendant();
              if (item.icon) row.child(item.icon);
              row.child(
                v_flex()
                  .flex_1()
                  .min_w(0)
                  .child(div().truncate().text_size(11).text_color(t.foreground).child(item.label))
                  .when(!!item.sub, (el) => el.child(div().truncate().text_size(10).text_color(t.muted).child(item.sub))),
              );
              if (item.badge) {
                row.child(div().px(4).py(1).rounded(3).bg(t.raised).text_size(9).text_color(item.badgeColor ?? t.muted).child(item.badge));
              }
              return row;
            }),
      );

    const listEl = div()
      .id(`sel-list-${id}`)
      .relative()
      .w(width ?? 270)
      .h(listH)
      .rounded(6)
      .bg(t.popover ?? t.raised)
      .border(1)
      .border_color(t.border)
      .shadow_md()
      .track_focus(handles.list)
      .on_mouse_down_out((_e, cx) => {
        if (this.openSelect === id) {
          this.outClosedId = id;
          this.openSelect = null;
          cx.notify();
        }
      })
      .on_key_down((e, cx) => {
        if (e.key === "escape") {
          cx.stop_propagation();
          this.closeDropdown(id, cx, true);
          return;
        }
        if (items.length === 0) return;
        if (e.key === "down") {
          cx.stop_propagation();
          this.highlightIdx = (this.highlightIdx + 1) % items.length;
          handles.scroll.scroll_to_item(this.highlightIdx);
          cx.notify();
        } else if (e.key === "up") {
          cx.stop_propagation();
          this.highlightIdx = (this.highlightIdx - 1 + items.length) % items.length;
          handles.scroll.scroll_to_item(this.highlightIdx);
          cx.notify();
        } else if (e.key === "enter") {
          cx.stop_propagation();
          const chosen = items[this.highlightIdx];
          this.closeDropdown(id, cx, true);
          if (chosen && !disabled) onSelect(chosen.value, cx);
        }
      })
      .child(scrollEl)
      .child(Scrollbar.vertical(scrollId).absolute().inset_0());

    return Select.new(`sel-${id}`)
      .accessibility_label(displayLabel)
      .open(open)
      .track_focus(handles.trigger)
      .content_focus_handle(handles.list)
      .on_open_change((nextOpen, cx) => {
        if (nextOpen) {
          if (!disabled) this.openDropdown(id, items, currentValue, cx);
        } else if (this.openSelect === id) {
          this.closeDropdown(id, cx, false);
        }
      })
      .child(
        Popup.new(`sel-pop-${id}`, trigger)
          .anchor("bottom_left")
          .when(open, (el) => el.content(listEl)),
      );
  }

  noteLine(key, t) {
    const n = this.notes[key];
    if (!n) return null;
    const color = { ok: t.done, warn: t.working, err: t.blocked }[n.kind];
    return div().text_size(11).text_color(color).child(n.text);
  }

  section(id, title, summary, body, t) {
    const open = !this.collapsed[id];
    return v_flex()
      .id(`sec-${id}`)
      .border_b(1)
      .border_color(t.border)
      .child(
        Button.new(`sec-head-${id}`)
          .accessibility_label(`${title}, ${open ? "open" : "closed"}${summary.text ? `, ${summary.text}` : ""}`)
          .flex()
          .flex_row()
          .gap(6)
          .pl(9)
          .pr(SCROLL_GUTTER - 1)
          .py(6)
          .items_center()
          .border(1)
          .border_color(NO_RING)
          .cursor_pointer()
          .focus((s) => s.border_color(t.foreground))
          .hover((s) => s.bg(t.hover))
          .on_click((_e, cx) => this.toggle(id, cx))
          .child(this.icon(open ? "chevron-down" : "chevron-right", 12, t.dim))
          .child(div().font_semibold().text_size(12).child(title))
          .child(div().flex_1())
          .child(
            div()
              .text_size(11)
              .text_color(summary.color ?? t.muted)
              .when(!!summary.tooltip, (el) => el.tooltip(summary.tooltip))
              .child(summary.text ?? ""),
          ),
      )
      .when(open, (el) => el.child(v_flex().gap(8).pl(10).pr(SCROLL_GUTTER).pb(10).child(body())));
  }

  // ---- live sub-agent activity strip

  liveSubAgentsBar(t) {
    let active = [];
    try {
      active = filterShepherdTerminals(terminals()).filter((term) => stripInTarget(term, this.machine, this.root));
    } catch {
      return null;
    }
    if (active.length === 0) return null;
    const waiting = active.filter((term) => term.status === "blocked").length;
    const scrollId = "sub-agents-list";
    const rows = active.map((term) => {
      const st = term.status ?? "working";
      const color = st === "blocked" ? t.blocked : st === "done" ? t.done : st === "working" ? t.working : t.muted;
      const dot = div().size(7).rounded(4).bg(color);
      const label = term.labels?.["shepherd.ticket"]
        ? `ticket ${term.labels["shepherd.ticket"]}`
        : term.labels?.["shepherd.review"]
          ? "review"
          : term.labels?.["shepherd.review-fix"]
            ? "review fix"
            : term.labels?.["shepherd.ticket-review"]
              ? `review #${term.labels["shepherd.ticket-review"]}`
              : term.labels?.["shepherd.action"]
                ? `shepherd ${term.labels["shepherd.action"]}`
                : term.name || term.address;
      return h_flex()
        .id(`subagent-${term.address}`)
        .flex_none()
        .gap(6)
        .px(6)
        .py(4)
        .rounded(4)
        .bg(t.raised)
        .items_center()
        .child(dot)
        .child(
          v_flex()
            .flex_1()
            .min_w(0)
            .child(div().truncate().text_size(11).font_semibold().child(label))
            .child(div().truncate().text_size(10).text_color(color).child(`${st}${term.program?.name ? ` · ${term.program.name}` : ""}`)),
        )
        .child(this.button(`peek-${term.address}`, st === "blocked" ? "Answer" : "Peek", t, { selected: st === "blocked", disabled: false, onClick: () => run("terminal.peek", { terminal: term.address }) }))
        .child(this.button(`keep-${term.address}`, "Keep", t, { selected: false, disabled: false, onClick: () => run("terminal.keep", { terminal: term.address }) }));
    });
    return v_flex()
      .id("sub-agents-strip")
      .flex_none()
      .gap(4)
      .px(10)
      .py(6)
      .border_b(1)
      .border_color(t.border)
      .bg(t.chrome ?? t.surface)
      .child(
        h_flex()
          .gap(6)
          .items_center()
          .child(div().text_size(10).font_semibold().text_color(t.muted).child(waiting ? `${waiting} waiting for you` : `Agents (${active.length})`)),
      )
      .child(
        v_flex()
          .relative()
          .max_h(SUB_AGENT_LIST_MAX_H)
          .child(
            v_flex()
              .id(scrollId)
              .max_h(SUB_AGENT_LIST_MAX_H)
              .min_h(0)
              .overflow_y_scroll()
              .gap(4)
              .when(active.length > 4, (el) => el.pr(8))
              .children(rows),
          )
          .child(Scrollbar.vertical(scrollId).absolute().inset_0()),
      );
  }

  // ---- phase-aware quick actions cockpit bar

  cockpitBar(current, d, t) {
    const actions = [];
    const cockpitBusy = this.busy.has("cockpit");
    let needsApproval = false;
    if (d.planFile) {
      actions.push({ id: "qa-plan", label: "Plan", onClick: () => this.openDoc(d.planFile) });
    }
    if (current) {
      const doneAll = current.ticketsTotal > 0 && current.ticketsDone >= current.ticketsTotal;
      needsApproval = current.phase === "AWAITING_PLAN_APPROVAL" && current.approved === false;
      if (needsApproval) {
        actions.push({
          id: "qa-approve",
          label: "Approve",
          accent: true,
          onClick: (_e, cx) => this.approvePlan(current.id, cx),
        });
      } else if (d.liveBuild && !d.buildClaimRunning) {
        actions.push({
          id: "qa-pause",
          label: "Pause",
          onClick: (_e, cx) => this.pauseBuild(current.id, cx),
        });
      } else if (
        !d.liveBuild &&
        ((current.phase === "AWAITING_PLAN_APPROVAL" && current.approved !== false) ||
          current.phase === "PAUSED" ||
          (current.phase === "IMPLEMENTING" && !doneAll))
      ) {
        actions.push({
          id: "qa-build",
          label: current.phase === "PAUSED" ? "Resume" : "Build",
          accent: true,
          onClick: (_e, cx) => this.startBuild(cx),
        });
      }
      if (doneAll || current.phase === "REVIEWING") {
        actions.push({
          id: "qa-review",
          label: "Review",
          accent: !d.latestReviewFile || d.reviewStale || d.reviewPassed === false,
          onClick: (_e, cx) => this.runShepherdAction("review", ["review"], cx),
        });
      }
      if (d.latestReviewFile) {
        actions.push({ id: "qa-vrev", label: "Report", onClick: () => this.openDoc(d.latestReviewFile) });
      }
      if (d.latestReviewFile && !d.reviewStale && (d.reviewFindings > 0 || d.reviewPassed === false)) {
        actions.push({
          id: "qa-fix",
          label: "Fix",
          onClick: (_e, cx) => this.runShepherdAction("fix", ["fix", "--tab"], cx),
        });
      }
      if (doneAll) {
        actions.push({
          id: "qa-ship",
          label: "Ship",
          onClick: (_e, cx) => this.runShepherdAction("ship", ["ship"], cx, { peek: true }),
        });
      }
    }
    actions.push({
      id: "qa-clean",
      label: "Preview cleanup",
      tooltip: "Lists what cleanup would remove. Deletes nothing.",
      onClick: (_e, cx) => this.runShepherdAction("cleanup", ["cleanup", "--dry-run"], cx, { peek: true }),
    });

    const ctx = d.sessionContext;
    const ctxPill = formatCtxPill(ctx);
    const ctxTip = ctxPill
      ? `${ctx.contextTokens.toLocaleString("en-US")} tokens in the last session; prompt cache is ${ctx.warm ? "warm" : "cold"}${typeof ctx.idleMinutes === "number" && ctx.idleMinutes > 0 ? ` (${ctx.idleMinutes}m idle)` : ""}`
      : "";
    const approvalLine = needsApproval ? approvalText(d.approval) : "";
    const note = this.noteLine("cockpit", t);
    return v_flex()
      .id("cockpit-bar")
      .gap(4)
      .px(10)
      .py(5)
      .border_b(1)
      .border_color(t.border)
      .child(
        h_flex()
          .gap(4)
          .flex_wrap()
          .items_center()
          .children(actions.map((a) => this.button(a.id, a.label, t, { selected: false, disabled: cockpitBusy, accent: a.accent, tooltip: a.tooltip, onClick: a.onClick })))
          .child(div().flex_1())
          .when(!!ctxPill, (el) =>
            el.child(
              div()
                .id("ctx-pill")
                .px(5)
                .py(1)
                .rounded(4)
                .bg(t.raised)
                .text_size(10)
                .text_color(ctx.warm ? t.done : t.working)
                .tooltip(ctxTip)
                .child(ctxPill),
            ),
          ),
      )
      .when(!!approvalLine, (el) =>
        el.child(
          div()
            .id("cockpit-approval")
            .text_size(11)
            .text_color(t.muted)
            .child(approvalLine),
        ),
      )
      .when(!!note, (el) => el.child(note));
  }

  // ---- expandable interactive ticket progress board: the bar is pinned, the rows scroll with the sections

  ticketColor(status, t) {
    return status === "done" ? t.done : status === "in-progress" ? t.working : status === "failed" ? t.blocked : null;
  }

  ticketMarker(status, t, segment = false) {
    const color = this.ticketColor(status, t);
    const el = segment ? div().flex_1().h(6).rounded(2) : div().size(6).rounded(3).flex_none();
    return color ? el.bg(color) : el.border(1).border_color(t.muted);
  }

  ticketBar(t) {
    const tickets = this.data?.activeTickets ?? [];
    if (tickets.length === 0) return null;
    const ticketsDone = tickets.filter((tk) => tk.status === "done").length;
    const ticketsFailed = tickets.filter((tk) => tk.status === "failed").length;
    const label = ticketsText({ ticketsDone, ticketsTotal: tickets.length, ticketsFailed });
    return v_flex()
      .id("ticket-board")
      .flex_none()
      .px(10)
      .py(6)
      .border_b(1)
      .border_color(t.border)
      .child(
        Button.new("ticket-bar-toggle")
          .accessibility_label(`Tickets, ${this.ticketsOpen ? "open" : "closed"}, ${ticketsDone} of ${tickets.length} done${ticketsFailed > 0 ? `, ${ticketsFailed} failed` : ""}`)
          .flex()
          .flex_row()
          .gap(6)
          .items_center()
          .rounded(4)
          .border(1)
          .border_color(NO_RING)
          .cursor_pointer()
          .focus((s) => s.border_color(t.foreground))
          .hover((s) => s.bg(t.hover))
          .on_click((_e, cx) => {
            this.ticketsOpen = !this.ticketsOpen;
            // The rows open at the top of the scroll area: show them even when it is scrolled down.
            if (this.ticketsOpen) this.bodyScroll.scroll_to_item(0);
            cx.notify();
          })
          .child(
            h_flex()
              .flex_1()
              .min_w(0)
              .gap(2)
              .h(6)
              .children(tickets.map((tk) => this.ticketMarker(tk.status, t, true))),
          )
          .child(
            h_flex()
              .gap(3)
              .items_center()
              .flex_none()
              .child(this.icon(this.ticketsOpen ? "chevron-down" : "chevron-right", 12, t.dim))
              .child(div().text_size(10).text_color(t.muted).child(label)),
          ),
      );
  }

  ticketRows(t) {
    const tickets = this.data?.activeTickets ?? [];
    if (!this.ticketsOpen || tickets.length === 0) return null;
    // Only a live claim means a build is running: its marker (liveBuild) also outlives a build that was killed.
    const live = Boolean(this.data?.buildClaimRunning);
    return v_flex()
      .id("ticket-rows")
      .flex_none()
      .gap(3)
      .pl(10)
      .pr(SCROLL_GUTTER)
      .py(6)
      .border_b(1)
      .border_color(t.border)
      .children(
        tickets.map((tk) => {
          const meta = ticketMeta(tk, live);
          const metaColor = tk.status === "failed" ? t.blocked : tk.status === "in-progress" && live ? t.working : t.muted;
          const sub = [
            tk.difficulty,
            tk.model,
            tk.review && tk.review !== "-" ? `rev ${tk.review}` : "",
            tk.commit,
          ]
            .filter(Boolean)
            .join(" · ");
          return v_flex()
            .id(`tk-${tk.id}`)
            .gap(2)
            .px(6)
            .py(4)
            .rounded(4)
            .bg(t.raised)
            .child(
              h_flex()
                .gap(6)
                .items_center()
                .child(this.ticketMarker(tk.status, t))
                .child(div().w(20).flex_none().font_semibold().text_size(10).text_color(t.muted).child(tk.id))
                .child(
                  div()
                    .flex_1()
                    .min_w(0)
                    .truncate()
                    .text_size(11)
                    .when(!!tk.title, (el) => el.tooltip(tk.title))
                    .child(tk.title),
                ),
            )
            .child(
              v_flex()
                .pl(38)
                .min_w(0)
                .gap(1)
                .child(div().text_size(10).text_color(metaColor).child(meta))
                .when(!!sub, (el) => el.child(div().truncate().text_size(10).text_color(t.muted).child(sub)))
                .when(!!tk.error, (el) => el.child(div().text_size(10).text_color(t.blocked).child(tk.error))),
            );
        }),
      );
  }

  // ---- models

  // Closing commits typed text as blur does (once), then lets the fields follow the saved values again.
  closeModelEditor(key, cx) {
    const row = modelDataRow(this.data, key);
    if (row) {
      const shown = this.draft[key]?.kind ?? row.kind;
      for (const [name, kind] of [[`pi:${key}`, "pi"], [`am:${key}`, "agent"]]) {
        // A field hidden because the role was switched elsewhere still holds what was typed: commit() reports it.
        const slot = this.inputs[name];
        if (shown !== kind && slot.owner === this.modelOwner(row)) continue;
        this.commit(name, cx);
      }
    }
    delete this.draft[key];
    delete this.typedModel[key];
    this.releaseModelFields(key);
    if (!this.busy.has(`m:${key}`)) this.followModel(key);
    if (this.openSelect?.split(":")[1] === key) this.openSelect = null;
    if (this.editingModel === key) this.editingModel = null;
    cx.notify();
  }

  // Switching kinds unmounts the shown field, which may emit no blur: what was typed there is saved first.
  switchModelKind(key, id, cx) {
    const row = modelDataRow(this.data, key);
    const shown = this.draft[key]?.kind ?? row.kind;
    if (id !== shown) {
      const name = shown === "pi" ? `pi:${key}` : shown === "agent" ? `am:${key}` : null;
      if (name) {
        this.commit(name, cx);
        this.inputs[name].focused = false;
      }
    }
    // While a write runs the saved kind may be about to change, so the choice is kept even when it matches it.
    if (id === row.kind && !this.busy.has(`m:${key}`)) delete this.draft[key];
    else this.draft[key] = { kind: id };
    cx.notify();
  }

  toggleModelEditor(key, cx) {
    const open = this.editingModel;
    if (open) this.closeModelEditor(open, cx);
    if (open !== key) this.editingModel = key;
    cx.notify();
  }

  // One summary line per role; the editor is drawn under the line of the one role being edited.
  modelRow(key, t) {
    const row = modelDataRow(this.data, key);
    const open = this.editingModel === key;
    const summary = key === "advisor" && row.set === false ? "follows review" : modelSummary(row);
    const note = this.noteLine(`m:${key}`, t);
    return v_flex()
      .id(`model-${key}`)
      .gap(4)
      .child(
        Button.new(`model-head-${key}`)
          .accessibility_label(`${key}, ${summary}, ${row.source}, ${open ? "open" : "closed"}`)
          .flex()
          .flex_row()
          .gap(6)
          .py(2)
          .items_center()
          .rounded(4)
          .border(1)
          .border_color(NO_RING)
          .cursor_pointer()
          .focus((s) => s.border_color(t.foreground))
          .hover((s) => s.bg(t.hover))
          .on_click((_e, cx) => this.toggleModelEditor(key, cx))
          .child(div().w(52).flex_none().font_semibold().text_size(12).child(key))
          // An open editor shows the model itself, so its line leaves it out.
          .child(div().flex_1().min_w(0).truncate().text_size(11).when(!open, (el) => el.tooltip(summary).child(summary)))
          .child(div().flex_none().text_size(10).text_color(row.source === "project" ? t.working : t.muted).child(row.source))
          .child(this.icon(open ? "chevron-down" : "chevron-right", 12, t.dim)),
      )
      .when(open, (el) => el.child(this.modelEditor(key, t)))
      .when(!!row.problem, (el) => el.child(div().text_size(11).text_color(t.blocked).child(row.problem)))
      .when(!!note, (el) => el.child(note));
  }

  // The free-text id field, or the button that asks for it. It is drawn unasked when the dropdown cannot offer the
  // saved id, and stays while it is focused or holds unsaved text, so a refresh never takes typing away.
  typedIdShown(key, name, unlisted) {
    const row = modelDataRow(this.data, key);
    return this.typedModel[key] || unlisted || this.inputs[name].focused || this.text(name) !== this.savedModelText(name.split(":")[0], row);
  }

  typedIdField(key, name, shown, t, busy) {
    if (shown) return this.input(name, t, busy);
    return h_flex().child(
      this.button(`type-${key}`, "Type an id", t, {
        onClick: (_e, cx) => {
          this.typedModel[key] = true;
          cx.notify();
        },
      }),
    );
  }

  modelEditor(key, t) {
    const d = this.data;
    const row = modelDataRow(d, key);
    const kind = this.draft[key]?.kind ?? row.kind;
    const busy = this.busy.has(`m:${key}`);
    const unsaved = kind !== row.kind;
    let editor;

    if (kind === "pi") {
      const split = splitThinking(row.kind === "pi" ? row.value : this.text(`pi:${key}`));
      const piOptions = piModelItems(this.catalog?.piModels);
      const thinkOptions = THINKING_LEVELS.map((lvl) => ({ value: lvl, label: lvl === "default" ? "thinking: default" : `thinking: ${lvl}` }));
      const savedBase = row.kind === "pi" ? splitThinking(row.value).base : "";
      const unlisted = piOptions.length === 0 || (!!savedBase && !piOptions.some((o) => o.value === savedBase));
      // The id shows once: in the field when that is drawn, else on the dropdown.
      const typed = this.typedIdShown(key, `pi:${key}`, unlisted);
      editor = v_flex()
        .gap(4)
        .child(
          h_flex()
            .gap(4)
            .items_center()
            .child(
              div()
                .flex_1()
                .when(piOptions.length > 0, (el) =>
                  el.child(
                    this.selectDropdown(`pi:${key}`, (!typed && split.base) || "Pick Pi model…", piOptions, split.base, t, {
                      disabled: busy,
                      onSelect: (val, cx) => {
                        const full = withThinking(val, split.thinking);
                        this.inputs[`pi:${key}`].state.set_value(full);
                        this.inputs[`pi:${key}`].synced = full;
                        this.saveModel(key, "pi", { piText: full }, cx, true);
                      },
                    }),
                  ),
                ),
            )
            .child(
              div()
                .w(116)
                .child(
                  this.selectDropdown(`think:${key}`, split.thinking === "default" ? "think: auto" : `:${split.thinking}`, thinkOptions, split.thinking, t, {
                    disabled: busy || !split.base,
                    width: 140,
                    onSelect: (lvl, cx) => {
                      const full = withThinking(split.base, lvl);
                      if (!full) return;
                      this.inputs[`pi:${key}`].state.set_value(full);
                      this.inputs[`pi:${key}`].synced = full;
                      this.saveModel(key, "pi", { piText: full }, cx, true);
                    },
                  }),
                ),
            ),
        )
        .child(this.typedIdField(key, `pi:${key}`, typed, t, busy));
    } else if (kind === "local") {
      const ids = d.local.models.map((m) => m.id);
      const localItems = d.local.models.map((m) => ({ value: m.id, label: m.id, sub: `${ctxText(m.contextWindow)} context` }));
      editor =
        ids.length === 0
          ? div().text_size(11).text_color(t.muted).child("No local models yet: add one under Local model (runs via Pi worker).")
          : v_flex()
              .gap(3)
              .child(
                this.selectDropdown(`local:${key}`, row.kind === "local" && row.id ? row.id : "Pick local model…", localItems, row.kind === "local" ? row.id : "", t, {
                  disabled: busy,
                  onSelect: (id, cx) => this.saveModel(key, "local", { localId: id }, cx, true),
                }),
              )
              .child(div().text_size(10).text_color(t.muted).child("Runs via Pi worker against your local server."));
    } else {
      const selectedAgent = row.kind === "agent" ? row.agent : "";
      const supportsModelFlag = !selectedAgent || (d.agentsWithModelFlag ?? []).includes(selectedAgent);
      const billing = selectedAgent ? (d.agentsBilling?.[selectedAgent] ?? "api") : null;
      const agentItems = d.agents.map((name) => this.agentItem(name, t));
      const catEntry = selectedAgent ? this.catalog?.agents?.[selectedAgent] : undefined;
      const modelOptions = agentModelItems(catEntry?.models).map((item) => ({ ...item, badgeColor: t.done }));
      const savedModel = row.kind === "agent" ? (row.agentModel ?? "") : "";
      const unlisted = !catEntry?.models?.length || (!!savedModel && !modelOptions.some((o) => o.value === savedModel));

      const typed = !!selectedAgent && this.typedIdShown(key, `am:${key}`, unlisted);

      editor = v_flex()
        .gap(4)
        .child(
          h_flex()
            .gap(4)
            .items_center()
            .child(
              div()
                .flex_1()
                .child(
                  this.selectDropdown(`agent:${key}`, selectedAgent || "Pick agent…", agentItems, selectedAgent, t, {
                    disabled: busy,
                    onSelect: (name, cx) => {
                      const pick = agentPick(row, name);
                      const slot = this.inputs[`am:${key}`];
                      if (pick.agentModel === "" && slot) {
                        slot.state.set_value("");
                        slot.synced = "";
                      }
                      this.saveModel(key, "agent", pick, cx, true);
                    },
                  }),
                ),
            )
            .when(!!selectedAgent, (el) =>
              el.child(
                this.button(`bill-${key}`, billing === "subscription" ? "Sub ($0)" : "API", t, {
                  selected: billing === "subscription",
                  disabled: this.busy.has(`billing:${selectedAgent}`),
                  tooltip:
                    billing === "subscription"
                      ? "Billed as subscription ($0). Click for API token billing"
                      : "Billed per API token. Click for subscription ($0)",
                  onClick: (_e, cx) => this.toggleAgentBilling(selectedAgent, cx),
                }),
              ),
            ),
        )
        .when(supportsModelFlag, (el) =>
          el
            .child(
              h_flex()
                .gap(4)
                .items_center()
                .child(
                  div()
                    .flex_1()
                    .child(
                      this.selectDropdown(
                        `am:${key}`,
                        !typed && savedModel ? savedModel : "Pick model…",
                        modelOptions,
                        row.kind === "agent" ? (row.agentModel ?? "") : "",
                        t,
                        {
                          disabled: busy || !selectedAgent,
                          onSelect: (modelId, cx) => {
                            const slot = this.inputs[`am:${key}`];
                            if (slot) {
                              slot.state.set_value(modelId);
                              slot.synced = modelId;
                            }
                            this.saveModel(key, "agent", { agent: selectedAgent, agentModel: modelId }, cx, true);
                          },
                        },
                      ),
                    ),
                )
                .child(
                  this.iconButton(`ref-am-${key}`, "refresh", t, {
                    tooltip: "Refresh the model list",
                    disabled: this.busy.has("catalog"),
                    onClick: (_e, cx) => this.loadCatalog(cx, true),
                  }),
                ),
            )
            .when(!!selectedAgent, (field) => field.child(this.typedIdField(key, `am:${key}`, typed, t, busy))),
        )
        .when(!supportsModelFlag, (el) =>
          el.child(div().text_size(10).text_color(t.muted).child(`${selectedAgent} does not accept a model flag.`)),
        );
    }

    const what = kind === "pi" ? "a model" : kind === "local" ? "a local model" : "an agent";
    return v_flex()
      .id(`model-editor-${key}`)
      .gap(4)
      .child(
        h_flex()
          .gap(3)
          .children(
            KINDS.map(([id, label]) =>
              this.button(`kind-${key}-${id}`, label, t, {
                selected: kind === id,
                disabled: false,
                onClick: (_e, cx) => this.switchModelKind(key, id, cx),
              }),
            ),
          ),
      )
      .child(editor)
      .when(unsaved, (el) => el.child(div().text_size(11).text_color(t.muted).child(`Saved: ${row.value}. Choose ${what} to change it.`)))
      .when(key === "advisor" && !row.set, (el) => el.child(div().text_size(11).text_color(t.muted).child("Not set: second opinions follow the review model.")))
      .when(key === "advisor" && row.set && !row.shadowedByProject, (el) =>
        el.child(
          h_flex().child(
            this.button("advisor-reset", "Follow review model", t, {
              selected: false,
              disabled: busy,
              onClick: (_e, cx) => {
                delete this.draft.advisor;
                this.mutate("m:advisor", (root, sha) => setArgv(root, "advisor.model", "", sha), cx);
              },
            }),
          ),
        ),
      );
  }

  reviewersBlock(t) {
    const d = this.data;
    const current = d.reviewReviewers ?? [];
    const busy = this.busy.has("reviewers");
    const note = this.noteLine("reviewers", t);
    return v_flex()
      .gap(5)
      .pt(6)
      .border_t(1)
      .border_color(t.border)
      .child(div().text_size(11).font_semibold().child("Reviewers for /review"))
      .child(
        h_flex()
          .id("rev-presets")
          .flex_wrap()
          .gap(4)
          .children(
            REVIEWER_PRESETS.map((p, idx) =>
              this.button(`rev-pre-${idx}`, p.label, t, {
                selected: false,
                disabled: busy,
                onClick: (_e, cx) => this.saveReviewers(p.models, cx),
              }),
            ),
          ),
      )
      .child(
        div()
          .text_size(11)
          .text_color(t.muted)
          .child(
            current.length === 0
              ? "/review uses the review model above. Add reviewers to run several in parallel. A preset replaces the list."
              : "/review runs only these, not the review model above. The per-ticket review of /build is not changed. A preset replaces the list.",
          ),
      )
      .children(
        current.map((rev, idx) =>
          h_flex()
            .id(`rev-item-${idx}`)
            .gap(6)
            .px(6)
            .py(3)
            .rounded(4)
            .bg(t.raised)
            .items_center()
            .child(
              v_flex()
                .flex_1()
                .min_w(0)
                .child(div().truncate().text_size(11).tooltip(rev.model).child(rev.name ? `${rev.name} (${modelSummary(rev.model)})` : modelSummary(rev.model)))
                .when(!!rev.focus, (e) => e.child(div().truncate().text_size(10).text_color(t.muted).child(rev.focus))),
            )
            .child(
              this.iconButton(`rev-rm-${idx}`, "x", t, {
                tooltip: `Remove ${rev.name ?? rev.model}`,
                disabled: busy,
                onClick: (_e, cx) => {
                  const next = reviewerEntries(current.filter((_, i) => i !== idx));
                  this.saveReviewers(next, cx);
                },
              }),
            ),
        ),
      )
      .child(this.reviewerPicker(t, busy))
      .when(!!note, (el) => el.child(note));
  }

  reviewerPicker(t, busy) {
    const d = this.data;
    const source = this.reviewerSource;
    const agent = source.startsWith("agent:") ? source.slice("agent:".length) : null;
    const sources = reviewerSources(d.agents, d.local.models).map((item) =>
      item.agent ? { ...this.agentItem(item.agent, t), value: item.value } : item,
    );
    const models = reviewerModelItems(source, { agentsWithModelFlag: d.agentsWithModelFlag, catalog: this.catalog, localModels: d.local.models }).map((item) =>
      agent ? { ...item, badgeColor: t.done } : item,
    );
    const typed = agent ? ((d.agentsWithModelFlag ?? []).includes(agent) ? "revAgentModel" : null) : source === "pi" ? "revPi" : null;
    return v_flex()
      .gap(4)
      .child(
        this.selectDropdown("revSource", sources.find((item) => item.value === source)?.label ?? "+ Add reviewer: pick an agent…", sources, source, t, {
          disabled: busy,
          onSelect: (value, cx) => {
            this.clearReviewerPick();
            this.reviewerSource = value;
            delete this.notes.reviewers;
            cx.notify();
          },
        }),
      )
      .when(!!source, (el) =>
        el.child(
          h_flex()
            .gap(4)
            .items_center()
            .child(
              div()
                .flex_1()
                .child(
                  this.selectDropdown("revModel", "Pick a model to add…", models, null, t, {
                    disabled: busy,
                    onSelect: (model, cx) => this.addReviewerModel(model, cx),
                  }),
                ),
            )
            .when(!!agent, (row) =>
              row.child(
                this.iconButton("rev-ref", "refresh", t, {
                  tooltip: "Refresh the model list",
                  disabled: this.busy.has("catalog"),
                  onClick: (_e, cx) => this.loadCatalog(cx, true),
                }),
              ),
            ),
        ),
      )
      .when(!!typed, (el) =>
        el.child(
          h_flex()
            .gap(4)
            .items_center()
            .child(div().flex_1().child(this.input(typed, t, busy)))
            .child(this.button("rev-add", "Add", t, { selected: false, disabled: busy, onClick: (_e, cx) => this.addTypedReviewer(cx) })),
        ),
      );
  }

  advisorBlock(t) {
    const row = this.data.advisor;
    if (!row) return div();
    return v_flex()
      .gap(4)
      .pt(6)
      .border_t(1)
      .border_color(t.border)
      .child(this.modelRow("advisor", t))
      .when(row.shadowedByProject, (el) =>
        el.child(div().text_size(11).text_color(t.working).child("This project's config sets advisor: it replaces the whole section, so changes here are saved to your user file but do not apply in this project.")),
      );
  }

  modelsBody(t) {
    const d = this.data;
    const catalogNote = this.noteLine("catalog", t);
    return v_flex()
      .gap(10)
      .when(!!catalogNote, (el) => el.child(catalogNote))
      .when(d.modelsShadowedByProject, (el) =>
        el.child(div().text_size(11).text_color(t.working).child("This project's config sets models: it replaces the whole section, so changes here show but do not apply in this project.")),
      )
      .children(MODEL_KEYS.map((k) => this.modelRow(k, t)))
      .child(this.reviewersBlock(t))
      .child(this.advisorBlock(t));
  }

  // ---- local server

  localStatus(t) {
    const x = this.detected;
    if (this.busy.has("detect")) return { text: "checking…", color: t.muted };
    if (!x) return { text: "not checked", color: t.muted };
    if (x.ok === false) return { text: "invalid URL", color: t.blocked };
    if (x.reachable) return { text: `reachable · ${x.models.length} served`, color: t.done };
    return { text: "unreachable", color: t.blocked };
  }

  localBody(t) {
    const d = this.data;
    const x = this.detected && this.detected.ok !== false ? this.detected : null;
    const status = this.localStatus(t);
    const busy = this.busy.has("local");
    const served = x?.reachable ? x.models : [];
    const needCtx = served.some((m) => !m.contextWindow && m.configured === undefined);
    const note = this.noteLine("local", t);
    return v_flex()
      .gap(6)
      .child(
        h_flex()
          .gap(6)
          .items_center()
          .child(div().size(7).rounded(4).bg(status.color))
          .child(div().text_size(11).text_color(status.color).child(status.text))
          .child(div().flex_1())
          .child(this.button("detect", "Detect", t, { selected: false, disabled: this.busy.has("detect"), onClick: (_e, cx) => this.detect(cx, false) })),
      )
      .child(this.input("base", t, busy))
      .child(
        h_flex()
          .gap(4)
          .flex_wrap()
          .children(
            d.local.presets.map((p) =>
              this.button(`preset-${p.name}`, p.name, t, {
                selected: this.text("base").trim() === p.baseUrl,
                disabled: busy,
                onClick: (_e, cx) => this.preset(p.baseUrl, cx),
              }),
            ),
          ),
      )
      .when(!!this.detected && this.detected.ok === false, (el) => el.child(div().text_size(11).text_color(t.blocked).child(this.detected.error)))
      .when(!!x && !x.reachable, (el) => el.child(div().text_size(11).text_color(t.muted).child(x.error)))
      .when(served.length > 0, (el) =>
        el.child(
          v_flex()
            .gap(3)
            .child(div().text_size(10).text_color(t.muted).child("SERVED"))
            .children(served.map((m) => this.servedRow(m, t, busy)))
            .when(needCtx, (e) =>
              e.child(
                h_flex()
                  .gap(6)
                  .items_center()
                  .child(div().text_size(11).text_color(t.muted).child("context for Add"))
                  .child(
                    this.numberInput("ctx", t, false, (dir, cx) => {
                      const cur = positive(this.text("ctx")) ?? 8192;
                      this.inputs.ctx.state.set_value(String(Math.max(4096, cur + dir * 4096)));
                      cx.notify();
                    }),
                  ),
              ),
            ),
        ),
      )
      .when(d.local.models.length > 0, (el) =>
        el.child(
          v_flex()
            .gap(3)
            .child(div().text_size(10).text_color(t.muted).child("IN CONFIG"))
            .children(
              d.local.models.map((m) =>
                h_flex()
                  .id(`cfg-${m.id}`)
                  .gap(6)
                  .items_center()
                  .child(div().flex_1().min_w(0).truncate().text_size(12).child(m.id))
                  .child(div().text_size(11).text_color(t.muted).child(ctxText(m.contextWindow)))
                  .child(this.iconButton(`rm-${m.id}`, "x", t, { tooltip: `Remove ${m.id}`, disabled: busy, onClick: (_e, cx) => this.removeLocal(m.id, cx) })),
              ),
            ),
        ),
      )
      .when(!!note, (el) => el.child(note));
  }

  servedRow(m, t, busy) {
    const saved = m.configured !== undefined;
    const same = saved && (m.contextWindow === undefined || m.configured === m.contextWindow);
    return v_flex()
      .id(`served-${m.id}`)
      .gap(1)
      .child(
        h_flex()
          .gap(6)
          .items_center()
          .child(div().flex_1().min_w(0).truncate().text_size(12).child(m.id))
          .child(div().text_size(11).text_color(t.muted).child(m.contextWindow ? ctxText(m.contextWindow) : "ctx ?"))
          .child(
            same
              ? div().px(7).py(2).text_size(11).text_color(t.done).child("saved")
              : this.button(`add-${m.id}`, saved ? "Update" : "Add", t, { selected: false, disabled: busy, onClick: (_e, cx) => this.addLocal(m, cx) }),
          ),
      )
      .when(!!m.mismatch, (el) =>
        el.child(div().text_size(10).text_color(t.working).child(`Saved context is ${ctxText(m.configured)}; the server runs ${ctxText(m.contextWindow)}.`)),
      );
  }

  // ---- plans

  planRow(p, t) {
    const note = this.notes[`p:${p.id}`];
    const busy = this.busy.has(`p:${p.id}`);
    const wt = p.worktree;
    const hasSpace = wt ? findSpace(spaces(), this.machine, wt) !== null : false;
    const isCurrent = p.active && !p.closed;
    return v_flex()
      .id(`plan-${p.id}`)
      .gap(2)
      .py(5)
      .border_b(1)
      .border_color(t.border)
      .child(
        h_flex()
          .gap(6)
          .items_center()
          .child(div().w(8).text_size(10).text_color(t.accent).child(p.active ? "●" : ""))
          .child(div().flex_1().min_w(0).truncate().font_semibold().text_size(12).text_color(p.closed ? t.muted : t.foreground).child(p.name))
          .when(!isCurrent, (el) =>
            el.child(
              div()
                .text_size(11)
                .text_color(t.muted)
                .when(p.unknown > 0, (e) => e.tooltip(UNKNOWN_COST_TIP))
                .child(p.unknown > 0 ? `${fmtUsd(p.spendUsd)}+?` : fmtUsd(p.spendUsd)),
            ),
          ),
      )
      .when(!isCurrent, (el) => el.child(div().pl(14).truncate().text_size(11).text_color(t.muted).child(p.state)))
      .child(div().pl(14).truncate().text_size(11).text_color(t.muted).child(`${ticketsText(p)}${p.branch ? ` · ${p.branch}` : ""}${wt ? " · wt" : ""}`))
      .when(!p.closed, (el) =>
        el.child(
          h_flex()
            .pl(14)
            .gap(4)
            .flex_wrap()
            .when(!p.active, (e) => e.child(this.button(`act-${p.id}`, "Make active", t, { selected: false, disabled: busy, onClick: (_e, cx) => this.activate(p.id, cx) })))
            .when(!!wt, (e) =>
              e.child(this.button(`wt-${p.id}`, hasSpace ? "Jump to Space" : "Open Space", t, { selected: false, disabled: false, onClick: () => this.openOrJumpSpace(p.name, wt) })),
            )
            .child(this.button(`close-${p.id}`, "Close", t, { selected: false, disabled: busy, onClick: (_e, cx) => this.closePlan(p.id, false, cx) }))
            .when(!!note?.needsForce, (e) =>
              e.child(this.button(`force-${p.id}`, "Close anyway", t, { selected: false, disabled: busy, onClick: (_e, cx) => this.closePlan(p.id, true, cx) })),
            ),
        ),
      )
      .when(!!note, (el) =>
        el.child(div().pl(14).text_size(11).text_color({ ok: t.done, warn: t.working, err: t.blocked }[note.kind]).child(note.text)),
      );
  }

  plansBody(t) {
    const plans = this.data.plans;
    if (plans.length === 0) return div().text_size(11).text_color(t.muted).child("No plans in this project.");
    return v_flex().children(plans.map((p) => this.planRow(p, t)));
  }

  // ---- costs

  meter(label, spend, limit, status, t, unknown, apiEquiv) {
    const color = status === "hard" ? t.blocked : status === "soft" ? t.working : t.accent;
    const equivNote = typeof apiEquiv === "number" && apiEquiv > spend + 0.0005 ? ` (API ≈ ${fmtUsd(apiEquiv)})` : "";
    return v_flex()
      .gap(3)
      .child(
        h_flex()
          .gap(6)
          .child(div().flex_1().min_w(0).truncate().text_size(12).child(label))
          .child(
            div()
              .text_size(12)
              .text_color(status === "ok" ? t.foreground : color)
              .when(unknown > 0, (el) => el.tooltip(UNKNOWN_COST_TIP))
              .child(`${fmtUsd(spend)}${unknown > 0 ? "+?" : ""} / ${fmtUsd(limit)}${equivNote}`),
          ),
      )
      .child(div().h(4).rounded(2).bg(t.raised).child(div().h(4).rounded(2).bg(color).w(`${Math.round(ratio(spend, limit) * 100)}%`)));
  }

  costsBody(t) {
    const d = this.data;
    const c = d.costs;
    const scope = this.scope === "plan" && c.plan ? c.plan : c.today;
    const rows = this.allModels ? scope.byModel : scope.byModel.slice(0, 8);
    const extraModels = Math.max(0, scope.byModel.length - 8);
    const unknownHere = scope.unknown ?? 0;
    const idleAction = d.budgets.idleAction ?? "warn";
    const budgetsNote = this.noteLine("budgets", t);
    return v_flex()
      .gap(8)
      .child(this.meter("Today (all repos)", c.today.spendUsd, c.today.limitUsd, c.today.status, t, c.today.unknown, c.today.apiEquivalentUsd))
      .when(!!c.plan, (el) => el.child(this.meter(`Plan ${c.plan.name}`, c.plan.spendUsd, c.plan.limitUsd, c.plan.status, t, c.plan.unknown, c.plan.apiEquivalentUsd)))
      .child(
        h_flex()
          .gap(4)
          .items_center()
          .child(div().text_size(10).text_color(t.muted).child("SPEND BY MODEL"))
          .child(div().flex_1())
          .child(this.button("scope-today", "Today", t, { selected: scope === c.today, disabled: false, onClick: (_e, cx) => { this.scope = "today"; cx.notify(); } }))
          .child(this.button("scope-plan", "Plan", t, { selected: scope === c.plan, disabled: !c.plan, onClick: (_e, cx) => { this.scope = "plan"; cx.notify(); } })),
      )
      .child(
        scope.byModel.length === 0
          ? div().text_size(11).text_color(t.muted).child("Nothing spent yet.")
          : v_flex()
              .gap(2)
              .children(
                rows.map((r) =>
                  h_flex()
                    .gap(6)
                    .child(div().flex_1().min_w(0).truncate().text_size(11).child(r.name))
                    .child(
                      div()
                        .text_size(11)
                        .text_color(t.muted)
                        .when(r.unknown > 0, (el) => el.tooltip(UNKNOWN_COST_TIP))
                        .child(`${fmtUsd(r.spendUsd)}${r.unknown > 0 ? `+? (${r.unknown})` : ""}`),
                    ),
                ),
              )
              .when(extraModels > 0, (el) =>
                el.child(
                  h_flex()
                    .pt(2)
                    .child(
                      this.button("toggle-models-spend", this.allModels ? "Show fewer" : `Show ${extraModels} more`, t, {
                        onClick: (_e, cx) => {
                          this.allModels = !this.allModels;
                          cx.notify();
                        },
                      }),
                    ),
                ),
              ),
      )
      .when(scope.byPhase.length > 0, (el) =>
        el.child(
          h_flex()
            .gap(4)
            .flex_wrap()
            .children(scope.byPhase.map((r) => div().px(6).py(1).rounded(4).bg(t.raised).text_size(11).text_color(t.muted).child(`${r.name} ${fmtUsd(r.spendUsd)}`))),
        ),
      )
      .when(unknownHere > 0 || c.unpriced.length > 0, (el) =>
        el.child(
          v_flex()
            .gap(2)
            .when(unknownHere > 0, (e) => e.child(div().text_size(11).text_color(t.working).child(`${unknownHere} unpriced call(s) in this view; budgets count them at an estimate (+?).`)))
            .when(c.unpriced.length > 0, (e) => e.child(div().text_size(11).text_color(t.working).child(`No pricing row: ${c.unpriced.join(", ")}`))),
        ),
      )
      .child(
        v_flex()
          .gap(6)
          .pt(6)
          .border_t(1)
          .border_color(t.border)
          .child(div().text_size(10).text_color(t.muted).child("BUDGETS & CACHE HOOK"))
          .when(d.budgets.shadowedByProject, (el) =>
            el.child(div().text_size(11).text_color(t.working).child("This project's config sets budgets: it replaces the whole section, so changes here do not apply in this project.")),
          )
          .child(
            h_flex()
              .gap(6)
              .items_center()
              .child(div().flex_1().text_size(11).text_color(t.muted).child("Daily budget"))
              .child(
                h_flex()
                  .gap(4)
                  .items_center()
                  .child(div().text_size(11).text_color(t.muted).child("$"))
                  .child(this.numberInput("dailyUsd", t, this.busy.has("budgets"), (dir, cx) => this.stepBudget("dailyUsd", dir, cx))),
              ),
          )
          .child(
            h_flex()
              .gap(6)
              .items_center()
              .child(div().flex_1().text_size(11).text_color(t.muted).child("Plan budget"))
              .child(
                h_flex()
                  .gap(4)
                  .items_center()
                  .child(div().text_size(11).text_color(t.muted).child("$"))
                  .child(this.numberInput("taskUsd", t, this.busy.has("budgets"), (dir, cx) => this.stepBudget("taskUsd", dir, cx))),
              ),
          )
          .child(
            h_flex()
              .gap(6)
              .items_center()
              .child(div().text_size(11).text_color(t.muted).child("idle cache"))
              .child(
                div()
                  .flex_1()
                  .child(
                    this.selectDropdown("idleAction", idleAction, IDLE_ACTIONS, idleAction, t, {
                      disabled: this.busy.has("budgets"),
                      width: 190,
                      onSelect: (val, cx) => this.saveIdleAction(val, cx),
                    }),
                  ),
              ),
          )
          .when(!!budgetsNote, (el) => el.child(budgetsNote)),
      );
  }

  // ---- render

  banner(text, color, t, inScroll = false) {
    return div().ml(10).mr(inScroll ? SCROLL_GUTTER : 10).mt(8).p(8).rounded(6).bg(t.raised).border(1).border_color(color).text_size(11).text_color(color).child(text);
  }

  render(cx) {
    const t = theme();
    const root = v_flex()
      .id("shepherd-config")
      .size_full()
      .bg(t.surface)
      .text_color(t.foreground)
      .text_size(12);

    const nextLoc = this.location();
    if (
      this.start &&
      (nextLoc.machine !== this.start.machine || nextLoc.folder !== this.start.folder) &&
      !this.loading
    ) {
      this.refresh(cx);
    }
    if (this.failure && !this.data) return root.child(this.banner(this.failure, t.blocked, t));
    if (!this.data) return root.child(div().p(12).text_color(t.muted).child("Loading…"));

    const d = this.data;
    const c = d.costs;
    const tone = (status) => (status === "hard" ? t.blocked : status === "soft" ? t.working : t.muted);
    const usd = (scope) => `${fmtUsd(scope.spendUsd)}${scope.unknown > 0 ? "+?" : ""}`;
    const open = d.plans.filter((p) => !p.closed).length;
    const current = d.plans.find((p) => p.active && !p.closed);
    const warnings = d.warnings ?? [];
    const shownWarnings = this.allWarnings ? warnings : warnings.slice(0, 3);
    const extraWarnings = Math.max(0, warnings.length - 3);
    const summaries = {
      models: { text: (d.reviewReviewers?.length ?? 0) > 0 ? plural(d.reviewReviewers.length, "reviewer") : "" },
      local: this.localStatus(t),
      plans: { text: `${open} open` },
      costs: {
        text: `today ${usd(c.today)}`,
        color: tone(c.today.status),
        tooltip: (c.today.unknown ?? 0) > 0 ? UNKNOWN_COST_TIP : undefined,
      },
    };

    const planBar = h_flex()
      .gap(6)
      .px(10)
      .py(6)
      .items_center()
      .border_b(1)
      .border_color(t.border)
      .when(!current, (el) => el.child(div().text_size(11).text_color(t.muted).child("No active plan. /shepherd:plan starts one.")))
      .when(!!current, (el) =>
        el
          .child(
            v_flex()
              .flex_1()
              .min_w(0)
              .child(div().truncate().text_size(12).font_semibold().child(current.name))
              .child(div().truncate().text_size(11).text_color(t.muted).child(current.state)),
          )
          .when(!!c.plan, (e) =>
            e.child(
              div()
                .text_size(12)
                .text_color(c.plan.status === "ok" ? t.foreground : tone(c.plan.status))
                .when(c.plan.unknown > 0, (el) => el.tooltip(UNKNOWN_COST_TIP))
                .child(`${usd(c.plan)} / ${fmtUsd(c.plan.limitUsd)}`),
            ),
          ),
      );

    const subStrip = this.liveSubAgentsBar(t);
    const tkBar = this.ticketBar(t);
    const tkRows = this.ticketRows(t);
    const bodies = {
      models: () => this.modelsBody(t),
      local: () => this.localBody(t),
      plans: () => this.plansBody(t),
      costs: () => this.costsBody(t),
    };

    const repoName = this.root?.split("/").pop() ?? "";
    const headerTitle = this.machine ? `${this.machine} · ${repoName}` : repoName;

    return root
      .child(
        h_flex()
          .gap(6)
          .px(10)
          .py(7)
          .items_center()
          .border_b(1)
          .border_color(t.border)
          .child(div().font_semibold().text_size(13).child("shepherd"))
          .child(div().flex_1().min_w(0).truncate().text_size(11).text_color(t.muted).child(headerTitle))
          .child(this.iconButton("refresh", "refresh", t, { tooltip: "Refresh", disabled: false, dimmed: this.loading, onClick: (_e, cx) => this.refresh(cx) })),
      )
      .child(planBar)
      .when(!!subStrip, (el) => el.child(subStrip))
      .child(this.cockpitBar(current, d, t))
      .when(!!tkBar, (el) => el.child(tkBar))
      .child(
        v_flex()
          .flex_1()
          .min_h(0)
          .overflow_y_scrollbar()
          .track_scroll(this.bodyScroll)
          .child(div().h(0).flex_none()) // item 0: what scroll_to_item(0) brings into view
          .when(!!this.failure, (el) => el.child(this.banner(this.failure, t.blocked, t, true)))
          .when(!!this.notes.versionSkew, (el) => el.child(this.banner(this.notes.versionSkew.text, t.working, t, true)))
          .children(d.errors.map((e) => this.banner(e, t.blocked, t, true)))
          .children(shownWarnings.map((w) => div().pl(10).pr(SCROLL_GUTTER).pt(6).text_size(11).text_color(t.working).child(w)))
          .when(extraWarnings > 0, (el) =>
            el.child(
              h_flex()
                .pl(10)
                .pr(SCROLL_GUTTER)
                .pt(4)
                .child(
                  this.button(
                    "toggle-warnings",
                    this.allWarnings ? "Show fewer warnings" : `Show ${extraWarnings} more ${extraWarnings === 1 ? "warning" : "warnings"}`,
                    t,
                    {
                      onClick: (_e, cx) => {
                        this.allWarnings = !this.allWarnings;
                        cx.notify();
                      },
                    },
                  ),
                ),
            ),
          )
          .when(!!tkRows, (el) => el.child(tkRows))
          .children(SECTIONS.map(([id, title]) => this.section(id, title, summaries[id], bodies[id], t))),
      );
  }
}
