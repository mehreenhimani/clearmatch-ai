import { z } from "zod";
import { ACTIONS, ROOT_CAUSES } from "./types";

export const Proposal = z.object({
  root_cause: z.enum(ROOT_CAUSES),
  action: z.enum(ACTIONS),
  confidence: z.number().min(0).max(1),
  explanation: z.string(),
  evidence: z.array(z.string()),
  message: z.object({
    needed: z.boolean(),
    recipient_role: z.enum(["supplier", "buyer", "warehouse", "fraud_team", "none"]),
    language: z.enum(["de", "en"]),
    subject: z.string(),
    body: z.string(),
  }),
});
export type Proposal = z.infer<typeof Proposal>;

// JSON Schema for the submit_resolution tool (strict tool use needs additionalProperties:false and full required lists).
export const PROPOSAL_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["root_cause", "action", "confidence", "explanation", "evidence", "message"],
  properties: {
    root_cause: { type: "string", enum: [...ROOT_CAUSES], description: "The reason the invoice is blocked. If several apply, the one that must be fixed first." },
    action: { type: "string", enum: [...ACTIONS], description: "The single next action you recommend to the AP clerk." },
    confidence: { type: "number", description: "0 to 1: how likely an experienced AP team lead would agree with this action." },
    explanation: { type: "string", description: "2–4 plain-English sentences for the AP clerk: what is wrong and why this action." },
    evidence: { type: "array", items: { type: "string" }, description: "Short facts you relied on, each citing its source (PO, GR, invoice, email date, policy)." },
    message: {
      type: "object",
      additionalProperties: false,
      required: ["needed", "recipient_role", "language", "subject", "body"],
      properties: {
        needed: { type: "boolean" },
        recipient_role: { type: "string", enum: ["supplier", "buyer", "warehouse", "fraud_team", "none"] },
        language: { type: "string", enum: ["de", "en"] },
        subject: { type: "string" },
        body: { type: "string", description: "Ready-to-send draft. Empty string when needed is false." },
      },
    },
  },
} as const;
