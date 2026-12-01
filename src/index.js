// Spirit Workplay — npm package entry (simulation-first R&D, M2–M7).
// Thin re-export over the repository files: the provider registry and its
// spirit-provider/v1 interface (define/validate/register providers), the
// SpiritSettings schema and per-app settings, the simulated agent runtime,
// and the Runflow task-envelope schema. No network calls, no credentials,
// no live provider access. The runtime answers locally only, labelled
// as simulated.
'use strict';

const providerRegistry = require('../provider/provider-registry.json');
const { builtinRegistry, builtinProviders } = require('../provider/builtins');
const exampleProvider = require('../provider/example-provider');
const {
  INTERFACE_ID,
  validateProvider,
  defineProvider,
  registerProvider,
  providerSummary,
} = require('../provider/interface');
const spiritSettingsSchema = require('../settings/spirit-settings.schema.json');
const standaloneSettings = require('../settings/standalone.spirit.settings.json');
const ashshowSettings = require('../settings/ashshow.spirit.settings.json');
const taskEnvelopeSchema = require('../runflow/task-envelope.schema.json');
const { SpiritRuntime, simulatedReply, usageFor } = require('../runtime/simulated-runtime.js');

const VERSION = '0.2.0';
const LAW = providerRegistry.law;

function listProviders() {
  return builtinProviders.map((p) => providerSummary(p));
}

function getProvider(id) {
  const p = builtinProviders.find((x) => x.id === id);
  if (!p) {
    const err = new Error(`unknown provider: ${id}`);
    err.code = 'unknown_provider';
    throw err;
  }
  return p;
}

const SETTINGS_BY_APP = {
  standalone: standaloneSettings,
  ashshow: ashshowSettings,
};

function loadSettings(app) {
  const s = SETTINGS_BY_APP[app];
  if (!s) {
    const err = new Error(`unknown application: ${app}`);
    err.code = 'unknown_application';
    throw err;
  }
  return s;
}

// registry is optional: pass a registry built with registerProvider() to
// run turns through further providers (see provider/example-provider.js).
function createRuntime(app, registry) {
  return new SpiritRuntime(loadSettings(app), registry);
}

module.exports = {
  version: VERSION,
  law: LAW,
  providerInterface: INTERFACE_ID,
  providerRegistry,
  builtinRegistry,
  builtinProviders,
  exampleProvider,
  defineProvider,
  validateProvider,
  registerProvider,
  providerSummary,
  spiritSettingsSchema,
  standaloneSettings,
  ashshowSettings,
  taskEnvelopeSchema,
  SpiritRuntime,
  simulatedReply,
  usageFor,
  listProviders,
  getProvider,
  loadSettings,
  createRuntime,
};
