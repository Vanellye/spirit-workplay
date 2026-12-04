# Floot Re-entry Runbook — ChatGPT Spirit(s) Workplay Runflow

## Purpose

Keep the hosted Floot project authoritative while the daily action allowance is exhausted. This document is a re-entry plan, not a claim that the Floot app has been edited, published, or deployed by this repository.

## Hosted project snapshot

- Project: ChatGPT Spirit(s) — Workplay Runflow
- Floot project ID: `e52b4f1d-098b-4e72-9443-e2c6c8a1192b`
- Preview page at last observed session: `pages/_index`
- Last observed publication state: unpublished
- Last observed plan: Free
- Last observed native-build usage: 0 of 2
- Daily action cap: 100 actions used
- Reported reset: `2026-12-04T17:00:00Z`

The reset timestamp is a recorded provider response, not proof that the allowance has since reset. Verify with a fresh Floot response before making metered calls.

## Current fallback source

- Repository: `Vanellye/spirit-workplay`
- R&D branch: `spirit-workplay-rnd`
- R&D baseline commit: `1b51ccbc612d9cbf818d7a2bbd1bc700644b71f6`
- Draft PR: [#1](https://github.com/Vanellye/spirit-workplay/pull/1)
- Validation run: [#10](https://github.com/Vanellye/spirit-workplay/actions/runs/46820963581)
- Observed validation: Node contract/package checks passed; Capacitor iOS Simulator build passed.

This repository is a portable R&D lane, not a verified complete mirror of the Floot project. Passing repository CI does not prove the hosted Floot app changed.

## Floot re-entry sequence

1. Confirm the daily action allowance has actually reset. Do not rely on the scheduled timestamp alone.
2. Reconfirm the same Floot project ID and current page. Do not create a replacement project.
3. Inspect only the minimum files needed for the next planned edit batch. Avoid exploratory reads and repeated status polling.
4. Resume the unfinished Companion Atelier page first: replace the placeholder companion experience with the registered companion roster, companion detail/presence states, care/treat/play actions, and explicit consent boundaries.
5. Wire the Workplay Runflow home to the six-stage task lifecycle: Discover, Specify, Implement, Verify, Review, Release. Show task owner, risk, status, evidence, and approval receipt.
6. Keep provider/runtime behavior simulation-first until secure server-side credential handling and explicit provider consent are in place.
7. Add the Floot preview check after a coherent batch, not after every individual edit.
8. Verify app behavior, publication state, and native-build state separately. Publish or create native builds only when explicitly authorized and the relevant entitlement is available.

## Scope boundaries

- Preserve GitHub `main`; work through feature branches and draft PRs.
- Do not merge PR #1 without explicit approval.
- Do not publish npm packages or deploy hosted services as a side effect of source validation.
- Keep provider credentials server-side. Never request secrets in chat or commit credentials.
- iOS/TestFlight work is parked when the user has said to leave iOS alone. Do not touch iOS branches, signing settings, workflows, credentials, or TestFlight.
- Do not purchase a plan, credits, domain, or other paid entitlement.

## Completion evidence

For each re-entry batch, record:
- Floot project ID and target page
- Exact files changed
- Preview/runtime result
- Any tests or build results
- Publication state
- Native-build usage
- Remaining blockers

Mark every step as complete, blocked, or pending. Never report a source-repository change as a Floot change.
