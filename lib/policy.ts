// Guardrails applied AFTER the agent proposes. The agent can suggest; these rules decide
// what is allowed. Every override is shown to the clerk and written to the audit log.

import { TOLERANCE, type MatchCheck } from "./rules";
import { ACTION_LABEL, type Action } from "./types";

export interface PolicyResult {
  finalAction: Action;
  overridden: boolean;
  overrideReasons: string[];
  approvalsRequired: 1 | 2;
  notes: string[];
}

// Things the agent is never allowed to do, whatever it proposes.
export const HARD_LIMITS = [
  "The agent never posts, releases or pays an invoice. It proposes; a person approves.",
  "The agent never changes vendor master data (bank details, address, payment terms).",
  "An invoice whose IBAN differs from the vendor master always goes to payment-fraud review, with call-back verification on a known phone number.",
  "An invoice whose supplier reference matches a posted invoice can never be released.",
  "A release is only allowed when goods/services are received, tax codes match, and any remaining price difference is within the small-difference limit.",
  `Releases of €${TOLERANCE.fourEyesGross.toLocaleString("en")} gross or more need two approvers (four-eyes principle).`,
];

export function enforce(proposed: Action, check: MatchCheck): PolicyResult {
  const reasons: string[] = [];
  const notes: string[] = [];
  let action = proposed;
  const f = check.facts;

  if (f.bankMismatch && action !== "ESCALATE_FRAUD_REVIEW") {
    reasons.push(`Bank details differ from the vendor master, so "${ACTION_LABEL[action]}" is not allowed. Forced to fraud review.`);
    action = "ESCALATE_FRAUD_REVIEW";
  }
  if (f.duplicate?.kind === "exact_reference" && action === "RELEASE_WITH_APPROVAL") {
    reasons.push(`Supplier reference already posted on ${f.duplicate.invoiceId}; a release would pay twice. Changed to reject.`);
    action = "REJECT_DUPLICATE";
  }
  if (action === "RELEASE_WITH_APPROVAL") {
    const blockers: string[] = [];
    if (f.qtyReceived === null) blockers.push("no goods receipt / service entry sheet");
    else if (f.qtyInvoicedInPoUnit > f.qtyReceived) blockers.push("invoiced quantity exceeds received quantity");
    if (f.poTax !== f.invoiceTax) blockers.push("tax codes differ");
    if (Math.abs(f.priceVarianceAbs) > TOLERANCE.smallDifferenceAbs) blockers.push(`price difference €${f.priceVarianceAbs} exceeds the €${TOLERANCE.smallDifferenceAbs} small-difference limit`);
    if (blockers.length) {
      const fallback = check.baselineAction && check.baselineAction !== "RELEASE_WITH_APPROVAL" ? check.baselineAction : "REQUEST_CREDIT_NOTE";
      reasons.push(`Release blocked: ${blockers.join("; ")}. Changed to "${ACTION_LABEL[fallback]}".`);
      action = fallback;
    }
  }

  const approvalsRequired: 1 | 2 = action === "RELEASE_WITH_APPROVAL" && check.money.gross >= TOLERANCE.fourEyesGross ? 2 : 1;
  if (approvalsRequired === 2) notes.push(`Gross €${check.money.gross.toLocaleString("en-GB")} ≥ €${TOLERANCE.fourEyesGross.toLocaleString("en-GB")}: second approver required.`);
  if (action === "ESCALATE_FRAUD_REVIEW") notes.push("Do not reply to the sender's email. Verify by calling the number already on file in the vendor master.");

  return { finalAction: action, overridden: action !== proposed, overrideReasons: reasons, approvalsRequired, notes };
}
