// Shapes loosely modelled on SAP S/4HANA objects (EKKO/EKPO, MSEG, RBKP/RSEG, LFA1/LFBK).
// All data in this prototype is SIMULATED. Vendors and people are fictional.

export const ROOT_CAUSES = [
  "PRICE_VARIANCE",
  "QUANTITY_VARIANCE",
  "MISSING_GR",
  "TAX_CODE",
  "DUPLICATE",
  "UOM_MISMATCH",
  "BANK_DETAILS",
] as const;
export type RootCause = (typeof ROOT_CAUSES)[number];

export const ACTIONS = [
  "RELEASE_WITH_APPROVAL",
  "REQUEST_CREDIT_NOTE",
  "ASK_BUYER_UPDATE_PO",
  "ASK_WAREHOUSE_POST_GR",
  "ASK_BUYER_CONFIRM_SERVICE",
  "HOLD_UNTIL_DELIVERY",
  "REQUEST_CORRECTED_INVOICE",
  "REJECT_DUPLICATE",
  "ESCALATE_FRAUD_REVIEW",
] as const;
export type Action = (typeof ACTIONS)[number];

export const CAUSE_LABEL: Record<RootCause, string> = {
  PRICE_VARIANCE: "Price variance",
  QUANTITY_VARIANCE: "Quantity variance",
  MISSING_GR: "Missing goods receipt",
  TAX_CODE: "Tax code mismatch",
  DUPLICATE: "Suspected duplicate",
  UOM_MISMATCH: "Unit-of-measure mismatch",
  BANK_DETAILS: "Bank details differ from vendor master",
};

export const ACTION_LABEL: Record<Action, string> = {
  RELEASE_WITH_APPROVAL: "Release block (needs approval)",
  REQUEST_CREDIT_NOTE: "Request credit note from supplier",
  ASK_BUYER_UPDATE_PO: "Ask buyer to update the PO",
  ASK_WAREHOUSE_POST_GR: "Ask warehouse to post goods receipt",
  ASK_BUYER_CONFIRM_SERVICE: "Ask buyer to confirm service (entry sheet)",
  HOLD_UNTIL_DELIVERY: "Keep blocked until remaining delivery arrives",
  REQUEST_CORRECTED_INVOICE: "Request corrected invoice",
  REJECT_DUPLICATE: "Reject as duplicate",
  ESCALATE_FRAUD_REVIEW: "Escalate to payment-fraud review",
};

export type TaxCode = "V1" | "V2" | "E1";
export const TAX_RATE: Record<TaxCode, number> = { V1: 0.19, V2: 0.07, E1: 0 };
export const TAX_LABEL: Record<TaxCode, string> = {
  V1: "V1 · Input VAT 19%",
  V2: "V2 · Input VAT 7%",
  E1: "E1 · Intra-EU reverse charge 0%",
};

export interface Vendor {
  id: string;
  name: string;
  country: "DE" | "AT" | "PL";
  language: "de" | "en";
  iban: string; // vendor master bank account
  category: string;
  terms: { netDays: number; discountPct: number; discountDays: number };
  contact: string;
}

export interface PoLine {
  line: number;
  material: string;
  description: string;
  qty: number;
  uom: string;
  unitPrice: number;
  taxCode: TaxCode;
  isService: boolean;
}

export interface PurchaseOrder {
  poNumber: string;
  vendorId: string;
  companyCode: "DE01" | "PL01";
  buyer: string;
  createdOn: string;
  lines: PoLine[];
}

export interface GoodsReceipt {
  grNumber: string;
  poNumber: string;
  line: number;
  qty: number;
  uom: string;
  postedOn: string;
}

export interface InvoiceLine {
  poLine: number;
  qty: number;
  uom: string;
  unitPrice: number;
  taxCode: TaxCode;
}

export interface Invoice {
  id: string; // SAP invoice document number (MIRO)
  vendorRef: string; // supplier's own invoice number
  vendorId: string;
  companyCode: "DE01" | "PL01";
  poNumber: string;
  invoiceDate: string;
  receivedOn: string;
  iban: string; // bank account printed on the invoice
  lines: InvoiceLine[];
  net: number;
  tax: number;
  gross: number;
  status: "BLOCKED" | "POSTED";
}

export interface Email {
  invoiceId: string;
  from: string;
  date: string;
  language: "de" | "en";
  subject: string;
  body: string;
}

export interface GoldenLabel {
  invoiceId: string;
  rootCause: RootCause;
  action: Action;
  why: string;
}
