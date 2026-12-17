// Append-only audit trail (JSON lines). Every proposal, guardrail override and human decision is kept.

import { promises as fs } from "fs";
import path from "path";
import type { Action, RootCause } from "./types";
import { WRITE_DIR } from "./storage";

export interface AuditEntry {
  at: string;
  invoiceId: string;
  engine: "claude" | "rules";
  rootCause: RootCause;
  proposedAction: Action;
  policyAction: Action;
  guardrailOverride: boolean;
  decision: "approved" | "rejected";
  finalAction: Action;
  approvers: string[];
  messageSent: boolean;
  messageEdited: boolean;
  comment: string;
  sapRequest: string; // illustrative OData call; nothing is sent
}

const FILE = path.join(WRITE_DIR, "audit-log.jsonl");

export async function appendAudit(entry: AuditEntry) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.appendFile(FILE, JSON.stringify(entry) + "\n");
}

export async function readAudit(): Promise<AuditEntry[]> {
  try {
    const text = await fs.readFile(FILE, "utf8");
    return text.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l) as AuditEntry).reverse();
  } catch {
    return [];
  }
}

// Illustrative only: what the integration would call in S/4HANA. Nothing is sent.
export function sapRequestFor(action: Action, invoiceId: string): string {
  const fiscalYear = "2026";
  switch (action) {
    case "RELEASE_WITH_APPROVAL":
      return `POST /sap/opu/odata/sap/API_SUPPLIERINVOICE_PROCESS_SRV/Release?SupplierInvoice='${invoiceId}'&FiscalYear='${fiscalYear}'`;
    case "REJECT_DUPLICATE":
      return `POST /sap/opu/odata/sap/API_SUPPLIERINVOICE_PROCESS_SRV/Cancel?SupplierInvoice='${invoiceId}'&FiscalYear='${fiscalYear}'  (reversal, after supplier is informed)`;
    case "ESCALATE_FRAUD_REVIEW":
      return "No SAP posting. Payment block stays; case opened for the payment-fraud team.";
    case "HOLD_UNTIL_DELIVERY":
      return "No SAP posting. Block stays; re-check runs automatically when the goods receipt is posted.";
    default:
      return "No SAP posting. Message sent; block stays until the counterpart acts.";
  }
}
