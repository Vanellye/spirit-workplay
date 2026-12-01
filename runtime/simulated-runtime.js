// Spirit Workplay agent runtime — SIMULATION ONLY (M4).
// No network calls, no credentials, no live provider access.
// Deterministic simulated responses shaped by the selected settings.
'use strict';

const REGISTRY = require('../provider/provider-registry.json');

const META_MODELS = new Set(
  REGISTRY.providers.find((p) => p.id === 'meta').models.map((m) => m.id)
);

function usageFor(text) {
  return Math.ceil(String(text).length / 4);
}

function simulatedReply({ provider, model, input, settings }) {
  const voice = (settings && settings.personality && settings.personality.voice) || 'Guide';
  const wisdom = (settings && settings.personality && settings.personality.wisdom_mode) || 'Inquiry Led';
  const rituals = (settings && settings.personality && settings.personality.rituals) || [];
  const ritualLine = rituals.length ? `Ritual: ${rituals[0]}. ` : '';
  return `[simulated · ${provider}/${model} · voice ${voice} · ${wisdom}] ${ritualLine}Received: ${input}`;
}

class SpiritRuntime {
  constructor(settings) {
    this.settings = settings || null;
    this.usage = { turns: 0, input_tokens: 0, output_tokens: 0 };
  }

  selectModel(provider, model) {
    const p = REGISTRY.providers.find((x) => x.id === provider);
    if (!p) {
      const err = new Error(`unknown provider: ${provider}`);
      err.code = 'unknown_provider';
      throw err;
    }
    if (provider === 'meta') {
      if (!META_MODELS.has(model)) {
        const err = new Error(`unknown model: ${model}`);
        err.code = 'unknown_model';
        throw err;
      }
      return model;
    }
    // OpenAI routes by alias until a concrete model is recorded.
    if (model !== p.default_model_alias) {
      const err = new Error(`unknown model: ${model}`);
      err.code = 'unknown_model';
      throw err;
    }
    return model;
  }

  resolveFromSettings() {
    const s = this.settings;
    if (!s) throw Object.assign(new Error('no settings loaded'), { code: 'no_settings' });
    const model = this.selectModel(s.default_provider, s.selected_model);
    return { provider: s.default_provider, model };
  }

  // Async generator: yields simulated chunks, honours AbortSignal.
  async *runTurn({ provider, model, input, signal }) {
    const resolved = this.selectModel(provider, model);
    const reply = simulatedReply({ provider, model: resolved, input, settings: this.settings });
    const chunks = reply.match(/.{1,24}/g) || [];
    let emitted = '';
    for (const chunk of chunks) {
      if (signal && signal.aborted) {
        this.usage.input_tokens += usageFor(input);
        this.usage.output_tokens += usageFor(emitted);
        this.usage.turns += 1;
        const err = new Error('turn cancelled');
        err.code = 'cancelled';
        err.partial = emitted;
        throw err;
      }
      emitted += chunk;
      yield chunk;
    }
    this.usage.input_tokens += usageFor(input);
    this.usage.output_tokens += usageFor(reply);
    this.usage.turns += 1;
    return { status: 'done', provider, model: resolved, text: reply, usage: { ...this.usage } };
  }

  getUsage() {
    return { ...this.usage };
  }
}

module.exports = { SpiritRuntime, simulatedReply, usageFor };
