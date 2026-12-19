import { tmdbFetch, withCache } from '../../_tmdb.js';

const ENDPOINTS = {
  movie: '/genre/movie/list',
  tv: '/genre/tv/list',
};

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { mediaType } = req.query;
  if (!Object.hasOwn(ENDPOINTS, mediaType)) {
    return res.status(400).json({ error: 'Invalid media type' });
  }

  try {
    const data = await tmdbFetch(ENDPOINTS[mediaType], { language: 'en-US' });
    withCache(res, 's-maxage=86400, stale-while-revalidate=172800');
    return res.status(200).json({
      results: Array.isArray(data?.genres)
        ? data.genres.filter((genre) => Number.isInteger(genre?.id) && typeof genre?.name === 'string')
        : [],
    });
  } catch (error) {
    return res.status(error.status || 502).json({ error: error.message || 'Upstream error' });
  }
}
