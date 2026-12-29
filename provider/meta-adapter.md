# Meta Adapter — Muse (Meta Model API)

Status: simulation-first adapter with an optional live transport. The default
runtime is offline. Live requests are blocked unless this app records provider
consent, the Meta connection is configured for the app, and a trusted host
authorization callback approves each turn. CI uses stubbed transports only.

## Provider

- Provider id: `meta`
- Display name: Muse
- API: Meta Model API
- Base URL: `https://api.meta.ai/v1`
- Default model: `muse-spark-1.3` (default Spirit agent)

## Models

| Model | Role |
| --- | --- |
| `muse-spark-1.3` | Default Spirit agent |
| `muse-wonder-1.0` | Complex research and engineering |
| `muse-ember-1.0` | Repeated bounded tasks |

Model selection is explicit: the caller names a model, or the app's Spirit
settings select `selected_model`. The runtime never substitutes another model
on its own.

## Request shape (simulation)

```json
{
  "provider": "meta",
  "model": "muse-spark-1.3",
  "input": "<user text>",
  "stream": true
}
```

The live transport sends `input` and the explicitly selected model
only after the authorization gate. The bearer credential is supplied at
runtime by the trusted server-side host; it is never stored in this repository.

## Response shape (simulation)

- Streaming: text arrives in ordered chunks; the runtime yields each chunk as
  it arrives and records the full text on completion.
- Completion: the runtime returns `{ "text": "<full text>", "usage": {...} }`.
- Usage: input/output token counts as reported by the API; in simulation the
  runtime derives deterministic counts from the text (see
  `runtime/simulated-runtime.js`).

## Errors

- Unknown provider or unknown model id → error receipt, no fallback to the
  other provider and no silent model substitution.
- Provider unavailable or authorization denied → error receipt; no
  automatic provider substitution or unapproved dispatch.

## Credentials

Server-side only. No API key, bearer token, or secret appears in this
repository, in any file, at any time.
