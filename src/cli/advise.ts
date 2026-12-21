/**
 * `shepherd advise [--plan] [--with <model>] [--json] [<question> | -]`: a second opinion (`orchestrator/advise.ts`). The
 * brief is the words given, or stdin with `-`. `--json`: `{ok, code?, text, data: {model, file, advice, notes?}}`.
 */
import { run } from "./review.js";
import type { OpenSession } from "./build.js";
import type { CliIo, CliOptions } from "./shepherd.js";

export const ADVISE_USAGE = "Usage: shepherd advise [--plan] [--with <provider/id | agent:name[/model]>] [--json] [<question> | -]   (- reads the brief from stdin; --plan adds the draft plan)";

export async function adviseCommand(rest: string[], io: CliIo, options: CliOptions, open: OpenSession): Promise<number> {
  const words: string[] = [];
  let model: string | undefined;
  let plan = false;
  let bad = false;
  for (let i = 0; i < rest.length; i += 1) {
    const word = rest[i]!;
    if (word === "--json") continue;
    else if (word === "--plan") plan = true;
    else if (word === "--with" && rest[i + 1] && model === undefined) model = rest[(i += 1)];
    else if (word.startsWith("--")) bad = true;
    else words.push(word);
  }
  const brief = words.length === 1 && words[0] === "-" ? (options.stdin ?? "") : words.join(" ");
  if (bad || (!plan && !brief.trim())) {
    if (rest.includes("--json")) io.out(`${JSON.stringify({ ok: false, code: "USAGE", text: ADVISE_USAGE })}\n`);
    else io.err(`${ADVISE_USAGE}\n`);
    return 1;
  }
  return run(rest, io, options, open, async (workflow) => {
    const result = await workflow.advise({ brief, plan, ...(model ? { model } : {}) });
    return { result, data: result.data };
  });
}
