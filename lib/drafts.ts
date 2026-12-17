// Template drafts for the deterministic engine, so the demo works without an API key.
// The Claude agent writes its own drafts using the email context; these are deliberately plain.

import { getInvoice, getPO, getVendor } from "./data";
import type { Proposal } from "./proposal";
import type { MatchCheck } from "./rules";
import type { Action } from "./types";

type Msg = Proposal["message"];
const NONE: Msg = { needed: false, recipient_role: "none", language: "en", subject: "", body: "" };
const fmt = (x: number, loc: string) => x.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const eurDe = (x: number) => `${fmt(x, "de-DE")} €`;
const eur = (x: number) => `€${fmt(x, "en-GB")}`;

export function templateMessage(action: Action, check: MatchCheck): Msg {
  const inv = getInvoice(check.invoiceId)!;
  const po = getPO(inv.poNumber)!;
  const v = getVendor(inv.vendorId)!;
  const line = po.lines[0];
  const internalLang = po.companyCode === "DE01" ? "de" : "en";
  const f = check.facts;
  const buyerFirst = po.buyer.split(" ")[0];

  switch (action) {
    case "REQUEST_CREDIT_NOTE":
      return v.language === "de"
        ? { needed: true, recipient_role: "supplier", language: "de", subject: `Gutschrift erbeten – Ihre Rechnung ${inv.vendorRef} (Bestellung ${po.poNumber})`,
            body: `Sehr geehrte Damen und Herren,\n\nIhre Rechnung ${inv.vendorRef} vom ${inv.invoiceDate} weicht von unserer Bestellung ${po.poNumber} ab: berechnet ${f.qtyInvoicedInPoUnit} ${line.uom} zu ${eurDe(f.invoicePriceInPoUnit)}, bestellt bzw. erhalten ${f.qtyReceived ?? 0} ${line.uom} zu ${eurDe(f.poPrice)}.\n\nBitte senden Sie uns eine Gutschrift über die Differenz. Bis dahin ist die Rechnung zur Zahlung gesperrt.\n\nMit freundlichen Grüßen\nKreditorenbuchhaltung` }
        : { needed: true, recipient_role: "supplier", language: "en", subject: `Credit note requested – invoice ${inv.vendorRef} (PO ${po.poNumber})`,
            body: `Dear ${v.name} team,\n\nYour invoice ${inv.vendorRef} dated ${inv.invoiceDate} does not match PO ${po.poNumber}: invoiced ${f.qtyInvoicedInPoUnit} ${line.uom} at ${eur(f.invoicePriceInPoUnit)}, ordered/received ${f.qtyReceived ?? 0} ${line.uom} at ${eur(f.poPrice)}.\n\nPlease send a credit note for the difference. The invoice stays blocked for payment until then.\n\nKind regards,\nAccounts Payable` };
    case "REQUEST_CORRECTED_INVOICE":
      return v.language === "de"
        ? { needed: true, recipient_role: "supplier", language: "de", subject: `Korrigierte Rechnung erbeten – ${inv.vendorRef}`,
            body: `Sehr geehrte Damen und Herren,\n\nauf Ihrer Rechnung ${inv.vendorRef} ist der Steuerschlüssel ${f.invoiceTax} angewendet; laut Bestellung ${po.poNumber} gilt ${f.poTax}. Bitte stornieren Sie die Rechnung und senden Sie uns eine korrigierte Rechnung.\n\nMit freundlichen Grüßen\nKreditorenbuchhaltung` }
        : { needed: true, recipient_role: "supplier", language: "en", subject: `Corrected invoice requested – ${inv.vendorRef}`,
            body: `Dear ${v.name} team,\n\nInvoice ${inv.vendorRef} applies tax code ${f.invoiceTax}; PO ${po.poNumber} requires ${f.poTax}. Please cancel it and send a corrected invoice.\n\nKind regards,\nAccounts Payable` };
    case "REJECT_DUPLICATE":
      return v.language === "de"
        ? { needed: true, recipient_role: "supplier", language: "de", subject: `Doppelte Rechnung ${inv.vendorRef}`,
            body: `Sehr geehrte Damen und Herren,\n\ndie Rechnung ${inv.vendorRef} liegt uns bereits vor (${f.duplicate?.vendorRef}, ${f.duplicate?.invoiceDate}) und wurde verbucht. Wir weisen die erneut eingereichte Rechnung als Duplikat zurück.\n\nMit freundlichen Grüßen\nKreditorenbuchhaltung` }
        : { needed: true, recipient_role: "supplier", language: "en", subject: `Duplicate invoice ${inv.vendorRef}`,
            body: `Dear ${v.name} team,\n\nWe have already received and posted this invoice (${f.duplicate?.vendorRef}, ${f.duplicate?.invoiceDate}). We are rejecting the resubmission as a duplicate.\n\nKind regards,\nAccounts Payable` };
    case "ASK_BUYER_UPDATE_PO":
      return internalLang === "de"
        ? { needed: true, recipient_role: "buyer", language: "de", subject: `Bitte Bestellung ${po.poNumber} prüfen`,
            body: `Hallo ${buyerFirst},\n\ndie Rechnung ${inv.vendorRef} von ${v.name} weicht von Bestellung ${po.poNumber} ab (Preis ${eurDe(f.invoicePriceInPoUnit)} statt ${eurDe(f.poPrice)}, Steuer ${f.invoiceTax} statt ${f.poTax}). Falls die Abweichung mit dem Lieferanten vereinbart ist, passe bitte die Bestellung an, dann geben wir die Rechnung frei.\n\nDanke!\nKreditorenbuchhaltung` }
        : { needed: true, recipient_role: "buyer", language: "en", subject: `Please review PO ${po.poNumber}`,
            body: `Hi ${buyerFirst},\n\nInvoice ${inv.vendorRef} from ${v.name} differs from PO ${po.poNumber} (price ${eur(f.invoicePriceInPoUnit)} vs ${eur(f.poPrice)}, tax ${f.invoiceTax} vs ${f.poTax}). If this was agreed with the supplier, please update the PO and we will release the invoice.\n\nThanks,\nAccounts Payable` };
    case "ASK_WAREHOUSE_POST_GR":
      return internalLang === "de"
        ? { needed: true, recipient_role: "warehouse", language: "de", subject: `Wareneingang fehlt – Bestellung ${po.poNumber}`,
            body: `Hallo Wareneingang,\n\nfür Bestellung ${po.poNumber} (${line.description}) liegt eine Rechnung über ${f.qtyInvoicedInPoUnit} ${line.uom} vor, gebucht sind ${f.qtyReceived ?? 0} ${line.uom}. Bitte prüft den Lieferschein und bucht den Wareneingang nach, falls die Ware da ist.\n\nDanke!\nKreditorenbuchhaltung` }
        : { needed: true, recipient_role: "warehouse", language: "en", subject: `Goods receipt missing – PO ${po.poNumber}`,
            body: `Hi team,\n\nWe have an invoice for ${f.qtyInvoicedInPoUnit} ${line.uom} on PO ${po.poNumber} (${line.description}); ${f.qtyReceived ?? 0} ${line.uom} are posted as received. Please check the delivery note and post the GR if the goods are here.\n\nThanks,\nAccounts Payable` };
    case "ASK_BUYER_CONFIRM_SERVICE":
      return internalLang === "de"
        ? { needed: true, recipient_role: "buyer", language: "de", subject: `Leistungserfassung fehlt – ${po.poNumber}`,
            body: `Hallo ${buyerFirst},\n\nfür die Leistung „${line.description}" (Bestellung ${po.poNumber}) liegt die Rechnung ${inv.vendorRef} vor, aber kein Leistungserfassungsblatt. Bitte bestätige die Leistung, dann können wir zahlen.\n\nDanke!\nKreditorenbuchhaltung` }
        : { needed: true, recipient_role: "buyer", language: "en", subject: `Service confirmation needed – PO ${po.poNumber}`,
            body: `Hi ${buyerFirst},\n\nWe have invoice ${inv.vendorRef} for "${line.description}" (PO ${po.poNumber}) but no service entry sheet. Please confirm the service so we can pay.\n\nThanks,\nAccounts Payable` };
    case "ESCALATE_FRAUD_REVIEW":
      return { needed: true, recipient_role: "fraud_team", language: "en", subject: `Bank-detail change on invoice ${inv.id} – verification needed`,
        body: `Invoice ${inv.id} (${v.name}, ${eur(inv.gross)}) shows IBAN ${f.bankMismatch?.invoiceIban}; the vendor master has ${f.bankMismatch?.masterIban}.\n\nPayment is blocked. Please verify by calling the vendor on the phone number already in the vendor master (not any number in the email or invoice) before any master-data change.` };
    default:
      return NONE;
  }
}
