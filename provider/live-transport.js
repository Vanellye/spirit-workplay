// Live provider transport — fetch-based wire calls to OpenAI and Meta.
//
// Wire shapes verified 2026-12-01 against the providers' own docs:
//   - OpenAI Responses API (developers.openai.com): POST {baseUrl}
//     (https://api.openai.com/v1/responses), { model, input, stream? },
//     Bearer key. Text lives in output[].content[] parts of type
//     'output_text'. Streaming is SSE: 'response.output_text.delta'
//     carries .delta, 'response.completed' carries the final response
//     with usage.
//   - Meta Model API (dev.meta.ai): OpenAI-compatible Chat Completions.
//     POST {baseUrl}/chat/completions (https://api.meta.ai/v1),
//     { model, messages: [{ role, content }], stream? }, Bearer
//     MODEL_API_KEY (created in the Model API dashboard). Text lives at
//     choices[0].message.content; usage is prompt_tokens /
//     completion_tokens. Streaming is SSE in the OpenAI chat shape:
//     choices[0].delta.content, terminated by 'data: [DONE]'. Only
//     minimal parameters are sent: muse-spark-1.3 is a reasoning model
//     and rejects stop / logit_bias / logprobs.
//
// Keys are passed in at call time only. This module never reads, stores,
// logs, or writes a credential, and no key ever appears in this
// repository. Live calls bill per token on the provider account — the
// caller decides when a key is supplied, and the runtime reports the
// provider's own token counts so spend is visible.
'use strict';

const DEFAULT_FETCH = typeof fetch === 'function' ? fetch : null;

function requireFetch(fetchImpl) {
  const f = fetchImpl || DEFAULT_FETCH;
  if (typeof f !== 'function') {
    const err = new Error('no fetch implementation available in this runtime');
    err.code = 'no_fetch';
    throw err;
  }
  return f;
}

function requireKey(apiKey) {
  if (typeof apiKey !== 'string' || apiKey.length === 0) {
    const err = new Error('a provider API key is required; pass it at runtime, never in a file');
    err.code = 'missing_credential';
    throw err;
  }
}

function providerError(status, detail) {
  const err = new Error(`provider request failed (HTTP ${status})${detail ? `: ${detail}` : ''}`);
  err.code = status === 401 || status === 403 ? 'provider_auth' : 'provider_error';
  err.status = status;
  return err;
}

async function readErrorDetail(response) {
  try {
    const t = await response.text();
    return t ? t.slice(0, 300) : '';
  } catch (_) {
    return '';
  }
}

function asCancelled(partial) {
  const err = new Error('turn cancelled');
  err.code = 'cancelled';
  err.partial = partial || '';
  return err;
}

async function postJson({ url, apiKey, body, signal, fetchImpl }) {
  const f = requireFetch(fetchImpl);
  let res;
  try {
    res = await f(url, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if ((e && e.name === 'AbortError') || (signal && signal.aborted)) throw asCancelled('');
    throw e;
  }
  if (!res.ok) throw providerError(res.status, await readErrorDetail(res));
  return res;
}

// Parse one SSE frame (text between blank lines) into parsed JSON events.
// Returns an array: usually one event, empty for comments/keep-alives.
// Throws nothing: a malformed frame is skipped by the caller.
function parseFrame(frame) {
  const dataLines = [];
  for (const raw of frame.split('\n')) {
    const line = raw.replace(/\r$/, '');
    if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /, ''));
  }
  if (!dataLines.length) return [];
  const data = dataLines.join('\n');
  if (data === '[DONE]') return [{ done: true }];
  try {
    return [JSON.parse(data)];
  } catch (_) {
    return [];
  }
}

// Read an SSE response body, yielding each parsed event object.
// Ends on stream close or a '[DONE]' frame.
async function *readSSE(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf('\n\n')) !== -1) {
        const frame = buf.slice(0, idx);
        buf = buf.slice(idx + 2);
        for (const ev of parseFrame(frame)) {
          if (ev.done) return;
          yield ev;
        }
      }
    }
    if (buf.trim()) {
      for (const ev of parseFrame(buf)) {
        if (ev.done) return;
        yield ev;
      }
    }
  } finally {
    try { reader.releaseLock(); } catch (_) { /* already released */ }
  }
}

function responsesText(data) {
  const parts = [];
  for (const item of data.output || []) {
    for (const c of item.content || []) {
      if (c && c.type === 'output_text' && typeof c.text === 'string') parts.push(c.text);
    }
  }
  return parts.join('');
}

function responsesUsage(data) {
  if (!data.usage) return null;
  return {
    input_tokens: data.usage.input_tokens || 0,
    output_tokens: data.usage.output_tokens || 0,
  };
}

function chatUsage(data) {
  if (!data.usage) return null;
  return {
    input_tokens: data.usage.prompt_tokens || 0,
    output_tokens: data.usage.completion_tokens || 0,
  };
}

// OpenAI Responses API, non-streaming. `baseUrl` is the full endpoint
// (https://api.openai.com/v1/responses). `instructions` is optional.
async function callOpenAIResponses({ baseUrl, apiKey, model, input, instructions, signal, fetchImpl }) {
  requireKey(apiKey);
  const body = { model, input };
  if (instructions) body.instructions = instructions;
  const res = await postJson({ url: baseUrl, apiKey, body, signal, fetchImpl });
  const data = await res.json();
  return { text: responsesText(data), usage: responsesUsage(data) };
}

// OpenAI Responses API, streaming. Yields text deltas; returns
// { text, usage } on completion.
async function *streamOpenAIResponses({ baseUrl, apiKey, model, input, instructions, signal, fetchImpl }) {
  requireKey(apiKey);
  const body = { model, input, stream: true };
  if (instructions) body.instructions = instructions;
  const res = await postJson({ url: baseUrl, apiKey, body, signal, fetchImpl });
  let text = '';
  let usage = null;
  try {
    for await (const ev of readSSE(res)) {
      if (signal && signal.aborted) throw asCancelled(text);
      if (ev.type === 'response.output_text.delta' && typeof ev.delta === 'string') {
        text += ev.delta;
        yield ev.delta;
      } else if (ev.type === 'response.completed' && ev.response) {
        usage = responsesUsage(ev.response);
      } else if (ev.type === 'error') {
        const err = new Error(`provider stream error: ${ev.message || ev.code || 'unknown'}`);
        err.code = 'provider_error';
        throw err;
      }
    }
  } catch (e) {
    if ((e && e.name === 'AbortError') || (signal && signal.aborted)) throw asCancelled(text);
    throw e;
  }
  return { text, usage };
}

// Meta Model API Chat Completions, non-streaming. `baseUrl` is
// https://api.meta.ai/v1. `instructions` becomes a developer message.
async function callMetaChat({ baseUrl, apiKey, model, input, instructions, signal, fetchImpl }) {
  requireKey(apiKey);
  const messages = [];
  if (instructions) messages.push({ role: 'developer', content: instructions });
  messages.push({ role: 'user', content: input });
  const res = await postJson({
    url: `${baseUrl}/chat/completions`, apiKey,
    body: { model, messages }, signal, fetchImpl,
  });
  const data = await res.json();
  const choice = (data.choices && data.choices[0]) || {};
  const text = (choice.message && choice.message.content) || '';
  return { text, usage: chatUsage(data) };
}

// Meta Model API Chat Completions, streaming. Yields text deltas;
// returns { text, usage } on completion.
async function *streamMetaChat({ baseUrl, apiKey, model, input, instructions, signal, fetchImpl }) {
  requireKey(apiKey);
  const messages = [];
  if (instructions) messages.push({ role: 'developer', content: instructions });
  messages.push({ role: 'user', content: input });
  const res = await postJson({
    url: `${baseUrl}/chat/completions`, apiKey,
    body: { model, messages, stream: true }, signal, fetchImpl,
  });
  let text = '';
  let usage = null;
  try {
    for await (const ev of readSSE(res)) {
      if (signal && signal.aborted) throw asCancelled(text);
      const choice = (ev.choices && ev.choices[0]) || {};
      if (choice.delta && typeof choice.delta.content === 'string') {
        text += choice.delta.content;
        yield choice.delta.content;
      }
      if (ev.usage) usage = chatUsage(ev);
    }
  } catch (e) {
    if ((e && e.name === 'AbortError') || (signal && signal.aborted)) throw asCancelled(text);
    throw e;
  }
  return { text, usage };
}

module.exports = {
  requireKey,
  callOpenAIResponses,
  streamOpenAIResponses,
  callMetaChat,
  streamMetaChat,
  parseFrame,
  readSSE,
};
