import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { hasClaudeCredentials, runAgent, type TraceStep } from "./agent";
import { templateMessage } from "./drafts";
import { enforce, type PolicyResult } from "./policy";
import type { Proposal } from "./proposal";
import { matchCheck, type MatchCheck } from "./rules";
import { ACTION_LABEL, CAUSE_LABEL } from "./types";

export type Engine = "claude" | "rules";

export interface Resolution {
  invoiceId: string;
  engine: Engine;
  proposal: Proposal;
  policy: PolicyResult;
  check: MatchCheck;
  trace: TraceStep[];
  note?: string;
  usage?: { input: number; output: number };
  ms: number;
}

export function rulesProposal(check: MatchCheck): Proposal {
  const cause = check.primaryCause!;
  const action = check.baselineAction!;
  const certain = cause === "BANK_DETAILS" || check.facts.duplicate?.kind === "exact_reference";
  return {
    root_cause: cause,
    action,
    confidence: certain ? 0.95 : 0.5,
    explanation: `${CAUSE_LABEL[cause]}. Rule-based default: ${ACTION_LABEL[action]}. The rules engine does not read emails or notes, so check the correspondence before acting.`,
    evidence: check.findings.map((f) => f.detail),
    message: templateMessage(action, check),
  };
}

export async function resolve(invoiceId: string, mode: "auto" | Engine = "auto"): Promise<Resolution | null> {
  const started = Date.now();
  const check = matchCheck(invoiceId);
  if (!check || !check.primaryCause) return null;

  const wantClaude = mode === "claude" || (mode === "auto" && hasClaudeCredentials());
  let note: string | undefined;
  if (wantClaude) {
    try {
      const { proposal, trace, usage } = await runAgent(invoiceId);
      return { invoiceId, engine: "claude", proposal, policy: enforce(proposal.action, check), check, trace, usage, ms: Date.now() - started };
    } catch (error) {
      let why = "unexpected error";
      if (error instanceof Anthropic.AuthenticationError) why = "authentication failed";
      else if (error instanceof Anthropic.RateLimitError) why = "rate limited";
      else if (error instanceof Anthropic.APIError) why = `API error ${error.status}`;
      else if (error instanceof z.ZodError) why = "response failed validation";
      else if (error instanceof Error) why = error.message;
      console.error("agent:", why, error);
      note = `Claude agent unavailable (${why}): rules engine used.`;
    }
  } else if (mode === "auto") {
    note = "No Claude credentials configured: rules engine used. Set ANTHROPIC_API_KEY to run the agent.";
  }
  const proposal = rulesProposal(check);
  return { invoiceId, engine: "rules", proposal, policy: enforce(proposal.action, check), check, trace: [], note, ms: Date.now() - started };
}
