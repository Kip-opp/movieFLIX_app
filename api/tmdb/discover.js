import { tmdbFetch, withCache } from '../_tmdb.js';

const GENRES = {
  top_rated: { path: '/movie/top_rated', params: { language: 'en-US' } },
  netflix_originals: { path: '/discover/tv', params: { with_networks: '213' } },
  action: { path: '/discover/movie', params: { with_genres: '28' } },
  comedy: { path: '/discover/movie', params: { with_genres: '35' } },
  horror: { path: '/discover/movie', params: { with_genres: '27' } },
  romance: { path: '/discover/movie', params: { with_genres: '10749' } },
  documentary: { path: '/discover/movie', params: { with_genres: '99' } },
};

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const collection = String(req.query.collection || '').toLowerCase();
  const target = GENRES[collection];
  if (!target) {
    return res.status(400).json({
      error: `Invalid collection. Use one of: ${Object.keys(GENRES).join(', ')}`,
    });
  }

  try {
    const data = await tmdbFetch(target.path, { language: 'en-US', ...target.params });
    withCache(res, 's-maxage=600, stale-while-revalidate=1200');
    return res.status(200).json(data);
  } catch (err) {
    return res.status(err.status || 502).json({ error: err.message || 'Upstream error' });
  }
}