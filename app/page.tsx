import { InboxTable } from "@/components/InboxTable";
import { AS_OF, INVOICES } from "@/lib/data";
import { inboxRows } from "@/lib/rows";

const eur = (x: number) => `€${x.toLocaleString("en-GB", { maximumFractionDigits: 0 })}`;

export default function Inbox() {
  const rows = inboxRows();
  const blockedGross = rows.reduce((s, r) => s + r.gross, 0);
  const discountLive = rows.filter((r) => r.daysToDiscount !== null && r.daysToDiscount >= 0);
  const discountLost = rows.filter((r) => r.daysToDiscount !== null && r.daysToDiscount < 0);
  const dueIn7 = rows.filter((r) => r.daysToDue <= 7).length;
  return (
    <>
      <h1>Blocked supplier invoices</h1>
      <p className="lead">
        {rows.length} of {INVOICES.length} invoices failed the 3-way match (PO · goods receipt · invoice) and are blocked for payment.
        Open one to let the agent find the root cause and draft the fix. As of {AS_OF}.
      </p>
      <div className="kpis">
        <div className="card kpi"><div className="small">Blocked gross</div><div className="v">{eur(blockedGross)}</div></div>
        <div className="card kpi"><div className="small">Cash discount still capturable</div><div className="v">{eur(discountLive.reduce((s, r) => s + r.discountAmount, 0))}</div><div className="small">{discountLive.length} invoices</div></div>
        <div className="card kpi"><div className="small">Cash discount already lost</div><div className="v">{eur(discountLost.reduce((s, r) => s + r.discountAmount, 0))}</div><div className="small">{discountLost.length} invoices</div></div>
        <div className="card kpi"><div className="small">Due within 7 days or overdue</div><div className="v">{dueIn7}</div></div>
      </div>
      <InboxTable rows={rows} />
    </>
  );
}
