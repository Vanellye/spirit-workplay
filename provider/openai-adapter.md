# OpenAI Adapter — ChatGPT (Responses API)

Status: specification only, simulation-first. No live calls are made from this
repository. The adapter describes the wire shape the runtime will use when a
server-side credential is present.

## Provider

- Provider id: `openai`
- Display name: ChatGPT
- API: OpenAI Responses API
- Base URL: `https://api.openai.com/v1/responses`
- Default model alias: `chatgpt-default`
- Concrete model: **not asserted here**. The concrete model is bound
  server-side at runtime from the connected OpenAI account. Until a model is
  named and recorded in `provider-registry.json` with evidence, the registry
  routes by alias only. Do not invent a model name.

## Request shape (simulation)

```json
{
  "provider": "openai",
  "model_alias": "chatgpt-default",
  "input": "<user text>",
  "stream": true
}
```

The runtime sends `input` and the resolved model. It never sends credentials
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

- Unknown provider or unresolvable model alias → error receipt, no fallback
  to the other provider.
- Provider unavailable → error receipt, local simulation labelled as
  simulated. The runtime never silently substitutes the other provider.

## Credentials

Server-side only. No API key, bearer token, or secret appears in this
repository, in any file, at any time.
