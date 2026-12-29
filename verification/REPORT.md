# M6 Integration Verification Report

- Date: 2026-11-30 (CST)
- Branch: `spirit-workplay-rnd`
- Command: `node verification/verify.js .` (Node v24.22.1, local run, no network)
- Result: **32 passed, 0 failed** (exit 0)

## Addendum — provider interface (2026-12-01)

`spirit-provider/v1` became a real contract (`provider/interface.js`):
`defineProvider()` / `validateProvider()` / `registerProvider()`, with
the two built-ins reimplemented as `provider/openai.js` and
`provider/meta.js`, `provider/builtins.js` assembling the default
registry, and `provider/example-provider.js` as the minimal third
provider. The runtime now runs turns through registered providers
(`stream()` when present, otherwise `complete()` chunked locally).
Section 8 of `verify.js` adds 14 checks; the suite is now **46 passed,
0 failed**, `npm test` prints `0.1.0 openai,meta`, `tsc --strict` is
clean, and `npm pack --dry-run` lists 38 files. Version stays 0.1.0
(already published); this lands on the branch for the next release.

## Addendum — live calls (2026-12-01)

`provider/live-transport.js` + `provider/live.js`: real wire calls
behind the interface — OpenAI Responses API (`POST
https://api.openai.com/v1/responses`, SSE `response.output_text.delta`)
and Meta Model API (OpenAI-compatible Chat Completions, `POST
https://api.meta.ai/v1/chat/completions`, SSE to `[DONE]`), both
verified against the providers' own docs. Keys pass at runtime only
(`createLiveRuntime(app, { provider, apiKey, model? })`); OpenAI needs
the concrete model named from the account. The runtime prefers
provider-reported token counts. Section 9 of `verify.js` adds 15
checks with a stubbed fetch (offline, no keys, no spend); the suite is
now **61 passed, 0 failed**, `tsc --strict` clean, `npm pack` 40
files. Version bumped to 0.3.0 (0.2.0 stays staged for its own
approval). No live call has been made: no keys exist yet.

## What ran

- Provider registry: both providers present; Meta models exactly
  `muse-spark-1.3`, `muse-wonder-1.0`, `muse-ember-1.0`; OpenAI base URL
  `https://api.openai.com/v1/responses`; Meta base URL `https://api.meta.ai/v1`;
  switching user-controlled; credentials server-side only.
- Credentials: no secret values (`sk-…`, `ghp_…`, `AKIA…`, `xoxb-…`) in
  any repo file; no credential-named keys in any JSON file.
- SpiritSettings: standalone and ashshow each satisfy the schema (required
  fields, provider enum, simulation-first runflow, consents off by default,
  personality sliders 0–10).
- Isolation: application_id, spirit_id, default_provider, and selected_model
  all differ between the two apps; 5 behavioral fields differ (voice,
  wisdom_mode, reflection, compassion, directness); no cross-contamination
  of application ids.
- Task envelope: the 4 seeded envelopes in `index.html` validate against
  `runflow/task-envelope.schema.json`.
- Runtime self-test: resolves the standalone default (meta /
  muse-spark-1.3); unknown model and unknown provider throw the correct
  error codes; a streaming turn completes and tracks usage; cancellation
  aborts with a `cancelled` receipt.
- Audit chain: hash chain intact across 5 entries (genesis + M2–M5
  milestone receipts).

## Full output

```
PASS  registry: both providers present
PASS  registry: meta models exact
PASS  registry: openai base url
PASS  registry: meta base url
PASS  registry: switching user-controlled
PASS  registry: credentials server-side only
PASS  credentials: no secret values in any repo file
PASS  credentials: no credential-named keys in JSON
PASS  settings standalone: required fields present
PASS  settings standalone: default_provider enum
PASS  settings standalone: runflow simulation-first
PASS  settings standalone: consents off by default
PASS  settings standalone: personality sliders 0-10
PASS  settings ashshow: required fields present
PASS  settings ashshow: default_provider enum
PASS  settings ashshow: runflow simulation-first
PASS  settings ashshow: consents off by default
PASS  settings ashshow: personality sliders 0-10
PASS  isolation: application_id differs
PASS  isolation: spirit_id differs
PASS  isolation: default_provider differs
PASS  isolation: selected_model differs
PASS  isolation: >=3 behavioral fields differ
PASS  isolation: no cross-contamination of app ids
PASS  envelope: 4 seeded envelopes in index.html validate
PASS  runtime: resolves default from standalone settings
PASS  runtime: unknown model throws unknown_model
PASS  runtime: unknown provider throws unknown_provider
PASS  runtime: streaming turn completes
PASS  runtime: usage tracked
PASS  runtime: cancellation aborts with cancelled receipt
PASS  audit: hash chain intact

32 passed, 0 failed
```

## Fixes found by the suite during this run

- First run failed one check: the secret scan matched `sk-` inside the word
  "task-envelope". The pattern was tightened to realistic key lengths
  (`sk-` + 20 or more characters). Re-run passed.
- First run also failed on a missing `index.html` in the local staging
  tree; the seeded file was copied in (byte-identical to the committed
  blob). Re-run passed.

## Commits covered

- M2 `233c907c854b2338957fa31b3ef51b8b38a50d2b`
- M3 `157776d115124425f3c9409dfa0b6657599c9e82`
- M4 `da55a50c606d3c93d857500c3b42b0175a1de6f6`
- M5 `d028f8f19bbda9ebf1469c416cea7532817c1761`


## Addendum — consent hardening and native mirror integration (2026-12-28)

Branch: `feature/spirit-workplay-hardening-20261228`, based on
`spirit-workplay-rnd`. Main and the original R&D branch remain unchanged.

- Live provider execution now requires the selected app's
  `permissions.provider_consent === true`, a configured provider connection,
  and a host authorization callback for every turn. Denial occurs before
  transport dispatch. The callback must persist an attributable receipt in
  the host's protected audit ledger before approval.
- Provider error response bodies are no longer copied into thrown errors,
  preventing echoed prompts or account data from entering host logs.
- The package export map exposes only the root API and documented Capacitor
  entry; direct package access to the low-level live transport is blocked.
- Verification now checks byte equality between canonical registry/settings
  and Android/iOS native resources plus the standalone APK mirror. It also
  checks that the APK manifest has no INTERNET permission.
- Android setup now installs `platform-tools` explicitly instead of the
  obsolete SDK `tools` package.

### Independent CI evidence

- Node contracts: workflow run
  [52369993696](https://github.com/Vanellye/spirit-workplay/actions/runs/52369993696),
  job `node-contracts` — **success**. This ran the full verification suite,
  `npm test` (including stubbed live-authorization regression tests), and
  `npm pack --dry-run`.
- Android debug APK: workflow run
  [52369913418](https://github.com/Vanellye/spirit-workplay/actions/runs/52369913418),
  job `build-debug-apk` — **success**. The APK artifact was uploaded by CI.
- Swift package job in run 52369993696 remains queued; do not claim a new
  Swift build result until that job completes. No Swift source was changed
  in this hardening stream.

All provider transport tests use stubbed fetch. No live provider request,
credential use, npm publication, deployment, production signing, or merge
was performed. Floot preview parity remains unverified; the Android APK is
an offline mirror of the checked-in Innovation Core source.
