import { tmdbFetch, withCache } from '../../_tmdb.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { id } = req.query;
  if (!id || !/^\d+$/.test(String(id))) {
    return res.status(400).json({ error: 'Invalid movie id' });
  }

  try {
    const data = await tmdbFetch(`/movie/${id}`, {
      language: 'en-US',
      append_to_response: 'credits',
    });
    withCache(res, 's-maxage=600, stale-while-revalidate=1200');
    return res.status(200).json(data);
  } catch (err) {
    return res.status(err.status || 502).json({ error: err.message || 'Upstream error' });
  }
}