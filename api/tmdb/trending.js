import { tmdbFetch, withCache } from '../_tmdb.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const data = await tmdbFetch('/trending/all/week', { language: 'en-US' });
    data.results = Array.isArray(data?.results)
      ? data.results.filter((item) => Number.isInteger(item?.id) && item.id > 0
        && ['movie', 'tv'].includes(item.media_type)
        && (typeof item.title === 'string' || typeof item.name === 'string'))
      : [];
    withCache(res, 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json(data);
  } catch (err) {
    return res.status(err.status || 502).json({ error: err.message || 'Upstream error' });
  }
}
