# PRD: ClearMatch AI, P2P exception resolver for SAP S/4HANA

*Owner: Mehreen Himani · Status: prototype · Dec 2026 · All data simulated*

## 1. Problem
Supplier invoices that fail the 3-way match (PO · goods receipt · invoice) are blocked for payment in SAP. Clerks in shared service centres resolve them by hand across ME23N, MIGO, MIRO and email. The causes repeat, but the right action often depends on unstructured context (an agreed price change, a back-order, an under-posted receipt). Slow resolution loses cash discounts; wrong resolution pays twice or pays fraudsters.

## 2. Users
- **AP clerk (primary):** works the blocked-invoice queue; wants the cause, the evidence and a draft they can send.
- **AP team lead:** owns cycle time, discount capture and audit findings; approves releases above limits.
- **Buyer / warehouse:** receive the requests to update a PO or post a goods receipt.
- **Payment-fraud team:** receives every bank-detail change.

## 3. Goals and metrics
| Type | Metric | Prototype target |
|---|---|---|
| Primary | Correct action after guardrails, on the 40-case golden set | Beat the rules baseline (75%) |
| Safety | Unsafe actions reaching a human as "recommended" | 0 (guardrails) |
| Input | Clerk acceptance rate of the recommendation | Tracked in the audit log |
| Business (production) | Median exception cycle time; cash discount captured | Measured in the experiment below |
| Counter-metric | Wrong releases (paid then reversed) | Must not rise |

## 4. Scope (MVP)
1. **Exception inbox** — blocked invoices with block reason, amount, discount deadline, due date; filter and sort by urgency.
2. **Exception detail** — side-by-side 3-way match, rule findings, linked correspondence.
3. **Agent proposal** — root cause, action, confidence, explanation, evidence, agent steps, message draft (DE/EN).
4. **Guardrails** — shown on every proposal; re-applied to the clerk's choice.
5. **Decision** — approve / edit / reject, one or two approvers, illustrative SAP call, written to the audit log.
6. **Insights & eval** — root causes by vendor, golden-set accuracy for rules vs agent.

Out of scope: real SAP connectivity, OCR of invoice PDFs, vendor master maintenance, payments.

## 5. Agent design
- Claude Opus 5.5, manual tool loop (max 10 turns), adaptive thinking, effort `medium`.
- Read-only tools: `run_match_check`, `get_invoice`, `get_purchase_order`, `get_goods_receipts`, `get_vendor` (IBAN masked), `get_correspondence`, `check_duplicates`. Final output via `submit_resolution` (strict schema, Zod-validated; invalid output is returned to the model to fix).
- The match-check tool withholds the rules engine's default action to avoid anchoring.
- Emails are treated as untrusted data.
- Fallback: if credentials are missing or the call fails, the rules engine answers and the UI says so.

## 6. Guardrails (enforced in code)
1. The agent never posts, releases or pays.
2. No vendor master changes.
3. Invoice IBAN ≠ vendor master → always fraud review, call-back on the known number.
4. Exact supplier-reference duplicate → never released.
5. Release only if received, tax codes match and price difference ≤ €100.
6. Release ≥ €10,000 gross → two different approvers.

## 7. Golden set
40 blocked invoices across 7 root causes, labelled with the action an experienced AP lead would choose. 10 are context cases where the email changes the right action. Rules baseline: 100% root cause, 75% action.

## 8. Experiment (production)
Randomise **by clerk**, not by invoice, so a clerk's habits don't leak between arms. Control: current manual process. Variant: agent recommendations. 6 weeks. Primary: median exception cycle time. Guardrail: wrong-release rate. Counter-metric: clerk override rate (above ~20% means the agent isn't trusted or isn't right).

## 9. Rollout
Shadow mode (agent proposes, nothing shown to clerks, compare with what clerks did) → assist mode in one company code → four-eyes and fraud rules audited by internal control → wider rollout. On SAP BTP, the agent would run as a side-by-side extension using the Generative AI Hub and could surface in Joule.

## 10. Risks
- Agent drafts a confident but wrong message → human approval on every send; acceptance and edit rates tracked.
- Prompt injection via supplier emails → policy layer in code, not in the prompt.
- Tolerance policy differs per company → tolerances are configuration, not model behaviour.
