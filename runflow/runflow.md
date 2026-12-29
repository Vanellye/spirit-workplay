# Runflow Integration — Spirit Workplay (M5)

Status: specification + contract. Simulation-first. The six-stage Runflow
wires to the task-envelope contract from the seeded Innovation Core
(`index.html`): PAX companion, PET execution, PIEVE work supply, WORK bridge.

## The six stages

| Stage | Owner | What happens | Gate |
| --- | --- | --- | --- |
| 01 Discover | PIEVE | PIEVE finds work, files it as a task envelope | Envelope valid against `task-envelope.schema.json` |
| 02 Specify | PIEVE | Scope, dependencies, action class (risk 0–3) | Scope written, risk tier set |
| 03 Authorize | PAX | Approval checkpoint | Risk 0–1: PAX authorizes local scope. Risk 2–3: held — needs a separate explicit, action-specific approval outside the prototype |
| 04 Implement | PET | PET performs the bounded work in isolation | Work stays inside the envelope scope |
| 05 Verify | WORK | Tests and evidence; verification report | Checks actually run; evidence recorded |
| 06 Review | WORK | Release candidate reviewed | Accept evidence → COMPLETE, or return to DRAFT |

Statuses: `DRAFT → READY → AUTHORIZED → REVIEW → COMPLETE`. A task may
return to `DRAFT` from `REVIEW`; the ledger keeps the prior events.

## Task envelope

Fields: `id`, `title`, `owner` (`PIEVE` | `PAX` | `PET` | `WORK`),
`risk` (0 = observe/analyze, 1 = reversible local draft, 2 = repository
mutation, 3 = external/production action), `scope`, `status`. See
`task-envelope.schema.json`.

## Checkpoints and approval receipts

- Every stage transition writes one receipt to `audit-log.json`: task id,
  stage, actor, timestamp, and the evidence (commit SHA, check output, or
  decision note).
- An approval receipt is required before any stage that mutates a repository
  or touches production. A test pass is not deployment authorization.
- Repository writes, commits, merges, publishing, external dispatch,
  payments, and physical actions each require their own explicit approval.

## Audit history

`audit-log.json` is append-only. Each entry carries `prev_hash` equal to the
previous entry's `hash` (SHA-256 of the canonical entry JSON without its
`hash` field); the genesis entry's `prev_hash` is `"GENESIS"`. The M6
verification suite checks the chain.
