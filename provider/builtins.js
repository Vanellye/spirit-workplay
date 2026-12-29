// Built-in provider registry — the runtime's default registry.
// Assembles provider-registry.json (metadata, law, routing) with the two
// built-in implementations (openai.js, meta.js) that satisfy the
// spirit-provider/v1 interface. The JSON stays the single source of truth
// for metadata; this module only pairs each registry entry with its code.
//
// The runtime uses builtinRegistry by default. A caller that registers
// further providers gets a NEW registry object from registerProvider();
// the built-ins and the shipped JSON are never mutated.
'use strict';

const REGISTRY = require('./provider-registry.json');
const openai = require('./openai');
const meta = require('./meta');

const builtinProviders = [openai, meta];

const builtinRegistry = {
  interface: REGISTRY.interface,
  law: REGISTRY.law,
  registry: REGISTRY.registry,
  version: REGISTRY.version,
  status: REGISTRY.status,
  switching: REGISTRY.switching,
  routing: REGISTRY.routing,
  simulation: REGISTRY.simulation,
  credentials: REGISTRY.credentials,
  providers: builtinProviders,
};

module.exports = { builtinRegistry, builtinProviders, registryJson: REGISTRY };
