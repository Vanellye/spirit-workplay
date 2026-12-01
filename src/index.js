'use strict';
// Spirit Workplay — npm package entry (simulation-first R&D, M2–M7).
// Thin re-export over the repository files: the provider registry, the
// SpiritSettings schema and per-app settings, the simulated agent runtime,
// and the Runflow task-envelope schema. No network calls, no credentials,
// no live provider access. The runtime answers locally only, labelled
// as simulated.
const providerRegistry = require('../provider/provider-registry.json');
const spiritSettingsSchema = require('../settings/spirit-settings.schema.json');
const standaloneSettings = require('../settings/standalone.spirit.settings.json');
const ashshowSettings = require('../settings/ashshow.spirit.settings.json');
const taskEnvelopeSchema = require('../runflow/task-envelope.schema.json');
const { SpiritRuntime, simulatedReply, usageFor } = require('../runtime/simulated-runtime.js');

const VERSION = '0.1.0';
const LAW = providerRegistry.law;

function listProviders() {
  return providerRegistry.providers.map((p) => ({
    id: p.id,
    display_name: p.display_name,
    api: p.api,
    base_url: p.base_url,
    default_model_alias: p.default_model_alias,
    models: p.models.map((m) => ({ id: m.id, role: m.role })),
  }));
}

function getProvider(id) {
  const p = providerRegistry.providers.find((x) => x.id === id);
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

function createRuntime(app) {
  return new SpiritRuntime(loadSettings(app));
}

module.exports = {
  version: VERSION,
  law: LAW,
  providerInterface: providerRegistry.interface,
  providerRegistry,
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
