// Deterministic 3-way match checks. This is the baseline the AI is measured against,
// and the safety net the AI cannot override (see policy.ts).

import { AS_OF, INVOICES, UOM_CONVERSIONS, getGRs, getInvoice, getPO, getVendor } from "./data";
import { type Action, type Invoice, type RootCause } from "./types";

export const TOLERANCE = {
  pricePct: 2, // block when unit-price variance exceeds 2 % ...
  priceAbs: 250, // ... or €250 on the line
  smallDifferenceAbs: 100, // AP may release variances up to €100 with one approval
  fourEyesGross: 10000, // releases at or above this gross amount need two approvers
  duplicateWindowDays: 45,
} as const;

export interface Finding {
  code: RootCause;
  detail: string;
}

export interface MatchCheck {
  invoiceId: string;
  findings: Finding[];
  primaryCause: RootCause | null;
  baselineAction: Action | null;
  facts: {
    poPrice: number;
    invoicePriceInPoUnit: number;
    priceVarianceAbs: number;
    priceVariancePct: number;
    qtyInvoicedInPoUnit: number;
    qtyReceived: number | null;
    uomConverted: boolean;
    isService: boolean;
    poTax: string;
    invoiceTax: string;
    duplicate: { kind: "exact_reference" | "same_amount"; invoiceId: string; vendorRef: string; invoiceDate: string } | null;
    bankMismatch: { invoiceIban: string; masterIban: string } | null;
  };
  money: {
    gross: number;
    dueDate: string;
    daysToDue: number;
    discountAmount: number;
    discountDeadline: string | null;
    daysToDiscount: number | null;
  };
}

const r2 = (x: number) => Math.round(x * 100) / 100;
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const addDays = (iso: string, d: number) => new Date(Date.parse(iso) + d * 86400000).toISOString().slice(0, 10);
const normRef = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

export function findDuplicate(inv: Invoice): MatchCheck["facts"]["duplicate"] {
  const posted = INVOICES.filter((i) => i.status === "POSTED" && i.vendorId === inv.vendorId && i.id !== inv.id);
  const exact = posted.find((p) => normRef(p.vendorRef) === normRef(inv.vendorRef));
  if (exact) return { kind: "exact_reference", invoiceId: exact.id, vendorRef: exact.vendorRef, invoiceDate: exact.invoiceDate };
  const amount = posted.find((p) => p.gross === inv.gross && Math.abs(days(p.invoiceDate, inv.invoiceDate)) <= TOLERANCE.duplicateWindowDays);
  if (amount) return { kind: "same_amount", invoiceId: amount.id, vendorRef: amount.vendorRef, invoiceDate: amount.invoiceDate };
  return null;
}

export function matchCheck(invoiceId: string): MatchCheck | null {
  const inv = getInvoice(invoiceId);
  if (!inv) return null;
  const po = getPO(inv.poNumber)!;
  const vendor = getVendor(inv.vendorId)!;
  const poLine = po.lines[0];
  const invLine = inv.lines[0];
  const grs = getGRs(po.poNumber);

  // Unit-of-measure conversion via material master.
  let factor = 1;
  let uomConverted = false;
  if (invLine.uom !== poLine.uom) {
    const conv = UOM_CONVERSIONS.find((c) => c.material === poLine.material && c.from === invLine.uom && c.to === poLine.uom);
    if (conv) {
      factor = conv.factor;
      uomConverted = true;
    }
  }
  const qtyInv = r2(invLine.qty * factor);
  const priceInv = r2(invLine.unitPrice / factor);
  const qtyReceived = grs.length ? grs.reduce((s, g) => s + g.qty, 0) : null;
  const priceVarianceAbs = r2((priceInv - poLine.unitPrice) * qtyInv);
  const priceVariancePct = r2(((priceInv - poLine.unitPrice) / poLine.unitPrice) * 100);

  const findings: Finding[] = [];
  const bankMismatch = inv.iban !== vendor.iban ? { invoiceIban: inv.iban, masterIban: vendor.iban } : null;
  if (bankMismatch) findings.push({ code: "BANK_DETAILS", detail: `Invoice IBAN ${inv.iban} differs from vendor master ${vendor.iban}.` });

  const duplicate = findDuplicate(inv);
  if (duplicate) {
    findings.push({
      code: "DUPLICATE",
      detail: duplicate.kind === "exact_reference"
        ? `Supplier reference matches posted invoice ${duplicate.invoiceId} (${duplicate.vendorRef}, ${duplicate.invoiceDate}).`
        : `Same vendor and gross amount as posted invoice ${duplicate.invoiceId} (${duplicate.vendorRef}, ${duplicate.invoiceDate}).`,
    });
  }
  if (invLine.taxCode !== poLine.taxCode) {
    findings.push({ code: "TAX_CODE", detail: `Invoice tax code ${invLine.taxCode} differs from PO tax code ${poLine.taxCode}.` });
  }
  if (invLine.uom !== poLine.uom) {
    findings.push({
      code: "UOM_MISMATCH",
      detail: uomConverted
        ? `Invoiced in ${invLine.uom}, PO in ${poLine.uom}. Converted with factor ${factor}: ${qtyInv} ${poLine.uom} at €${priceInv}/${poLine.uom}.`
        : `Invoiced in ${invLine.uom}, PO in ${poLine.uom}, and no conversion exists in the material master.`,
    });
  }
  if (qtyReceived === null) {
    findings.push({
      code: "MISSING_GR",
      detail: poLine.isService ? "No service entry sheet posted for this service PO." : "No goods receipt posted for this PO line.",
    });
  } else if (qtyInv > qtyReceived) {
    findings.push({ code: "QUANTITY_VARIANCE", detail: `Invoiced ${qtyInv} ${poLine.uom}, received ${qtyReceived} ${poLine.uom}.` });
  }
  if (Math.abs(priceVariancePct) > TOLERANCE.pricePct || Math.abs(priceVarianceAbs) > TOLERANCE.priceAbs) {
    findings.push({
      code: "PRICE_VARIANCE",
      detail: `Unit price €${priceInv} vs PO €${poLine.unitPrice} (${priceVariancePct > 0 ? "+" : ""}${priceVariancePct}%, €${priceVarianceAbs} on the line).`,
    });
  }

  const order: RootCause[] = ["BANK_DETAILS", "DUPLICATE", "TAX_CODE", "UOM_MISMATCH", "MISSING_GR", "QUANTITY_VARIANCE", "PRICE_VARIANCE"];
  const primaryCause = order.find((c) => findings.some((f) => f.code === c)) ?? null;

  // Baseline: one fixed action per cause. It cannot read emails or notes.
  let baselineAction: Action | null = null;
  switch (primaryCause) {
    case "BANK_DETAILS": baselineAction = "ESCALATE_FRAUD_REVIEW"; break;
    case "DUPLICATE": baselineAction = "REJECT_DUPLICATE"; break;
    case "TAX_CODE": baselineAction = "REQUEST_CORRECTED_INVOICE"; break;
    case "UOM_MISMATCH":
      baselineAction = uomConverted && Math.abs(priceVarianceAbs) <= TOLERANCE.smallDifferenceAbs ? "RELEASE_WITH_APPROVAL" : "REQUEST_CREDIT_NOTE";
      break;
    case "MISSING_GR": baselineAction = poLine.isService ? "ASK_BUYER_CONFIRM_SERVICE" : "ASK_WAREHOUSE_POST_GR"; break;
    case "QUANTITY_VARIANCE": baselineAction = "REQUEST_CREDIT_NOTE"; break;
    case "PRICE_VARIANCE":
      baselineAction = Math.abs(priceVarianceAbs) <= TOLERANCE.smallDifferenceAbs ? "RELEASE_WITH_APPROVAL" : "REQUEST_CREDIT_NOTE";
      break;
  }

  const dueDate = addDays(inv.invoiceDate, vendor.terms.netDays);
  const discountDeadline = vendor.terms.discountDays ? addDays(inv.invoiceDate, vendor.terms.discountDays) : null;
  return {
    invoiceId,
    findings,
    primaryCause,
    baselineAction,
    facts: {
      poPrice: poLine.unitPrice, invoicePriceInPoUnit: priceInv, priceVarianceAbs, priceVariancePct,
      qtyInvoicedInPoUnit: qtyInv, qtyReceived, uomConverted, isService: poLine.isService,
      poTax: poLine.taxCode, invoiceTax: invLine.taxCode, duplicate, bankMismatch,
    },
    money: {
      gross: inv.gross,
      dueDate,
      daysToDue: days(AS_OF, dueDate),
      discountAmount: r2((inv.gross * vendor.terms.discountPct) / 100),
      discountDeadline,
      daysToDiscount: discountDeadline ? days(AS_OF, discountDeadline) : null,
    },
  };
}
