import test from 'node:test';
import assert from 'node:assert/strict';
import { readTmdbCollectionCache, writeTmdbCollectionCache } from '../src/utils/tmdbCollectionCache.js';

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); },
  };
}

test('collection cache stores and restores only valid type-aware TMDB titles', () => {
  const storage = memoryStorage();
  const url = '/api/tmdb/discover?collection=tv_trending';
  const items = [
    { id: 9, name: 'Series', media_type: 'tv' },
    { id: 10, title: 'Film', media_type: 'movie' },
    { id: 11, name: 'Person', media_type: 'person' },
    { id: 'bad', name: 'Malformed', media_type: 'tv' },
  ];
  writeTmdbCollectionCache(url, items, storage);
  assert.deepEqual(readTmdbCollectionCache(url, storage), items.slice(0, 2));
});

test('corrupt cache and non-catalogue URLs safely return no saved titles', () => {
  const url = '/api/tmdb/discover?collection=action';
  const storage = memoryStorage({ [`movieflix.tmdbCollection.v1:${url}`]: '{broken' });
  assert.deepEqual(readTmdbCollectionCache(url, storage), []);
  assert.deepEqual(readTmdbCollectionCache('/api/tmdb/search?q=secret', storage), []);
});
