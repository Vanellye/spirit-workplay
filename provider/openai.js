// OpenAI provider implementation — ChatGPT (Responses API).
// Built-in implementation of the spirit-provider/v1 interface.
// Metadata comes from provider-registry.json (single source of truth);
// the behaviour below is simulation-first: complete() and stream() return
// labelled simulated replies. A live adapter would perform the real wire
// call server-side, behind a credential this repository never sees.
// Model routing is by alias until a concrete model is named and recorded
// in provider-registry.json with evidence. Do not invent a model name.
'use strict';

const REGISTRY = require('./provider-registry.json');
const { defineProvider, chunkText } = require('./interface');
const { simulatedReply } = require('../runtime/simulated-reply');

const entry = REGISTRY.providers.find((p) => p.id === 'openai');

function unknownModel(model) {
  const err = new Error(`unknown model: ${model}`);
  err.code = 'unknown_model';
  return err;
}

const openai = defineProvider({
  id: entry.id,
  displayName: entry.display_name,
  api: entry.api,
  baseUrl: entry.base_url,
  auth: entry.auth,
  capabilities: [...entry.capabilities],
  defaultModelAlias: entry.default_model_alias,
  models: entry.models.map((m) => ({ ...m })),
  modelNote: entry.model_note,

  resolveModel(model) {
    // OpenAI routes by alias until a concrete model is recorded.
    if (model !== entry.default_model_alias) throw unknownModel(model);
    return model;
  },

  async complete({ input, model, settings }) {
    return { text: simulatedReply({ provider: 'openai', model, input, settings }) };
  },

  async *stream({ input, model, settings, signal }) {
    const text = simulatedReply({ provider: 'openai', model, input, settings });
    let emitted = '';
    for (const chunk of chunkText(text, 24)) {
      if (signal && signal.aborted) {
        const err = new Error('turn cancelled');
        err.code = 'cancelled';
        err.partial = emitted;
        throw err;
      }
      emitted += chunk;
      yield chunk;
    }
    return { status: 'done', provider: 'openai', model, text };
  },
});

module.exports = openai;
