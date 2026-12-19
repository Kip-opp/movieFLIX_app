import test from 'node:test';
import assert from 'node:assert/strict';
import { validateIntent, validateUserQuery } from '../api/ai/searchValidation.js';

const validIntent = {
  query: 'space comedy',
  mediaType: 'movie',
  genres: ['Comedy', 'Science Fiction'],
  yearFrom: 2000,
  yearTo: 2020,
  language: 'en',
  minRuntime: 80,
  maxRuntime: 150,
};

test('user query is trimmed and bounded', () => {
  assert.equal(validateUserQuery('  space mystery  '), 'space mystery');
  assert.equal(validateUserQuery(''), null);
  assert.equal(validateUserQuery('x'.repeat(301)), null);
  assert.equal(validateUserQuery({ query: 'space' }), null);
});

test('valid model intent is normalized and unexpected fields are ignored', () => {
  const result = validateIntent({ ...validIntent, injectedPath: '/admin', ignored: true }, 2026);
  assert.deepEqual(result, validIntent);
  assert.equal('injectedPath' in result, false);
});

test('rejects unsupported media types, genres, years, runtimes, and language values', () => {
  assert.equal(validateIntent({ ...validIntent, mediaType: 'person' }, 2026), null);
  assert.equal(validateIntent({ ...validIntent, genres: ['Unknown genre'] }, 2026), null);
  assert.equal(validateIntent({ ...validIntent, yearFrom: 2100 }, 2026), null);
  assert.equal(validateIntent({ ...validIntent, yearFrom: 2020, yearTo: 2000 }, 2026), null);
  assert.equal(validateIntent({ ...validIntent, minRuntime: 0 }, 2026), null);
  assert.equal(validateIntent({ ...validIntent, minRuntime: 150, maxRuntime: 80 }, 2026), null);
  assert.equal(validateIntent({ ...validIntent, language: 'english' }, 2026), null);
});

test('accepts bounded filters without a free-text term', () => {
  const intent = validateIntent({
    ...validIntent,
    query: '',
    genres: [],
    yearFrom: 2010,
    yearTo: null,
    language: null,
    minRuntime: null,
    maxRuntime: null,
  }, 2026);
  assert.equal(intent.query, '');
  assert.equal(intent.yearFrom, 2010);
});

test('rejects empty intent and oversized model text', () => {
  assert.equal(validateIntent({ ...validIntent, query: '', genres: [], yearFrom: null, yearTo: null, language: null, minRuntime: null, maxRuntime: null }), null);
  assert.equal(validateIntent({ ...validIntent, query: 'x'.repeat(121) }), null);
});
