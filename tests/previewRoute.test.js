import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

process.env.TMDB_API_TOKEN = 'test-tmdb-token';
const { default: handler } = await import('../api/previews/[mediaType]/[id].js');

const originalFetch = globalThis.fetch;
const originalKinoKey = process.env.KINOCHECK_API_KEY;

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

function request(mediaType = 'movie', id = '42', method = 'GET', language) {
  return { method, query: { mediaType, id, ...(language ? { language } : {}) } };
}

beforeEach(() => {
  delete process.env.KINOCHECK_API_KEY;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalKinoKey === undefined) delete process.env.KINOCHECK_API_KEY;
  else process.env.KINOCHECK_API_KEY = originalKinoKey;
});

test('rejects unsupported media types and malformed IDs before upstream calls', async () => {
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('unexpected fetch'); };
  const res = createResponse();
  await handler(request('person', '42'), res);
  assert.equal(res.statusCode, 400);
  assert.equal(called, false);
});

test('queries the movie TMDB videos endpoint and falls back to a matching KinoCheck trailer', async () => {
  process.env.KINOCHECK_API_KEY = 'test-kino-token';
  const urls = [];
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    urls.push(url);
    if (url.hostname === 'api.themoviedb.org') return mockResponse({ results: [] });
    return mockResponse({
      tmdb_id: 42,
      trailer: {
        youtube_video_id: 'AbCdEfGhI_1',
        title: 'Example official trailer',
        language: 'en',
        categories: ['Trailer'],
        url: 'https://kinocheck.de/trailer/example',
      },
      videos: [],
    });
  };

  const res = createResponse();
  await handler(request('movie', '42'), res);
  assert.equal(res.statusCode, 200);
  assert.equal(urls[0].pathname, '/3/movie/42/videos');
  assert.equal(urls[1].pathname, '/movies');
  assert.equal(urls[1].searchParams.get('tmdb_id'), '42');
  assert.equal(urls[1].searchParams.get('language'), 'en');
  assert.deepEqual(res.body.results[0], {
    provider: 'youtube', source: 'KinoCheck', key: 'AbCdEfGhI_1', type: 'Trailer',
    title: 'Example official trailer', language: 'en',
  });
  assert.equal(JSON.stringify(res.body).includes('test-kino-token'), false);
});

test('uses the TV TMDB and KinoCheck show endpoints', async () => {
  process.env.KINOCHECK_API_KEY = 'test-kino-token';
  const urls = [];
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    urls.push(url);
    return url.hostname === 'api.themoviedb.org'
      ? mockResponse({ results: [] })
      : mockResponse({ tmdb_id: 42, trailer: null, videos: [] });
  };
  const res = createResponse();
  await handler(request('tv', '42'), res);
  assert.equal(urls[0].pathname, '/3/tv/42/videos');
  assert.equal(urls[1].pathname, '/shows');
});

test('does not query KinoCheck when TMDB already has a trailer', async () => {
  process.env.KINOCHECK_API_KEY = 'test-kino-token';
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return mockResponse({ results: [{
      site: 'YouTube', type: 'Trailer', key: 'AbCdEfGhI_1', name: 'TMDB trailer', iso_639_1: 'en',
      official: true, size: 1080, published_at: '2024-01-02T00:00:00.000Z',
    }] });
  };
  const res = createResponse();
  await handler(request('movie', '42', 'GET', 'fr'), res);
  assert.equal(calls, 1);
  assert.equal(res.body.results[0].source, 'TMDB');
  assert.equal(res.body.results[0].official, true);
  assert.equal(res.body.results[0].size, 1080);
  assert.equal(res.body.results[0].publishedAt, '2024-01-02T00:00:00.000Z');
});

test('requests preferred, English, and language-neutral TMDB videos', async () => {
  let requestedUrl;
  globalThis.fetch = async (input) => {
    requestedUrl = new URL(input);
    return mockResponse({ results: [] });
  };
  const res = createResponse();
  await handler(request('tv', '42', 'GET', 'fr'), res);
  assert.equal(requestedUrl.pathname, '/3/tv/42/videos');
  assert.equal(requestedUrl.searchParams.get('include_video_language'), 'fr,en,null');
});

test('skips KinoCheck without its optional key and filters unusable TMDB video keys', async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return mockResponse({ results: [{
      site: 'YouTube', type: 'Trailer', key: 'unsafe-key', name: 'Bad record',
    }] });
  };
  const res = createResponse();
  await handler(request(), res);
  assert.equal(calls, 1);
  assert.deepEqual(res.body.results, []);
  assert.match(res.headers['Cache-Control'], /s-maxage=60/);
});

test('turns a KinoCheck outage into a usable no-preview error state', async () => {
  process.env.KINOCHECK_API_KEY = 'test-kino-token';
  let calls = 0;
  globalThis.fetch = async (input) => {
    calls += 1;
    const url = new URL(input);
    if (url.hostname === 'api.themoviedb.org') return mockResponse({ results: [] });
    return mockResponse({ error: 'provider unavailable' }, 503);
  };
  const res = createResponse();
  await handler(request(), res);
  assert.equal(calls, 2);
  assert.deepEqual(res.body, { results: [], preview_error: 'provider_unavailable' });
});
