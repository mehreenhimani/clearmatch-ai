import Link from "next/link";
import { notFound } from "next/navigation";
import { AgentPanel } from "@/components/AgentPanel";
import { getEmails, getGRs, getInvoice, getPO, getVendor } from "@/lib/data";
import { matchCheck } from "@/lib/rules";
import { CAUSE_LABEL, TAX_LABEL } from "@/lib/types";

const eur = (x: number) => `€${x.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default async function ExceptionPage(props: PageProps<"/exceptions/[id]">) {
  const { id } = await props.params;
  const inv = getInvoice(id);
  if (!inv || inv.status !== "BLOCKED") notFound();
  const po = getPO(inv.poNumber)!;
  const vendor = getVendor(inv.vendorId)!;
  const grs = getGRs(po.poNumber);
  const emails = getEmails(inv.id);
  const check = matchCheck(inv.id)!;
  const pl = po.lines[0];
  const il = inv.lines[0];
  const grQty = grs.reduce((s, g) => s + g.qty, 0);
  const cls = (bad: boolean) => (bad ? "diff" : undefined);

  return (
    <>
      <p className="small"><Link href="/">← Exception inbox</Link></p>
      <h1>Invoice {inv.id} · {vendor.name}</h1>
      <p className="lead">
        Supplier ref {inv.vendorRef} · {inv.invoiceDate} · company code {inv.companyCode} · gross {eur(inv.gross)} · due in {check.money.daysToDue} days
        {check.money.discountDeadline && ` · ${vendor.terms.discountPct}% discount (${eur(check.money.discountAmount)}) ${check.money.daysToDiscount! >= 0 ? `until ${check.money.discountDeadline}` : "already lost"}`}
      </p>

      <div className="grid2" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <div className="stack">
          <div className="card">
            <h2>3-way match</h2>
            <table>
              <thead><tr><th></th><th>Purchase order</th><th>Goods receipt</th><th>Invoice</th></tr></thead>
              <tbody>
                <tr><td className="small">Document</td><td className="mono">{po.poNumber}</td><td className="mono">{grs.map((g) => g.grNumber).join(", ") || "—"}</td><td className="mono">{inv.id}</td></tr>
                <tr><td className="small">Item</td><td colSpan={3}>{pl.material} · {pl.description}{pl.isService && " (service)"}</td></tr>
                <tr><td className="small">Quantity</td><td>{pl.qty} {pl.uom}</td><td className={cls(!grs.length || grQty < check.facts.qtyInvoicedInPoUnit)}>{grs.length ? `${grQty} ${pl.uom}` : pl.isService ? "No service entry sheet" : "Not posted"}</td><td className={cls(il.uom !== pl.uom || check.facts.qtyInvoicedInPoUnit > (grs.length ? grQty : 0))}>{il.qty} {il.uom}{il.uom !== pl.uom && ` (= ${check.facts.qtyInvoicedInPoUnit} ${pl.uom})`}</td></tr>
                <tr><td className="small">Unit price</td><td>{eur(pl.unitPrice)} / {pl.uom}</td><td></td><td className={cls(check.findings.some((f) => f.code === "PRICE_VARIANCE"))}>{eur(il.unitPrice)} / {il.uom}{il.uom !== pl.uom && ` (= ${eur(check.facts.invoicePriceInPoUnit)} / ${pl.uom})`}</td></tr>
                <tr><td className="small">Tax code</td><td>{TAX_LABEL[pl.taxCode]}</td><td></td><td className={cls(il.taxCode !== pl.taxCode)}>{TAX_LABEL[il.taxCode]}</td></tr>
                <tr><td className="small">Bank account</td><td colSpan={2} className="mono">{vendor.iban} (vendor master)</td><td className={`mono ${inv.iban !== vendor.iban ? "diff" : ""}`}>{inv.iban}</td></tr>
                <tr><td className="small">Buyer</td><td colSpan={3}>{po.buyer}</td></tr>
              </tbody>
            </table>
            <h3 style={{ marginTop: 14 }}>Rule findings</h3>
            {check.findings.map((f, i) => (
              <div key={i} className={`reason ${f.code === "BANK_DETAILS" ? "r-block" : "r-review"}`}><b>{CAUSE_LABEL[f.code]}:</b> {f.detail}</div>
            ))}
          </div>
          <div className="card">
            <h2>Correspondence ({emails.length})</h2>
            {emails.length === 0 && <p className="small">No emails linked to this invoice.</p>}
            {emails.map((e, i) => (
              <div key={i} className="email">
                <div className="meta"><b>{e.subject}</b><br />From {e.from} · {e.date} · {e.language.toUpperCase()}</div>
                {e.body}
              </div>
            ))}
          </div>
        </div>
        <AgentPanel invoiceId={inv.id} />
      </div>
    </>
  );
}
