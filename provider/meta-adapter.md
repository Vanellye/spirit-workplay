# Meta Adapter — Muse (Meta Model API)

Status: specification only, simulation-first. No live calls are made from this
repository. The adapter describes the wire shape the runtime will use when a
server-side credential is present.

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

The runtime sends `input` and the named model. It never sends credentials
from this repository — the bearer credential is attached server-side, outside
this codebase.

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
- Provider unavailable → error receipt, local simulation labelled as
  simulated.

## Credentials

Server-side only. No API key, bearer token, or secret appears in this
repository, in any file, at any time.
