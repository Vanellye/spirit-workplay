// Live provider definitions — real wire calls behind spirit-provider/v1.
// Live calls require both recorded app consent and a per-turn host authorization.
// Keys are supplied at runtime only; they are never stored or logged.
'use strict';

const { defineProvider } = require('./interface');
const {
  requireKey,
  callOpenAIResponses,
  streamOpenAIResponses,
  callMetaChat,
  streamMetaChat,
} = require('./live-transport');

function codedError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

function unknownModel(model) {
  return codedError('unknown_model', `unknown model: ${model}`);
}

function requireLiveAuthorization(settings, provider, authorize) {
  if (!settings || !settings.permissions || settings.permissions.provider_consent !== true) {
    throw codedError('provider_consent_required', 'live provider calls are disabled: this application has not granted provider consent');
  }
  if (!Array.isArray(settings.provider_connections)
      || !settings.provider_connections.some((connection) => connection.provider === provider && connection.configured === true)) {
    throw codedError('provider_not_configured', `provider '${provider}' is not configured for this application`);
  }
  if (typeof authorize !== 'function') {
    throw codedError('authorization_required', 'a host authorization callback is required for every live provider turn');
  }
  const granted = authorize({
    application_id: settings.application_id,
    provider,
    scope: 'provider.live-call',
  });
  if (granted !== true) {
    throw codedError('authorization_denied', 'the host did not authorize this live provider turn');
  }
}

// Render only the current app's Spirit personality as standing instructions.
// App settings are passed to the provider only after the authorization gate.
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
  const { apiKey, model, fetchImpl, authorize } = options || {};
  requireKey(apiKey);
  if (!base || typeof base.id !== 'string') {
    throw codedError('invalid_provider', 'defineLiveProvider needs a provider definition');
  }

  if (base.id === 'openai') {
    if (typeof model !== 'string' || model.length === 0) {
      throw codedError('missing_model', 'live OpenAI needs a concrete model; chatgpt-default is an alias, not a wire model');
    }
    const wireModel = model;
    return defineProvider({
      ...base,
      resolveModel(m) {
        if (m !== base.defaultModelAlias && m !== wireModel) throw unknownModel(m);
        return wireModel;
      },
      async complete({ input, model: resolved, settings }) {
        requireLiveAuthorization(settings, 'openai', authorize);
        const { text, usage } = await callOpenAIResponses({
          baseUrl: base.baseUrl, apiKey, model: resolved,
          input, instructions: spiritInstructions(settings), fetchImpl,
        });
        return { text, usage };
      },
      async *stream({ input, model: resolved, settings, signal }) {
        requireLiveAuthorization(settings, 'openai', authorize);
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
        requireLiveAuthorization(settings, 'meta', authorize);
        const { text, usage } = await callMetaChat({
          baseUrl: base.baseUrl, apiKey, model: resolved,
          input, instructions: spiritInstructions(settings), fetchImpl,
        });
        return { text, usage };
      },
      async *stream({ input, model: resolved, settings, signal }) {
        requireLiveAuthorization(settings, 'meta', authorize);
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

  throw codedError('live_not_supported', `live calls are not supported for provider '${base.id}'`);
}

module.exports = { defineLiveProvider, spiritInstructions, requireLiveAuthorization };
