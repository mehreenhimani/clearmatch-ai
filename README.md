# ClearMatch AI

Portfolio prototype: an AI agent that diagnoses blocked supplier invoices in SAP S/4HANA (failed 3-way match) and drafts the fix, with guardrails and human approval. All SAP data is simulated. Product spec: [docs/PRD.md](docs/PRD.md).

**Live demo:** https://clearmatch-ai.vercel.app (rules engine; the Claude agent runs when an API key is configured)

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Claude agent (optional)
Without credentials the app uses the deterministic rules engine, so the demo always works. To run the Claude agent, put an API key in `.env.local` (git-ignored, never commit it):

```
ANTHROPIC_API_KEY=your-key
```

Then open Insights & eval and click **Run Claude eval** to score the agent on the 40 labelled cases (40 agent runs; it costs API credits).

## Where things live
| Path | What |
|---|---|
| `lib/data.ts` | Simulated vendors, POs, goods receipts, invoices, emails, and the 40 golden labels |
| `lib/rules.ts` | Deterministic 3-way match, tolerances, duplicate check, baseline action |
| `lib/policy.ts` | Guardrails applied after the agent (and after any human edit) |
| `lib/agent.ts` | Claude agent: read-only SAP tools, manual tool loop, `submit_resolution` |
| `lib/engine.ts` | Picks agent or rules, applies guardrails |
| `lib/eval.ts` | Golden-set evaluation, results saved to `data/eval-*.json` |
| `lib/audit.ts` | Append-only audit log (`data/audit-log.jsonl`) and illustrative OData calls |
| `app/` | Inbox, exception detail, insights & eval, rules & guardrails, audit log |
