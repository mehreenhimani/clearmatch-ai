import Link from "next/link";
import { readAudit } from "@/lib/audit";
import { ACTION_LABEL, CAUSE_LABEL } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const log = await readAudit();
  return (
    <>
      <h1>Audit log</h1>
      <p className="lead">Append-only record of every decision: what the agent proposed, whether a guardrail overrode it, what the human chose, who approved, and the SAP call it would trigger.{process.env.VERCEL && " On this public demo the log is temporary and shared between visitors."}</p>
      <div className="card">
        {log.length === 0 ? <p className="small">No decisions yet. Open an invoice from the <Link href="/">inbox</Link>, run the agent and approve or reject.</p> : (
          <table>
            <thead><tr><th>Time (UTC)</th><th>Invoice</th><th>Engine</th><th>Root cause</th><th>Proposed</th><th>Guardrail</th><th>Decision</th><th>Approvers</th><th>SAP effect</th></tr></thead>
            <tbody>{log.map((e, i) => (
              <tr key={i}>
                <td className="mono">{e.at.slice(0, 19).replace("T", " ")}</td>
                <td className="mono"><Link href={`/exceptions/${e.invoiceId}`}>{e.invoiceId}</Link></td>
                <td>{e.engine}</td>
                <td>{CAUSE_LABEL[e.rootCause]}</td>
                <td>{ACTION_LABEL[e.proposedAction]}</td>
                <td>{e.guardrailOverride ? <span className="badge b-bad">overrode → {ACTION_LABEL[e.policyAction]}</span> : <span className="small">passed</span>}</td>
                <td><span className={`badge ${e.decision === "approved" ? "b-ok" : "b-bad"}`}>{e.decision}</span> {ACTION_LABEL[e.finalAction]}{e.messageEdited && <div className="small">message edited</div>}{e.comment && <div className="small">“{e.comment}”</div>}</td>
                <td>{e.approvers.join(", ")}</td>
                <td className="mono small">{e.sapRequest}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </>
  );
}
