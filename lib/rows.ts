import { blockedInvoices, getPO, getVendor } from "./data";
import { matchCheck } from "./rules";
import type { RootCause } from "./types";

export interface InboxRow {
  id: string;
  vendor: string;
  vendorRef: string;
  companyCode: string;
  poNumber: string;
  description: string;
  cause: RootCause;
  causeCount: number;
  gross: number;
  daysToDue: number;
  discountAmount: number;
  daysToDiscount: number | null;
  invoiceDate: string;
}

export function inboxRows(): InboxRow[] {
  return blockedInvoices().map((inv) => {
    const c = matchCheck(inv.id)!;
    return {
      id: inv.id,
      vendor: getVendor(inv.vendorId)!.name,
      vendorRef: inv.vendorRef,
      companyCode: inv.companyCode,
      poNumber: inv.poNumber,
      description: getPO(inv.poNumber)!.lines[0].description,
      cause: c.primaryCause!,
      causeCount: c.findings.length,
      gross: inv.gross,
      daysToDue: c.money.daysToDue,
      discountAmount: c.money.discountAmount,
      daysToDiscount: c.money.daysToDiscount,
      invoiceDate: inv.invoiceDate,
    };
  });
}
