import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';

process.env.TMDB_API_TOKEN = 'test-tmdb-token';
const { tmdbFetch } = await import('../api/_tmdb.js');
const originalFetch = globalThis.fetch;

afterEach(() => { globalThis.fetch = originalFetch; });

test('retries once after a transient TMDB network failure', async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    if (calls === 1) {
      const error = new TypeError('fetch failed');
      error.cause = { code: 'ECONNRESET' };
      throw error;
    }
    return { ok: true, async json() { return { results: [{ id: 1 }] }; } };
  };

  const result = await tmdbFetch('/trending/all/week');
  assert.equal(calls, 2);
  assert.deepEqual(result.results, [{ id: 1 }]);
});

test('does not retry client errors from TMDB', async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return { ok: false, status: 401, async text() { return 'unauthorized'; } };
  };

  await assert.rejects(tmdbFetch('/trending/all/week'), (error) => error.status === 401);
  assert.equal(calls, 1);
});
