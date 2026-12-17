"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { InboxRow } from "@/lib/rows";
import { CAUSE_LABEL, ROOT_CAUSES } from "@/lib/types";

const eur = (x: number) => `€${x.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function InboxTable({ rows }: { rows: InboxRow[] }) {
  const router = useRouter();
  const [cause, setCause] = useState("all");
  const [cc, setCc] = useState("all");
  const [sort, setSort] = useState<"urgency" | "amount">("urgency");

  const shown = useMemo(() => {
    const r = rows.filter((x) => (cause === "all" || x.cause === cause) && (cc === "all" || x.companyCode === cc));
    const urgency = (x: InboxRow) => (x.daysToDiscount !== null && x.daysToDiscount >= 0 ? x.daysToDiscount : x.daysToDue);
    return [...r].sort((a, b) => (sort === "amount" ? b.gross - a.gross : urgency(a) - urgency(b)));
  }, [rows, cause, cc, sort]);

  return (
    <div className="card">
      <div className="filters">
        <select value={cause} onChange={(e) => setCause(e.target.value)} aria-label="Filter by block reason">
          <option value="all">All block reasons</option>
          {ROOT_CAUSES.map((c) => <option key={c} value={c}>{CAUSE_LABEL[c]}</option>)}
        </select>
        <select value={cc} onChange={(e) => setCc(e.target.value)} aria-label="Filter by company code">
          <option value="all">All company codes</option>
          <option value="DE01">DE01 Germany</option>
          <option value="PL01">PL01 Poland</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as "urgency" | "amount")} aria-label="Sort">
          <option value="urgency">Sort: most urgent first</option>
          <option value="amount">Sort: largest amount first</option>
        </select>
        <span className="small" style={{ alignSelf: "center" }}>{shown.length} shown</span>
      </div>
      <table>
        <thead>
          <tr><th>Invoice</th><th>Vendor</th><th>Item</th><th>Block reason (rules)</th><th>CC</th><th className="num">Gross</th><th className="num">Discount</th><th className="num">Due</th></tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.id} className="clickable" onClick={() => router.push(`/exceptions/${r.id}`)}>
              <td className="mono">{r.id}<div className="small">{r.vendorRef}</div></td>
              <td>{r.vendor}</td>
              <td>{r.description}</td>
              <td>
                <span className={`badge ${r.cause === "BANK_DETAILS" ? "b-bad" : "b-cause"}`}>{CAUSE_LABEL[r.cause]}</span>
                {r.causeCount > 1 && <span className="small"> +{r.causeCount - 1} more</span>}
              </td>
              <td>{r.companyCode}</td>
              <td className="num">{eur(r.gross)}</td>
              <td className="num">
                {r.daysToDiscount === null ? <span className="small">none</span>
                  : r.daysToDiscount < 0 ? <span className="small">lost</span>
                  : <span className="badge b-warn">{eur(r.discountAmount)} · {r.daysToDiscount}d</span>}
              </td>
              <td className="num">{r.daysToDue < 0 ? <span className="badge b-bad">{-r.daysToDue}d overdue</span> : `${r.daysToDue}d`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
