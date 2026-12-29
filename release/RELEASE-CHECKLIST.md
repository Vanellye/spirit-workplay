# Release Readiness Checklist — Spirit Workplay R&D (M7)

Branch: `spirit-workplay-rnd` → `main`. **Do not merge without explicit
approval from Tucker.** No deploy, no publish from this repo.

## Milestones

- [x] M1 Source — home repo `Vanellye/spirit-workplay` created (main
  `75acc16`: README + Innovation Core `index.html`).
- [x] M2 Provider registry — commit
  `233c907c854b2338957fa31b3ef51b8b38a50d2b`. OpenAI (ChatGPT, Responses API)
  + Meta (Muse, Model API) behind `spirit-provider/v1`; switching
  user-controlled; credentials server-side only.
- [x] M3 Independent Spirit settings — commit
  `157776d115124425f3c9409dfa0b6657599c9e82`. Schema + `standalone.spirit.settings`
  (Meta / muse-spark-1.3) + `ashshow.spirit.settings` (OpenAI /
  chatgpt-default). Isolation verified.
- [x] M4 Agent runtime — commit
  `da55a50c606d3c93d857500c3b42b0175a1de6f6`. Spec + simulation
  implementation: model selection, streaming, cancellation, error handling,
  usage tracking. No live calls.
- [x] M5 Runflow integration — commit
  `d028f8f19bbda9ebf1469c416cea7532817c1761`. Six stages wired to the
  task-envelope contract; checkpoints, approval receipts, hash-chained
  audit log.
- [x] M6 Integration verification — commit
  `d0e60f4e93dcb816e8f15cd9eddaaf1385fa48be`. `node verification/verify.js`
  **32/32 PASS** locally and re-run **32/32 PASS** against the pushed
  branch content. Report: `verification/REPORT.md`.
- [x] M7 Release readiness — this checklist + draft PR. Not merged.

## Before any merge

- [ ] Tucker reviews the draft PR diff on the compare page.
- [ ] Tucker approves the merge in chat (explicit).
- [ ] Confirm main still contains only README + index.html before merging
  (no other main movement).

## Still blocked / needs Tucker

- The previously recorded Floot quota hold expired **Dec 1, 2026, 11:00 AM Central**. Current quota availability has not been checked; do not treat the expired hold as proof that capacity is available. Recheck Floot quota before starting a build.
- ChatGPT tool registration (OpenAPI import, auth, settings) remains a user-authorized step requiring Tucker's ChatGPT-side access. No registration or connection was performed by CI.
- OpenAI concrete model is unbound: the registry routes by the alias
  `chatgpt-default` until a model is named with evidence.
- No live provider credentials are stored in this repository; CI remains offline and does not call provider APIs. Live provider calls require a user-supplied runtime credential in the trusted execution environment.

## Rollback

- Merging is the only irreversible step in this sequence, and it is gated
  above. If the PR is not wanted, close it; the branch and its commits
  remain available.


## Hardening stream — 2026-12-28

- [x] Isolated hardening branch created from `spirit-workplay-rnd`; original
  main, R&D, Android mirror, and Floot runbook branches preserved.
- [x] Live provider consent and per-turn host authorization gates added.
- [x] Provider error-body redaction added.
- [x] Package subpath exports restricted to supported public entry points.
- [x] Canonical JSON/HTML parity checks added for Android and iOS bundles.
- [x] Standalone offline Android mirror integrated into the hardening branch.
- [x] Node contracts and Android debug APK CI jobs passed (evidence in
  `verification/REPORT.md`).
- [ ] Latest Swift package CI job completes.
- [ ] Reconcile the offline APK with the current Floot preview; exact hosted
  preview parity has not been established.
- [ ] Human review and explicit approval before merging this branch into
  `spirit-workplay-rnd`.
- [ ] Separate approval before any merge to `main`, publication, deployment,
  production signing, or provider activation.

No merge, publish, deploy, production signing, or live provider call is
authorized by this checklist or by passing CI.
