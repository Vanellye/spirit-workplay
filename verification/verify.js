// Spirit Workplay verification suite (M6). Runs locally, no network.
// Usage: node verification/verify.js [repo-root]
// Exit 0 when every check passes, 1 otherwise.
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(__dirname, '..');
let failures = 0;
let passes = 0;

function check(name, ok, detail) {
  if (ok) { passes += 1; console.log(`PASS  ${name}`); }
  else { failures += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`); }
}

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

function walkKeys(obj, out) {
  if (Array.isArray(obj)) { obj.forEach((v) => walkKeys(v, out)); return; }
  if (obj && typeof obj === 'object') {
    Object.keys(obj).forEach((k) => { out.push(k); walkKeys(obj[k], out); });
  }
}

// ---- 1. Provider registry ----
const registry = readJson('provider/provider-registry.json');
const providerIds = registry.providers.map((p) => p.id);
check('registry: both providers present', providerIds.includes('openai') && providerIds.includes('meta'));
const meta = registry.providers.find((p) => p.id === 'meta');
const metaModels = (meta.models || []).map((m) => m.id);
check('registry: meta models exact', JSON.stringify(metaModels) === JSON.stringify(['muse-spark-1.3', 'muse-wonder-1.0', 'muse-ember-1.0']), metaModels.join(','));
check('registry: openai base url', registry.providers.find((p) => p.id === 'openai').base_url === 'https://api.openai.com/v1/responses');
check('registry: meta base url', meta.base_url === 'https://api.meta.ai/v1');
check('registry: switching user-controlled', registry.switching === 'user-controlled');
check('registry: credentials server-side only', /server-side only/.test(registry.credentials));

// ---- 2. Public package boundary ----
const packageMetadata = readJson('package.json');
const exportedPaths = Object.keys(packageMetadata.exports || {});
check('package: explicit public export map exists', exportedPaths.includes('.') && exportedPaths.includes('./src/capacitor'));
check('package: low-level live transport is not a public export', !exportedPaths.includes('./provider/live-transport'));
let privateTransportBlocked = false;
try { require.resolve('@vanellye/spirit-workplay/provider/live-transport'); }
catch (e) { privateTransportBlocked = e && e.code === 'ERR_PACKAGE_PATH_NOT_EXPORTED'; }
check('package: direct live transport subpath is blocked', privateTransportBlocked);

// ---- 3. No credentials anywhere ----
const textFiles = [];
(function collect(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== '.git') collect(p); }
    else if (/\.(json|md|js)$/.test(e.name)) textFiles.push(p);
  }
})(ROOT);
const secretPatterns = [/sk-[A-Za-z0-9]{20,}/, /ghp_[A-Za-z0-9]{20,}/, /gho_[A-Za-z0-9]{20,}/, /AKIA[0-9A-Z]{16}/, /xoxb-[0-9A-Za-z-]{20,}/];
let secretHit = null;
for (const f of textFiles) {
  const t = fs.readFileSync(f, 'utf8');
  for (const re of secretPatterns) {
    if (re.test(t)) { secretHit = `${path.relative(ROOT, f)} matches ${re}`; break; }
  }
  if (secretHit) break;
}
check('credentials: no secret values in any repo file', secretHit === null, secretHit);
let badKey = null;
for (const f of textFiles.filter((x) => x.endsWith('.json'))) {
  const keys = [];
  walkKeys(JSON.parse(fs.readFileSync(f, 'utf8')), keys);
  const hit = keys.find((k) => /api[_-]?key|apikey|secret|password|bearer|access[_-]?token/i.test(k) && k !== 'credentials');
  if (hit) { badKey = `${path.relative(ROOT, f)} key "${hit}"`; break; }
}
check('credentials: no credential-named keys in JSON', badKey === null, badKey);

// ---- 3. SpiritSettings schema conformance (structural) ----
const schema = readJson('settings/spirit-settings.schema.json');
const standalone = readJson('settings/standalone.spirit.settings.json');
const ashshow = readJson('settings/ashshow.spirit.settings.json');
function conforms(s, label) {
  const missing = schema.required.filter((k) => !(k in s));
  check(`settings ${label}: required fields present`, missing.length === 0, missing.join(','));
  check(`settings ${label}: default_provider enum`, ['openai', 'meta'].includes(s.default_provider), s.default_provider);
  check(`settings ${label}: runflow simulation-first`, s.runflow_policy === 'simulation-first');
  check(`settings ${label}: consents off by default`, s.permissions.memory_consent === false && s.permissions.provider_consent === false);
  check(`settings ${label}: personality sliders 0-10`, ['reflection', 'compassion', 'curiosity', 'directness'].every((k) => Number.isInteger(s.personality[k]) && s.personality[k] >= 0 && s.personality[k] <= 10));
}
conforms(standalone, 'standalone');
conforms(ashshow, 'ashshow');

// ---- 4. Settings isolation ----
check('isolation: application_id differs', standalone.application_id !== ashshow.application_id, `${standalone.application_id} vs ${ashshow.application_id}`);
check('isolation: spirit_id differs', standalone.spirit_id !== ashshow.spirit_id);
check('isolation: default_provider differs', standalone.default_provider !== ashshow.default_provider, `${standalone.default_provider} vs ${ashshow.default_provider}`);
check('isolation: selected_model differs', standalone.selected_model !== ashshow.selected_model);
const behavioral = ['voice', 'wisdom_mode', 'reflection', 'compassion', 'curiosity', 'directness'];
const differing = behavioral.filter((k) => standalone.personality[k] !== ashshow.personality[k]);
check('isolation: >=3 behavioral fields differ', differing.length >= 3, `differing: ${differing.join(',')}`);
check('isolation: no cross-contamination of app ids', !JSON.stringify(standalone).includes('ashshow') && !JSON.stringify(ashshow).includes('standalone'));

// ---- 5. Native and APK bundle parity ----
const mirrorPairs = [
  ['provider/provider-registry.json', 'android/src/main/assets/provider-registry.json'],
  ['settings/standalone.spirit.settings.json', 'android/src/main/assets/standalone.spirit.settings.json'],
  ['settings/ashshow.spirit.settings.json', 'android/src/main/assets/ashshow.spirit.settings.json'],
  ['provider/provider-registry.json', 'ios/Sources/SpiritWorkplay/Resources/provider-registry.json'],
  ['settings/standalone.spirit.settings.json', 'ios/Sources/SpiritWorkplay/Resources/standalone.spirit.settings.json'],
  ['settings/ashshow.spirit.settings.json', 'ios/Sources/SpiritWorkplay/Resources/ashshow.spirit.settings.json'],
  ['index.html', 'android-app/app/src/main/assets/index.html'],
  ['provider/provider-registry.json', 'android-app/app/src/main/assets/provider-registry.json'],
  ['settings/standalone.spirit.settings.json', 'android-app/app/src/main/assets/standalone.spirit.settings.json'],
  ['settings/ashshow.spirit.settings.json', 'android-app/app/src/main/assets/ashshow.spirit.settings.json'],
];
for (const [canonical, bundled] of mirrorPairs) {
  const same = fs.readFileSync(path.join(ROOT, canonical)).equals(fs.readFileSync(path.join(ROOT, bundled)));
  check(`mirror: ${bundled} matches ${canonical}`, same);
}
const apkManifest = fs.readFileSync(path.join(ROOT, 'android-app/app/src/main/AndroidManifest.xml'), 'utf8');
check('android APK: no INTERNET permission', !/android\\.permission\\.INTERNET/.test(apkManifest));

// ---- 6. Task envelope: schema + seeded envelopes from index.html ----
const envelopeSchema = readJson('runflow/task-envelope.schema.json');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const m = html.match(/const initial=\[([\s\S]*?)\];/);
let seededOk = false;
let seededDetail = 'initial array not found in index.html';
if (m) {
  try {
    const seeded = eval(`[${m[1]}]`); // eslint-disable-line no-eval -- local seed data only
    const bad = seeded.filter((t) => !envelopeSchema.required.every((k) => k in t)
      || !envelopeSchema.properties.owner.enum.includes(t.owner)
      || !envelopeSchema.properties.risk.enum.includes(t.risk)
      || !envelopeSchema.properties.status.enum.includes(t.status));
    seededOk = seeded.length === 4 && bad.length === 0;
    seededDetail = `seeded=${seeded.length} invalid=${bad.length}`;
  } catch (e) { seededDetail = `parse error: ${e.message}`; }
}
check('envelope: 4 seeded envelopes in index.html validate', seededOk, seededDetail);

// ---- 6. Runtime self-test ----
const { SpiritRuntime } = require(path.join(ROOT, 'runtime/simulated-runtime.js'));
(async () => {
  const rt = new SpiritRuntime(standalone);
  const resolved = rt.resolveFromSettings();
  check('runtime: resolves default from standalone settings', resolved.provider === 'meta' && resolved.model === 'muse-spark-1.3', JSON.stringify(resolved));
  let threw = null;
  try { rt.selectModel('meta', 'no-such-model'); } catch (e) { threw = e.code; }
  check('runtime: unknown model throws unknown_model', threw === 'unknown_model', threw);
  try { rt.selectModel('no-provider', 'x'); } catch (e) { threw = e.code; }
  check('runtime: unknown provider throws unknown_provider', threw === 'unknown_provider', threw);

  // Streaming turn completes and tracks usage.
  const chunks = [];
  const gen = rt.runTurn({ provider: 'meta', model: 'muse-spark-1.3', input: 'hello spirit', signal: null });
  let done;
  while (!(done = await gen.next()).done) chunks.push(done.value);
  const usage = rt.getUsage();
  check('runtime: streaming turn completes', done.value && done.value.status === 'done' && chunks.length > 0, `chunks=${chunks.length}`);
  check('runtime: usage tracked', usage.turns === 1 && usage.input_tokens > 0 && usage.output_tokens > 0, JSON.stringify(usage));

  // Cancellation aborts.
  const rt2 = new SpiritRuntime(standalone);
  const ctrl = new AbortController();
  const gen2 = rt2.runTurn({ provider: 'meta', model: 'muse-spark-1.3', input: 'a longer prompt that streams many chunks for cancellation', signal: ctrl.signal });
  ctrl.abort();
  let cancelCode = null;
  try { await gen2.next(); } catch (e) { cancelCode = e.code; }
  check('runtime: cancellation aborts with cancelled receipt', cancelCode === 'cancelled', cancelCode);

  // ---- 7. Audit chain ----
  const log = readJson('runflow/audit-log.json');
  function hashEntry(e) {
    const c = { ...e };
    delete c.hash;
    return crypto.createHash('sha256').update(JSON.stringify(c, Object.keys(c).sort())).digest('hex');
  }
  let chainOk = log.entries.length >= 1 && log.entries[0].prev_hash === 'GENESIS';
  let chainDetail = '';
  for (let i = 0; i < log.entries.length; i++) {
    const e = log.entries[i];
    if (hashEntry(e) !== e.hash) { chainOk = false; chainDetail = `entry ${e.id} hash mismatch`; break; }
    if (i > 0 && e.prev_hash !== log.entries[i - 1].hash) { chainOk = false; chainDetail = `entry ${e.id} prev_hash mismatch`; break; }
  }
  check('audit: hash chain intact', chainOk, chainDetail || `entries=${log.entries.length}`);

  // ---- 8. Provider interface (spirit-provider/v1) ----
  const spirit = require(path.join(ROOT, 'src/index.js'));
  const iface = require(path.join(ROOT, 'provider/interface.js'));
  const example = require(path.join(ROOT, 'provider/example-provider.js'));
  const openaiDef = spirit.getProvider('openai');
  const metaDef = spirit.getProvider('meta');
  check('interface: id is spirit-provider/v1', spirit.providerInterface === 'spirit-provider/v1', spirit.providerInterface);
  check('interface: built-ins validate', iface.validateProvider(openaiDef).valid && iface.validateProvider(metaDef).valid);
  check('interface: built-ins implement resolveModel + complete', typeof openaiDef.resolveModel === 'function' && typeof openaiDef.complete === 'function' && typeof metaDef.resolveModel === 'function' && typeof metaDef.complete === 'function');
  check('interface: example provider validates', iface.validateProvider(example).valid, iface.validateProvider(example).errors.join('; '));
  const badId = { ...example, id: 'Bad ID!' };
  check('interface: bad id rejected', !iface.validateProvider(badId).valid);
  const badUrl = { ...example, baseUrl: 'http://example.invalid/v1' };
  check('interface: non-https baseUrl rejected', !iface.validateProvider(badUrl).valid);
  const badCap = { ...example, capabilities: ['text', 'telepathy'] };
  check('interface: unknown capability rejected', !iface.validateProvider(badCap).valid);
  const noComplete = { ...example };
  delete noComplete.complete;
  check('interface: missing complete rejected', !iface.validateProvider(noComplete).valid);
  let dupCode = null;
  try { spirit.registerProvider(spirit.builtinRegistry, example); spirit.registerProvider(spirit.registerProvider(spirit.builtinRegistry, example), example); } catch (e) { dupCode = e.code; }
  check('interface: duplicate registration throws duplicate_provider', dupCode === 'duplicate_provider', dupCode);
  const extended = spirit.registerProvider(spirit.builtinRegistry, example);
  check('interface: register returns new registry, built-ins untouched', extended.providers.length === 3 && spirit.builtinRegistry.providers.length === 2, `extended=${extended.providers.length} builtin=${spirit.builtinRegistry.providers.length}`);
  check('interface: listProviders still lists built-ins only', spirit.listProviders().map((p) => p.id).join(',') === 'openai,meta');
  let exModel = null;
  try { example.resolveModel('no-such-model'); } catch (e) { exModel = e.code; }
  check('interface: example rejects unknown model', exModel === 'unknown_model' && example.resolveModel('echo-1') === 'echo-1', exModel);

  // A registered third provider runs a turn through the runtime.
  const rtEx = new SpiritRuntime(standalone, extended);
  const exChunks = [];
  const exGen = rtEx.runTurn({ provider: 'example', model: 'echo-1', input: 'hello example', signal: null });
  let exDone;
  while (!(exDone = await exGen.next()).done) exChunks.push(exDone.value);
  const exUsage = rtEx.getUsage();
  check('interface: registered provider turn completes', exDone.value && exDone.value.status === 'done' && exChunks.length > 0 && exDone.value.text.includes('Echo: hello example'), exDone.value && exDone.value.text);
  check('interface: registered provider usage tracked', exUsage.turns === 1 && exUsage.input_tokens > 0 && exUsage.output_tokens > 0, JSON.stringify(exUsage));

  // ---- 9. Live calls (stubbed fetch: offline, no keys, no spend) ----
  const live = require(path.join(ROOT, 'provider/live-transport.js'));
  const { defineLiveProvider } = require(path.join(ROOT, 'provider/live.js'));
  const FAKE_OPENAI_KEY = 'test-key-openai';
  const FAKE_META_KEY = 'test-key-meta';
  const openaiDone = JSON.stringify({ output: [{ type: 'message', content: [{ type: 'output_text', text: 'live hello' }] }], usage: { input_tokens: 5, output_tokens: 3 } });
  const openaiSSE = 'data: {"type":"response.output_text.delta","delta":"live "}\n\ndata: {"type":"response.output_text.delta","delta":"hello"}\n\ndata: {"type":"response.completed","response":{"usage":{"input_tokens":5,"output_tokens":3}}}\n\n';
  const metaDone = JSON.stringify({ choices: [{ message: { content: 'meta live hello' }, finish_reason: 'stop' }], usage: { prompt_tokens: 6, completion_tokens: 4, total_tokens: 10 } });
  const metaSSE = 'data: {"choices":[{"delta":{"content":"meta "}}]}\n\ndata: {"choices":[{"delta":{"content":"live"}}]}\n\ndata: {"choices":[],"usage":{"prompt_tokens":6,"completion_tokens":4}}\n\ndata: [DONE]\n\n';
  function stubFetch(handler) {
    const seen = [];
    const fn = async (url, opts) => { seen.push({ url, opts }); return handler(url, opts); };
    fn.seen = seen;
    return fn;
  }
  async function collect(gen) {
    let out = '';
    let step;
    while (!(step = await gen.next()).done) out += step.value;
    return { out, ret: step.value };
  }

  const oaFetch = stubFetch(() => new Response(openaiDone, { status: 200, headers: { 'content-type': 'application/json' } }));
  const oa = await live.callOpenAIResponses({ baseUrl: 'https://api.openai.com/v1/responses', apiKey: FAKE_OPENAI_KEY, model: 'gpt-test', input: 'hi', fetchImpl: oaFetch });
  const oaReq = JSON.parse(oaFetch.seen[0].opts.body);
  check('live: openai complete returns text + provider usage', oa.text === 'live hello' && oa.usage.input_tokens === 5 && oa.usage.output_tokens === 3, JSON.stringify(oa));
  check('live: openai request shape (url, bearer, body)', oaFetch.seen[0].url === 'https://api.openai.com/v1/responses' && oaFetch.seen[0].opts.headers.authorization === `Bearer ${FAKE_OPENAI_KEY}` && oaReq.model === 'gpt-test' && oaReq.input === 'hi', oaFetch.seen[0].url);
  const oaStreamFetch = stubFetch(() => new Response(openaiSSE, { status: 200, headers: { 'content-type': 'text/event-stream' } }));
  const oaStreamed = await collect(live.streamOpenAIResponses({ baseUrl: 'https://api.openai.com/v1/responses', apiKey: FAKE_OPENAI_KEY, model: 'gpt-test', input: 'hi', fetchImpl: oaStreamFetch }));
  check('live: openai stream yields deltas + final text/usage', oaStreamed.out === 'live hello' && oaStreamed.ret.text === 'live hello' && oaStreamed.ret.usage.output_tokens === 3, oaStreamed.out);

  const metaFetch = stubFetch(() => new Response(metaDone, { status: 200, headers: { 'content-type': 'application/json' } }));
  const mt = await live.callMetaChat({ baseUrl: 'https://api.meta.ai/v1', apiKey: FAKE_META_KEY, model: 'muse-spark-1.3', input: 'hi', instructions: 'You are Test Spirit.', fetchImpl: metaFetch });
  const mtReq = JSON.parse(metaFetch.seen[0].opts.body);
  check('live: meta complete returns text + mapped usage', mt.text === 'meta live hello' && mt.usage.input_tokens === 6 && mt.usage.output_tokens === 4, JSON.stringify(mt));
  check('live: meta request shape (chat completions, developer msg)', metaFetch.seen[0].url === 'https://api.meta.ai/v1/chat/completions' && mtReq.messages[0].role === 'developer' && mtReq.messages[1].role === 'user' && mtReq.messages[1].content === 'hi', metaFetch.seen[0].url);
  const metaStreamFetch = stubFetch(() => new Response(metaSSE, { status: 200, headers: { 'content-type': 'text/event-stream' } }));
  const mtStreamed = await collect(live.streamMetaChat({ baseUrl: 'https://api.meta.ai/v1', apiKey: FAKE_META_KEY, model: 'muse-spark-1.3', input: 'hi', fetchImpl: metaStreamFetch }));
  check('live: meta stream yields deltas to [DONE]', mtStreamed.out === 'meta live' && mtStreamed.ret.text === 'meta live', mtStreamed.out);

  const authFetch = stubFetch(() => new Response('unauthorized', { status: 401 }));
  let authCode = null;
  try { await live.callMetaChat({ baseUrl: 'https://api.meta.ai/v1', apiKey: 'bad-key', model: 'muse-spark-1.3', input: 'hi', fetchImpl: authFetch }); } catch (e) { authCode = e.code; }
  check('live: 401 maps to provider_auth', authCode === 'provider_auth', authCode);
  const badFetch = stubFetch(() => new Response('bad model', { status: 400 }));
  let badCode = null; let badStatus = null; let badMessage = '';
  try { await live.callOpenAIResponses({ baseUrl: 'https://api.openai.com/v1/responses', apiKey: FAKE_OPENAI_KEY, model: 'nope', input: 'hi', fetchImpl: badFetch }); } catch (e) { badCode = e.code; badStatus = e.status; badMessage = e.message; }
  check('live: 400 maps to provider_error with status', badCode === 'provider_error' && badStatus === 400, `${badCode}/${badStatus}`);
  check('live: provider error body is not copied into error messages', !badMessage.includes('bad model'), badMessage);

  let noKey = null;
  try { defineLiveProvider(metaDef, { apiKey: '' }); } catch (e) { noKey = e.code; }
  check('live: missing key throws missing_credential', noKey === 'missing_credential', noKey);
  let noModel = null;
  try { defineLiveProvider(openaiDef, { apiKey: FAKE_OPENAI_KEY }); } catch (e) { noModel = e.code; }
  check('live: openai without concrete model throws missing_model', noModel === 'missing_model', noModel);
  let notSup = null;
  try { defineLiveProvider(example, { apiKey: 'x' }); } catch (e) { notSup = e.code; }
  check('live: example provider reports live_not_supported', notSup === 'live_not_supported', notSup);

  // Live runtime end-to-end (meta, stubbed fetch): provider-reported usage.
  const liveMetaFetch = stubFetch(() => new Response(metaSSE, { status: 200, headers: { 'content-type': 'text/event-stream' } }));
  const liveSettings = JSON.parse(JSON.stringify(standalone));
  liveSettings.permissions.provider_consent = true;
  const allowLive = () => true;
  const rtLive = spirit.createLiveRuntime('standalone', { provider: 'meta', apiKey: FAKE_META_KEY, settings: liveSettings, authorize: allowLive, fetchImpl: liveMetaFetch });
  const liveChunks = [];
  const liveGen = rtLive.runTurn({ provider: 'meta', model: 'muse-spark-1.3', input: 'hi', signal: null });
  let liveDone;
  while (!(liveDone = await liveGen.next()).done) liveChunks.push(liveDone.value);
  const liveUsage = rtLive.getUsage();
  check('live: runtime turn over the wire completes', liveDone.value && liveDone.value.status === 'done' && liveDone.value.text === 'meta live' && liveChunks.join('') === 'meta live', liveDone.value && liveDone.value.text);
  check('live: runtime uses provider-reported usage, not the estimate', liveUsage.turns === 1 && liveUsage.input_tokens === 6 && liveUsage.output_tokens === 4, JSON.stringify(liveUsage));
  const rtLiveOA = spirit.createLiveRuntime('standalone', { provider: 'openai', apiKey: FAKE_OPENAI_KEY, model: 'gpt-test', settings: liveSettings, authorize: allowLive, fetchImpl: stubFetch(() => new Response(openaiDone, { status: 200 })) });
  check('live: openai alias resolves to the concrete wire model', rtLiveOA.selectModel('openai', 'chatgpt-default') === 'gpt-test');
  let liveUnknown = null;
  try { rtLiveOA.selectModel('openai', 'something-else'); } catch (e) { liveUnknown = e.code; }
  check('live: openai rejects other models', liveUnknown === 'unknown_model', liveUnknown);

  console.log(`\n${passes} passed, ${failures} failed`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
