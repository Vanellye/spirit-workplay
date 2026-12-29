// Simulated replies — pure helpers with no dependencies.
// Split out of runtime/simulated-runtime.js so provider adapters can use
// them without a require cycle (the runtime requires the adapters).
// Simulation only: no network calls, no credentials.
'use strict';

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

module.exports = { simulatedReply, usageFor };
