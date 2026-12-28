# Agent Runtime — Spirit Workplay (M4)

Status: specification + offline simulation implementation
(`simulated-runtime.js`). This runtime never makes a network call. A separate
optional live adapter (`provider/live.js`) is not enabled by default and
requires app-level provider consent, a configured provider connection, and
a trusted host authorization callback before every request.

## Model selection

- The caller names a provider (`openai` | `meta`) and a model, or the app's
  Spirit settings supply `default_provider` and `selected_model`.
- Meta models: `muse-spark-1.3` (default Spirit agent), `muse-wonder-1.0`
  (complex research/engineering), `muse-ember-1.0` (repeated bounded tasks).
- OpenAI routes by the alias `chatgpt-default` until a concrete model is
  named in the provider registry with evidence.
- Unknown provider or model → error receipt. No fallback, no silent
  substitution.

## Streaming

- `runTurn` is an async generator. It yields text chunks in order and
  returns the completed turn (text + usage) when the generator finishes.
- Simulated chunks are deterministic slices of a fixed response shaped by the
  selected settings (voice, wisdom mode, rituals). The response is labelled
  simulated.

## Cancellation

- The caller passes an `AbortSignal`. If it aborts mid-stream, the generator
  stops, returns a `cancelled` receipt, and records the partial usage. No
  further chunks are produced.

## Error handling

- Every failure produces an error receipt: `{ "status": "error", "code",
  "message", "provider", "model" }`. Known codes: `unknown_provider`,
  `unknown_model`, `cancelled`, `provider_unavailable`.
- A provider being unavailable never triggers a silent switch to the other
  provider.

## Usage tracking

- Each completed or cancelled turn records `{ "turns": n, "input_tokens": n,
  "output_tokens": n }` on the runtime instance. Simulated token counts are
  deterministic: `ceil(text.length / 4)`.
- Usage is per runtime instance (per app), never shared across apps.

## Simulation runtime boundary

- `simulated-runtime.js` makes no network calls and accepts no credentials.
- The separate live adapter is gated independently; it does not alter the
  simulation runtime or silently switch providers.
- No credentials are stored in repository files. CI uses stubbed transports.
- No repository writes, deployment, publication, payments, or external
  dispatch are authorized by a passing test.
