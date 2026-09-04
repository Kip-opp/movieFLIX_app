const BASE_URL = process.env.TMDB_BASE_URL || 'https://api.themoviedb.org/3';
const API_TOKEN = process.env.TMDB_API_TOKEN;
const API_KEY = process.env.TMDB_API_KEY;

class TmdbError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function buildQuery(params) {
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) {
    if (v === undefined || v === null || v === '') continue;
    usp.set(k, String(v));
  }
  if (API_TOKEN) {
    usp.delete('api_key');
  } else if (API_KEY) {
    usp.set('api_key', API_KEY);
  } else {
    throw new TmdbError('TMDB credentials are not configured on the server', 500);
  }
  return usp.toString();
}

export async function tmdbFetch(path, params = {}, { timeoutMs = 8000 } = {}) {
  if (!API_TOKEN && !API_KEY) {
    throw new TmdbError('TMDB credentials are not configured on the server', 500);
  }

  const qs = buildQuery(params);
  const url = `${BASE_URL}${path}${qs ? `?${qs}` : ''}`;

  const headers = { Accept: 'application/json' };
  if (API_TOKEN) {
    headers.Authorization = `Bearer ${API_TOKEN}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new TmdbError(text || `TMDB responded with ${response.status}`, response.status);
    }

    return await response.json();
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new TmdbError('Upstream request timed out', 504);
    }
    if (err instanceof TmdbError) throw err;
    throw new TmdbError(err.message || 'Network error', 502);
  } finally {
    clearTimeout(timeout);
  }
}

export function withCache(res, cacheControl) {
  if (cacheControl) {
    res.setHeader('Cache-Control', cacheControl);
  }
}

export default tmdbFetch;