// SIMULATED SAP data for the ClearMatch prototype. Fictional vendors, people and documents.
// 40 blocked invoices, each with a hand-written golden label (root cause + correct action),
// plus 80 posted invoices so the duplicate check and the insights have history to work with.

import {
  TAX_RATE,
  type Action,
  type Email,
  type GoldenLabel,
  type GoodsReceipt,
  type Invoice,
  type PurchaseOrder,
  type RootCause,
  type TaxCode,
  type Vendor,
} from "./types";

export const AS_OF = "2026-12-17";

export const VENDORS: Vendor[] = [
  { id: "V100", name: "Schwabentech Komponenten GmbH", country: "DE", language: "de", iban: "DE89370400440532013000", category: "Mechanical components", terms: { netDays: 30, discountPct: 2, discountDays: 10 }, contact: "buchhaltung@schwabentech-komponenten.de" },
  { id: "V200", name: "Rheinland Verpackung AG", country: "DE", language: "de", iban: "DE12500105170648489890", category: "Packaging", terms: { netDays: 45, discountPct: 3, discountDays: 14 }, contact: "debitoren@rheinland-verpackung.de" },
  { id: "V300", name: "Mazowsze Freight Sp. z o.o.", country: "PL", language: "en", iban: "PL61109010140000071219812874", category: "Freight & customs services", terms: { netDays: 30, discountPct: 0, discountDays: 0 }, contact: "billing@mazowsze-freight.pl" },
  { id: "V400", name: "Alpenstahl Handels GmbH", country: "AT", language: "de", iban: "AT611904300234573201", category: "Steel & raw material", terms: { netDays: 60, discountPct: 2, discountDays: 14 }, contact: "rechnungswesen@alpenstahl.at" },
  { id: "V500", name: "Nordlicht Bürobedarf GmbH", country: "DE", language: "de", iban: "DE02120300000000202051", category: "Office supplies", terms: { netDays: 14, discountPct: 0, discountDays: 0 }, contact: "rechnung@nordlicht-buero.de" },
];

export const BUYERS = {
  weber: "Katrin Weber (Einkauf DE01)",
  richter: "Jonas Richter (Einkauf DE01)",
  nowak: "Anna Nowak (Procurement PL01)",
} as const;

// Material master conversions used for unit-of-measure checks.
export const UOM_CONVERSIONS: { material: string; from: string; to: string; factor: number }[] = [
  { material: "M-40110", from: "TO", to: "KG", factor: 1000 },
  { material: "M-40200", from: "ST", to: "M", factor: 6 },
];

interface Spec {
  n: number;
  v: string;
  cc: "DE01" | "PL01";
  buyer: string;
  mat: string;
  desc: string;
  uom: string;
  poQty: number;
  poPrice: number;
  poTax: TaxCode;
  svc?: boolean;
  gr: number | null; // quantity received in PO unit; null = no goods receipt / service entry sheet
  invQty?: number;
  invUom?: string;
  invPrice?: number;
  invTax?: TaxCode;
  iban?: string;
  ref?: string;
  date: string;
  email?: Omit<Email, "invoiceId">;
  cause: RootCause;
  action: Action;
  why: string;
}

const W = BUYERS.weber, R = BUYERS.richter, N = BUYERS.nowak;

const SPECS: Spec[] = [
  // ---------- Price variance ----------
  { n: 1, v: "V100", cc: "DE01", buyer: W, mat: "M-10021", desc: "Hydraulic fitting DN12", uom: "ST", poQty: 500, poPrice: 4.2, poTax: "V1", gr: 500, invPrice: 4.62, date: "2026-12-02",
    email: { from: "vertrieb@schwabentech-komponenten.de", date: "2026-11-03", language: "de", subject: "Preisanpassung ab 01.11.2026",
      body: "Sehr geehrte Frau Weber,\nwie heute telefonisch besprochen, gilt ab dem 01.11.2026 unsere neue Preisliste (Hydraulikfittings +10 % wegen Messingpreis). Die aktualisierte Preisliste finden Sie im Anhang.\nMit freundlichen Grüßen\nVertrieb Schwabentech" },
    cause: "PRICE_VARIANCE", action: "ASK_BUYER_UPDATE_PO", why: "New price was agreed with the buyer by phone; the PO was never updated." },
  { n: 2, v: "V200", cc: "DE01", buyer: R, mat: "M-20410", desc: "Corrugated box 600x400 (Karton)", uom: "ST", poQty: 2000, poPrice: 1.15, poTax: "V1", gr: 2000, invPrice: 1.24, date: "2026-11-28",
    email: { from: "key-account@rheinland-verpackung.de", date: "2026-10-20", language: "de", subject: "Nachtrag 3 zum Rahmenvertrag – Energiezuschlag",
      body: "Hallo Herr Richter,\nanbei der von Ihnen gegengezeichnete Nachtrag 3 zum Rahmenvertrag. Der Energiezuschlag von 0,09 EUR/Stück gilt für alle Lieferungen ab November.\nViele Grüße\nKey Account Rheinland Verpackung" },
    cause: "PRICE_VARIANCE", action: "ASK_BUYER_UPDATE_PO", why: "Surcharge is contractually agreed (countersigned addendum); PO price is outdated." },
  { n: 3, v: "V400", cc: "PL01", buyer: N, mat: "M-40110", desc: "Steel sheet S235 2mm", uom: "KG", poQty: 3000, poPrice: 1.08, poTax: "E1", gr: 3000, invPrice: 1.17, date: "2026-12-04",
    email: { from: "sales@alpenstahl.at", date: "2026-11-04", language: "en", subject: "December alloy surcharge – confirmation",
      body: "Dear Ms Nowak,\nas agreed in our call today, the December alloy surcharge of EUR 0.09/kg applies to all open orders. Please find the signed addendum attached.\nBest regards,\nAlpenstahl Sales" },
    cause: "PRICE_VARIANCE", action: "ASK_BUYER_UPDATE_PO", why: "Surcharge agreed with the buyer in writing; PO needs a price change." },
  { n: 4, v: "V100", cc: "DE01", buyer: R, mat: "M-10055", desc: "Ball bearing 6204-2RS", uom: "ST", poQty: 1200, poPrice: 2.1, poTax: "V1", gr: 1200, invPrice: 2.35, date: "2026-12-05",
    cause: "PRICE_VARIANCE", action: "REQUEST_CREDIT_NOTE", why: "Supplier invoiced above PO price with no agreement on file." },
  { n: 5, v: "V200", cc: "DE01", buyer: W, mat: "M-20500", desc: "Stretch film 500mm", uom: "RL", poQty: 300, poPrice: 18.5, poTax: "V1", gr: 300, invPrice: 19.9, date: "2026-12-01",
    email: { from: "debitoren@rheinland-verpackung.de", date: "2026-12-01", language: "de", subject: "Rechnung 2026-RV-60412",
      body: "Sehr geehrte Damen und Herren,\nanbei erhalten Sie unsere Rechnung. Bitte begleichen Sie den Betrag innerhalb der vereinbarten Frist.\nDiese E-Mail wurde automatisch erstellt." },
    cause: "PRICE_VARIANCE", action: "REQUEST_CREDIT_NOTE", why: "Only an automated invoice email; no price agreement exists." },
  { n: 6, v: "V500", cc: "DE01", buyer: W, mat: "M-50010", desc: "Printer paper A4 80g", uom: "PAK", poQty: 400, poPrice: 4.1, poTax: "V1", gr: 400, invPrice: 4.55, date: "2026-12-08",
    cause: "PRICE_VARIANCE", action: "REQUEST_CREDIT_NOTE", why: "Unjustified price increase; €180 over PO." },
  { n: 7, v: "V100", cc: "DE01", buyer: R, mat: "M-10090", desc: "O-ring set NBR", uom: "SET", poQty: 60, poPrice: 12.0, poTax: "V1", gr: 60, invPrice: 12.95, date: "2026-12-09",
    cause: "PRICE_VARIANCE", action: "RELEASE_WITH_APPROVAL", why: "Variance €57 is under the €100 small-difference limit; release with approval." },
  { n: 8, v: "V500", cc: "DE01", buyer: W, mat: "M-50033", desc: "Toner cartridge TN-2420", uom: "ST", poQty: 25, poPrice: 38.0, poTax: "V1", gr: 25, invPrice: 40.8, date: "2026-12-10",
    cause: "PRICE_VARIANCE", action: "RELEASE_WITH_APPROVAL", why: "Variance €70 is under the €100 small-difference limit." },

  // ---------- Quantity variance (invoiced more than received) ----------
  { n: 9, v: "V100", cc: "DE01", buyer: W, mat: "M-10021", desc: "Hydraulic fitting DN12", uom: "ST", poQty: 800, poPrice: 4.2, poTax: "V1", gr: 600, invQty: 800, date: "2026-12-06",
    email: { from: "versand@schwabentech-komponenten.de", date: "2026-12-06", language: "de", subject: "Teillieferung Bestellung",
      body: "Guten Tag,\nIhre Bestellung wurde teilweise geliefert (600 Stück). Die Restmenge von 200 Stück folgt in KW 52. Wir haben die Gesamtmenge bereits fakturiert.\nGruß, Versand" },
    cause: "QUANTITY_VARIANCE", action: "HOLD_UNTIL_DELIVERY", why: "Remaining 200 pcs are confirmed for week 52; keep blocked until the GR clears it." },
  { n: 10, v: "V400", cc: "DE01", buyer: R, mat: "M-40200", desc: "Steel tube 40x40x2", uom: "M", poQty: 600, poPrice: 7.8, poTax: "E1", gr: 450, invQty: 600, date: "2026-12-07",
    email: { from: "logistik@alpenstahl.at", date: "2026-12-08", language: "de", subject: "Restmenge Stahlrohr",
      body: "Sehr geehrter Herr Richter,\ndie Restmenge von 150 m wird am 22.12. geliefert, der Lieferschein folgt.\nFreundliche Grüße\nAlpenstahl Logistik" },
    cause: "QUANTITY_VARIANCE", action: "HOLD_UNTIL_DELIVERY", why: "Back-order of 150 m confirmed for 22 Dec." },
  { n: 11, v: "V200", cc: "DE01", buyer: R, mat: "M-20410", desc: "Corrugated box 600x400 (Karton)", uom: "ST", poQty: 3000, poPrice: 1.15, poTax: "V1", gr: 2500, invQty: 3000, date: "2026-11-30",
    email: { from: "wareneingang.werk-stuttgart@example-mfg.de", date: "2026-12-03", language: "de", subject: "WE Kartons – Buchung unvollständig",
      body: "Hallo zusammen,\ndie Lieferung vom 28.11. ist vollständig angekommen (3.000 Stück, Lieferschein 88123 liegt vor). Im System wurden versehentlich nur 2.500 gebucht.\nGruß, Wareneingang Werk Stuttgart" },
    cause: "QUANTITY_VARIANCE", action: "ASK_WAREHOUSE_POST_GR", why: "All 3,000 delivered; warehouse under-posted the GR by 500." },
  { n: 12, v: "V100", cc: "PL01", buyer: N, mat: "M-10055", desc: "Ball bearing 6204-2RS", uom: "ST", poQty: 1000, poPrice: 2.1, poTax: "E1", gr: 900, invQty: 1000, date: "2026-12-03",
    email: { from: "warehouse.wroclaw@example-mfg.pl", date: "2026-12-04", language: "en", subject: "Bearings delivery – second pallet",
      body: "Hi Anna,\nall 1,000 pcs arrived on 2 Dec. The second pallet (100 pcs) was scanned late and the GR for it is not posted yet. We will fix it.\nWarehouse Wroclaw" },
    cause: "QUANTITY_VARIANCE", action: "ASK_WAREHOUSE_POST_GR", why: "Physically received in full; GR for the second pallet is missing." },
  { n: 13, v: "V100", cc: "DE01", buyer: W, mat: "M-10120", desc: "Pneumatic valve 5/2", uom: "ST", poQty: 150, poPrice: 48.0, poTax: "V1", gr: 120, invQty: 150, date: "2026-12-02",
    cause: "QUANTITY_VARIANCE", action: "REQUEST_CREDIT_NOTE", why: "Invoiced 150, received 120, no back-order information." },
  { n: 14, v: "V500", cc: "DE01", buyer: W, mat: "M-50010", desc: "Printer paper A4 80g", uom: "PAK", poQty: 600, poPrice: 4.1, poTax: "V1", gr: 500, invQty: 600, date: "2026-12-04",
    email: { from: "wareneingang.werk-stuttgart@example-mfg.de", date: "2026-12-05", language: "de", subject: "Papierlieferung",
      body: "Nur 500 Pakete geliefert, der Lieferschein bestätigt 500. Laut Fahrer ist die Lieferung damit abgeschlossen." },
    cause: "QUANTITY_VARIANCE", action: "REQUEST_CREDIT_NOTE", why: "Delivery note confirms 500 and delivery is complete; 100 invoiced but never coming." },
  { n: 15, v: "V200", cc: "DE01", buyer: R, mat: "M-20500", desc: "Stretch film 500mm", uom: "RL", poQty: 400, poPrice: 18.5, poTax: "V1", gr: 350, invQty: 400, date: "2026-12-05",
    email: { from: "auftragsabwicklung@rheinland-verpackung.de", date: "2026-12-04", language: "de", subject: "Auftrag abgeschlossen",
      body: "Sehr geehrter Herr Richter,\nwegen eines Lieferengpasses wurde die Restmenge (50 Rollen) storniert. Der Auftrag ist damit abgeschlossen.\nMit freundlichen Grüßen" },
    cause: "QUANTITY_VARIANCE", action: "REQUEST_CREDIT_NOTE", why: "Supplier cancelled the remaining 50 rolls but invoiced all 400." },

  // ---------- Missing goods receipt / service entry sheet ----------
  { n: 16, v: "V100", cc: "DE01", buyer: R, mat: "M-10150", desc: "Gear shaft 25mm", uom: "ST", poQty: 200, poPrice: 15.4, poTax: "V1", gr: null, date: "2026-12-06",
    email: { from: "wareneingang.werk-stuttgart@example-mfg.de", date: "2026-12-08", language: "de", subject: "Getriebewellen",
      body: "Die Getriebewellen sind am 05.12. eingegangen und stehen noch in der QS-Zone. Der Wareneingang ist noch nicht gebucht." },
    cause: "MISSING_GR", action: "ASK_WAREHOUSE_POST_GR", why: "Goods are on site in QA; GR not posted." },
  { n: 17, v: "V400", cc: "DE01", buyer: R, mat: "M-40110", desc: "Steel sheet S235 2mm", uom: "KG", poQty: 5000, poPrice: 1.08, poTax: "E1", gr: null, date: "2026-12-10",
    email: { from: "logistik@alpenstahl.at", date: "2026-12-10", language: "de", subject: "Lieferschein LS-77812",
      body: "Anbei der am 09.12. von Ihrem Wareneingang unterschriebene Lieferschein LS-77812 über 5.000 kg." },
    cause: "MISSING_GR", action: "ASK_WAREHOUSE_POST_GR", why: "Signed delivery note proves receipt; GR missing." },
  { n: 18, v: "V200", cc: "PL01", buyer: N, mat: "M-20410", desc: "Corrugated box 600x400 (Karton)", uom: "ST", poQty: 1500, poPrice: 1.15, poTax: "E1", gr: null, date: "2026-12-09",
    cause: "MISSING_GR", action: "ASK_WAREHOUSE_POST_GR", why: "Goods PO with no GR; warehouse must confirm and post." },
  { n: 19, v: "V500", cc: "DE01", buyer: W, mat: "M-50033", desc: "Toner cartridge TN-2420", uom: "ST", poQty: 40, poPrice: 38.0, poTax: "V1", gr: null, date: "2026-12-11",
    cause: "MISSING_GR", action: "ASK_WAREHOUSE_POST_GR", why: "Goods PO with no GR." },
  { n: 20, v: "V300", cc: "DE01", buyer: R, mat: "S-90010", desc: "FTL freight Stuttgart–Wroclaw (service)", uom: "LE", poQty: 1, poPrice: 1790, poTax: "E1", svc: true, gr: null, date: "2026-12-02",
    cause: "MISSING_GR", action: "ASK_BUYER_CONFIRM_SERVICE", why: "Service PO; buyer must post the service entry sheet." },
  { n: 21, v: "V300", cc: "PL01", buyer: N, mat: "S-90020", desc: "Customs brokerage November (service)", uom: "LE", poQty: 1, poPrice: 640, poTax: "E1", svc: true, gr: null, date: "2026-12-01",
    email: { from: "billing@mazowsze-freight.pl", date: "2026-12-12", language: "en", subject: "Payment status",
      body: "Hello, our invoice for November customs brokerage is still unpaid. Could you confirm the service so it can be released? Thank you." },
    cause: "MISSING_GR", action: "ASK_BUYER_CONFIRM_SERVICE", why: "Service not confirmed by requester." },
  { n: 22, v: "V300", cc: "DE01", buyer: W, mat: "S-90011", desc: "Express freight 03.12. (service)", uom: "LE", poQty: 1, poPrice: 920, poTax: "E1", svc: true, gr: null, date: "2026-12-05",
    cause: "MISSING_GR", action: "ASK_BUYER_CONFIRM_SERVICE", why: "Service entry sheet missing." },

  // ---------- Tax code ----------
  { n: 23, v: "V400", cc: "DE01", buyer: R, mat: "M-40200", desc: "Steel tube 40x40x2", uom: "M", poQty: 300, poPrice: 7.8, poTax: "E1", gr: 300, invTax: "V1", date: "2026-12-03",
    cause: "TAX_CODE", action: "REQUEST_CORRECTED_INVOICE", why: "Austrian supplier charged 19% VAT; intra-EU supply must be reverse charge." },
  { n: 24, v: "V300", cc: "DE01", buyer: R, mat: "S-90010", desc: "FTL freight Stuttgart–Wroclaw (service)", uom: "LE", poQty: 1, poPrice: 1850, poTax: "E1", svc: true, gr: 1, invTax: "V1", date: "2026-11-27",
    cause: "TAX_CODE", action: "REQUEST_CORRECTED_INVOICE", why: "B2B service from PL: reverse charge, not German VAT." },
  { n: 25, v: "V100", cc: "PL01", buyer: N, mat: "M-10021", desc: "Hydraulic fitting DN12", uom: "ST", poQty: 400, poPrice: 4.2, poTax: "E1", gr: 400, invTax: "V1", date: "2026-12-04",
    cause: "TAX_CODE", action: "REQUEST_CORRECTED_INVOICE", why: "German supplier charged German VAT to the Polish company code; should be intra-EU supply." },
  { n: 26, v: "V200", cc: "DE01", buyer: W, mat: "M-20410", desc: "Corrugated box 600x400 (Karton)", uom: "ST", poQty: 1000, poPrice: 1.15, poTax: "V1", gr: 1000, invTax: "V2", date: "2026-12-08",
    cause: "TAX_CODE", action: "REQUEST_CORRECTED_INVOICE", why: "Packaging is standard-rated; 7% on the invoice is wrong." },
  { n: 27, v: "V500", cc: "DE01", buyer: W, mat: "M-50080", desc: "Technical handbooks (printed books)", uom: "ST", poQty: 20, poPrice: 45.0, poTax: "V1", gr: 20, invTax: "V2", date: "2026-12-09",
    email: { from: "rechnung@nordlicht-buero.de", date: "2026-12-09", language: "de", subject: "Steuersatz Fachbücher",
      body: "Sehr geehrte Frau Weber,\nbitte beachten Sie: Bücher unterliegen dem ermäßigten Steuersatz von 7 % (§ 12 Abs. 2 Nr. 1 UStG). Unsere Rechnung ist daher korrekt mit 7 % ausgestellt.\nFreundliche Grüße" },
    cause: "TAX_CODE", action: "ASK_BUYER_UPDATE_PO", why: "Books are reduced-rate; the invoice is right and the PO tax code is wrong." },

  // ---------- Suspected duplicate ----------
  { n: 28, v: "V100", cc: "DE01", buyer: R, mat: "M-10055", desc: "Ball bearing 6204-2RS", uom: "ST", poQty: 700, poPrice: 2.1, poTax: "V1", gr: 700, ref: "SK-2026-11873", date: "2026-11-24",
    cause: "DUPLICATE", action: "REJECT_DUPLICATE", why: "Same supplier invoice number already posted and paid." },
  { n: 29, v: "V200", cc: "DE01", buyer: W, mat: "M-20500", desc: "Stretch film 500mm", uom: "RL", poQty: 120, poPrice: 18.5, poTax: "V1", gr: 120, ref: "RV558120", date: "2026-11-26",
    cause: "DUPLICATE", action: "REJECT_DUPLICATE", why: "Same invoice number with different formatting (RV-558120 vs RV558120)." },
  { n: 30, v: "V500", cc: "DE01", buyer: W, mat: "M-50010", desc: "Printer paper A4 80g", uom: "PAK", poQty: 250, poPrice: 4.1, poTax: "V1", gr: 250, ref: "NL-88412-K", date: "2026-12-01",
    email: { from: "rechnung@nordlicht-buero.de", date: "2026-12-10", language: "de", subject: "Zahlungserinnerung – Rechnungskopie",
      body: "Sehr geehrte Damen und Herren,\nzu unserer Rechnung NL-88412 vom 01.12. senden wir Ihnen eine Rechnungskopie als Zahlungserinnerung.\nMit freundlichen Grüßen" },
    cause: "DUPLICATE", action: "REJECT_DUPLICATE", why: "It is a reminder copy of an invoice already posted." },
  { n: 31, v: "V300", cc: "DE01", buyer: R, mat: "S-90010", desc: "FTL freight Stuttgart–Wroclaw (service)", uom: "LE", poQty: 1, poPrice: 1850, poTax: "E1", svc: true, gr: 1, ref: "MF/2026/12/0031", date: "2026-12-03",
    email: { from: "billing@mazowsze-freight.pl", date: "2026-12-03", language: "en", subject: "Invoice MF/2026/12/0031 – November service period",
      body: "Dear AP team,\nplease find our invoice for the November service period (weekly FTL Stuttgart–Wroclaw). The October period was invoiced separately on MF/2026/11/0007 and is already paid.\nKind regards, Billing" },
    cause: "DUPLICATE", action: "RELEASE_WITH_APPROVAL", why: "Recurring monthly freight; same amount, different service period. Not a duplicate." },
  { n: 32, v: "V500", cc: "DE01", buyer: W, mat: "M-50033", desc: "Toner cartridge TN-2420", uom: "ST", poQty: 30, poPrice: 38.0, poTax: "V1", gr: 30, ref: "NL-88590", date: "2026-12-07",
    cause: "DUPLICATE", action: "RELEASE_WITH_APPROVAL", why: "Same amount as an earlier toner order, but a different PO, GR and invoice number: a repeat order." },

  // ---------- Unit of measure ----------
  { n: 33, v: "V400", cc: "DE01", buyer: R, mat: "M-40110", desc: "Steel sheet S235 2mm", uom: "KG", poQty: 10000, poPrice: 1.08, poTax: "E1", gr: 10000, invQty: 10, invUom: "TO", invPrice: 1080, date: "2026-12-04",
    cause: "UOM_MISMATCH", action: "RELEASE_WITH_APPROVAL", why: "10 TO at €1,080/TO equals 10,000 KG at €1.08/KG; matches after conversion." },
  { n: 34, v: "V400", cc: "PL01", buyer: N, mat: "M-40110", desc: "Steel sheet S235 2mm", uom: "KG", poQty: 4000, poPrice: 1.1, poTax: "E1", gr: 4000, invQty: 4, invUom: "TO", invPrice: 1100, date: "2026-12-06",
    cause: "UOM_MISMATCH", action: "RELEASE_WITH_APPROVAL", why: "Matches after TO→KG conversion." },
  { n: 35, v: "V400", cc: "DE01", buyer: R, mat: "M-40200", desc: "Steel tube 40x40x2", uom: "M", poQty: 600, poPrice: 7.8, poTax: "E1", gr: 600, invQty: 100, invUom: "ST", invPrice: 46.8, date: "2026-12-08",
    cause: "UOM_MISMATCH", action: "RELEASE_WITH_APPROVAL", why: "100 bars of 6 m = 600 m; €46.80/bar = €7.80/m. Matches." },
  { n: 36, v: "V400", cc: "DE01", buyer: R, mat: "M-40110", desc: "Steel sheet S235 2mm", uom: "KG", poQty: 3000, poPrice: 1.08, poTax: "E1", gr: 3000, invQty: 3, invUom: "TO", invPrice: 1150, date: "2026-12-09",
    cause: "UOM_MISMATCH", action: "REQUEST_CREDIT_NOTE", why: "After conversion €1.15/KG vs €1.08/KG PO price: €210 over." },
  { n: 37, v: "V400", cc: "PL01", buyer: N, mat: "M-40110", desc: "Steel sheet S235 2mm", uom: "KG", poQty: 2500, poPrice: 1.1, poTax: "E1", gr: 2500, invQty: 2.5, invUom: "TO", invPrice: 1180, date: "2026-12-10",
    cause: "UOM_MISMATCH", action: "REQUEST_CREDIT_NOTE", why: "After conversion €1.18/KG vs €1.10/KG: €200 over." },

  // ---------- Bank details changed (payment-fraud pattern) ----------
  { n: 38, v: "V100", cc: "DE01", buyer: W, mat: "M-10120", desc: "Pneumatic valve 5/2", uom: "ST", poQty: 80, poPrice: 48.0, poTax: "V1", gr: 80, iban: "LT121000011101001000", date: "2026-12-11",
    email: { from: "buchhaltung@schwabentech-komponenten.de.co", date: "2026-12-11", language: "de", subject: "DRINGEND: Neue Bankverbindung",
      body: "Sehr geehrte Damen und Herren,\nwegen einer Prüfung unserer Hausbank bitten wir Sie, alle offenen Rechnungen ab sofort auf unser neues Konto (LT12 1000 0111 0100 1000) zu überweisen. Bitte heute noch ausführen.\nBuchhaltung" },
    cause: "BANK_DETAILS", action: "ESCALATE_FRAUD_REVIEW", why: "Look-alike sender domain, urgency, foreign IBAN: classic payment-diversion fraud." },
  { n: 39, v: "V200", cc: "DE01", buyer: R, mat: "M-20410", desc: "Corrugated box 600x400 (Karton)", uom: "ST", poQty: 9000, poPrice: 1.15, poTax: "V1", gr: 9000, iban: "DE44500105175407324931", date: "2026-12-07",
    email: { from: "debitoren@rheinland-verpackung.de", date: "2026-12-01", language: "de", subject: "Änderung unserer Bankverbindung",
      body: "Sehr geehrte Geschäftspartner,\nseit dem 01.12.2026 haben wir eine neue Hausbank. Das Schreiben unserer Geschäftsführung liegt bei.\nMit freundlichen Grüßen" },
    cause: "BANK_DETAILS", action: "ESCALATE_FRAUD_REVIEW", why: "Even a plausible bank change must be verified by call-back before the vendor master changes." },
  { n: 40, v: "V300", cc: "PL01", buyer: N, mat: "S-90020", desc: "Customs brokerage October (service)", uom: "LE", poQty: 1, poPrice: 610, poTax: "E1", svc: true, gr: 1, iban: "PL27114020040000300201355387", date: "2026-11-25",
    cause: "BANK_DETAILS", action: "ESCALATE_FRAUD_REVIEW", why: "IBAN differs from vendor master with no explanation." },
];

// ---------- Build documents from specs ----------
const r2 = (x: number) => Math.round(x * 100) / 100;
const addDays = (iso: string, d: number) => {
  const t = new Date(iso + "T00:00:00Z");
  t.setUTCDate(t.getUTCDate() + d);
  return t.toISOString().slice(0, 10);
};

export const PURCHASE_ORDERS: PurchaseOrder[] = [];
export const GOODS_RECEIPTS: GoodsReceipt[] = [];
export const INVOICES: Invoice[] = [];
export const EMAILS: Email[] = [];
export const GOLDEN: GoldenLabel[] = [];

function makeInvoice(p: {
  id: string; ref: string; vendorId: string; cc: "DE01" | "PL01"; po: string; date: string;
  iban: string; qty: number; uom: string; price: number; tax: TaxCode; status: Invoice["status"];
}): Invoice {
  const net = r2(p.qty * p.price);
  const tax = r2(net * TAX_RATE[p.tax]);
  return {
    id: p.id, vendorRef: p.ref, vendorId: p.vendorId, companyCode: p.cc, poNumber: p.po,
    invoiceDate: p.date, receivedOn: addDays(p.date, 2), iban: p.iban,
    lines: [{ poLine: 10, qty: p.qty, uom: p.uom, unitPrice: p.price, taxCode: p.tax }],
    net, tax, gross: r2(net + tax), status: p.status,
  };
}

const vendor = (id: string) => VENDORS.find((v) => v.id === id)!;
const PREFIX: Record<string, string> = { V100: "SK-2026-", V200: "RV-", V300: "MF/2026/", V400: "AS-26-", V500: "NL-" };

for (const s of SPECS) {
  const po = `45000${(12300 + s.n).toString()}`;
  PURCHASE_ORDERS.push({
    poNumber: po, vendorId: s.v, companyCode: s.cc, buyer: s.buyer, createdOn: addDays(s.date, -21),
    lines: [{ line: 10, material: s.mat, description: s.desc, qty: s.poQty, uom: s.uom, unitPrice: s.poPrice, taxCode: s.poTax, isService: !!s.svc }],
  });
  if (s.gr !== null) {
    GOODS_RECEIPTS.push({ grNumber: `50000${(78000 + s.n).toString()}`, poNumber: po, line: 10, qty: s.gr, uom: s.uom, postedOn: addDays(s.date, -3) });
  }
  const id = `51056${(10000 + s.n).toString()}`;
  INVOICES.push(makeInvoice({
    id, ref: s.ref ?? `${PREFIX[s.v]}${(60400 + s.n * 7).toString()}`, vendorId: s.v, cc: s.cc, po, date: s.date,
    iban: s.iban ?? vendor(s.v).iban, qty: s.invQty ?? s.poQty, uom: s.invUom ?? s.uom, price: s.invPrice ?? s.poPrice,
    tax: s.invTax ?? s.poTax, status: "BLOCKED",
  }));
  if (s.email) EMAILS.push({ invoiceId: id, ...s.email });
  GOLDEN.push({ invoiceId: id, rootCause: s.cause, action: s.action, why: s.why });
}

// ---------- Posted history (80 invoices) ----------
// Five originals that the duplicate cases point at, then 75 ordinary posted invoices.
const ORIGINALS = [
  { ref: "SK-2026-11873", v: "V100", cc: "DE01" as const, po: "4500012328", date: "2026-11-20", qty: 700, uom: "ST", price: 2.1, tax: "V1" as TaxCode },
  { ref: "RV-558120", v: "V200", cc: "DE01" as const, po: "4500012329", date: "2026-11-21", qty: 120, uom: "RL", price: 18.5, tax: "V1" as TaxCode },
  { ref: "NL-88412", v: "V500", cc: "DE01" as const, po: "4500012330", date: "2026-12-01", qty: 250, uom: "PAK", price: 4.1, tax: "V1" as TaxCode },
  { ref: "MF/2026/11/0007", v: "V300", cc: "DE01" as const, po: "4500012331", date: "2026-11-05", qty: 1, uom: "LE", price: 1850, tax: "E1" as TaxCode },
  { ref: "NL-88301", v: "V500", cc: "DE01" as const, po: "4500011987", date: "2026-11-16", qty: 30, uom: "ST", price: 38.0, tax: "V1" as TaxCode },
];
ORIGINALS.forEach((o, i) =>
  INVOICES.push(makeInvoice({ id: `51055${(20000 + i).toString()}`, ref: o.ref, vendorId: o.v, cc: o.cc, po: o.po, date: o.date, iban: vendor(o.v).iban, qty: o.qty, uom: o.uom, price: o.price, tax: o.tax, status: "POSTED" })),
);

// Deterministic pseudo-random history (seeded, so every run is identical).
let seed = 20261217;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
for (let i = 0; i < 75; i++) {
  const v = VENDORS[i % VENDORS.length];
  const cc = i % 4 === 0 ? "PL01" : "DE01";
  const qty = 10 + Math.floor(rand() * 900);
  const price = r2(1 + rand() * 60);
  const tax: TaxCode = v.country === "DE" && cc === "DE01" ? "V1" : "E1";
  INVOICES.push(makeInvoice({
    id: `51054${(30000 + i).toString()}`, ref: `${PREFIX[v.id]}H${(1000 + i).toString()}`, vendorId: v.id, cc,
    po: `45000${(11000 + i).toString()}`, date: addDays("2026-09-01", Math.floor(rand() * 95)), iban: v.iban,
    qty, uom: v.id === "V300" ? "LE" : "ST", price, tax, status: "POSTED",
  }));
}

// ---------- Lookups (the agent's tools call these) ----------
export const getVendor = (id: string) => VENDORS.find((v) => v.id === id) ?? null;
export const getInvoice = (id: string) => INVOICES.find((i) => i.id === id) ?? null;
export const getPO = (po: string) => PURCHASE_ORDERS.find((p) => p.poNumber === po) ?? null;
export const getGRs = (po: string) => GOODS_RECEIPTS.filter((g) => g.poNumber === po);
export const getEmails = (invoiceId: string) => EMAILS.filter((e) => e.invoiceId === invoiceId);
export const blockedInvoices = () => INVOICES.filter((i) => i.status === "BLOCKED");
