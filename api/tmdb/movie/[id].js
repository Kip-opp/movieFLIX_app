import { tmdbFetch, withCache } from '../../_tmdb.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { id } = req.query;
  if (!id || !/^[1-9]\d{0,9}$/.test(String(id))) {
    return res.status(400).json({ error: 'Invalid movie id' });
  }

  try {
    const data = await tmdbFetch(`/movie/${id}`, {
      language: 'en-US',
      append_to_response: 'credits',
    });
    if (!data || Number(data.id) !== Number(id)) {
      return res.status(404).json({ error: 'Movie not found' });
    }
    data.media_type = 'movie';
    withCache(res, 's-maxage=600, stale-while-revalidate=1200');
    return res.status(200).json(data);
  } catch (err) {
    const status = err.status || 502;
    return res.status(status).json({ error: status === 404 ? 'Movie not found'
      : status === 429 ? 'TMDB rate limit reached'
        : status === 504 ? 'TMDB request timed out' : 'Movie details are temporarily unavailable' });
  }
}
