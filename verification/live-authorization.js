'use strict';

const assert = require('node:assert/strict');
const spirit = require('../src');

const FAKE_META_KEY = 'test-only-meta-key';
const baseSettings = JSON.parse(JSON.stringify(spirit.loadSettings('standalone')));
const authorizedSettings = JSON.parse(JSON.stringify(baseSettings));
authorizedSettings.permissions.provider_consent = true;

function expectCode(fn, code) {
  assert.throws(fn, (error) => error && error.code === code, `expected error code ${code}`);
}

async function expectAsyncCode(promise, code) {
  await assert.rejects(promise, (error) => error && error.code === code, `expected error code ${code}`);
}

function stubFetch() {
  const seen = [];
  const fetchImpl = async (url, options) => {
    seen.push({ url, options });
    const body = [
      'data: {"choices":[{"delta":{"content":"authorized "}}]}',
      '',
      'data: {"choices":[{"delta":{"content":"Muse"}}]}',
      '',
      'data: {"choices":[],"usage":{"prompt_tokens":2,"completion_tokens":2}}',
      '',
      'data: [DONE]',
      '',
      '',
    ].join('\n');
    return new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } });
  };
  fetchImpl.seen = seen;
  return fetchImpl;
}

async function main() {
  expectCode(() => spirit.createLiveRuntime('standalone', {
    provider: 'meta', apiKey: FAKE_META_KEY,
  }), 'provider_consent_required');

  expectCode(() => spirit.createLiveRuntime('standalone', {
    provider: 'meta', apiKey: FAKE_META_KEY, settings: authorizedSettings,
  }), 'authorization_required');

  expectCode(() => spirit.createLiveRuntime('ashshow', {
    provider: 'meta',
    apiKey: FAKE_META_KEY,
    settings: authorizedSettings,
    authorize: () => true,
  }), 'settings_app_mismatch');

  const unconfigured = JSON.parse(JSON.stringify(authorizedSettings));
  unconfigured.provider_connections = unconfigured.provider_connections.map((item) => ({
    ...item, configured: item.provider === 'meta' ? false : item.configured,
  }));
  expectCode(() => spirit.createLiveRuntime('standalone', {
    provider: 'meta', apiKey: FAKE_META_KEY, settings: unconfigured, authorize: () => true,
  }), 'provider_not_configured');

  const deniedFetch = stubFetch();
  const deniedRuntime = spirit.createLiveRuntime('standalone', {
    provider: 'meta',
    apiKey: FAKE_META_KEY,
    settings: authorizedSettings,
    authorize: () => false,
    fetchImpl: deniedFetch,
  });
  const deniedTurn = deniedRuntime.runTurn({
    provider: 'meta', model: 'muse-spark-1.3', input: 'must not leave this app',
  });
  await expectAsyncCode(deniedTurn.next(), 'authorization_denied');
  assert.equal(deniedFetch.seen.length, 0, 'denied authorization must not dispatch a request');

  const fetchImpl = stubFetch();
  const grants = [];
  const runtime = spirit.createLiveRuntime('standalone', {
    provider: 'meta',
    apiKey: FAKE_META_KEY,
    settings: authorizedSettings,
    authorize: (request) => {
      grants.push(request);
      return request.application_id === 'standalone'
        && request.provider === 'meta'
        && request.scope === 'provider.live-call';
    },
    fetchImpl,
  });
  const chunks = [];
  const turn = runtime.runTurn({
    provider: 'meta', model: 'muse-spark-1.3', input: 'authorized test',
  });
  let step;
  while (!(step = await turn.next()).done) chunks.push(step.value);

  assert.equal(chunks.join(''), 'authorized Muse');
  assert.equal(fetchImpl.seen.length, 1);
  assert.equal(grants.length, 1, 'authorization must be checked for each turn');
  assert.deepEqual(grants[0], {
    application_id: 'standalone',
    provider: 'meta',
    scope: 'provider.live-call',
  });
  assert.equal(fetchImpl.seen[0].url, 'https://api.meta.ai/v1/chat/completions');

  console.log('PASS  live authorization: consent, app isolation, provider configuration, per-turn host approval');
}

main().catch((error) => {
  console.error('FAIL  live authorization:', error);
  process.exitCode = 1;
});
