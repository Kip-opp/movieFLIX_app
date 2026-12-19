import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

process.env.TMDB_API_TOKEN = 'test-tmdb-token';
const { default: aiHandler } = await import('../api/ai/search.js');
const { default: titleHandler } = await import('../api/tmdb/search.js');

const originalFetch = globalThis.fetch;
const originalOpenAiKey = process.env.OPENAI_API_KEY;

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(name, value) { this.headers[name] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

function mockResponse(body, status = 200) {
  return { ok: status >= 200 && status < 300, status, async json() { return body; } };
}

const validIntent = {
  query: 'space mystery', mediaType: 'movie', genres: [], yearFrom: null, yearTo: null,
  language: null, minRuntime: null, maxRuntime: null,
};

function aiRequest() {
  return { method: 'POST', headers: {}, body: { query: 'a space mystery film' } };
}

beforeEach(() => { process.env.OPENAI_API_KEY = 'test-openai-token'; });

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalOpenAiKey === undefined) delete process.env.OPENAI_API_KEY;
  else process.env.OPENAI_API_KEY = originalOpenAiKey;
});

test('AI search maps validated intent to TMDB results only', async () => {
  const requested = [];
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    requested.push(url);
    if (url.hostname === 'api.openai.com') {
      return mockResponse({
        status: 'completed', output_text: JSON.stringify(validIntent),
      });
    }
    return mockResponse({ results: [{ id: 10, title: 'TMDB result', media_type: 'movie' }] });
  };

  const res = createResponse();
  await aiHandler(aiRequest(), res);
  assert.equal(res.statusCode, 200);
  assert.equal(requested[0].hostname, 'api.openai.com');
  assert.equal(requested[1].pathname, '/3/search/movie');
  assert.deepEqual(res.body.results, [{ id: 10, title: 'TMDB result', media_type: 'movie' }]);
});

test('AI genre discovery keeps only genres supported by each media type', async () => {
  const requests = [];
  const intent = { ...validIntent, query: 'family comedy', mediaType: 'both', genres: ['Kids', 'Comedy'] };
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    requests.push(url);
    if (url.hostname === 'api.openai.com') {
      return mockResponse({ status: 'completed', output_text: JSON.stringify(intent) });
    }
    if (url.pathname === '/3/search/keyword') return mockResponse({ results: [] });
    return mockResponse({ results: [] });
  };

  const res = createResponse();
  await aiHandler(aiRequest(), res);
  const movieRequest = requests.find((url) => url.pathname === '/3/discover/movie');
  const tvRequest = requests.find((url) => url.pathname === '/3/discover/tv');
  assert.equal(res.statusCode, 200);
  assert.equal(movieRequest.searchParams.get('with_genres'), '35');
  assert.equal(tvRequest.searchParams.get('with_genres'), '10762,35');
});

test('missing OpenAI configuration returns a safe error without calling providers', async () => {
  delete process.env.OPENAI_API_KEY;
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('unexpected fetch'); };
  const res = createResponse();
  await aiHandler(aiRequest(), res);
  assert.equal(res.statusCode, 503);
  assert.deepEqual(res.body, { error: 'ai_not_configured' });
  assert.equal(called, false);
});

test('malformed model output fails safely without querying TMDB', async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return mockResponse({ status: 'completed', output_text: '{not json' });
  };
  const res = createResponse();
  await aiHandler(aiRequest(), res);
  assert.equal(res.statusCode, 502);
  assert.deepEqual(res.body, { error: 'invalid_interpretation' });
  assert.equal(calls, 1);
});

test('OpenAI timeouts return a bounded provider error', async () => {
  globalThis.fetch = async () => {
    const error = new Error('aborted');
    error.name = 'AbortError';
    throw error;
  };
  const res = createResponse();
  await aiHandler(aiRequest(), res);
  assert.equal(res.statusCode, 504);
  assert.deepEqual(res.body, { error: 'ai_timeout' });
});

test('provider errors are contained and zero TMDB matches remain a successful empty result', async (t) => {
  await t.test('OpenAI failure', async () => {
    globalThis.fetch = async () => mockResponse({}, 500);
    const res = createResponse();
    await aiHandler(aiRequest(), res);
    assert.equal(res.statusCode, 502);
    assert.deepEqual(res.body, { error: 'ai_unavailable' });
  });

  await t.test('zero TMDB matches', async () => {
    globalThis.fetch = async (input) => new URL(input).hostname === 'api.openai.com'
      ? mockResponse({ status: 'completed', output_text: JSON.stringify(validIntent) })
      : mockResponse({ results: [] });
    const res = createResponse();
    await aiHandler(aiRequest(), res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { results: [], total_results: 0 });
  });
});

test('ordinary TMDB title search works without an OpenAI key', async () => {
  delete process.env.OPENAI_API_KEY;
  let called = false;
  globalThis.fetch = async (input) => {
    called = true;
    assert.equal(new URL(input).pathname, '/3/search/multi');
    return mockResponse({ results: [{ id: 20, name: 'Literal result', media_type: 'tv' }] });
  };
  const res = createResponse();
  await titleHandler({ method: 'GET', query: { q: 'literal title' } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(called, true);
  assert.deepEqual(res.body.results[0], { id: 20, name: 'Literal result', media_type: 'tv' });
});
