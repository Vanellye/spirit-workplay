// Spirit provider interface — spirit-provider/v1.
//
// Until now the interface was only a name: the string 'spirit-provider/v1'
// in provider-registry.json. This module turns it into a real contract:
// the exact shape a provider implementation must satisfy, plus the helpers
// to define one, validate one, and register one with the runtime.
//
// A provider implementation is a plain object with metadata and two
// required methods:
//
//   Metadata (all required unless noted):
//     id                 — lowercase slug, e.g. 'openai'. Unique in a registry.
//     displayName        — human name, e.g. 'ChatGPT'.
//     api                — the wire API, e.g. 'OpenAI Responses API'.
//     baseUrl            — https URL of the provider API. https only.
//     auth               — how credentials are held. MUST say server-side:
//                          no credential, key, token, or secret is ever
//                          stored in this repository, in any file.
//     capabilities       — subset of CAPABILITIES below, e.g. ['text','streaming'].
//     defaultModelAlias  — the model (or alias) used when none is named.
//     models             — [{ id, role }]. May be empty ONLY when the provider
//                          routes by alias; then modelNote is required.
//     modelNote          — (required when models is empty) why no concrete
//                          model is asserted, e.g. 'bound server-side'.
//   Methods (required):
//     resolveModel(model)                     — return the model to use, or
//                          throw an Error with code 'unknown_model'.
//     complete({ input, model, settings })    — Promise<{ text }>. Simulation
//                          returns a labelled simulated reply; a live adapter
//                          performs the real wire call server-side and returns
//                          the provider's text.
//   Methods (optional):
//     stream({ input, model, settings, signal }) — async generator yielding
//                          text chunks, returning { status, provider, model,
//                          text }. When present the simulated runtime streams
//                          through it; when absent the runtime chunks
//                          complete() output itself. If it declares the
//                          'streaming' capability it SHOULD implement stream.
//                          On abort it throws an Error with code 'cancelled'
//                          and a .partial string of the text emitted so far.
//
// Rules that every implementation inherits (Spirit Law, registry routing):
//   - Provider switching is user-controlled. No provider is ever silently
//     substituted; if the selected provider is unavailable the runtime
//     returns an error receipt, never a fallback to another provider.
//   - No network calls and no credentials in this repository. Live calls
//     happen server-side, outside this codebase, behind a credential the
//     repository never sees.
'use strict';

const INTERFACE_ID = 'spirit-provider/v1';

// Known capabilities. A provider declares a subset; an unknown capability
// is a validation error, so a typo can never silently become a feature.
const CAPABILITIES = ['text', 'streaming', 'tools', 'vision', 'audio'];

const ID_PATTERN = /^[a-z][a-z0-9-]{0,63}$/;
const BASE_URL_PATTERN = /^https:\/\/[^\s/$.?#].[^\s]*$/;

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

// Validate a provider definition without throwing.
// Returns { valid: boolean, errors: string[] }.
function validateProvider(def) {
  const errors = [];
  if (!isPlainObject(def)) {
    return { valid: false, errors: ['provider definition must be an object'] };
  }
  if (def.interface !== undefined && def.interface !== INTERFACE_ID) {
    errors.push(`interface must be '${INTERFACE_ID}'`);
  }
  if (!isNonEmptyString(def.id) || !ID_PATTERN.test(def.id)) {
    errors.push('id must be a lowercase slug, e.g. \'openai\'');
  }
  if (!isNonEmptyString(def.displayName)) errors.push('displayName is required');
  if (!isNonEmptyString(def.api)) errors.push('api is required');
  if (!isNonEmptyString(def.baseUrl) || !BASE_URL_PATTERN.test(def.baseUrl)) {
    errors.push('baseUrl must be an https URL');
  }
  if (!isNonEmptyString(def.auth) || !/server-side/i.test(def.auth)) {
    errors.push('auth must state that credentials are held server-side');
  }
  if (isNonEmptyString(def.auth) && /stored in (files|the repo)|kept in files|saved in files|in the repo/i.test(def.auth)) {
    errors.push('auth must never claim credentials are stored in files or in the repo');
  }
  if (!Array.isArray(def.capabilities) || def.capabilities.length === 0) {
    errors.push('capabilities must be a non-empty array');
  } else {
    const seen = new Set();
    for (const c of def.capabilities) {
      if (!CAPABILITIES.includes(c)) errors.push(`unknown capability: ${c}`);
      if (seen.has(c)) errors.push(`duplicate capability: ${c}`);
      seen.add(c);
    }
  }
  if (!isNonEmptyString(def.defaultModelAlias)) {
    errors.push('defaultModelAlias is required');
  }
  if (!Array.isArray(def.models)) {
    errors.push('models must be an array (empty only when routing by alias)');
  } else {
    for (const m of def.models) {
      if (!isPlainObject(m) || !isNonEmptyString(m.id) || !isNonEmptyString(m.role)) {
        errors.push('each model must be { id, role } with non-empty strings');
        break;
      }
    }
    if (def.models.length === 0 && !isNonEmptyString(def.modelNote)) {
      errors.push('modelNote is required when models is empty (alias routing must be explained)');
    }
  }
  if (def.modelNote !== undefined && !isNonEmptyString(def.modelNote)) {
    errors.push('modelNote must be a non-empty string when present');
  }
  if (typeof def.resolveModel !== 'function') {
    errors.push('resolveModel(model) is required');
  }
  if (typeof def.complete !== 'function') {
    errors.push('complete({ input, model, settings }) is required');
  }
  if (def.stream !== undefined && typeof def.stream !== 'function') {
    errors.push('stream, when present, must be a function');
  }
  return { valid: errors.length === 0, errors };
}

// Define a provider: validate, stamp the interface id, freeze, return it.
// Throws an Error with code 'invalid_provider' and an .errors array.
function defineProvider(def) {
  const { valid, errors } = validateProvider(def);
  if (!valid) {
    const err = new Error(`invalid provider${def && def.id ? `: ${def.id}` : ''}: ${errors.join('; ')}`);
    err.code = 'invalid_provider';
    err.errors = errors;
    throw err;
  }
  const defined = { ...def, interface: INTERFACE_ID };
  defined.capabilities = Object.freeze([...def.capabilities]);
  defined.models = Object.freeze(def.models.map((m) => Object.freeze({ ...m })));
  return Object.freeze(defined);
}

// Register a provider into a registry object. Returns a NEW registry;
// the input registry is never mutated. Throws 'invalid_provider' for a
// bad definition and 'duplicate_provider' when the id is already present.
function registerProvider(registry, def) {
  if (!isPlainObject(registry) || !Array.isArray(registry.providers)) {
    const err = new Error('registry must be an object with a providers array');
    err.code = 'invalid_registry';
    throw err;
  }
  const defined = defineProvider(def);
  if (registry.providers.some((p) => p.id === defined.id)) {
    const err = new Error(`duplicate provider: ${defined.id}`);
    err.code = 'duplicate_provider';
    throw err;
  }
  return { ...registry, providers: [...registry.providers, defined] };
}

// Replace a provider in a registry object by id. Returns a NEW registry;
// the input registry is never mutated. Throws 'invalid_provider' for a
// bad definition and 'unknown_provider' when the id is not present.
// Used to swap a simulated built-in for its live implementation.
function replaceProvider(registry, def) {
  if (!isPlainObject(registry) || !Array.isArray(registry.providers)) {
    const err = new Error('registry must be an object with a providers array');
    err.code = 'invalid_registry';
    throw err;
  }
  const defined = defineProvider(def);
  if (!registry.providers.some((p) => p.id === defined.id)) {
    const err = new Error(`unknown provider: ${defined.id}`);
    err.code = 'unknown_provider';
    throw err;
  }
  return {
    ...registry,
    providers: registry.providers.map((p) => (p.id === defined.id ? defined : p)),
  };
}
function providerSummary(def) {
  return {
    id: def.id,
    display_name: def.displayName,
    api: def.api,
    base_url: def.baseUrl,
    default_model_alias: def.defaultModelAlias,
    models: def.models.map((m) => ({ id: m.id, role: m.role })),
  };
}

// Look a provider up in a registry object. Throws 'unknown_provider'.
function getProviderFrom(registry, id) {
  const p = (registry.providers || []).find((x) => x.id === id);
  if (!p) {
    const err = new Error(`unknown provider: ${id}`);
    err.code = 'unknown_provider';
    throw err;
  }
  return p;
}

// Split text into chunks of at most `size` characters, the way the
// simulated runtime streams replies. Shared by built-in providers so
// every streamed turn chunks identically.
function chunkText(text, size) {
  const n = size || 24;
  return String(text).match(new RegExp(`.{1,${n}}`, 'g')) || [];
}

module.exports = {
  INTERFACE_ID,
  CAPABILITIES,
  validateProvider,
  defineProvider,
  registerProvider,
  replaceProvider,
  providerSummary,
  getProviderFrom,
  chunkText,
};
