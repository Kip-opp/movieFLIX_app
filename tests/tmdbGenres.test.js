import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';

process.env.TMDB_API_TOKEN = 'test-tmdb-token';
const { GENRE_IDS, GENRE_NAMES } = await import('../api/tmdb/genreIds.js');
const { default: discoverHandler, GENRES } = await import('../api/tmdb/discover.js');
const { default: genresHandler } = await import('../api/tmdb/genres/[mediaType].js');

const originalFetch = globalThis.fetch;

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

afterEach(() => { globalThis.fetch = originalFetch; });

test('supported movie and TV genres use official TMDB genre IDs', () => {
  assert.deepEqual({
    action: GENRE_IDS.movie.Action,
    comedy: GENRE_IDS.movie.Comedy,
    horror: GENRE_IDS.movie.Horror,
    romance: GENRE_IDS.movie.Romance,
    documentary: GENRE_IDS.movie.Documentary,
    tvActionAdventure: GENRE_IDS.tv['Action & Adventure'],
    tvKids: GENRE_IDS.tv.Kids,
    tvNews: GENRE_IDS.tv.News,
    tvSciFiFantasy: GENRE_IDS.tv['Sci-Fi & Fantasy'],
    tvWarPolitics: GENRE_IDS.tv['War & Politics'],
  }, {
    action: 28,
    comedy: 35,
    horror: 27,
    romance: 10749,
    documentary: 99,
    tvActionAdventure: 10759,
    tvKids: 10762,
    tvNews: 10763,
    tvSciFiFantasy: 10765,
    tvWarPolitics: 10768,
  });
  assert.ok(GENRE_NAMES.includes('TV Movie'));
  assert.ok(GENRE_NAMES.includes('Soap'));
});

test('curated movie collections build discover requests from the shared genre map', async () => {
  const requests = [];
  globalThis.fetch = async (input) => {
    requests.push(new URL(input));
    return { ok: true, async json() { return { results: [] }; } };
  };

  const expected = {
    action: GENRE_IDS.movie.Action,
    comedy: GENRE_IDS.movie.Comedy,
    horror: GENRE_IDS.movie.Horror,
    romance: GENRE_IDS.movie.Romance,
    documentary: GENRE_IDS.movie.Documentary,
  };
  for (const [collection, genreId] of Object.entries(expected)) {
    assert.equal(GENRES[collection].path, '/discover/movie');
    assert.equal(GENRES[collection].params.with_genres, String(genreId));
    const res = createResponse();
    await discoverHandler({ method: 'GET', query: { collection } }, res);
    assert.equal(res.statusCode, 200);
  }

  assert.deepEqual(requests.map((url) => Number(url.searchParams.get('with_genres'))), Object.values(expected));
});

test('serves movie and TV genres from their type-specific TMDB genre endpoints', async () => {
  const requests = [];
  globalThis.fetch = async (input) => {
    requests.push(new URL(input));
    return { ok: true, async json() { return { genres: [{ id: 18, name: 'Drama' }] }; } };
  };

  for (const mediaType of ['movie', 'tv']) {
    const res = createResponse();
    await genresHandler({ method: 'GET', query: { mediaType } }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.results, [{ id: 18, name: 'Drama' }]);
  }
  assert.deepEqual(requests.map((url) => url.pathname), ['/3/genre/movie/list', '/3/genre/tv/list']);
});

test('genre discovery validates type and genre ID, then annotates TMDB results', async () => {
  const requests = [];
  globalThis.fetch = async (input) => {
    requests.push(new URL(input));
    return { ok: true, async json() { return { results: [{ id: 7, name: 'Series' }] }; } };
  };
  const res = createResponse();
  await discoverHandler({ method: 'GET', query: { mediaType: 'tv', genreId: '10759' } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.results[0].media_type, 'tv');
  assert.equal(requests[0].pathname, '/3/discover/tv');
  assert.equal(requests[0].searchParams.get('with_genres'), '10759');

  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error('unexpected request'); };
  const invalid = createResponse();
  await discoverHandler({ method: 'GET', query: { mediaType: 'tv', genreId: '28' } }, invalid);
  assert.equal(invalid.statusCode, 400);
  assert.equal(called, false);
});

test('popular, network, trending, and movie collections use fixed TMDB endpoints', async () => {
  const requests = [];
  globalThis.fetch = async (input) => {
    requests.push(new URL(input));
    return { ok: true, async json() { return { results: [{ id: 8, title: 'Movie' }] }; } };
  };
  for (const collection of ['top_rated', 'netflix_originals', 'tv_trending', 'action', 'comedy', 'horror', 'romance', 'documentary']) {
    const res = createResponse();
    await discoverHandler({ method: 'GET', query: { collection } }, res);
    assert.equal(res.statusCode, 200, collection);
    assert.ok(['movie', 'tv'].includes(res.body.results[0].media_type), collection);
  }
  assert.deepEqual(requests.map((url) => url.pathname), [
    '/3/movie/top_rated', '/3/discover/tv', '/3/trending/tv/week',
    '/3/discover/movie', '/3/discover/movie', '/3/discover/movie',
    '/3/discover/movie', '/3/discover/movie',
  ]);
});
