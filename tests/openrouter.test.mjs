// Network-layer tests with a stubbed fetch: streaming, error mapping, fallbacks, images, responses API.
import assert from 'node:assert/strict';
import { chatStream, chat, responses, generateImage, runChain, ORError, errorText, buildChatBody } from '../src/lib/openrouter.js';

let pass = 0;
const test = async (name, fn) => {
  try {
    await fn();
    pass += 1;
    console.log(`ok   ${name}`);
  } catch (e) {
    console.error(`FAIL ${name}`);
    console.error(e);
    process.exitCode = 1;
  } finally {
    globalThis.fetch = undefined;
  }
};

const sse = (chunks) =>
  chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`).join('') + 'data: [DONE]\n\n';

const jsonResponse = (obj, status = 200, headers = {}) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', ...headers } });

const sseResponse = (body) =>
  new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } });

await test('chatStream: assembles deltas and reports the served model', async () => {
  let seen = '';
  globalThis.fetch = async () =>
    sseResponse(
      sse([
        { model: 'x/y', provider: 'P', choices: [{ delta: { content: '{"ti' } }] },
        { choices: [{ delta: { content: 'tle":"A"}' }, finish_reason: 'stop' }] },
      ])
    );
  const out = await chatStream({
    key: 'k',
    model: 'x/y',
    messages: [{ role: 'user', content: 'hi' }],
    onDelta: (piece, full) => {
      seen = full;
    },
  });
  assert.equal(out.text, '{"title":"A"}');
  assert.equal(seen, '{"title":"A"}');
  assert.equal(out.model, 'x/y');
});

await test('chatStream: 401 raises an ORError with status', async () => {
  globalThis.fetch = async () => jsonResponse({ error: { code: 401, message: 'No auth credentials found' } }, 401);
  await assert.rejects(
    () => chatStream({ key: 'bad', model: 'x', messages: [] }),
    (e) => e instanceof ORError && e.status === 401 && /No auth/.test(e.message)
  );
});

await test('chatStream: 429 carries retry-after seconds', async () => {
  globalThis.fetch = async () => jsonResponse({ error: { code: 429, message: 'Rate limit exceeded' } }, 429, { 'retry-after': '7' });
  await assert.rejects(
    () => chatStream({ key: 'k', model: 'x', messages: [] }),
    (e) => e.status === 429 && e.retryAfter === 7 && e.retryable === true
  );
});

await test('runChain: falls through a rate-limited model to the next', async () => {
  let calls = 0;
  globalThis.fetch = async (url, opts) => {
    calls += 1;
    const body = JSON.parse(opts.body);
    if (body.model === 'free/limited') return jsonResponse({ error: { code: 429, message: 'busy' } }, 429);
    return jsonResponse({ choices: [{ message: { content: 'done' }, finish_reason: 'stop' }], model: body.model });
  };
  const out = await runChain(['free/limited', 'other/model'], (model) => chat({ key: 'k', model, messages: [] }));
  assert.equal(out.text, 'done');
  assert.equal(out.model, 'other/model');
  assert.equal(calls, 2);
});

await test('runChain: a 401 stops the chain (not retryable)', async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return jsonResponse({ error: { code: 401, message: 'bad key' } }, 401);
  };
  await assert.rejects(() => runChain(['a', 'b'], (model) => chat({ key: 'k', model, messages: [] })));
  assert.equal(calls, 1);
});

await test('chat: json mode adds response_format only when supported', () => {
  const withJson = buildChatBody({ model: 'm', messages: [], jsonMode: true, stream: false });
  assert.deepEqual(withJson.response_format, { type: 'json_object' });
  const without = buildChatBody({ model: 'm', messages: [], jsonMode: false, stream: false });
  assert.equal(without.response_format, undefined);
});

await test('chat: reads array content and usage', async () => {
  globalThis.fetch = async () =>
    jsonResponse({
      model: 'm',
      choices: [{ message: { content: [{ type: 'text', text: 'hello ' }, { type: 'text', text: 'world' }] } }],
      usage: { prompt_tokens: 10, completion_tokens: 2 },
    });
  const out = await chat({ key: 'k', model: 'm', messages: [] });
  assert.equal(out.text, 'hello world');
  assert.equal(out.usage.completion_tokens, 2);
});

await test('responses: extracts output_text from the message array', async () => {
  globalThis.fetch = async () =>
    jsonResponse({
      model: 'g',
      output: [
        { type: 'reasoning', content: [] },
        { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'video looks calm' }] },
      ],
    });
  const out = await responses({ key: 'k', model: 'g', input: [{ role: 'user', content: [{ type: 'input_text', text: 'x' }] }] });
  assert.equal(out.text, 'video looks calm');
});

await test('generateImage: b64 payload becomes a data URL', async () => {
  globalThis.fetch = async () =>
    jsonResponse({ data: [{ b64_json: 'AAAABBBB', media_type: 'image/jpeg' }] });
  const out = await generateImage({ key: 'k', model: 'img', prompt: 'p', aspectRatio: '9:16' });
  assert.equal(out.dataUrl, 'data:image/jpeg;base64,AAAABBBB');
});

await test('generateImage: url payload passes through', async () => {
  globalThis.fetch = async () => jsonResponse({ data: [{ url: 'https://cdn/x.png' }] });
  const out = await generateImage({ key: 'k', model: 'img', prompt: 'p' });
  assert.equal(out.url, 'https://cdn/x.png');
});

await test('errorText: 429 explains the free tier caps', () => {
  const msg = errorText(new ORError('x', { status: 429 }), 'en');
  assert.match(msg, /20 requests\/minute/);
  assert.match(msg, /50\/day/);
});

console.log(`\n${pass} tests passed`);
