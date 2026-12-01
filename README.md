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

## npm package (Floot native plugin)

This repo is also the `@vanellye/spirit-workplay` npm package (0.3.0),
prepared for the Floot native-plugin route. Floot has no one-click
repository import — its docs say an existing codebase is rebuilt in Floot
page by page — and its mobile apps are the web app wrapped for iOS and
Android with Capacitor plugins. A native plugin for that wrapper is a
public npm package in the standard Capacitor plugin layout, which is what
this package follows:

- `package.json` — name, version, entry point, `files` list, the
  `capacitor` ios/android source pointers, and the `@capacitor/core`
  peer dependency (Capacitor 8).
- `src/index.js` — the Node entry. Thin re-export over the repo files:
  the provider registry, the SpiritSettings schema and both per-app
  settings, the simulated runtime, and the Runflow envelope schema.
- `src/definitions.ts` + `src/web.ts` + `src/capacitor.ts` — the
  Capacitor plugin interface, web implementation, and registration
  (plugin name `SpiritWorkplay`).
- `Package.swift` — at the package root, as the Capacitor CLI requires.
  Package and product name `VanellyeSpiritWorkplay`, derived from the
  npm name by the CLI's rule (strip `@`, turn `/` and `-` into `_`,
  camel-case, capitalise the first letter).
- `ios/Sources/SpiritWorkplay/` — Swift wrapper (`SpiritWorkplayPlugin`,
  `SpiritWorkplayStore`) plus `Resources/` copies of the three JSON data
  files the store reads.
- `android/` — Kotlin wrapper (`build.gradle.kts`,
  `SpiritWorkplayPlugin`, `SpiritWorkplayStore`) plus `assets/` copies
  of the same three JSON data files.

Install (once published):

```
npm install @vanellye/spirit-workplay
npx cap sync
```

Then use it from JavaScript/TypeScript:

```js
const spirit = require('@vanellye/spirit-workplay');
spirit.listProviders();            // OpenAI + Meta, with model aliases
spirit.loadSettings('standalone'); // or 'ashshow'
const runtime = spirit.createRuntime('standalone');
for await (const chunk of runtime.runTurn({ provider: 'meta', model: 'muse-spark-1.3', input: 'hello' })) {
  process.stdout.write(chunk);
}
```

Or from a Capacitor app, after `cap sync`:

```ts
import { SpiritWorkplay } from '@vanellye/spirit-workplay/src/capacitor';
await SpiritWorkplay.listProviders();
await SpiritWorkplay.simulatedReply({ provider: 'meta', model: 'muse-spark-1.3', input: 'hello', app: 'standalone' });
await SpiritWorkplay.validateEnvelope({ envelope });
```

What it exposes: `listProviders`, `getProvider`, `loadSettings`,
`createRuntime`, `SpiritRuntime`, `simulatedReply`, `usageFor`, the
registry, both settings files, the settings schema, and the envelope
schema. Everything is simulation-first — the runtime never makes a live
network call and the package contains no credentials.

### Adding a provider

`spirit-provider/v1` is a real interface now, not just a name. A further
provider is a `defineProvider()` object — metadata plus `resolveModel()`
and `complete()`, with an optional `stream()` — validated by
`validateProvider()`, registered with `registerProvider()`, and run
through `createRuntime(app, registry)`. `provider/example-provider.js`
is the smallest valid implementation to copy. Full contract:
`provider/PROVIDER_INTERFACE.md`.

### Live calls

Simulation-first by default. To call a provider for real, swap in a
live definition with a key passed at runtime only — never in a file.
`createLiveRuntime(app, { provider: 'meta', apiKey })` for Meta, and
for OpenAI also pass the concrete `model` bound to your account.
Live calls bill per token; the runtime reports the provider's own
token counts. Full wire shapes and rules:
`provider/PROVIDER_INTERFACE.md` (Live calls) and
`provider/live-transport.js`.

Status: 0.1.0 is live on npm (published 2026-12-01). 0.2.0 adds the
`spirit-provider/v1` interface (define/validate/register providers) and
is staged on npm awaiting approval. 0.3.0 adds live provider calls
(`createLiveRuntime`, keys at runtime only) and is the release in
preparation on branch `spirit-workplay-rnd`. Publish from the repo
root:

```
npm publish --access public
```

The native wrappers' bundled JSON copies are build-time copies of the
repo-root files; regenerate them whenever `provider/provider-registry.json`
or `settings/*.spirit.settings.json` change. Swift is not verified in this
environment (no swiftc); the Kotlin wrapper is compiled against stub
Capacitor classes (see the commit notes). No `.podspec` is shipped, so
CocoaPods-based apps would need one added.
