import { HARD_LIMITS } from "@/lib/policy";
import { TOLERANCE } from "@/lib/rules";
import { ACTION_LABEL, ACTIONS, CAUSE_LABEL, ROOT_CAUSES } from "@/lib/types";
import { UOM_CONVERSIONS, VENDORS } from "@/lib/data";

export default function RulesPage() {
  return (
    <>
      <h1>Rules &amp; guardrails</h1>
      <p className="lead">The rules decide what is allowed; the agent only proposes. Every proposal (and every human edit) is re-checked against these limits before anything is logged.</p>
      <div className="grid2" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <div className="stack">
          <div className="card">
            <h2>Hard limits (enforced in code)</h2>
            <ol>{HARD_LIMITS.map((h, i) => <li key={i} style={{ marginBottom: 6 }}>{h}</li>)}</ol>
          </div>
          <div className="card">
            <h2>Tolerances</h2>
            <table><tbody>
              <tr><td>Price block</td><td className="num">&gt; {TOLERANCE.pricePct}% or &gt; €{TOLERANCE.priceAbs} per line</td></tr>
              <tr><td>Small-difference release (1 approver)</td><td className="num">≤ €{TOLERANCE.smallDifferenceAbs}</td></tr>
              <tr><td>Four-eyes release</td><td className="num">≥ €{TOLERANCE.fourEyesGross.toLocaleString("en-GB")} gross</td></tr>
              <tr><td>Duplicate window (same amount)</td><td className="num">{TOLERANCE.duplicateWindowDays} days</td></tr>
            </tbody></table>
          </div>
          <div className="card">
            <h2>Unit-of-measure conversions (material master)</h2>
            <table><tbody>{UOM_CONVERSIONS.map((c) => <tr key={c.material + c.from}><td className="mono">{c.material}</td><td>1 {c.from} = {c.factor} {c.to}</td></tr>)}</tbody></table>
          </div>
        </div>
        <div className="stack">
          <div className="card">
            <h2>Block reasons the agent diagnoses</h2>
            <ul>{ROOT_CAUSES.map((c) => <li key={c}>{CAUSE_LABEL[c]} <span className="small mono">{c}</span></li>)}</ul>
          </div>
          <div className="card">
            <h2>Actions it may propose</h2>
            <ul>{ACTIONS.map((a) => <li key={a}>{ACTION_LABEL[a]}</li>)}</ul>
            <p className="small">Release, reject and escalate are the only actions with an SAP effect, and only after human approval. Messages go out only when the clerk approves them.</p>
          </div>
          <div className="card">
            <h2>Vendors (simulated)</h2>
            <table><thead><tr><th>ID</th><th>Name</th><th>Terms</th></tr></thead><tbody>
              {VENDORS.map((v) => <tr key={v.id}><td className="mono">{v.id}</td><td>{v.name} <span className="small">({v.country})</span></td><td className="small">{v.terms.discountPct ? `${v.terms.discountPct}% ${v.terms.discountDays}d, ` : ""}net {v.terms.netDays}d</td></tr>)}
            </tbody></table>
          </div>
        </div>
      </div>
    </>
  );
}
