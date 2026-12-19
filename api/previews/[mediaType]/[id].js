import { tmdbFetch, withCache } from '../../_tmdb.js';

const TYPES = new Set(['movie', 'tv']);
const VIDEO_TYPES = new Set(['Trailer', 'Teaser', 'Clip', 'Featurette']);
const YOUTUBE_KEY = /^[A-Za-z0-9_-]{11}$/;
const KINOCHECK_BASE = 'https://api.kinocheck.com';
const KINOCHECK_TIMEOUT_MS = 5000;

function normalizeTmdbVideos(results) {
  if (!Array.isArray(results)) return [];
  return results
    .filter((item) => item?.site === 'YouTube'
      && VIDEO_TYPES.has(item.type)
      && typeof item.key === 'string'
      && YOUTUBE_KEY.test(item.key))
    .map((item) => ({
      provider: 'youtube',
      source: 'TMDB',
      key: item.key,
      type: item.type,
      title: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : `${item.type} preview`,
      language: typeof item.iso_639_1 === 'string' ? item.iso_639_1.toLowerCase() : null,
      official: item.official === true,
      size: Number.isFinite(item.size) ? item.size : 0,
      publishedAt: typeof item.published_at === 'string' ? item.published_at : null,
    }));
}

function normalizeKinoCheckVideos(payload, expectedId) {
  if (!payload || Number(payload.tmdb_id) !== expectedId) return [];
  const candidates = [
    ...(Array.isArray(payload.videos) ? payload.videos : []),
    ...(payload.trailer && typeof payload.trailer === 'object' ? [payload.trailer] : []),
  ];
  const seen = new Set();
  return candidates.flatMap((video) => {
    const key = video?.youtube_video_id;
    if (typeof key !== 'string' || !YOUTUBE_KEY.test(key)) return [];
    if (video.resource?.tmdb_id != null && Number(video.resource.tmdb_id) !== expectedId) return [];
    const categories = Array.isArray(video.categories) ? video.categories : [];
    return categories
      .filter((type) => VIDEO_TYPES.has(type))
      .flatMap((type) => {
        const identity = `${key}:${type}`;
        if (seen.has(identity)) return [];
        seen.add(identity);
        return [{
          provider: 'youtube',
          source: 'KinoCheck',
          key,
          type,
          title: typeof video.title === 'string' && video.title.trim() ? video.title.trim() : `${type} preview`,
          language: typeof video.language === 'string' ? video.language.toLowerCase() : null,
        }];
      });
  });
}

function hasTrailerOrTeaser(items) {
  return items.some((item) => item.type === 'Trailer' || item.type === 'Teaser');
}

async function getKinoCheck(mediaType, id) {
  const apiKey = process.env.KINOCHECK_API_KEY;
  if (!apiKey) return { configured: false, items: [] };

  const endpoint = mediaType === 'movie' ? 'movies' : 'shows';
  const url = new URL(`${KINOCHECK_BASE}/${endpoint}`);
  url.searchParams.set('tmdb_id', String(id));
  url.searchParams.set('language', 'en');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), KINOCHECK_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'X-Api-Key': apiKey,
        'X-Api-Host': 'api.kinocheck.com',
      },
      signal: controller.signal,
    });
    if (!response.ok) return { configured: true, failed: true, items: [] };
    const payload = await response.json();
    return { configured: true, items: normalizeKinoCheckVideos(payload, id) };
  } catch {
    return { configured: true, failed: true, items: [] };
  } finally {
    clearTimeout(timeout);
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  const { mediaType, id } = req.query;
  if (!TYPES.has(mediaType) || !/^\d{1,12}$/.test(String(id || '')) || Number(id) < 1) {
    return res.status(400).json({ error: 'invalid_preview_request' });
  }

  const numericId = Number(id);
  const preferredLanguage = /^[a-z]{2}$/i.test(String(req.query.language || ''))
    ? String(req.query.language).toLowerCase()
    : 'en';
  try {
    const includeVideoLanguage = [...new Set([preferredLanguage, 'en', 'null'])].join(',');
    const tmdbPayload = await tmdbFetch(`/${mediaType}/${numericId}/videos`, {
      language: 'en-US',
      include_video_language: includeVideoLanguage,
    });
    const tmdbItems = normalizeTmdbVideos(tmdbPayload?.results);
    let results = tmdbItems;
    let providerFailed = false;

    if (!hasTrailerOrTeaser(tmdbItems)) {
      const fallback = await getKinoCheck(mediaType, numericId);
      providerFailed = Boolean(fallback.failed);
      if (fallback.items.length) results = [...tmdbItems, ...fallback.items];
    }

    withCache(res, results.length ? 's-maxage=1800, stale-while-revalidate=3600' : 's-maxage=60, stale-while-revalidate=120');
    return res.status(200).json({
      results,
      ...(providerFailed && results.length === 0 ? { preview_error: 'provider_unavailable' } : {}),
    });
  } catch (error) {
    return res.status(error.status || 502).json({ error: 'preview_unavailable' });
  }
}

export { normalizeKinoCheckVideos, normalizeTmdbVideos };
