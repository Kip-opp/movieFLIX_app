import { tmdbFetch, withCache } from '../_tmdb.js';
import { GENRE_IDS } from './genreIds.js';

function validTitle(item) {
  return Number.isInteger(item?.id) && item.id > 0
    && (typeof item.title === 'string' || typeof item.name === 'string');
}

export const GENRES = {
  top_rated: { path: '/movie/top_rated', params: { language: 'en-US' } },
  netflix_originals: { path: '/discover/tv', params: { with_networks: '213' } },
  tv_trending: { path: '/trending/tv/week', params: { language: 'en-US' } },
  action: { path: '/discover/movie', params: { with_genres: String(GENRE_IDS.movie.Action) } },
  comedy: { path: '/discover/movie', params: { with_genres: String(GENRE_IDS.movie.Comedy) } },
  horror: { path: '/discover/movie', params: { with_genres: String(GENRE_IDS.movie.Horror) } },
  romance: { path: '/discover/movie', params: { with_genres: String(GENRE_IDS.movie.Romance) } },
  documentary: { path: '/discover/movie', params: { with_genres: String(GENRE_IDS.movie.Documentary) } },
};

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const collection = String(req.query.collection || '').toLowerCase();
  const mediaType = req.query.mediaType;
  const genreId = String(req.query.genreId || '');
  if (mediaType !== undefined || genreId) {
    const allowedIds = ['movie', 'tv'].includes(mediaType)
      ? new Set(Object.values(GENRE_IDS[mediaType]).map(String))
      : null;
    if (!allowedIds || !/^\d{1,6}$/.test(genreId) || !allowedIds.has(genreId)) {
      return res.status(400).json({ error: 'Invalid media type or genre' });
    }
    try {
      const data = await tmdbFetch(`/discover/${mediaType}`, {
        language: 'en-US',
        sort_by: 'popularity.desc',
        with_genres: genreId,
      });
      data.results = Array.isArray(data.results)
        ? data.results.filter(validTitle).map((item) => ({ ...item, media_type: mediaType }))
        : [];
      withCache(res, 's-maxage=600, stale-while-revalidate=1200');
      return res.status(200).json(data);
    } catch (err) {
      return res.status(err.status || 502).json({ error: err.message || 'Upstream error' });
    }
  }

  const target = GENRES[collection];
  if (!target) {
    return res.status(400).json({
      error: `Invalid collection. Use one of: ${Object.keys(GENRES).join(', ')}`,
    });
  }

  try {
    const data = await tmdbFetch(target.path, { language: 'en-US', ...target.params });
    const mediaType = target.path.includes('/tv') || collection === 'tv_trending' ? 'tv' : 'movie';
    data.results = Array.isArray(data.results)
      ? data.results.filter(validTitle).map((item) => ({ ...item, media_type: mediaType }))
      : [];
    withCache(res, 's-maxage=600, stale-while-revalidate=1200');
    return res.status(200).json(data);
  } catch (err) {
    return res.status(err.status || 502).json({ error: err.message || 'Upstream error' });
  }
}
