import { z } from "zod";
import { appendAudit, sapRequestFor } from "@/lib/audit";
import { enforce } from "@/lib/policy";
import { matchCheck } from "@/lib/rules";
import { ACTIONS, ROOT_CAUSES } from "@/lib/types";

const Input = z.object({
  invoiceId: z.string().regex(/^\d{10}$/),
  engine: z.enum(["claude", "rules"]),
  rootCause: z.enum(ROOT_CAUSES),
  proposedAction: z.enum(ACTIONS),
  chosenAction: z.enum(ACTIONS),
  decision: z.enum(["approved", "rejected"]),
  approvers: z.array(z.string().min(2).max(80)).min(1).max(2),
  messageEdited: z.boolean(),
  comment: z.string().max(1000).default(""),
});

export async function POST(request: Request) {
  const body = Input.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Invalid decision" }, { status: 400 });
  const d = body.data;
  const check = matchCheck(d.invoiceId);
  if (!check) return Response.json({ error: "Invoice not found" }, { status: 404 });

  // Guardrails run again on whatever the clerk chose: a human edit cannot bypass them either.
  const policy = enforce(d.chosenAction, check);
  if (d.decision === "approved" && policy.overridden) {
    return Response.json({ error: "This action is not allowed for this invoice.", reasons: policy.overrideReasons }, { status: 422 });
  }
  const unique = new Set(d.approvers.map((a) => a.trim().toLowerCase()));
  if (d.decision === "approved" && unique.size < policy.approvalsRequired) {
    return Response.json({ error: `This release needs ${policy.approvalsRequired} different approvers (four-eyes principle).` }, { status: 422 });
  }

  const entry = {
    at: new Date().toISOString(),
    invoiceId: d.invoiceId,
    engine: d.engine,
    rootCause: d.rootCause,
    proposedAction: d.proposedAction,
    policyAction: enforce(d.proposedAction, check).finalAction,
    guardrailOverride: enforce(d.proposedAction, check).overridden,
    decision: d.decision,
    finalAction: d.chosenAction,
    approvers: d.approvers,
    messageSent: d.decision === "approved",
    messageEdited: d.messageEdited,
    comment: d.comment,
    sapRequest: d.decision === "approved" ? sapRequestFor(d.chosenAction, d.invoiceId) : "None (rejected by clerk).",
  };
  await appendAudit(entry);
  return Response.json(entry);
}
