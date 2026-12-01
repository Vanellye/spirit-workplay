# Spirit(s) Workplay Runflow

Home repo for the ChatGPT & Muse Spirit settings service: PAX companion,
PET execution, PIEVE work supply, WORK bridge.

Spirit Law: **Evolution without erasure. Invention without absorption.
Wisdom without domination.**

## Rules

- Main is preserved. All R&D lands on `spirit-workplay-rnd`; nothing merges
  without explicit approval.
- Simulation-first (Runflow: Discover → Specify → Implement → Verify →
  Review → Release). No live provider calls, no deploys, no publishing from
  this repo.
- No credentials anywhere in this repository. Provider credentials are
  server-side only.
- A test pass is not deployment authorization.

## Layout

- `index.html` — Innovation Core prototype (unified work cycle, work-round
  queue, task envelope, evidence ledger).
- `provider/` — provider registry + adapter specs (M2).
- `settings/` — SpiritSettings schema + independent per-app settings (M3).
- `runtime/` — agent runtime spec + simulation implementation (M4).
- `runflow/` — Runflow integration, task-envelope schema, audit log (M5).
- `verification/` — local verification suite + report (M6).
- `release/` — release readiness checklist (M7).

## Milestones

- M1 Source — home repo created (this repo). Complete.
- M2 Provider registry — OpenAI (ChatGPT) + Meta (Muse) behind one
  interface, switching user-controlled.
- M3 Independent Spirit settings — `standalone.spirit.settings` and
  `ashshow.spirit.settings`, isolated per app.
- M4 Agent runtime — model selection, streaming, cancellation, error
  handling, usage tracking. Simulation-first.
- M5 Runflow integration — six stages wired to the task-envelope contract,
  checkpoints, approval receipts, audit history.
- M6 Integration verification — `node verification/verify.js` runs locally.
- M7 Release readiness — checklist + draft PR. Do not merge.

## Provider model map (Meta)

- `muse-spark-1.3` — default Spirit agent
- `muse-wonder-1.0` — complex research and engineering
- `muse-ember-1.0` — repeated bounded tasks

OpenAI routes by the alias `chatgpt-default` until a concrete model is named
in the registry with evidence.
