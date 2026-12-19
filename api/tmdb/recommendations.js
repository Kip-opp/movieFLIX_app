import { tmdbFetch, withCache } from '../_tmdb.js';

const MAX_SEEDS = 8;
const MAX_CANDIDATES_PER_TYPE = 40;
const MEDIA_TYPES = new Set(['movie', 'tv']);

function parseSavedTitles(value) {
  if (!Array.isArray(value) || value.length > MAX_SEEDS) return null;
  const seen = new Set();
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object' || !MEDIA_TYPES.has(item.media_type)) return [];
    const rawId = String(item.id ?? '');
    if (!/^[1-9]\d{0,9}$/.test(rawId)) return [];
    const id = Number(rawId);
    const key = `${item.media_type}:${id}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ id, media_type: item.media_type }];
  });
}

function isValidResult(item, mediaType) {
  const title = item?.title || item?.name;
  return Number.isInteger(item?.id) && item.id > 0
    && (item.media_type === undefined || item.media_type === mediaType)
    && item.media_type !== 'person'
    && typeof title === 'string'
    && Boolean(title.trim());
}

async function getTrending(mediaType) {
  const data = await tmdbFetch(`/trending/${mediaType}/week`, { language: 'en-US' });
  return (Array.isArray(data?.results) ? data.results : [])
    .filter((item) => isValidResult(item, mediaType))
    .slice(0, MAX_CANDIDATES_PER_TYPE)
    .map((item, index) => ({
      ...item,
      media_type: mediaType,
      recommendation_sources: [],
      fallback_rank: index + 1,
    }));
}

async function getRecommendations(mediaType, seeds, savedKeys) {
  const results = new Map();
  const responses = await Promise.allSettled(seeds.map(async (seed) => {
    const data = await tmdbFetch(`/${mediaType}/${seed.id}/recommendations`, {
      language: 'en-US',
      page: 1,
    });
    return { seed, results: Array.isArray(data?.results) ? data.results : [] };
  }));

  let successfulRequests = 0;
  for (const response of responses) {
    if (response.status !== 'fulfilled') continue;
    successfulRequests += 1;
    response.value.results.forEach((item, index) => {
      if (!isValidResult(item, mediaType)) return;
      const key = `${mediaType}:${item.id}`;
      if (savedKeys.has(key)) return;
      const candidate = results.get(key) || {
        ...item,
        media_type: mediaType,
        recommendation_sources: [],
      };
      if (!candidate.recommendation_sources.some((source) => source.seed_id === response.value.seed.id)) {
        candidate.recommendation_sources.push({
          seed_id: response.value.seed.id,
          seed_media_type: mediaType,
          rank: index + 1,
        });
      }
      results.set(key, candidate);
    });
  }

  if (successfulRequests === 0 && seeds.length > 0) {
    const error = new Error('TMDB recommendations unavailable');
    error.status = 502;
    throw error;
  }

  return [...results.values()].slice(0, MAX_CANDIDATES_PER_TYPE);
}

export default async function handler(req, res) {
  withCache(res, 'private, no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const saved = parseSavedTitles(req.body?.saved);
  if (!saved) return res.status(400).json({ error: 'Invalid saved title list' });
  const savedKeys = new Set(saved.map((item) => `${item.media_type}:${item.id}`));
  const mediaResults = await Promise.allSettled(['movie', 'tv'].map(async (mediaType) => {
    const seeds = saved.filter((item) => item.media_type === mediaType);
    if (seeds.length === 0) return { results: await getTrending(mediaType), fallback: true };
    return { results: await getRecommendations(mediaType, seeds, savedKeys), fallback: false };
  }));

  const failures = mediaResults.filter((result) => result.status === 'rejected');
  const results = {};
  const fallback = {};
  mediaResults.forEach((result, index) => {
    const mediaType = ['movie', 'tv'][index];
    if (result.status === 'fulfilled') {
      results[mediaType] = result.value.results;
      fallback[mediaType] = result.value.fallback;
    } else {
      results[mediaType] = [];
      fallback[mediaType] = false;
    }
  });

  if (failures.length === 2) {
    const upstreamError = failures[0].reason;
    return res.status(upstreamError.status || 502).json({ error: 'Recommendations unavailable' });
  }
  return res.status(200).json({ results, fallback });
}
