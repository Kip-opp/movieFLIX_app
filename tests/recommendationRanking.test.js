import test from 'node:test';
import assert from 'node:assert/strict';
import { rankRecommendations } from '../src/utils/recommendations.js';
import { parseRecommendationFeedback } from '../src/utils/recommendationFeedback.js';

const savedFilm = {
  id: 10,
  media_type: 'movie',
  title: 'Saved Film',
  genres: [{ id: 28, name: 'Action' }, { id: 878, name: 'Science Fiction' }],
};

test('ranks TMDB recommendation order and genre matches with a grounded explanation', () => {
  const results = rankRecommendations({
    saved: [savedFilm],
    candidates: [
      {
        id: 21,
        media_type: 'movie',
        title: 'Genre match',
        genre_ids: [28],
        recommendation_sources: [{ seed_id: 10, seed_media_type: 'movie', rank: 1 }],
      },
      {
        id: 22,
        media_type: 'movie',
        title: 'Other rank one result',
        genre_ids: [35],
        recommendation_sources: [{ seed_id: 10, seed_media_type: 'movie', rank: 1 }],
      },
    ],
  });

  assert.equal(results[0].id, 21);
  assert.equal(results[0].recommendation_why, 'Shares Action with Saved Film, which you saved.');
  assert.match(results[1].recommendation_why, /TMDB recommends this based on Saved Film/);
});

test('more-like-this genre feedback predictably boosts related candidates', () => {
  const candidates = [
    { id: 31, media_type: 'movie', title: 'Related', genre_ids: [35], fallback_rank: 2 },
    { id: 32, media_type: 'movie', title: 'Unrelated', genre_ids: [27], fallback_rank: 1 },
  ];
  const results = rankRecommendations({
    candidates,
    fallback: true,
    feedback: { 'movie:99': { preference: 'more', genreIds: [35] } },
  });

  assert.equal(results[0].id, 31);
  assert.match(results[0].recommendation_why, /marked “More like this\.”/);
});

test('not-for-me feedback hides that title and down-ranks genre overlaps', () => {
  const results = rankRecommendations({
    candidates: [
      { id: 40, media_type: 'movie', title: 'Disliked', genre_ids: [28], fallback_rank: 1 },
      { id: 41, media_type: 'movie', title: 'Similar', genre_ids: [28], fallback_rank: 2 },
      { id: 42, media_type: 'movie', title: 'Other', genre_ids: [35], fallback_rank: 3 },
    ],
    fallback: true,
    feedback: { 'movie:40': { preference: 'not', genreIds: [28] } },
  });

  assert.deepEqual(results.map((item) => item.id), [42, 41]);
  assert.match(results[1].recommendation_why, /Ranks lower because/);
});

test('filters malformed entries, duplicate keys, and already-saved entries by type plus ID', () => {
  const results = rankRecommendations({
    saved: [savedFilm],
    candidates: [
      { id: 10, media_type: 'movie', title: 'Already saved', fallback_rank: 1 },
      { id: 10, media_type: 'tv', name: 'Same numeric ID series', fallback_rank: 2 },
      { id: 10, media_type: 'tv', name: 'Duplicate series entry', fallback_rank: 3 },
      { id: 11, media_type: 'person', name: 'Person result', fallback_rank: 1 },
      { id: 'bad', media_type: 'movie', title: 'Malformed ID', fallback_rank: 1 },
    ],
    fallback: true,
  });

  assert.deepEqual(results.map((item) => `${item.media_type}:${item.id}`), ['tv:10']);
});

test('popular fallback uses TMDB order and remains useful without saved titles', () => {
  const results = rankRecommendations({
    candidates: [
      { id: 52, media_type: 'tv', name: 'Second trending', genre_ids: [18], fallback_rank: 2 },
      { id: 51, media_type: 'tv', name: 'First trending', genre_ids: [35], fallback_rank: 1 },
    ],
    fallback: true,
  });

  assert.deepEqual(results.map((item) => item.id), [51, 52]);
  assert.equal(results[0].recommendation_why, 'Trending on TMDB this week.');
});

test('corrupt local feedback is discarded and valid local preferences are bounded', () => {
  assert.deepEqual(parseRecommendationFeedback('{broken'), {});
  assert.deepEqual(parseRecommendationFeedback('[1,2]'), {});
  assert.deepEqual(parseRecommendationFeedback(JSON.stringify({
    'movie:7': { preference: 'more', genreIds: [28, '35', -1, 'invalid'] },
    'person:8': { preference: 'not', genreIds: [80] },
    'tv:9': { preference: 'unknown', genreIds: [18] },
  })), {
    'movie:7': { preference: 'more', genreIds: [28, 35] },
  });
});
