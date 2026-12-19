import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';

process.env.TMDB_API_TOKEN = 'test-tmdb-token';
const { default: movieHandler } = await import('../api/tmdb/movie/[id].js');
const { default: tvHandler } = await import('../api/tmdb/tv/[id].js');
const { default: trendingHandler } = await import('../api/tmdb/trending.js');
const originalFetch = globalThis.fetch;

function response() {
  return { statusCode: 200, headers: {}, body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; } };
}

afterEach(() => { globalThis.fetch = originalFetch; });

test('movie and TV detail handlers call their matching endpoints for the same numeric ID', async () => {
  const paths = [];
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    paths.push(url.pathname);
    const isTv = url.pathname.startsWith('/3/tv/');
    return { ok: true, async json() { return { id: 42, ...(isTv ? { name: 'Series' } : { title: 'Film' }) }; } };
  };
  const movie = response();
  const tv = response();
  await movieHandler({ method: 'GET', query: { id: '42' } }, movie);
  await tvHandler({ method: 'GET', query: { id: '42' } }, tv);
  assert.deepEqual(paths, ['/3/movie/42', '/3/tv/42']);
  assert.equal(movie.body.media_type, 'movie');
  assert.equal(tv.body.media_type, 'tv');
});

test('detail routes reject invalid IDs without calling TMDB', async () => {
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('unexpected request'); };
  for (const handler of [movieHandler, tvHandler]) {
    const res = response();
    await handler({ method: 'GET', query: { id: '0' } }, res);
    assert.equal(res.statusCode, 400);
  }
  assert.equal(called, false);
});

test('detail routes preserve not-found and rate-limit statuses with clear errors', async () => {
  for (const [status, message] of [[404, 'Movie not found'], [429, 'TMDB rate limit reached']]) {
    globalThis.fetch = async () => ({ ok: false, status, async text() { return 'upstream detail'; } });
    const res = response();
    await movieHandler({ method: 'GET', query: { id: '550' } }, res);
    assert.equal(res.statusCode, status);
    assert.equal(res.body.error, message);
  }
});

test('mixed trending excludes people and invalid title records while preserving TMDB types', async () => {
  globalThis.fetch = async () => ({ ok: true, async json() { return { results: [
    { id: 3, title: 'Film', media_type: 'movie' },
    { id: 3, name: 'Series', media_type: 'tv' },
    { id: 4, name: 'Person', media_type: 'person' },
    { id: 'bad', title: 'Invalid', media_type: 'movie' },
  ] }; } });
  const res = response();
  await trendingHandler({ method: 'GET' }, res);
  assert.deepEqual(res.body.results.map((item) => item.media_type), ['movie', 'tv']);
});
