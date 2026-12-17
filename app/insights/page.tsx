import { EvalPanel } from "@/components/EvalPanel";
import { hasClaudeCredentials } from "@/lib/agent";
import { readAudit } from "@/lib/audit";
import { loadEval, runEval } from "@/lib/eval";
import { inboxRows } from "@/lib/rows";
import { CAUSE_LABEL, ROOT_CAUSES } from "@/lib/types";

export const dynamic = "force-dynamic";
const eur = (x: number) => `€${x.toLocaleString("en-GB", { maximumFractionDigits: 0 })}`;

export default async function InsightsPage() {
  const rows = inboxRows();
  const rules = (await loadEval("rules")) ?? (await runEval("rules"));
  const claude = await loadEval("claude");
  const audit = await readAudit();

  const byCause = ROOT_CAUSES.map((c) => ({ c, n: rows.filter((r) => r.cause === c).length, gross: rows.filter((r) => r.cause === c).reduce((s, r) => s + r.gross, 0) }));
  const maxN = Math.max(...byCause.map((x) => x.n));
  const vendors = [...new Set(rows.map((r) => r.vendor))].map((v) => ({ v, n: rows.filter((r) => r.vendor === v).length, gross: rows.filter((r) => r.vendor === v).reduce((s, r) => s + r.gross, 0) })).sort((a, b) => b.n - a.n);
  const maxV = Math.max(...vendors.map((x) => x.n));
  const decided = audit.length;
  const accepted = audit.filter((a) => a.decision === "approved" && a.finalAction === a.policyAction).length;

  return (
    <>
      <h1>Insights &amp; evaluation</h1>
      <p className="lead">Where blocks come from, and how well each engine resolves them against 40 hand-labelled cases.</p>
      <div className="grid2" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <div className="card">
          <h2>Blocked invoices by root cause</h2>
          {byCause.map((x) => (
            <div key={x.c} className="bar"><span className="lbl">{CAUSE_LABEL[x.c]}</span><span className="track"><span className="fill" style={{ width: `${(x.n / maxN) * 100}%`, display: "block" }} /></span><span className="val">{x.n} · {eur(x.gross)}</span></div>
          ))}
        </div>
        <div className="card">
          <h2>Blocked invoices by vendor</h2>
          {vendors.map((x) => (
            <div key={x.v} className="bar"><span className="lbl">{x.v}</span><span className="track"><span className="fill" style={{ width: `${(x.n / maxV) * 100}%`, display: "block" }} /></span><span className="val">{x.n} · {eur(x.gross)}</span></div>
          ))}
          <p className="small">Live acceptance rate (clerk approved the guarded recommendation unchanged): {decided ? `${Math.round((accepted / decided) * 100)}% of ${decided} decisions` : "no decisions logged yet"}.</p>
        </div>
      </div>
      <div style={{ marginTop: 20 }}>
        <EvalPanel rules={rules} claude={claude} claudeAvailable={hasClaudeCredentials()} />
      </div>
    </>
  );
}
