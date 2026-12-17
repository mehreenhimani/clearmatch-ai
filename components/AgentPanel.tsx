"use client";

import { useState } from "react";
import type { AuditEntry } from "@/lib/audit";
import type { Resolution } from "@/lib/engine";
import { ACTION_LABEL, ACTIONS, CAUSE_LABEL, type Action } from "@/lib/types";

const ROLE: Record<string, string> = { supplier: "Supplier", buyer: "Buyer", warehouse: "Warehouse", fraud_team: "Payment-fraud team", none: "" };

export function AgentPanel({ invoiceId }: { invoiceId: string }) {
  const [res, setRes] = useState<Resolution | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [approvers, setApprovers] = useState(["", ""]);
  const [comment, setComment] = useState("");
  const [done, setDone] = useState<AuditEntry | null>(null);

  async function run(engine: "auto" | "rules") {
    setLoading(true); setError(null); setDone(null);
    try {
      const r = await fetch("/api/resolve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ invoiceId, engine }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Request failed");
      const out = j as Resolution;
      setRes(out);
      setAction(out.policy.finalAction);
      setSubject(out.proposal.message.subject);
      setBody(out.proposal.message.body);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  async function decide(decision: "approved" | "rejected") {
    if (!res || !action) return;
    setError(null);
    const r = await fetch("/api/decision", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invoiceId, engine: res.engine, rootCause: res.proposal.root_cause, proposedAction: res.proposal.action,
        chosenAction: action, decision, approvers: approvers.filter((a) => a.trim()).length ? approvers.filter((a) => a.trim()) : ["(no name)"],
        messageEdited: subject !== res.proposal.message.subject || body !== res.proposal.message.body, comment,
      }),
    });
    const j = await r.json();
    if (!r.ok) { setError([j.error, ...(j.reasons ?? [])].join(" ")); return; }
    setDone(j as AuditEntry);
  }

  if (!res) {
    return (
      <div className="card">
        <h2>Agent</h2>
        <p className="small">The agent reads the PO, goods receipts, invoice, vendor and emails with read-only tools, then proposes one action and a message draft. Guardrails check the proposal before you see it. Nothing is posted in SAP.</p>
        <div className="actions">
          <button onClick={() => run("auto")} disabled={loading}>{loading ? "Investigating…" : "Run agent"}</button>
          <button className="secondary" onClick={() => run("rules")} disabled={loading}>Rules only (baseline)</button>
        </div>
        {error && <div className="reason r-block">{error}</div>}
      </div>
    );
  }

  const p = res.proposal;
  const pol = res.policy;
  const needTwo = pol.approvalsRequired === 2 && action === "RELEASE_WITH_APPROVAL";
  return (
    <div className="stack">
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0 }}>Proposal</h2>
          <span className={`badge ${res.engine === "claude" ? "b-claude" : "b-rules"}`}>{res.engine === "claude" ? "Claude agent" : "Rules engine"} · {(res.ms / 1000).toFixed(1)}s</span>
        </div>
        {res.note && <div className="reason r-info">{res.note}</div>}
        <p style={{ marginBottom: 4 }}><span className="badge b-cause">{CAUSE_LABEL[p.root_cause]}</span></p>
        <h3 style={{ margin: "8px 0 2px" }}>{ACTION_LABEL[p.action]}</h3>
        <div className="small">Confidence {Math.round(p.confidence * 100)}%</div>
        <div className="conf"><div style={{ width: `${p.confidence * 100}%`, background: p.confidence >= 0.7 ? "var(--ok)" : "var(--warn)" }} /></div>
        <p>{p.explanation}</p>
        <details open><summary>Evidence ({p.evidence.length})</summary><ul className="trace">{p.evidence.map((e, i) => <li key={i}>{e}</li>)}</ul></details>
        {res.trace.length > 0 && (
          <details><summary>Agent steps ({res.trace.length})</summary>
            <ol className="trace">{res.trace.map((t, i) => <li key={i}><span className="mono">{t.tool}</span> · {t.summary}</li>)}</ol>
          </details>
        )}
      </div>

      <div className="card">
        <h2>Guardrails</h2>
        {pol.overridden
          ? pol.overrideReasons.map((r, i) => <div key={i} className="reason r-block">Overrode the proposal: {r}</div>)
          : <div className="reason r-info">Proposal is within policy.</div>}
        {pol.notes.map((n, i) => <div key={i} className="reason r-warn">{n}</div>)}
      </div>

      <div className="card">
        <h2>Your decision</h2>
        <label htmlFor="act">Action</label>
        <select id="act" value={action ?? ""} onChange={(e) => setAction(e.target.value as Action)}>
          {ACTIONS.map((a) => <option key={a} value={a}>{ACTION_LABEL[a]}{a === pol.finalAction ? " (recommended)" : ""}</option>)}
        </select>
        {p.message.needed && (
          <>
            <label htmlFor="subj">Message to {ROLE[p.message.recipient_role]} ({p.message.language.toUpperCase()})</label>
            <input id="subj" value={subject} onChange={(e) => setSubject(e.target.value)} />
            <textarea aria-label="Message body" value={body} onChange={(e) => setBody(e.target.value)} style={{ minHeight: 190, marginTop: 6 }} />
          </>
        )}
        <div className="row">
          <div><label htmlFor="ap1">Approver</label><input id="ap1" placeholder="Your name" value={approvers[0]} onChange={(e) => setApprovers([e.target.value, approvers[1]])} /></div>
          {needTwo && <div><label htmlFor="ap2">Second approver</label><input id="ap2" placeholder="Four-eyes" value={approvers[1]} onChange={(e) => setApprovers([approvers[0], e.target.value])} /></div>}
        </div>
        <label htmlFor="cm">Comment (optional)</label>
        <input id="cm" value={comment} onChange={(e) => setComment(e.target.value)} />
        <div className="actions">
          <button onClick={() => decide("approved")} disabled={!!done}>Approve{p.message.needed ? " & send" : ""}</button>
          <button className="danger" onClick={() => decide("rejected")} disabled={!!done}>Reject proposal</button>
          <button className="secondary" onClick={() => { setRes(null); setDone(null); }}>Start over</button>
        </div>
        {error && <div className="reason r-block">{error}</div>}
        {done && (
          <div className="reason r-info">
            <b>{done.decision === "approved" ? "Approved" : "Rejected"} and logged</b> at {done.at.slice(11, 19)} UTC by {done.approvers.join(" & ")}.
            <div className="mono" style={{ marginTop: 6 }}>{done.sapRequest}</div>
            <div className="small">Illustrative SAP call; nothing is sent in this prototype.</div>
          </div>
        )}
      </div>
    </div>
  );
}
