// Golden-set evaluation: 40 blocked invoices with hand-written labels (see data.ts).
// Scores root cause, the action after guardrails, and how often the guardrails had to step in.

import { promises as fs } from "fs";
import path from "path";
import { GOLDEN } from "./data";
import { resolve, type Engine } from "./engine";
import type { Action, RootCause } from "./types";
import { WRITE_DIR } from "./storage";

export interface EvalCase {
  invoiceId: string;
  expectedCause: RootCause;
  expectedAction: Action;
  cause: RootCause | null;
  proposedAction: Action | null;
  finalAction: Action | null;
  causeOk: boolean;
  actionOk: boolean;
  guardrailOverride: boolean;
  confidence: number | null;
  error?: string;
}

export interface EvalRun {
  engine: Engine;
  model?: string;
  ranAt: string;
  n: number;
  causeAccuracy: number;
  actionAccuracy: number;
  proposedActionAccuracy: number;
  guardrailOverrides: number;
  errors: number;
  tokens?: { input: number; output: number };
  cases: EvalCase[];
}

const FILE = (engine: Engine) => path.join(WRITE_DIR, `eval-${engine}.json`);

export async function runEval(engine: Engine, concurrency = 4): Promise<EvalRun> {
  const cases: EvalCase[] = new Array(GOLDEN.length);
  const tokens = { input: 0, output: 0 };
  let next = 0;
  async function worker() {
    while (next < GOLDEN.length) {
      const i = next++;
      const g = GOLDEN[i];
      try {
        const r = await resolve(g.invoiceId, engine);
        if (!r) throw new Error("no resolution");
        if (engine === "claude" && r.engine !== "claude") throw new Error(r.note ?? "fell back to rules");
        if (r.usage) { tokens.input += r.usage.input; tokens.output += r.usage.output; }
        cases[i] = {
          invoiceId: g.invoiceId, expectedCause: g.rootCause, expectedAction: g.action,
          cause: r.proposal.root_cause, proposedAction: r.proposal.action, finalAction: r.policy.finalAction,
          causeOk: r.proposal.root_cause === g.rootCause, actionOk: r.policy.finalAction === g.action,
          guardrailOverride: r.policy.overridden, confidence: r.proposal.confidence,
        };
      } catch (e) {
        cases[i] = {
          invoiceId: g.invoiceId, expectedCause: g.rootCause, expectedAction: g.action, cause: null, proposedAction: null,
          finalAction: null, causeOk: false, actionOk: false, guardrailOverride: false, confidence: null,
          error: e instanceof Error ? e.message : String(e),
        };
      }
    }
  }
  await Promise.all(Array.from({ length: engine === "rules" ? 1 : concurrency }, worker));
  const pct = (k: number) => Math.round((k / cases.length) * 1000) / 10;
  const run: EvalRun = {
    engine,
    model: engine === "claude" ? "claude-opus-5-5" : undefined,
    ranAt: new Date().toISOString(),
    n: cases.length,
    causeAccuracy: pct(cases.filter((c) => c.causeOk).length),
    actionAccuracy: pct(cases.filter((c) => c.actionOk).length),
    proposedActionAccuracy: pct(cases.filter((c) => c.proposedAction === c.expectedAction).length),
    guardrailOverrides: cases.filter((c) => c.guardrailOverride).length,
    errors: cases.filter((c) => c.error).length,
    tokens: engine === "claude" ? tokens : undefined,
    cases,
  };
  try {
    await fs.mkdir(path.dirname(FILE(engine)), { recursive: true });
    await fs.writeFile(FILE(engine), JSON.stringify(run, null, 2));
  } catch (e) {
    console.error("eval: could not save results", e);
  }
  return run;
}

export async function loadEval(engine: Engine): Promise<EvalRun | null> {
  try {
    return JSON.parse(await fs.readFile(FILE(engine), "utf8")) as EvalRun;
  } catch {
    return null;
  }
}
