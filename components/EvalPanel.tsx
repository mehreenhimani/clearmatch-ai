"use client";

import { useState } from "react";
import type { EvalRun } from "@/lib/eval";
import { ACTION_LABEL, CAUSE_LABEL } from "@/lib/types";

export function EvalPanel({ rules: r0, claude: c0, claudeAvailable }: { rules: EvalRun; claude: EvalRun | null; claudeAvailable: boolean }) {
  const [rules, setRules] = useState(r0);
  const [claude, setClaude] = useState(c0);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(engine: "rules" | "claude") {
    setBusy(engine); setError(null);
    try {
      const r = await fetch("/api/eval", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ engine }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      if (engine === "rules") setRules(j); else setClaude(j);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(null); }
  }

  const runs = [rules, claude].filter(Boolean) as EvalRun[];
  const ids = rules.cases.map((c) => c.invoiceId);
  return (
    <div className="card">
      <h2>Golden-set evaluation (40 labelled blocked invoices)</h2>
      <p className="small">Root cause = the block reason. Action = the action after guardrails, compared with the label a senior AP lead would choose. Context cases need the emails to get right.</p>
      <table>
        <thead><tr><th>Engine</th><th className="num">Root cause</th><th className="num">Action (after guardrails)</th><th className="num">Action (as proposed)</th><th className="num">Guardrail overrides</th><th className="num">Errors</th><th>Run</th></tr></thead>
        <tbody>
          {runs.map((r) => (
            <tr key={r.engine}>
              <td>{r.engine === "claude" ? `Claude agent (${r.model})` : "Rules engine (baseline)"}</td>
              <td className="num">{r.causeAccuracy}%</td><td className="num"><b>{r.actionAccuracy}%</b></td><td className="num">{r.proposedActionAccuracy}%</td>
              <td className="num">{r.guardrailOverrides}</td><td className="num">{r.errors}</td>
              <td className="small">{r.ranAt.slice(0, 16).replace("T", " ")}{r.tokens && ` · ${(r.tokens.input / 1000).toFixed(0)}k in / ${(r.tokens.output / 1000).toFixed(0)}k out`}</td>
            </tr>
          ))}
          {!claude && <tr><td>Claude agent</td><td colSpan={6} className="small">Not run yet{claudeAvailable ? "." : ": add ANTHROPIC_API_KEY to .env.local and restart."}</td></tr>}
        </tbody>
      </table>
      <div className="actions">
        <button className="secondary" onClick={() => run("rules")} disabled={!!busy}>{busy === "rules" ? "Running…" : "Re-run rules eval"}</button>
        <button onClick={() => run("claude")} disabled={!!busy || !claudeAvailable}>{busy === "claude" ? "Running 40 agent runs…" : "Run Claude eval"}</button>
      </div>
      {error && <div className="reason r-block">{error}</div>}
      <details style={{ marginTop: 12 }}>
        <summary>Per-case results</summary>
        <table>
          <thead><tr><th>Invoice</th><th>Expected</th>{runs.map((r) => <th key={r.engine}>{r.engine}</th>)}</tr></thead>
          <tbody>{ids.map((id, i) => (
            <tr key={id}>
              <td className="mono">{id}</td>
              <td className="small">{CAUSE_LABEL[rules.cases[i].expectedCause]} → {ACTION_LABEL[rules.cases[i].expectedAction]}</td>
              {runs.map((r) => { const c = r.cases[i]; return (
                <td key={r.engine} className="small">{c.error ? <span className="badge b-bad">error</span> : <span className={`badge ${c.actionOk ? "b-ok" : "b-bad"}`}>{c.actionOk ? "✓" : "✗"}</span>} {c.finalAction && !c.actionOk ? ACTION_LABEL[c.finalAction] : ""}</td>
              ); })}
            </tr>
          ))}</tbody>
        </table>
      </details>
    </div>
  );
}
