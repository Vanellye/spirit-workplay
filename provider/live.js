// Live provider definitions — real wire calls behind spirit-provider/v1.
//
// `defineLiveProvider(base, { apiKey, model, fetchImpl })` takes a
// built-in definition (openai or meta) and returns a NEW definition with
// the same metadata and id, but with live complete() / stream() methods
// that call the provider over the wire (provider/live-transport.js).
// The simulated definition is untouched; the live one swaps in with
// replaceProvider().
//
// Keys are passed in at call time only — never in a file, never stored,
// never logged. Live calls bill per token on the provider account.
//
// OpenAI needs a concrete model: the registry routes by the alias
// 'chatgpt-default' and the concrete model is bound server-side from the
// connected OpenAI account, so the caller names it here (from their own
// account — never invented). The alias still resolves, but the wire
// always sends the concrete name. Without `model`, defineLiveProvider
// throws 'missing_model'.
// Meta sends the model id directly (muse-spark-1.3, muse-wonder-1.0,
// muse-ember-1.0), so no extra option is needed.
//
// Other providers: a live definition needs a transport in
// live-transport.js. Until one exists, defineLiveProvider throws
// 'live_not_supported' for them.
'use strict';

const { defineProvider } = require('./interface');
const {
  requireKey,
  callOpenAIResponses,
  streamOpenAIResponses,
  callMetaChat,
  streamMetaChat,
} = require('./live-transport');

function unknownModel(model) {
  const err = new Error(`unknown model: ${model}`);
  err.code = 'unknown_model';
  return err;
}

// The Spirit settings, rendered as standing instructions for a live call:
// the same voice / wisdom mode / ritual shaping the simulated replies
// carry, as a developer message (Meta) or instructions (OpenAI).
function spiritInstructions(settings) {
  if (!settings || !settings.personality) return null;
  const name = (settings.identity && settings.identity.name) || 'Spirit';
  const presence = (settings.identity && settings.identity.presence) || '';
  const voice = settings.personality.voice || 'Guide';
  const wisdom = settings.personality.wisdom_mode || 'Inquiry Led';
  const rituals = settings.personality.rituals || [];
  const lines = [`You are ${name}${presence ? ` (${presence})` : ''}, a Spirit agent.`, `Voice: ${voice}. Mode: ${wisdom}.`];
  if (rituals.length) lines.push(`Ritual: ${rituals[0]}.`);
  return lines.join(' ');
}

function defineLiveProvider(base, options) {
  const { apiKey, model, fetchImpl } = options || {};
  requireKey(apiKey);
  if (!base || typeof base.id !== 'string') {
    const err = new Error('defineLiveProvider needs a provider definition');
    err.code = 'invalid_provider';
    throw err;
  }

  if (base.id === 'openai') {
    if (typeof model !== 'string' || model.length === 0) {
      const err = new Error('live OpenAI needs a concrete model: name the model bound to your OpenAI account; the alias chatgpt-default is not a wire model');
      err.code = 'missing_model';
      throw err;
    }
    const wireModel = model;
    return defineProvider({
      ...base,
      resolveModel(m) {
        if (m !== base.defaultModelAlias && m !== wireModel) throw unknownModel(m);
        return wireModel;
      },
      async complete({ input, model: resolved, settings }) {
        const { text, usage } = await callOpenAIResponses({
          baseUrl: base.baseUrl, apiKey, model: resolved,
          input, instructions: spiritInstructions(settings), fetchImpl,
        });
        return { text, usage };
      },
      async *stream({ input, model: resolved, settings, signal }) {
        const gen = streamOpenAIResponses({
          baseUrl: base.baseUrl, apiKey, model: resolved,
          input, instructions: spiritInstructions(settings), signal, fetchImpl,
        });
        let step;
        while (!(step = await gen.next()).done) yield step.value;
        return { status: 'done', provider: 'openai', model: resolved, text: step.value.text, usage: step.value.usage };
      },
    });
  }

  if (base.id === 'meta') {
    return defineProvider({
      ...base,
      resolveModel(m) {
        if (!base.models.some((x) => x.id === m)) throw unknownModel(m);
        return m;
      },
      async complete({ input, model: resolved, settings }) {
        const { text, usage } = await callMetaChat({
          baseUrl: base.baseUrl, apiKey, model: resolved,
          input, instructions: spiritInstructions(settings), fetchImpl,
        });
        return { text, usage };
      },
      async *stream({ input, model: resolved, settings, signal }) {
        const gen = streamMetaChat({
          baseUrl: base.baseUrl, apiKey, model: resolved,
          input, instructions: spiritInstructions(settings), signal, fetchImpl,
        });
        let step;
        while (!(step = await gen.next()).done) yield step.value;
        return { status: 'done', provider: 'meta', model: resolved, text: step.value.text, usage: step.value.usage };
      },
    });
  }

  const err = new Error(`live calls are not supported for provider '${base.id}' yet: it needs a transport in provider/live-transport.js`);
  err.code = 'live_not_supported';
  throw err;
}

module.exports = { defineLiveProvider, spiritInstructions };
