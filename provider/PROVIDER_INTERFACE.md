# Spirit provider interface — `spirit-provider/v1`

How to add a further provider to Spirit Workplay. OpenAI (ChatGPT) and
Meta (Muse) are the two built-ins; any provider that satisfies this
contract can be registered and run through the same runtime, with no
change to the settings, the Runflow envelopes, or the audit log.

## The contract

A provider is a plain object, built with `defineProvider()` from
`provider/interface.js`. It has metadata and two required methods:

| Field | Meaning |
| --- | --- |
| `id` | Lowercase slug, unique in a registry, e.g. `'acme'`. |
| `displayName` | Human name, e.g. `'Acme Chat'`. |
| `api` | The wire API, e.g. `'Acme Chat Completions API'`. |
| `baseUrl` | `https` URL of the provider API. `https` only. |
| `auth` | How credentials are held. Must state server-side. No credential, key, token, or secret is ever stored in this repository, in any file. |
| `capabilities` | Subset of `['text', 'streaming', 'tools', 'vision', 'audio']`. Unknown entries are rejected, so a typo can never silently become a feature. |
| `defaultModelAlias` | The model (or alias) used when none is named. |
| `models` | `[{ id, role }]`. May be empty only when the provider routes by alias — then `modelNote` is required, explaining why no concrete model is asserted. |
| `modelNote` | Required when `models` is empty. OpenAI's reads: the concrete model is bound server-side at runtime; the registry routes by the alias `chatgpt-default` until a model is named here with evidence. |
| `resolveModel(model)` | Return the model to use, or throw an `Error` with `code: 'unknown_model'`. |
| `complete({ input, model, settings })` | `Promise<{ text }>`. In simulation, return a labelled simulated reply. A live adapter performs the real wire call server-side and returns the provider's text. |
| `stream({ input, model, settings, signal })` | Optional. Async generator yielding text chunks, returning `{ status, provider, model, text }`. When present the runtime streams through it; when absent the runtime chunks `complete()` output itself. On abort, throw an `Error` with `code: 'cancelled'` and a `.partial` string of the text emitted so far. |

`defineProvider()` validates, stamps `interface: 'spirit-provider/v1'`,
freezes the definition, and returns it. A bad definition throws an
`Error` with `code: 'invalid_provider'` and an `.errors` array naming
every problem. `validateProvider()` does the same check without throwing
and returns `{ valid, errors }`.

## Registering and running

```js
const spirit = require('@vanellye/spirit-workplay');
const acme = require('./my-provider'); // a defineProvider() result

// registerProvider() returns a NEW registry; the built-ins are untouched.
const registry = spirit.registerProvider(spirit.builtinRegistry, acme);

const runtime = spirit.createRuntime('standalone', registry);
for await (const chunk of runtime.runTurn({ provider: 'acme', model: 'acme-1', input: 'hello' })) {
  process.stdout.write(chunk);
}
```

Registering a duplicate `id` throws `code: 'duplicate_provider'`.
`spirit.listProviders()` still lists only the built-ins — it reads the
shipped registry, not a custom one. `spirit.getProvider(id)` looks a
built-in up by id and throws `code: 'unknown_provider'` when it is absent.

## The smallest implementation

`provider/example-provider.js` is the minimal valid provider: one model,
`text` only, `complete()` only, no streaming code. Copy it as the
starting point. It is an example, not a live provider, and it is not
registered by default.

## Rules every provider inherits

- **Switching is user-controlled.** The caller selects a provider
  explicitly, or the app's Spirit settings select its `default_provider`.
  No provider is ever silently substituted. If the selected provider is
  unavailable, the runtime returns an error receipt — it never falls back
  to another provider on its own.
- **Simulation-first.** All provider calls in this repository are
  simulated. Adapters describe the wire shape; the runtime never makes a
  live network call. Live calls happen server-side, outside this codebase,
  behind a credential the repository never sees.
- **No credentials in the repository.** The verification suite fails the
  build if any repo file contains a secret value or a credential-named key.
- **Alias routing.** When no concrete model can be asserted with evidence,
  route by alias and say so in `modelNote`. Never invent a model name.

## What this does not cover

- The Capacitor bridge (`src/definitions.ts`, `ios/`, `android/`,
  `src/web.ts`) exposes the built-ins only. Registering a provider is a
  JavaScript-core capability; bridging a custom provider to native is a
  separate step.
- The native wrappers' bundled JSON copies are build-time copies of the
  repo-root files; regenerate them whenever
  `provider/provider-registry.json` or `settings/*.spirit.settings.json`
  change. A registered provider is runtime state, not a JSON file, so it
  needs no bundled copy.
