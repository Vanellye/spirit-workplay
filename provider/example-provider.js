// Example provider — the smallest valid spirit-provider/v1 implementation.
// EXAMPLE ONLY. It is not a live provider and is not registered by
// default. Copy this file as the starting point for a real provider, then
// fill in the metadata, the model list, and the wire behaviour.
//
// It deliberately implements complete() only (no stream): the simulated
// runtime chunks complete() output itself, so a provider needs no
// streaming code to work. Add a stream() method when the provider declares
// the 'streaming' capability.
//
// Register it like this:
//
//   const spirit = require('@vanellye/spirit-workplay');
//   const example = require('@vanellye/spirit-workplay/provider/example-provider');
//   const registry = spirit.registerProvider(spirit.builtinRegistry, example);
//   const runtime = spirit.createRuntime('standalone', registry);
//   for await (const chunk of runtime.runTurn({ provider: 'example', model: 'echo-1', input: 'hello' })) {
//     process.stdout.write(chunk);
//   }
'use strict';

const { defineProvider } = require('./interface');

function unknownModel(model) {
  const err = new Error(`unknown model: ${model}`);
  err.code = 'unknown_model';
  return err;
}

const example = defineProvider({
  id: 'example',
  displayName: 'Example Echo',
  api: 'Example Echo API (simulation only)',
  baseUrl: 'https://example.invalid/v1',
  auth: 'server-side bearer credential, never in files',
  capabilities: ['text'],
  defaultModelAlias: 'echo-1',
  models: [{ id: 'echo-1', role: 'example model' }],

  resolveModel(model) {
    if (model !== 'echo-1') throw unknownModel(model);
    return model;
  },

  async complete({ input, model }) {
    return { text: `[simulated · example/${model}] Echo: ${input}` };
  },
});

module.exports = example;
