// Spirit Workplay agent runtime — SIMULATION ONLY (M4).
// No network calls, no credentials, no live provider access.
// Deterministic simulated responses shaped by the selected settings.
//
// The runtime runs against a provider registry of spirit-provider/v1
// implementations (provider/interface.js). By default it uses the two
// built-ins (provider/builtins.js: openai + meta). Pass a registry built
// with registerProvider() as the second constructor argument to run turns
// through further providers — see provider/example-provider.js.
'use strict';

const { getProviderFrom } = require('../provider/interface');
const { builtinRegistry } = require('../provider/builtins');
const { simulatedReply, usageFor } = require('./simulated-reply');

function chunkText(text) {
  return String(text).match(/.{1,24}/g) || [];
}

class SpiritRuntime {
  constructor(settings, registry) {
    this.settings = settings || null;
    this.registry = registry || builtinRegistry;
    this.usage = { turns: 0, input_tokens: 0, output_tokens: 0 };
  }

  selectModel(provider, model) {
    const def = getProviderFrom(this.registry, provider);
    return def.resolveModel(model);
  }

  resolveFromSettings() {
    const s = this.settings;
    if (!s) throw Object.assign(new Error('no settings loaded'), { code: 'no_settings' });
    const model = this.selectModel(s.default_provider, s.selected_model);
    return { provider: s.default_provider, model };
  }

  // Async generator: yields simulated chunks, honours AbortSignal.
  async *runTurn({ provider, model, input, signal }) {
    const def = getProviderFrom(this.registry, provider);
    const resolved = def.resolveModel(model);

    // Providers that implement stream() drive the turn themselves.
    if (typeof def.stream === 'function') {
      let result;
      try {
        const gen = def.stream({ input, model: resolved, settings: this.settings, signal });
        let step;
        while (!(step = await gen.next()).done) yield step.value;
        result = step.value;
      } catch (e) {
        if (e && e.code === 'cancelled') {
          this.usage.input_tokens += usageFor(input);
          this.usage.output_tokens += usageFor(e.partial || '');
          this.usage.turns += 1;
        }
        throw e;
      }
      // A live provider reports its own token counts; prefer them over
      // the simulated estimate. Simulated providers return no usage.
      const used = result.usage || { input_tokens: usageFor(input), output_tokens: usageFor(result.text) };
      this.usage.input_tokens += used.input_tokens;
      this.usage.output_tokens += used.output_tokens;
      this.usage.turns += 1;
      return { status: 'done', provider, model: resolved, text: result.text, usage: { ...this.usage } };
    }

    // Providers with complete() only: reply, then chunk locally.
    const completed = await def.complete({ input, model: resolved, settings: this.settings });
    const reply = completed.text;
    const chunks = chunkText(reply);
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
    const used = completed.usage || { input_tokens: usageFor(input), output_tokens: usageFor(reply) };
    this.usage.input_tokens += used.input_tokens;
    this.usage.output_tokens += used.output_tokens;
    this.usage.turns += 1;
    return { status: 'done', provider, model: resolved, text: reply, usage: { ...this.usage } };
  }

  getUsage() {
    return { ...this.usage };
  }
}

module.exports = { SpiritRuntime, simulatedReply, usageFor };
