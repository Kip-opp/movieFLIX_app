import { tmdbFetch, withCache } from '../_tmdb.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawQuery = (req.query.q || '').toString().trim();
  if (!rawQuery) {
    return res.status(400).json({ error: 'Query parameter "q" is required' });
  }
  if (rawQuery.length > 200) {
    return res.status(400).json({ error: 'Query too long' });
  }

  const page = Math.max(1, Math.min(parseInt(req.query.page, 10) || 1, 50));

  try {
    const data = await tmdbFetch('/search/multi', {
      query: rawQuery,
      language: 'en-US',
      page,
      include_adult: 'false',
    });
    data.results = Array.isArray(data?.results)
      ? data.results.filter((item) => Number.isInteger(item?.id) && item.id > 0
        && ['movie', 'tv'].includes(item.media_type)
        && (typeof item.title === 'string' || typeof item.name === 'string'))
      : [];
    withCache(res, 's-maxage=120, stale-while-revalidate=300');
    return res.status(200).json(data);
  } catch (err) {
    return res.status(err.status || 502).json({ error: err.message || 'Upstream error' });
  }
}
